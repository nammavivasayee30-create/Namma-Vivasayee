package app

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
)

// Mandi (wholesale market) prices from Agmarknet, published on data.gov.in.
//
//   • Current prices: resource 9ef84268-d588-465a-a308-a864a43d0070 (lower-case fields, today's arrivals).
//   • History:        resource 35985678-0d79-46b4-9ed6-6f13308a1d24 (Capitalised fields, filter by Arrival_Date),
//                     used once a day to fill in any of the last AGMARKNET_BACKFILL_DAYS dates that are missing.
//
// Prices are ₹ per quintal (100 kg). Rows go to Postgres (mandi_prices); per-day averages for every
// state / district / commodity go to Redis hashes "mp:{state}|{district}|{commodity}" (field = date) so the
// 7-day charts load without touching the database.

const (
	resCurrent = "9ef84268-d588-465a-a308-a864a43d0070"
	resHistory = "35985678-0d79-46b4-9ed6-6f13308a1d24"
	mandiPage  = 100
)

type mandiRow struct {
	Date                                               time.Time
	State, District, Market, Commodity, Variety, Grade string
	Min, Max, Modal                                    float64
}

// liveMandi: real Agmarknet prices only when MANDI_SOURCE=agmarknet and a data.gov.in key is set; otherwise demo prices.
func (s *Server) liveMandi() bool { return s.cfg.MandiSource == "agmarknet" && s.cfg.DataGovKey != "" }

// StartWorkers runs background jobs until ctx ends.
func (s *Server) StartWorkers(ctx context.Context) {
	if !s.liveMandi() {
		if s.cfg.MandiSource == "agmarknet" {
			log.Printf("mandi prices: MANDI_SOURCE=agmarknet but DATA_GOV_IN_API_KEY is not set — using demo prices instead")
		}
		go func() {
			s.importDemoMandi(ctx)
			t := time.NewTicker(time.Hour) // re-load hourly so the demo dates roll over at midnight
			defer t.Stop()
			for {
				select {
				case <-ctx.Done():
					return
				case <-t.C:
					s.importDemoMandi(ctx)
				}
			}
		}()
		return
	}
	go func() {
		run := func() {
			if ok, _ := s.rdb.SetNX(ctx, "lock:agmarknet", "1", 50*time.Minute).Result(); !ok {
				return // another server instance is importing
			}
			defer s.rdb.Del(context.Background(), "lock:agmarknet")
			s.importMandi(ctx)
		}
		run()
		t := time.NewTicker(s.cfg.MandiEvery)
		defer t.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-t.C:
				run()
			}
		}
	}()
}

