package app

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
)

// The farmer's own dashboard. Redis does the heavy lifting:
//   wl:{nvId}    list  — commodities the member follows (in order, at most 6)
//   fp:{nvId}    hash  — market area: state, district, market
//   mp:…         hash  — per-day price averages written by the Agmarknet import (see h_mandi.go)
//   dash:{nvId}  string — the whole dashboard payload, cached for 15 minutes and dropped whenever the
//                         member changes their list, animals or requests.
// Postgres (watchlist, farm_prefs) keeps a durable copy so Redis can be rebuilt after a restart.

const dashTTL = 15 * time.Minute

type farmPrefs struct {
	State    string `json:"state"`
	District string `json:"district"`
	Market   string `json:"market"`
}

func (s *Server) loadWatch(ctx context.Context, nv string) ([]string, farmPrefs) {
	list, err := s.rdb.LRange(ctx, "wl:"+nv, 0, -1).Result()
	prefMap, err2 := s.rdb.HGetAll(ctx, "fp:"+nv).Result()
	if err == nil && err2 == nil && len(prefMap) > 0 {
		return list, farmPrefs{State: prefMap["state"], District: prefMap["district"], Market: prefMap["market"]}
	}
	// Rebuild from Postgres.
	list = []string{}
	if rows, e := s.db.Query(ctx, `select commodity from watchlist where nv_id = $1 order by sort, commodity`, nv); e == nil {
		for rows.Next() {
			var c string
			if rows.Scan(&c) == nil {
				list = append(list, c)
			}
		}
		rows.Close()
	}
	p := farmPrefs{State: "Tamil Nadu"}
	_ = s.db.QueryRow(ctx, `select state, district, market from farm_prefs where nv_id = $1`, nv).Scan(&p.State, &p.District, &p.Market)
	s.cacheWatch(ctx, nv, list, p)
	return list, p
}

func (s *Server) cacheWatch(ctx context.Context, nv string, list []string, p farmPrefs) {
	pipe := s.rdb.TxPipeline()
	pipe.Del(ctx, "wl:"+nv, "fp:"+nv, "dash:"+nv)
	if len(list) > 0 {
		vals := make([]any, len(list))
		for i, v := range list {
			vals[i] = v
		}
		pipe.RPush(ctx, "wl:"+nv, vals...)
	}
	pipe.HSet(ctx, "fp:"+nv, map[string]any{"state": p.State, "district": p.District, "market": p.Market})
	_, _ = pipe.Exec(ctx)
}

func (s *Server) saveWatchlist(c *gin.Context) {
	u := me(c)
	var b struct {
		Commodities []string `json:"commodities"`
		farmPrefs
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	list := []string{}
	seen := map[string]bool{}
	for _, v := range b.Commodities {
		v = clean(v)
		if v != "" && len(v) <= 80 && !seen[strings.ToLower(v)] {
			seen[strings.ToLower(v)] = true
			list = append(list, v)
		}
	}
	if len(list) > 6 {
		fail(c, http.StatusBadRequest, "You can follow up to 6 items")
		return
	}
	p := farmPrefs{State: clean(b.State), District: clean(b.District), Market: clean(b.Market)}
	if p.State == "" {
		p.State = "Tamil Nadu"
	}
	if len(p.State) > 80 || len(p.District) > 80 || len(p.Market) > 120 {
		fail(c, http.StatusBadRequest, "Please check the market area")
		return
	}
	tx, err := s.db.Begin(c)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not save")
		return
	}
	defer tx.Rollback(c)
	_, _ = tx.Exec(c, `delete from watchlist where nv_id = $1`, u.NvID)
	for i, v := range list {
		if _, err := tx.Exec(c, `insert into watchlist (nv_id, commodity, sort) values ($1, $2, $3)`, u.NvID, v, i); err != nil {
			fail(c, http.StatusInternalServerError, "Could not save")
			return
		}
	}
	if _, err := tx.Exec(c, `insert into farm_prefs (nv_id, state, district, market) values ($1,$2,$3,$4)
		on conflict (nv_id) do update set state = excluded.state, district = excluded.district, market = excluded.market, updated_at = now()`,
		u.NvID, p.State, p.District, p.Market); err != nil {
		fail(c, http.StatusInternalServerError, "Could not save")
		return
	}
	if err := tx.Commit(c); err != nil {
		fail(c, http.StatusInternalServerError, "Could not save")
		return
	}
	s.cacheWatch(c, u.NvID, list, p)
	ok(c, http.StatusOK, gin.H{"commodities": list, "prefs": p})
}

type bestMarket struct {
	Market string  `json:"market"`
	Modal  float64 `json:"modal"`
	Date   string  `json:"date"`
}

func (s *Server) farmDashboard(c *gin.Context) {
	u := me(c)
	key := "dash:" + u.NvID
	if raw, err := s.rdb.Get(c, key).Bytes(); err == nil {
		c.Header("X-Cache", "hit")
		c.Data(http.StatusOK, "application/json; charset=utf-8", raw)
		return
	} else if err != redis.Nil {
		c.Header("X-Cache", "unavailable")
	}
	list, p := s.loadWatch(c, u.NvID)
	trends := map[string][]trendPoint{}
	best := map[string]*bestMarket{}
	for _, co := range list {
		trends[co], _ = s.trend(c, p.State, p.District, p.Market, co, 7)
		var b bestMarket
		if err := s.db.QueryRow(c, `
			select market, modal_price::float8, arrival_date::text from mandi_prices
			where lower(commodity) = lower($1) and ($2 = '' or state = $2) and ($3 = '' or district = $3)
			  and arrival_date = (select max(arrival_date) from mandi_prices where lower(commodity) = lower($1) and ($2 = '' or state = $2) and ($3 = '' or district = $3))
			order by modal_price desc limit 1`, co, p.State, p.District).Scan(&b.Market, &b.Modal, &b.Date); err == nil {
			best[co] = &b
		}
	}
	var requests, apps, animals json.RawMessage
	_ = s.db.QueryRow(c, `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
		select id, service, data, status, status_note, created_at from service_requests where nv_id = $1 and status <> 'withdrawn' order by created_at desc limit 30) t`, u.NvID).Scan(&requests)
	_ = s.db.QueryRow(c, `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
		select a.id, a.status, a.created_at, s.en->>'title' as scheme_en, s.ta->>'title' as scheme_ta, a.scheme_id
		from scheme_applications a join schemes s on s.id = a.scheme_id where a.nv_id = $1 order by a.created_at desc limit 5) t`, u.NvID).Scan(&apps)
	_ = s.db.QueryRow(c, `select coalesce(json_agg(a order by a.created_at), '[]') from (
		select x.id, x.species, x.name, x.tag, x.birth_date, x.sex, x.head_count, x.created_at,
		       coalesce((select json_agg(v order by v.given_on desc) from (select vaccine, given_on from animal_vaccinations where animal_id = x.id) v), '[]') as vaccinations
		from animals x where x.nv_id = $1) a`, u.NvID).Scan(&animals)
	payload := gin.H{
		"success": true, "prefs": p, "watch": list, "trends": trends, "best": best,
		"requests": requests, "applications": apps, "animals": animals,
		"live": s.liveMandi(), "updated": time.Now().UTC().Format(time.RFC3339),
	}
	raw, _ := json.Marshal(payload)
	s.rdb.Set(c, key, raw, dashTTL)
	c.Header("X-Cache", "miss")
	c.Data(http.StatusOK, "application/json; charset=utf-8", raw)
}
