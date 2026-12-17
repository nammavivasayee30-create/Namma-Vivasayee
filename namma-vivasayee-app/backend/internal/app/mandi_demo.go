package app

import (
	"bytes"
	"context"
	_ "embed"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"hash/fnv"
	"io"
	"log"
	"math"
	"os"
	"sort"
	"strconv"
	"strings"
	"time"
)

// Demo mandi prices (MANDI_SOURCE=demo, the default): instead of the data.gov.in Agmarknet API, prices come from a
// CSV file — the built-in data/sample_mandi_prices.csv, or the file named in MANDI_DEMO_CSV. They are DEMO DATA, not
// real market prices, and every price screen says so.
//
//   • Dates roll forward (MANDI_DEMO_ROLL=on): the newest date in the file is shown as today, so the demo never looks stale.
//   • 7-day history (AGMARKNET_BACKFILL_DAYS, default 7): a market / crop that has fewer days in the file gets the missing
//     days filled with small, repeatable day-to-day changes (within ±6% of its newest price) so the trend charts work.
//     Days that are in the file are always used as they are.
//
// CSV columns (header row required, any order): state, district, market, commodity, variety (optional), grade (optional),
// date (YYYY-MM-DD or DD/MM/YYYY), min_price_rs_per_quintal, max_price_rs_per_quintal, modal_price_rs_per_quintal
// (min_price / max_price / modal_price also work). Prices are ₹ per quintal, like Agmarknet. Other columns are ignored.

//go:embed data/sample_mandi_prices.csv
var builtinDemoCSV []byte

func (s *Server) importDemoMandi(ctx context.Context) {
	started := time.Now()
	raw, src := builtinDemoCSV, "built-in sample (data/sample_mandi_prices.csv)"
	if p := s.cfg.MandiDemoCSV; p != "" {
		if b, err := os.ReadFile(p); err == nil {
			raw, src = b, p
		} else {
			log.Printf("mandi prices: cannot read MANDI_DEMO_CSV %q (%v) — using the built-in sample", p, err)
		}
	}
	status := map[string]any{"started": started.UTC().Format(time.RFC3339), "source": "demo", "file": src}
	rows, err := parseDemoCSV(raw)
	if err == nil && len(rows) == 0 {
		err = fmt.Errorf("the file has no price rows")
	}
	if err != nil {
		log.Printf("mandi prices: demo file %s: %v", src, err)
		status["error"] = err.Error()
		b, _ := json.Marshal(status)
		s.rdb.Set(ctx, "mandi:status", b, 0)
		return
	}
	days := s.cfg.MandiBackfill
	if days < 1 {
		days = 7
	}
	rows = demoHistory(rows, today(), days, s.cfg.MandiDemoRoll)

	// The demo replaces whatever is in the table, so demo and real prices never mix.
	if _, err := s.db.Exec(ctx, `delete from mandi_prices`); err != nil {
		log.Printf("mandi prices: clearing table: %v", err)
	}
	n, err := s.saveMandi(ctx, rows)
	if err != nil {
		status["error"] = err.Error()
	}
	s.clearKeys(ctx, "mp:*")
	dates := map[string]bool{}
	for _, r := range rows {
		dates[r.Date.Format("2006-01-02")] = true
	}
	for d := range dates {
		s.refreshMandiCache(ctx, d)
	}
	s.rdb.Del(ctx, "mandi:meta")
	s.clearKeys(ctx, "mandi:q:*")
	s.clearKeys(ctx, "dash:*")
	status["rows"], status["dates"], status["seconds"] = n, len(dates), int(time.Since(started).Seconds())
	b, _ := json.Marshal(status)
	s.rdb.Set(ctx, "mandi:status", b, 0)
	log.Printf("mandi prices: loaded %d DEMO rows for %d dates from %s", n, len(dates), src)
}