func (s *Server) importMandi(ctx context.Context) {
	started := time.Now()
	status := map[string]any{"started": started.UTC().Format(time.RFC3339)}
	states := s.cfg.MandiStates
	if len(states) == 0 {
		states = []string{""} // all India
	}
	total := 0
	dates := map[string]bool{}
	var lastErr error
	for _, st := range states {
		rows, err := s.fetchMandi(ctx, resCurrent, st, time.Time{})
		if err != nil {
			lastErr = err
			log.Printf("mandi prices: current %q: %v", st, err)
		}
		n, err := s.saveMandi(ctx, rows)
		if err != nil {
			lastErr = err
		}
		total += n
		for _, r := range rows {
			dates[r.Date.Format("2006-01-02")] = true
		}
	}
	// Fill in missing days of the last week from the history resource.
	have := map[string]bool{}
	if rows, err := s.db.Query(ctx, `select distinct arrival_date::text from mandi_prices where arrival_date >= $1`, today().AddDate(0, 0, -s.cfg.MandiBackfill)); err == nil {
		for rows.Next() {
			var d string
			_ = rows.Scan(&d)
			have[d] = true
		}
		rows.Close()
	}
	for i := 1; i <= s.cfg.MandiBackfill && ctx.Err() == nil; i++ {
		day := today().AddDate(0, 0, -i)
		if have[day.Format("2006-01-02")] {
			continue
		}
		for _, st := range states {
			rows, err := s.fetchMandi(ctx, resHistory, st, day)
			if err != nil {
				lastErr = err
				log.Printf("mandi prices: history %s %q: %v", day.Format("2006-01-02"), st, err)
				continue
			}
			n, err := s.saveMandi(ctx, rows)
			if err != nil {
				lastErr = err
			}
			total += n
			if n > 0 {
				dates[day.Format("2006-01-02")] = true
			}
		}
	}
	// Rebuild the Redis day-averages for the whole window (not only the dates fetched now), so the
	// 7-day charts stay complete even after Redis was restarted or flushed.
	for i := 0; i <= s.cfg.MandiBackfill+6; i++ {
		s.refreshMandiCache(ctx, today().AddDate(0, 0, -i).Format("2006-01-02"))
	}
	s.rdb.Del(ctx, "mandi:meta")
	s.clearKeys(ctx, "mandi:q:*")
	s.clearKeys(ctx, "dash:*") // farmer dashboards show the new prices on their next load
	status["rows"] = total
	status["dates"] = len(dates)
	status["seconds"] = int(time.Since(started).Seconds())
	if lastErr != nil {
		status["error"] = lastErr.Error()
	}
	raw, _ := json.Marshal(status)
	s.rdb.Set(ctx, "mandi:status", raw, 0)
	log.Printf("mandi prices: imported %d rows for %d dates in %s", total, len(dates), time.Since(started).Round(time.Second))
}

// fetchMandi pages through one resource. day.IsZero() = current prices.
func (s *Server) fetchMandi(ctx context.Context, resource, state string, day time.Time) ([]mandiRow, error) {
	history := resource == resHistory
	var out []mandiRow
	for offset := 0; offset < 200000; offset += mandiPage {
		q := url.Values{}
		q.Set("api-key", s.cfg.DataGovKey)
		q.Set("format", "json")
		q.Set("limit", strconv.Itoa(mandiPage))
		q.Set("offset", strconv.Itoa(offset))
		if history {
			q.Set("filters[Arrival_Date]", day.Format("02/01/2006"))
			if state != "" {
				q.Set("filters[State]", state)
			}
		} else if state != "" {
			q.Set("filters[state.keyword]", state)
		}
		req, err := http.NewRequestWithContext(ctx, http.MethodGet, fmt.Sprintf("%s/resource/%s?%s", s.cfg.DataGovBaseURL, resource, q.Encode()), nil)
		if err != nil {
			return out, err
		}
		var res *http.Response
		for attempt := 0; attempt < 3; attempt++ {
			res, err = (&http.Client{Timeout: 40 * time.Second}).Do(req)
			if err == nil && res.StatusCode != http.StatusTooManyRequests && res.StatusCode < 500 {
				break
			}
			if res != nil {
				res.Body.Close()
			}
			time.Sleep(time.Duration(2+attempt*4) * time.Second)
		}
		if err != nil {
			return out, err
		}
		body, _ := io.ReadAll(io.LimitReader(res.Body, 16<<20))
		res.Body.Close()
		if res.StatusCode != http.StatusOK {
			return out, fmt.Errorf("data.gov.in %d: %.160s", res.StatusCode, body)
		}
		var page struct {
			Total   int                      `json:"total"`
			Records []map[string]interface{} `json:"records"`
		}
		if err := json.Unmarshal(body, &page); err != nil {
			return out, fmt.Errorf("data.gov.in: %w", err)
		}
		for _, r := range page.Records {
			if row, ok := parseMandi(r); ok {
				out = append(out, row)
			}
		}
		if len(page.Records) < mandiPage || offset+mandiPage >= page.Total {
			break
		}
		time.Sleep(300 * time.Millisecond) // be gentle with the shared API
	}
	return out, nil
}

