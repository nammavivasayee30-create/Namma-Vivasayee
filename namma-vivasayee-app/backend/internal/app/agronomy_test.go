package app

import (
	"encoding/json"
	"strings"
	"testing"
	"time"
)

func f64(v float64) *float64 { return &v }

// Expected values were worked out by hand (1 acre = 0.404686 ha; urea 46% N, DAP 18-46, MOP 60% K2O).
func TestFertilizerRiceTwoAcres(t *testing.T) {
	r, err := calcFertilizer(fertIn{DoseID: "rice-short-other", Area: 2, Unit: "acres"})
	if err != nil {
		t.Fatal(err)
	}
	n := r["nutrients_kg"].(map[string]float64)
	if n["n"] != 97.1 || n["p2o5"] != 32.4 || n["k2o"] != 32.4 {
		t.Fatalf("nutrients %v", n)
	}
	p := r["products"].([]map[string]any)
	if p[0]["kg"] != 183.6 || p[0]["bags"] != 4.1 || p[0]["bags_to_buy"] != 5.0 || p[1]["kg"] != 70.4 || p[1]["bags"] != 1.4 || p[2]["kg"] != 54.0 || p[2]["bags"] != 1.1 {
		t.Fatalf("products %v", p)
	}
	if !strings.Contains(p[1]["supplies"].(string), "12.7 kg N") {
		t.Fatalf("DAP nitrogen not counted: %v", p[1])
	}
	sp := r["splits"].([]map[string]any)
	if len(sp) != 4 || sp[1]["n_kg"] != 24.3 || sp[1]["k2o_kg"] != 8.1 || sp[0]["p2o5_kg"] != nil {
		t.Fatalf("splits %v", sp)
	}
	if !strings.Contains(r["note"].(string), "does not state when to apply P₂O₅") || !strings.HasPrefix(r["source"].(map[string]any)["url"].(string), "https://agritech.tnau.ac.in/") {
		t.Fatalf("note/source %v %v", r["note"], r["source"])
	}
}

func TestFertilizerChoicesAndUnknownCrops(t *testing.T) {
	r, _ := calcFertilizer(fertIn{Crop: "paddy", Area: 1})
	if r["status"] != "choose" || len(r["options"].([]map[string]any)) != 4 {
		t.Fatalf("paddy should offer 4 verified doses: %v", r)
	}
	r, _ = calcFertilizer(fertIn{Crop: "banana", Area: 1})
	if r["status"] != "insufficient_evidence" {
		t.Fatalf("banana has no verified dose: %v", r)
	}
	r, _ = calcFertilizer(fertIn{Crop: "நிலக்கடலை", Area: 1})
	if r["status"] != "choose" {
		t.Fatalf("Tamil groundnut: %v", r)
	}
	r, _ = calcFertilizer(fertIn{DoseID: "groundnut-irrigated", Area: 1})
	if g := r["gypsum"].(map[string]any); g["kg"] != 161.9 {
		t.Fatalf("gypsum %v", g)
	}
	if _, err := calcFertilizer(fertIn{Crop: "rice", Area: 0}); err == nil {
		t.Fatal("zero area accepted")
	}
	r, _ = calcFertilizer(fertIn{N: f64(100), P: f64(50), K: f64(0), Area: 1, Unit: "hectares", PFrom: "ssp"})
	p := r["products"].([]map[string]any)
	if r["source"].(map[string]any)["title"] != "Your soil-test values" || len(p) != 2 || p[1]["product"] != "Single super phosphate (16% P₂O₅)" || p[1]["kg"] != 312.5 || p[0]["kg"] != 217.4 {
		t.Fatalf("soil-test values with SSP: %v", r)
	}
}

func TestIrrigationPlans(t *testing.T) {
	r, err := planIrrigation(irrIn{Crop: "paddy", Area: 1})
	if err != nil {
		t.Fatal(err)
	}
	w := r["season_water"].(map[string]any)
	if w["litres"] != 5058575.0 || w["average_litres_per_day"] != 45987.0 || r["critical_stages"] == nil {
		t.Fatalf("rice water %v", w)
	}
	r, _ = planIrrigation(irrIn{Crop: "banana", Area: 1})
	d := r["drip_vs_surface"].(map[string]any)
	if d["drip_litres"] != 3925454.0 || d["surface_litres"] != 7122474.0 {
		t.Fatalf("banana drip %v", d)
	}
	r, _ = planIrrigation(irrIn{Crop: "sugarcane", Area: 1, Soil: "sandy", Sowing: "2027-01-01"})
	dates := r["dates"].(map[string]any)
	days := dates["days_after_sowing"].([]int)
	if days[0] != 36 || days[1] != 44 || dates["dates"].([]string)[0] != "2027-02-06" {
		t.Fatalf("sugarcane dates %v", dates)
	}
	for i := 1; i < len(days); i++ {
		gap := days[i] - days[i-1]
		if (days[i-1] < 271 && gap != 8) || (days[i-1] >= 271 && gap != 10) || days[i] > 360 {
			t.Fatalf("sugarcane interval wrong at %d → %d", days[i-1], days[i])
		}
	}
	r, _ = planIrrigation(irrIn{Crop: "cotton", Area: 1, Soil: "black clay", Sowing: "2027-08-01"})
	if got := r["dates"].(map[string]any)["days_after_sowing"].([]int); len(got) != 10 || got[len(got)-1] != 130 {
		t.Fatalf("cotton heavy soil %v", got)
	}
	r, _ = planIrrigation(irrIn{Crop: "cotton", Area: 1, Sowing: "2027-08-01"})
	if r["dates"] != nil || r["dates_note"] == nil {
		t.Fatalf("cotton without soil type must ask for it: %v", r)
	}
	r, _ = planIrrigation(irrIn{Crop: "ragi", Area: 1})
	if r["status"] != "insufficient_evidence" || r["season_water"] == nil {
		t.Fatalf("ragi: no schedule but a water figure: %v", r)
	}
}

