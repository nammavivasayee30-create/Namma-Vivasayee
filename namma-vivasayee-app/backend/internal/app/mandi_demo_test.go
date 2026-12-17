package app

import (
	"strings"
	"testing"
	"time"
)

func TestBuiltinDemoCSV(t *testing.T) {
	rows, err := parseDemoCSV(builtinDemoCSV)
	if err != nil {
		t.Fatal(err)
	}
	// The sample file grows as rows are added; every data line must parse.
	if want := countDataLines(builtinDemoCSV); len(rows) != want || want < 15 {
		t.Fatalf("want %d rows in the built-in sample, got %d", want, len(rows))
	}
	r := findRow(rows, "Madurai", "Tomato")
	if r == nil || r.State != "Tamil Nadu" || r.Modal != 2290 || r.Min != 1870 || r.Max != 2700 {
		t.Fatalf("Madurai tomato row parsed wrongly: %+v", r)
	}
}

func TestDemoHistoryRollsAndFills(t *testing.T) {
	rows, _ := parseDemoCSV(builtinDemoCSV)
	day := time.Date(2026, 11, 2, 0, 0, 0, 0, ist)
	out := demoHistory(rows, day, 7, true)
	if len(out) != len(rows)*7 {
		t.Fatalf("want %d rows (%d × 7 days), got %d", len(rows)*7, len(rows), len(out))
	}
	seen := map[string]bool{}
	for _, r := range out {
		seen[r.Date.Format("2006-01-02")] = true
		if r.Market == "Madurai" && r.Commodity == "Tomato" && r.Date.Equal(day) && r.Modal != 2290 {
			t.Fatalf("today's price must be the file's price, got %v", r.Modal)
		}
		if r.Modal < 2290*0.93 && r.Market == "Madurai" && r.Commodity == "Tomato" {
			t.Fatalf("filled day moved more than ±6%%: %v", r.Modal)
		}
	}
	if !seen["2026-11-02"] || !seen["2026-10-27"] || len(seen) != 7 {
		t.Fatalf("dates not rolled to the last 7 days: %v", seen)
	}
	again := demoHistory(func() []mandiRow { r, _ := parseDemoCSV(builtinDemoCSV); return r }(), day, 7, true)
	for i := range out {
		if out[i] != again[i] {
			t.Fatal("filled history must be the same on every load")
		}
	}
}

func TestDemoCSVRealDaysKeptAndBadRowsSkipped(t *testing.T) {
	csvText := "state,district,market,commodity,date,modal_price\n" +
		"Tamil Nadu,Salem,Salem,Tomato,2026-10-10,2000\n" +
		"Tamil Nadu,Salem,Salem,Tomato,09/10/2026,1500\n" +
		"Tamil Nadu,Salem,Salem,Tomato,not-a-date,1500\n" +
		",Salem,Salem,Tomato,2026-10-10,1500\n"
	rows, err := parseDemoCSV([]byte(csvText))
	if err != nil || len(rows) != 2 {
		t.Fatalf("want 2 good rows, got %d (%v)", len(rows), err)
	}
	out := demoHistory(rows, time.Date(2026, 10, 10, 0, 0, 0, 0, ist), 3, false)
	got := map[string]float64{}
	for _, r := range out {
		got[r.Date.Format("2006-01-02")] = r.Modal
	}
	if got["2026-10-10"] != 2000 || got["2026-10-09"] != 1500 || got["2026-10-08"] == 0 || len(got) != 3 {
		t.Fatalf("real days must be kept and only the missing day filled: %v", got)
	}
	if _, err := parseDemoCSV([]byte("state,market\nx,y\n")); err == nil {
		t.Fatal("missing columns must be reported")
	}
}

func countDataLines(csv []byte) int {
	n := -1 // header
	for _, line := range strings.Split(strings.TrimSpace(string(csv)), "\n") {
		if strings.TrimSpace(line) != "" {
			n++
		}
	}
	return n
}

func findRow(rows []mandiRow, market, commodity string) *mandiRow {
	for i := range rows {
		if rows[i].Market == market && rows[i].Commodity == commodity {
			return &rows[i]
		}
	}
	return nil
}