// parseMandi reads a record from either resource (field names differ in case and spacing).
func parseMandi(r map[string]interface{}) (mandiRow, bool) {
	str := func(keys ...string) string {
		for _, k := range keys {
			if v, ok := r[k]; ok && v != nil {
				return strings.TrimSpace(fmt.Sprint(v))
			}
		}
		return ""
	}
	num := func(keys ...string) float64 {
		v, err := strconv.ParseFloat(strings.ReplaceAll(str(keys...), ",", ""), 64)
		if err != nil {
			return -1
		}
		return v
	}
	row := mandiRow{
		State: str("state", "State"), District: str("district", "District"), Market: str("market", "Market"),
		Commodity: str("commodity", "Commodity"), Variety: str("variety", "Variety"), Grade: str("grade", "Grade"),
		Min:   num("min_price", "Min_Price", "Min_x0020_Price", "Min Price"),
		Max:   num("max_price", "Max_Price", "Max_x0020_Price", "Max Price"),
		Modal: num("modal_price", "Modal_Price", "Modal_x0020_Price", "Modal Price"),
	}
	d := str("arrival_date", "Arrival_Date", "Arrival Date")
	t, err := time.ParseInLocation("02/01/2006", d, ist)
	if err != nil {
		t, err = time.ParseInLocation("2006-01-02", d, ist)
	}
	if err != nil || row.State == "" || row.Market == "" || row.Commodity == "" || row.Modal <= 0 {
		return row, false
	}
	row.Date = t
	return row, true
}

func (s *Server) saveMandi(ctx context.Context, rows []mandiRow) (int, error) {
	saved := 0
	for start := 0; start < len(rows); start += 500 {
		end := min(start+500, len(rows))
		b := &pgx.Batch{}
		for _, r := range rows[start:end] {
			b.Queue(`insert into mandi_prices (arrival_date, state, district, market, commodity, variety, grade, min_price, max_price, modal_price)
				values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
				on conflict (arrival_date, state, district, market, commodity, variety, grade)
				do update set min_price = excluded.min_price, max_price = excluded.max_price, modal_price = excluded.modal_price, fetched_at = now()`,
				r.Date.Format("2006-01-02"), r.State, r.District, r.Market, r.Commodity, r.Variety, r.Grade, nonNeg(r.Min), nonNeg(r.Max), r.Modal)
		}
		br := s.db.SendBatch(ctx, b)
		for range rows[start:end] {
			if _, err := br.Exec(); err == nil {
				saved++
			}
		}
		if err := br.Close(); err != nil {
			return saved, err
		}
	}
	return saved, nil
}

func nonNeg(v float64) any {
	if v < 0 {
		return nil
	}
	return v
}

type dayStat struct {
	Avg float64 `json:"avg"`
	Min float64 `json:"min"`
	Max float64 `json:"max"`
	N   int     `json:"n"`
}

// refreshMandiCache writes one date's averages into the Redis hashes (district level and whole state).
func (s *Server) refreshMandiCache(ctx context.Context, date string) {
	rows, err := s.db.Query(ctx, `
		select state, coalesce(district, ''), commodity, avg(modal_price)::float8, min(modal_price)::float8, max(modal_price)::float8, count(*)::int
		from mandi_prices where arrival_date = $1
		group by grouping sets ((state, district, commodity), (state, commodity))`, date)
	if err != nil {
		return
	}
	defer rows.Close()
	pipe := s.rdb.Pipeline()
	for rows.Next() {
		var st, di, co string
		var d dayStat
		if rows.Scan(&st, &di, &co, &d.Avg, &d.Min, &d.Max, &d.N) != nil {
			continue
		}
		raw, _ := json.Marshal(d)
		key := mandiKey(st, di, co)
		pipe.HSet(ctx, key, date, raw)
		pipe.Expire(ctx, key, 45*24*time.Hour)
	}
	_, _ = pipe.Exec(ctx)
}

func mandiKey(state, district, commodity string) string {
	return "mp:" + strings.ToLower(state) + "|" + strings.ToLower(district) + "|" + strings.ToLower(commodity)
}