func parseDemoCSV(raw []byte) ([]mandiRow, error) {
	r := csv.NewReader(bytes.NewReader(bytes.TrimPrefix(raw, []byte("\xef\xbb\xbf"))))
	r.FieldsPerRecord = -1
	r.TrimLeadingSpace = true
	head, err := r.Read()
	if err != nil {
		return nil, fmt.Errorf("cannot read the header row: %w", err)
	}
	col := map[string]int{}
	for i, h := range head {
		col[strings.ToLower(strings.TrimSpace(h))] = i
	}
	find := func(names ...string) int {
		for _, n := range names {
			if i, ok := col[n]; ok {
				return i
			}
		}
		return -1
	}
	iState, iDist, iMkt, iCom := find("state"), find("district"), find("market"), find("commodity")
	iVar, iGrade, iDate := find("variety"), find("grade"), find("date", "arrival_date")
	iMin := find("min_price_rs_per_quintal", "min_price")
	iMax := find("max_price_rs_per_quintal", "max_price")
	iModal := find("modal_price_rs_per_quintal", "modal_price")
	for name, i := range map[string]int{"state": iState, "district": iDist, "market": iMkt, "commodity": iCom, "date": iDate, "modal price": iModal} {
		if i < 0 {
			return nil, fmt.Errorf("missing column: %s", name)
		}
	}
	get := func(rec []string, i int) string {
		if i < 0 || i >= len(rec) {
			return ""
		}
		return strings.TrimSpace(rec[i])
	}
	num := func(v string) float64 {
		f, err := strconv.ParseFloat(strings.ReplaceAll(v, ",", ""), 64)
		if err != nil {
			return -1
		}
		return f
	}
	var out []mandiRow
	for line := 2; ; line++ {
		rec, err := r.Read()
		if err == io.EOF {
			break
		}
		if err != nil {
			return nil, fmt.Errorf("line %d: %w", line, err)
		}
		row := mandiRow{State: get(rec, iState), District: get(rec, iDist), Market: get(rec, iMkt), Commodity: get(rec, iCom),
			Variety: get(rec, iVar), Grade: get(rec, iGrade), Min: num(get(rec, iMin)), Max: num(get(rec, iMax)), Modal: num(get(rec, iModal))}
		d, derr := time.ParseInLocation("2006-01-02", get(rec, iDate), ist)
		if derr != nil {
			d, derr = time.ParseInLocation("02/01/2006", get(rec, iDate), ist)
		}
		if row.State == "" || row.Market == "" || row.Commodity == "" || derr != nil || row.Modal <= 0 {
			log.Printf("mandi prices: demo file line %d skipped (missing state / market / commodity, bad date or price)", line)
			continue
		}
		if row.Min < 0 {
			row.Min = row.Modal
		}
		if row.Max < 0 {
			row.Max = row.Modal
		}
		row.Date = d
		out = append(out, row)
	}
	return out, nil
}

// demoHistory rolls dates so the newest one is today (when roll is on) and fills missing days of the last `days`
// days for every market / crop from its newest price.
func demoHistory(rows []mandiRow, today time.Time, days int, roll bool) []mandiRow {
	if len(rows) == 0 {
		return rows
	}
	if roll {
		newest := rows[0].Date
		for _, r := range rows {
			if r.Date.After(newest) {
				newest = r.Date
			}
		}
		shift := int(math.Round(today.Sub(newest).Hours() / 24))
		for i := range rows {
			rows[i].Date = rows[i].Date.AddDate(0, 0, shift)
		}
	}
	type key struct{ st, di, mk, co, va, gr string }
	latest := map[key]mandiRow{}
	have := map[key]map[string]bool{}
	for _, r := range rows {
		k := key{r.State, r.District, r.Market, r.Commodity, r.Variety, r.Grade}
		if have[k] == nil {
			have[k] = map[string]bool{}
		}
		have[k][r.Date.Format("2006-01-02")] = true
		if cur, ok := latest[k]; !ok || r.Date.After(cur.Date) {
			latest[k] = r
		}
	}
	keys := make([]key, 0, len(latest))
	for k := range latest {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool {
		a, b := keys[i], keys[j]
		return strings.Join([]string{a.st, a.di, a.mk, a.co, a.va, a.gr}, "|") < strings.Join([]string{b.st, b.di, b.mk, b.co, b.va, b.gr}, "|")
	})
	out := rows
	for _, k := range keys {
		base := latest[k]
		for i := 1; i < days; i++ {
			d := base.Date.AddDate(0, 0, -i)
			ds := d.Format("2006-01-02")
			if have[k][ds] {
				continue
			}
			h := fnv.New32a()
			fmt.Fprintf(h, "%s|%s|%s|%s|%s|%s", k.st, k.mk, k.co, k.va, k.gr, ds)
			f := 1 + (float64(h.Sum32()%1201)/1200-0.5)*0.12 // repeatable change within ±6%
			r := base
			r.Date = d
			r.Modal = math.Round(base.Modal*f/10) * 10
			r.Min = math.Round(base.Min*f/10) * 10
			r.Max = math.Round(base.Max*f/10) * 10
			out = append(out, r)
		}
	}
	return out
}