func TestCropCycleThanjavur(t *testing.T) {
	today := time.Date(2026, 10, 26, 0, 0, 0, 0, time.UTC)
	r, err := planCycle(cycleIn{Area: 2, District: "Thanjavur"}, today)
	if err != nil {
		t.Fatal(err)
	}
	var ids []string
	for _, o := range r["options"].([]map[string]any) {
		ids = append(ids, o["crop"].(string))
	}
	if strings.Join(ids, ",") != "rice,groundnut,sorghum,sugarcane" {
		t.Fatalf("options for the Cauvery Delta zone: %v", ids)
	}
	r, _ = planCycle(cycleIn{Area: 2, District: "Tanjore", Water: "irrigated", Crops: []cycleCrop{
		{Crop: "paddy", Variety: "ADT 43", Month: 6}, {Crop: "groundnut", Month: 12}}}, today)
	plan := r["plan"].([]map[string]any)
	if plan[0]["sowing"] != "2027-06-01" || plan[0]["harvest_to"] != "2027-09-19" || plan[0]["season"] != "Kuruvai" {
		t.Fatalf("rice %v", plan[0])
	}
	if plan[0]["expected_yield"].(map[string]any)["total_kg_for_area"] != 4775.0 {
		t.Fatalf("yield %v", plan[0]["expected_yield"])
	}
	if plan[1]["sowing"] != "2027-12-01" || plan[1]["season"] != "Margazhipattam" || plan[1]["seed"].(map[string]any)["kg"] != 101.2 {
		t.Fatalf("groundnut %v", plan[1])
	}
	if checks := r["sequence_checks"].([]string); len(checks) != 1 || !strings.HasPrefix(checks[0], "73 days between") {
		t.Fatalf("checks %v", checks)
	}
	if z := r["zones"].([]map[string]any); len(z) != 1 || z[0]["zone"] != "Cauvery Delta zone" {
		t.Fatalf("zone %v", z)
	}
	// Overlap on the same land is reported.
	r, _ = planCycle(cycleIn{Area: 1, Crops: []cycleCrop{{Crop: "sugarcane", Month: 1}, {Crop: "rice", Month: 6}}}, today)
	if c := r["sequence_checks"].([]string); !strings.Contains(c[0], "overlaps") {
		t.Fatalf("overlap not reported: %v", c)
	}
	// Unknown crop, unknown variety, month outside the windows.
	r, _ = planCycle(cycleIn{Area: 1, Crops: []cycleCrop{{Crop: "dragon fruit", Month: 3}, {Crop: "rice", Variety: "XYZ 9", Month: 3}}}, today)
	plan = r["plan"].([]map[string]any)
	if plan[0]["status"] != "insufficient_evidence" || plan[1]["variety_note"] == nil || plan[1]["season_warning"] == nil {
		t.Fatalf("checks %v", plan)
	}
	// Both rankings of a split district.
	if z := agZoneFor("Orathanadu, Thanjavur"); len(z) != 1 || z[0].ID != "cauvery-delta" {
		t.Fatalf("district inside a place name: %v", z)
	}
	if z := agZoneFor("Cuddalore"); len(z) != 2 {
		t.Fatalf("Cuddalore is in two zones: %v", z)
	}
}

func TestAgronomyEveryValueHasASource(t *testing.T) {
	var raw map[string]any
	if err := json.Unmarshal(agronomyJSON, &raw); err != nil {
		t.Fatal(err)
	}
	for _, f := range agro.Fertilizer {
		if !strings.HasPrefix(f.Source.URL, "https://") || f.Label["en"] == "" || f.Label["ta"] == "" {
			t.Errorf("fertilizer %s", f.ID)
		}
		for _, s := range f.Splits {
			sum := 0.0
			_ = sum
			for _, v := range []*float64{s.N, s.P, s.K} {
				if v != nil && (*v < 0 || *v > 1) {
					t.Errorf("%s split %s out of range", f.ID, s.When)
				}
			}
		}
	}
	for _, f := range agro.Fertilizer { // N, P and K splits each add up to 100% when given
		for i, pick := range []func(agSplit) *float64{func(s agSplit) *float64 { return s.N }, func(s agSplit) *float64 { return s.P }, func(s agSplit) *float64 { return s.K }} {
			sum, any := 0.0, false
			for _, s := range f.Splits {
				if v := pick(s); v != nil {
					sum += *v
					any = true
				}
			}
			if any && (sum < 0.999 || sum > 1.001) && !(f.ID == "maize-irrigated" && i == 0) {
				t.Errorf("%s nutrient %d splits add to %.3f", f.ID, i, sum)
			}
		}
	}
	for _, ir := range agro.Irrigation {
		if !strings.HasPrefix(ir.Source.URL, "https://") || len(ir.Stages) == 0 {
			t.Errorf("irrigation %s", ir.Crop)
		}
	}
	for _, c := range agro.Crops {
		if c.DurationSource == nil && len(c.Varieties) == 0 {
			t.Errorf("crop %s has no duration source", c.ID)
		}
	}
}