func (s *Server) clearKeys(ctx context.Context, pattern string) {
	iter := s.rdb.Scan(ctx, 0, pattern, 500).Iterator()
	for iter.Next(ctx) {
		s.rdb.Del(ctx, iter.Val())
	}
}

// ---------- HTTP ----------

func (s *Server) mandiMeta(c *gin.Context) {
	if raw, err := s.rdb.Get(c, "mandi:meta").Bytes(); err == nil {
		c.Data(http.StatusOK, "application/json; charset=utf-8", raw)
		return
	}
	var meta json.RawMessage
	err := s.db.QueryRow(c, `
		with recent as (select distinct state, district, market, commodity from mandi_prices where arrival_date >= current_date - 15)
		select json_build_object(
		  'states', coalesce((select json_agg(distinct state order by state) from recent), '[]'),
		  'districts', coalesce((select json_object_agg(state, ds) from (select state, json_agg(distinct district order by district) ds from recent group by state) x), '{}'),
		  'markets', coalesce((select json_object_agg(k, ms) from (select state || '|' || district k, json_agg(distinct market order by market) ms from recent group by state, district) y), '{}'),
		  'commodities', coalesce((select json_agg(distinct commodity order by commodity) from recent), '[]'),
		  'latest', (select max(arrival_date) from mandi_prices))`).Scan(&meta)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load market list")
		return
	}
	var status json.RawMessage
	if raw, err := s.rdb.Get(c, "mandi:status").Bytes(); err == nil {
		status = raw
	} else {
		status = json.RawMessage("null")
	}
	out := []byte(fmt.Sprintf(`{"success":true,"live":%t,"status":%s,"meta":%s}`, s.liveMandi(), status, meta))
	s.rdb.Set(c, "mandi:meta", out, time.Hour)
	c.Data(http.StatusOK, "application/json; charset=utf-8", out)
}

// mandiPrices: latest arrival per market / commodity / variety in the chosen area, with the previous price.
func (s *Server) mandiPrices(c *gin.Context) {
	state, district, market, commodity := c.Query("state"), c.Query("district"), c.Query("market"), c.Query("commodity")
	key := "mandi:q:" + sha(strings.Join([]string{state, district, market, commodity, c.Query("q")}, "|"))
	if raw, err := s.rdb.Get(c, key).Bytes(); err == nil {
		c.Data(http.StatusOK, "application/json; charset=utf-8", raw)
		return
	}
	var items json.RawMessage
	err := s.db.QueryRow(c, `
		with sel as (
		  select * from mandi_prices
		  where arrival_date >= current_date - 10
		    and ($1 = '' or state = $1) and ($2 = '' or district = $2) and ($3 = '' or market = $3)
		    and ($4 = '' or commodity = $4) and ($5 = '%%' or lower(commodity) like $5)),
		ranked as (
		  select *, row_number() over (partition by state, district, market, commodity, variety order by arrival_date desc) rn from sel)
		select coalesce(json_agg(json_build_object(
		  'date', a.arrival_date, 'state', a.state, 'district', a.district, 'market', a.market, 'commodity', a.commodity,
		  'variety', a.variety, 'grade', a.grade, 'min', a.min_price, 'max', a.max_price, 'modal', a.modal_price,
		  'prev', p.modal_price, 'prevDate', p.arrival_date) order by a.commodity, a.market), '[]')
		from (select * from ranked where rn = 1 limit 600) a
		left join ranked p on p.rn = 2 and p.state = a.state and p.district = a.district and p.market = a.market
		  and p.commodity = a.commodity and p.variety = a.variety`,
		state, district, market, commodity, like(c.Query("q"))).Scan(&items)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load prices")
		return
	}
	out := []byte(fmt.Sprintf(`{"success":true,"live":%t,"prices":%s}`, s.liveMandi(), items))
	s.rdb.Set(c, key, out, 15*time.Minute)
	c.Data(http.StatusOK, "application/json; charset=utf-8", out)
}

type trendPoint struct {
	Date string  `json:"date"`
	Avg  float64 `json:"avg"`
	Min  float64 `json:"min"`
	Max  float64 `json:"max"`
	N    int     `json:"n"`
}

// trend returns up to `days` daily points (average modal ₹/quintal) ending at the latest date with data.
// District / state level is read from the Redis hashes; a single market comes from Postgres.
func (s *Server) trend(ctx context.Context, state, district, market, commodity string, days int) ([]trendPoint, string) {
	from := today().AddDate(0, 0, -(days + 6)) // look a little further back in case the latest days have no arrivals
	pts := []trendPoint{}
	source := "redis"
	if market == "" {
		vals, err := s.rdb.HGetAll(ctx, mandiKey(state, district, commodity)).Result()
		if err == nil && len(vals) > 0 {
			for d, raw := range vals {
				var st dayStat
				if t, e := time.Parse("2006-01-02", d); e != nil || t.Before(from) || json.Unmarshal([]byte(raw), &st) != nil {
					continue
				}
				pts = append(pts, trendPoint{Date: d, Avg: round2(st.Avg), Min: st.Min, Max: st.Max, N: st.N})
			}
		}
	}
	if len(pts) < min(days, 2) || (market == "" && len(pts) < days && s.hasMoreDays(ctx, state, district, commodity, from, len(pts))) {
		pts = pts[:0]
		source = "postgres"
		rows, err := s.db.Query(ctx, `
			select arrival_date::text, avg(modal_price)::float8, min(modal_price)::float8, max(modal_price)::float8, count(*)::int
			from mandi_prices
			where lower(commodity) = lower($1) and arrival_date >= $2 and ($3 = '' or state = $3) and ($4 = '' or district = $4) and ($5 = '' or market = $5)
			group by arrival_date order by arrival_date`, commodity, from, state, district, market)
		if err == nil {
			for rows.Next() {
				var p trendPoint
				if rows.Scan(&p.Date, &p.Avg, &p.Min, &p.Max, &p.N) == nil {
					p.Avg = round2(p.Avg)
					pts = append(pts, p)
				}
			}
			rows.Close()
		}
		// Warm the Redis hash so the next request is served from memory.
		if market == "" && len(pts) > 0 {
			pipe := s.rdb.Pipeline()
			key := mandiKey(state, district, commodity)
			for _, p := range pts {
				raw, _ := json.Marshal(dayStat{Avg: p.Avg, Min: p.Min, Max: p.Max, N: p.N})
				pipe.HSet(ctx, key, p.Date, raw)
			}
			pipe.Expire(ctx, key, 45*24*time.Hour)
			_, _ = pipe.Exec(ctx)
		}
	}
	sort.Slice(pts, func(i, j int) bool { return pts[i].Date < pts[j].Date })
	if len(pts) > days {
		pts = pts[len(pts)-days:]
	}
	return pts, source
}

// hasMoreDays reports whether Postgres holds more trading days than the Redis hash returned.
func (s *Server) hasMoreDays(ctx context.Context, state, district, commodity string, from time.Time, have int) bool {
	var n int
	err := s.db.QueryRow(ctx, `select count(distinct arrival_date) from mandi_prices
		where lower(commodity) = lower($1) and arrival_date >= $2 and ($3 = '' or state = $3) and ($4 = '' or district = $4)`,
		commodity, from, state, district).Scan(&n)
	return err == nil && n > have
}

func round2(v float64) float64 { return float64(int64(v*100+0.5)) / 100 }

func (s *Server) mandiTrend(c *gin.Context) {
	commodity := clean(c.Query("commodity"))
	if commodity == "" {
		fail(c, http.StatusBadRequest, "Choose a commodity")
		return
	}
	days, _ := strconv.Atoi(c.DefaultQuery("days", "7"))
	if days < 2 || days > 30 {
		days = 7
	}
	pts, source := s.trend(c, c.Query("state"), c.Query("district"), c.Query("market"), commodity, days)
	ok(c, http.StatusOK, gin.H{"commodity": commodity, "unit": "quintal", "points": pts, "source": source})
}
