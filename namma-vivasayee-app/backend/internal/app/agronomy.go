package app

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"math"
	"sort"
	"strconv"
	"strings"
	"time"
)

// Farm calculators for Uzhavar Mitra: fertilizer for an area, irrigation schedule and water volume, and an
// acre-based crop calendar. All numbers come from data/agronomy.json, where every dose, schedule, duration and
// season carries its source (TNAU Agritech pages, the Tamil Nadu Crop Production Guide extracts). The model only
// explains the results; it never does this arithmetic itself. A value a source does not state is null and is
// reported as "not stated" — never filled in.
//
// The same calculations run in the app's preview (frontend/src/assistant/agronomy.js) and in the Ollama version
// (uzhavar_rag.py); tests check that all three give the same numbers.

//go:embed data/agronomy.json
var agronomyJSON []byte

type agSource struct {
	Title string `json:"title"`
	URL   string `json:"url"`
}

type agSplit struct {
	When string   `json:"when"`
	N    *float64 `json:"n"`
	P    *float64 `json:"p"`
	K    *float64 `json:"k"`
}

type agFert struct {
	ID           string            `json:"id"`
	Crop         string            `json:"crop"`
	Label        map[string]string `json:"label"`
	N            float64           `json:"n"`
	P            float64           `json:"p"`
	K            float64           `json:"k"`
	Source       agSource          `json:"source"`
	Verification string            `json:"verification"`
	Splits       []agSplit         `json:"splits"`
	Note         string            `json:"note"`
	Extra        *struct {
		GypsumKgHa float64 `json:"gypsum_kg_ha"`
		GypsumWhen string  `json:"gypsum_when"`
	} `json:"extra"`
}

type agStage struct {
	Stage  string `json:"stage"`
	Days   string `json:"days"`
	Advice string `json:"advice"`
}

type agIrr struct {
	Crop         string            `json:"crop"`
	Label        map[string]string `json:"label"`
	DurationDays *int              `json:"duration_days"`
	WaterMM      *float64          `json:"water_mm"`
	WaterSource  *agSource         `json:"water_source"`
	Method       string            `json:"method"`
	Source       agSource          `json:"source"`
	Verification string            `json:"verification"`
	Stages       []agStage         `json:"stages"`
	Critical     *string           `json:"critical"`
	Drip         string            `json:"drip"`
	Also         *struct {
		Text   string   `json:"text"`
		Source agSource `json:"source"`
	} `json:"also"`
}

type agVariety struct {
	Name      string   `json:"name"`
	Days      [2]int   `json:"days"`
	Yield     float64  `json:"yield"`
	YieldNote string   `json:"yield_note"`
	Note      string   `json:"note"`
	Source    agSource `json:"source"`
}

type agSeason struct {
	Name   string `json:"name"`
	Months []int  `json:"months"`
	Zone   string `json:"zone"`
}

type agCrop struct {
	ID                  string            `json:"id"`
	Name                map[string]string `json:"name"`
	DurationDays        [2]int            `json:"duration_days"`
	DurationNote        string            `json:"duration_note"`
	DurationSource      *agSource         `json:"duration_source"`
	Seasons             []agSeason        `json:"seasons"`
	SeasonsSource       *agSource         `json:"seasons_source"`
	SeasonsVerification string            `json:"seasons_verification"`
	Varieties           []agVariety       `json:"varieties"`
	SeedRate            map[string]any    `json:"seed_rate"`
	Fert                []string          `json:"fert"`
}

type agZone struct {
	ID        string   `json:"id"`
	Name      string   `json:"name"`
	Districts []string `json:"districts"`
	Crops     []string `json:"crops"`
	Rain      string   `json:"rain"`
}

type agronomyData struct {
	Checked   string `json:"checked"`
	Constants struct {
		HaPerAcre float64 `json:"ha_per_acre"`
		M2PerAcre float64 `json:"m2_per_acre"`
		Products  []struct {
			ID    string  `json:"id"`
			Name  string  `json:"name"`
			N     float64 `json:"n"`
			P     float64 `json:"p"`
			K     float64 `json:"k"`
			BagKg float64 `json:"bag_kg"`
		} `json:"products"`
		ProductsNote string `json:"products_note"`
	} `json:"constants"`
	Fertilizer       []agFert `json:"fertilizer"`
	Irrigation       []agIrr  `json:"irrigation"`
	WaterRequirement struct {
		Rows []struct {
			Crop         string  `json:"crop"`
			DurationDays int     `json:"duration_days"`
			WaterMM      float64 `json:"water_mm"`
		} `json:"rows"`
		Source agSource `json:"source"`
		Note   string   `json:"note"`
	} `json:"water_requirement"`
	DripVsSurface struct {
		Rows []struct {
			Crop             string   `json:"crop"`
			DripCM           float64  `json:"drip_cm"`
			SurfaceCM        *float64 `json:"surface_cm"`
			SurfaceName      string   `json:"surface_name"`
			SavingPct        float64  `json:"saving_pct"`
			YieldIncreasePct float64  `json:"yield_increase_pct"`
		} `json:"rows"`
		Source       agSource `json:"source"`
		Verification string   `json:"verification"`
	} `json:"drip_vs_surface"`
	Crops []agCrop `json:"crops"`
	Zones struct {
		Rows    []agZone          `json:"rows"`
		Source  agSource          `json:"source"`
		Aliases map[string]string `json:"aliases"`
		Note    string            `json:"note"`
	} `json:"zones"`
}

var agro = func() *agronomyData {
	var d agronomyData
	if err := json.Unmarshal(agronomyJSON, &d); err != nil {
		panic("data/agronomy.json: " + err.Error())
	}
	return &d
}()

// ---------- helpers ----------

// r1 rounds to one decimal, the same way in Go, JavaScript and Python (half away from zero).
func r1(v float64) float64 { return math.Floor(v*10+0.5) / 10 }
func r0(v float64) float64 { return math.Floor(v + 0.5) }

// fmtNum prints 150 as "150" and 62.5 as "62.5" (same output in all three languages).
func fmtNum(v float64) string { return strconv.FormatFloat(v, 'f', -1, 64) }

// agArea converts an area to hectares; unit is "acre(s)" (default), "hectare(s)"/"ha" or "cent(s)".
func agArea(area float64, unit string) (ha, acres float64, err error) {
	if !(area > 0) || area > 100000 {
		return 0, 0, fmt.Errorf("give the land area (more than 0)")
	}
	u := strings.ToLower(strings.TrimSpace(unit))
	switch {
	case u == "" || strings.HasPrefix(u, "acre"):
		return area * agro.Constants.HaPerAcre, area, nil
	case u == "ha" || strings.HasPrefix(u, "hect"):
		return area, area / agro.Constants.HaPerAcre, nil
	case strings.HasPrefix(u, "cent"): // 100 cents = 1 acre
		return area / 100 * agro.Constants.HaPerAcre, area / 100, nil
	}
	return 0, 0, fmt.Errorf("unknown area unit %q — use acres, hectares or cents", unit)
}

var agCropAlias = map[string]string{"paddy": "rice", "nel": "rice", "நெல்": "rice", "cholam": "sorghum", "jowar": "sorghum", "சோளம்": "sorghum",
	"peanut": "groundnut", "nilakadalai": "groundnut", "நிலக்கடலை": "groundnut", "corn": "maize", "makka": "maize", "மக்காச்சோளம்": "maize",
	"கரும்பு": "sugarcane", "cane": "sugarcane", "பருத்தி": "cotton", "வாழை": "banana", "தக்காளி": "tomato", "kezhvaragu": "ragi", "finger millet": "ragi",
	"கேழ்வரகு": "ragi", "urad": "blackgram", "black gram": "blackgram", "உளுந்து": "blackgram", "gingelly": "sesame", "ellu": "sesame", "எள்": "sesame",
	"சூரியகாந்தி": "sunflower"}

var agCropAliasKeys = func() []string {
	keys := make([]string, 0, len(agCropAlias))
	for k := range agCropAlias {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool {
		if len(keys[i]) != len(keys[j]) {
			return len(keys[i]) > len(keys[j])
		}
		return keys[i] < keys[j]
	})
	return keys
}()

func agCropID(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	if a, has := agCropAlias[s]; has {
		return a
	}
	for _, k := range agCropAliasKeys { // longest first, so the result never depends on map order
		if strings.Contains(s, k) {
			return agCropAlias[k]
		}
	}
	for _, c := range agro.Crops {
		if strings.Contains(s, c.ID) {
			return c.ID
		}
	}
	for _, c := range []string{"banana", "tomato", "grapes"} {
		if strings.Contains(s, c) {
			return c
		}
	}
	return s
}

func agCropByID(id string) *agCrop {
	for i := range agro.Crops {
		if agro.Crops[i].ID == id {
			return &agro.Crops[i]
		}
	}
	return nil
}

func agFertByID(id string) *agFert {
	for i := range agro.Fertilizer {
		if agro.Fertilizer[i].ID == id {
			return &agro.Fertilizer[i]
		}
	}
	return nil
}

// ---------- 1. fertilizer ----------

type fertIn struct {
	DoseID string   `json:"dose_id"`
	Crop   string   `json:"crop"`
	Area   float64  `json:"area"`
	Unit   string   `json:"unit"`
	N      *float64 `json:"n"`
	P      *float64 `json:"p"`
	K      *float64 `json:"k"`
	PFrom  string   `json:"p_source"` // "dap" (default) or "ssp"
}

// calcFertilizer turns a per-hectare N : P₂O₅ : K₂O dose into nutrients and fertilizer bags for the area.
func calcFertilizer(in fertIn) (map[string]any, error) {
	ha, acres, err := agArea(in.Area, in.Unit)
	if err != nil {
		return nil, err
	}
	var dose *agFert
	custom := in.N != nil || in.P != nil || in.K != nil
	if !custom {
		if in.DoseID != "" {
			if dose = agFertByID(in.DoseID); dose == nil {
				return nil, fmt.Errorf("unknown dose_id %q", in.DoseID)
			}
		} else {
			crop := agCropID(in.Crop)
			var options []map[string]any
			for _, f := range agro.Fertilizer {
				if f.Crop == crop {
					options = append(options, map[string]any{"dose_id": f.ID, "label": f.Label["en"], "n": f.N, "p": f.P, "k": f.K})
				}
			}
			switch len(options) {
			case 0:
				return map[string]any{"status": "insufficient_evidence", "crop": in.Crop,
					"message":          "No verified fertilizer dose for this crop in the knowledge base. Use the soil-test card values (give n, p, k in kg per hectare) or ask the Agricultural Officer / KVK.",
					"crops_with_doses": agFertCrops()}, nil
			case 1:
				dose = agFertByID(options[0]["dose_id"].(string))
			default:
				return map[string]any{"status": "choose", "crop": crop,
					"message": "Several verified doses exist for this crop. Ask the farmer which one fits, then call again with dose_id.", "options": options}, nil
			}
		}
	}
	var n, p, k float64
	src := map[string]any{"title": "Your soil-test values", "url": "", "verification": "Values given by the farmer."}
	label, note := "Your own dose (soil test)", "Doses you entered, per hectare."
	var splits []agSplit
	if custom {
		for _, v := range []*float64{in.N, in.P, in.K} {
			if v != nil && (*v < 0 || *v > 1000) {
				return nil, fmt.Errorf("n, p and k must be between 0 and 1000 kg per hectare")
			}
		}
		if in.N != nil {
			n = *in.N
		}
		if in.P != nil {
			p = *in.P
		}
		if in.K != nil {
			k = *in.K
		}
	} else {
		n, p, k = dose.N, dose.P, dose.K
		src = map[string]any{"title": dose.Source.Title, "url": dose.Source.URL, "verification": dose.Verification}
		label, note, splits = dose.Label["en"], dose.Note, dose.Splits
	}
	N, P, K := n*ha, p*ha, k*ha
	var prod = map[string]struct {
		name        string
		n, p, k, bg float64
	}{}
	for _, pr := range agro.Constants.Products {
		prod[pr.ID] = struct {
			name        string
			n, p, k, bg float64
		}{pr.Name, pr.N, pr.P, pr.K, pr.BagKg}
	}
	pID := "dap"
	if strings.EqualFold(in.PFrom, "ssp") {
		pID = "ssp"
	}
	pKg := 0.0
	nFromP := 0.0
	if P > 0 {
		pKg = P / prod[pID].p
		nFromP = pKg * prod[pID].n
	}
	urea := math.Max(0, N-nFromP) / prod["urea"].n
	mop := K / prod["mop"].k
	row := func(id string, kg float64, supplies string) map[string]any {
		bag := prod[id].bg
		return map[string]any{"product": prod[id].name, "kg": r1(kg), "bags": r1(kg / bag), "bags_to_buy": math.Ceil(r1(kg/bag) - 1e-9), "bag_kg": bag, "supplies": supplies}
	}
	products := []map[string]any{}
	if urea > 0 {
		products = append(products, row("urea", urea, fmt.Sprintf("%s kg N", fmtNum(r1(urea*prod["urea"].n)))))
	}
	if pKg > 0 {
		sup := fmt.Sprintf("%s kg P₂O₅", fmtNum(r1(P)))
		if nFromP > 0 {
			sup += fmt.Sprintf(" + %s kg N", fmtNum(r1(nFromP)))
		}
		products = append(products, row(pID, pKg, sup))
	}
	if mop > 0 {
		products = append(products, row("mop", mop, fmt.Sprintf("%s kg K₂O", fmtNum(r1(K)))))
	}
	warn := []string{}
	if nFromP > N+1e-9 {
		warn = append(warn, fmt.Sprintf("The DAP for this P dose already gives %s kg N, more than the %s kg N needed — no urea is needed; consider SSP for phosphorus instead.", fmtNum(r1(nFromP)), fmtNum(r1(N))))
	}
	outSplits := []map[string]any{}
	for _, s := range splits {
		m := map[string]any{"when": s.When}
		if s.N != nil {
			m["n_kg"] = r1(*s.N * N)
		}
		if s.P != nil {
			m["p2o5_kg"] = r1(*s.P * P)
		}
		if s.K != nil {
			m["k2o_kg"] = r1(*s.K * K)
		}
		outSplits = append(outSplits, m)
	}
	res := map[string]any{
		"status": "ok", "dose_label": label, "dose_per_ha": map[string]float64{"n": n, "p2o5": p, "k2o": k},
		"area":         map[string]float64{"acres": r1(acres*100) / 100, "hectares": math.Floor(ha*1000+0.5) / 1000},
		"nutrients_kg": map[string]float64{"n": r1(N), "p2o5": r1(P), "k2o": r1(K)},
		"products":     products, "splits": outSplits, "note": note, "warnings": warn, "source": src,
		"products_note": agro.Constants.ProductsNote,
		"safety":        "Blanket doses are for when no soil test is available; a soil-test (Soil Health Card) recommendation is better. Follow the bag label and wear gloves.",
	}
	if !custom && dose.Extra != nil && dose.Extra.GypsumKgHa > 0 {
		res["gypsum"] = map[string]any{"kg": r1(dose.Extra.GypsumKgHa * ha), "when": dose.Extra.GypsumWhen}
	}
	if !custom {
		res["dose_id"] = dose.ID
	}
	return res, nil
}

func agFertCrops() []string {
	seen := map[string]bool{}
	var out []string
	for _, f := range agro.Fertilizer {
		if !seen[f.Crop] {
			seen[f.Crop] = true
			out = append(out, f.Crop)
		}
	}
	return out
}

// ---------- 2. irrigation ----------

type irrIn struct {
	Crop   string  `json:"crop"`
	Area   float64 `json:"area"`
	Unit   string  `json:"unit"`
	Soil   string  `json:"soil"`        // sandy / light, clay / heavy, loamy
	Sowing string  `json:"sowing_date"` // YYYY-MM-DD, optional
}

func litresFor(mm, acres float64) float64 { return mm * acres * agro.Constants.M2PerAcre }

// planIrrigation gives the verified schedule for a crop, the season's water for the area, the drip-versus-surface
// comparison where a trial exists, and — when a sowing date is given and the source states days — irrigation dates.
func planIrrigation(in irrIn) (map[string]any, error) {
	_, acres, err := agArea(in.Area, in.Unit)
	if err != nil {
		return nil, err
	}
	crop := agCropID(in.Crop)
	var ir *agIrr
	for i := range agro.Irrigation {
		if agro.Irrigation[i].Crop == crop {
			ir = &agro.Irrigation[i]
		}
	}
	if ir == nil {
		var have []string
		for _, x := range agro.Irrigation {
			have = append(have, x.Crop)
		}
		res := map[string]any{"status": "insufficient_evidence", "crop": in.Crop,
			"message": "No verified irrigation schedule for this crop in the knowledge base. Ask the Agricultural Officer / KVK.", "crops_with_schedules": have}
		for _, w := range agro.WaterRequirement.Rows {
			if w.Crop == crop {
				res["season_water"] = waterBlock(w.WaterMM, w.DurationDays, acres, agro.WaterRequirement.Source, agro.WaterRequirement.Note)
			}
		}
		return res, nil
	}
	soil := strings.ToLower(in.Soil)
	heavy := strings.Contains(soil, "clay") || strings.Contains(soil, "heavy") || strings.Contains(soil, "black") || strings.Contains(soil, "களி")
	light := strings.Contains(soil, "sand") || strings.Contains(soil, "light") || strings.Contains(soil, "red") || strings.Contains(soil, "மணல்")
	res := map[string]any{
		"status": "ok", "crop": crop, "label": ir.Label["en"], "method": ir.Method, "stages": ir.Stages,
		"area":   map[string]float64{"acres": r1(acres*100) / 100},
		"source": map[string]any{"title": ir.Source.Title, "url": ir.Source.URL, "verification": ir.Verification},
		"note":   "The source schedules are guidelines — skip or delay an irrigation after good rain, and adjust to the soil and weather.",
	}
	if ir.Critical != nil {
		res["critical_stages"] = *ir.Critical
	}
	if ir.Drip != "" {
		res["drip"] = ir.Drip
	}
	if ir.Also != nil {
		res["also"] = map[string]any{"text": ir.Also.Text, "source": ir.Also.Source}
	}
	if ir.WaterMM != nil && ir.DurationDays != nil {
		res["season_water"] = waterBlock(*ir.WaterMM, *ir.DurationDays, acres, *ir.WaterSource, agro.WaterRequirement.Note)
	}
	for _, d := range agro.DripVsSurface.Rows {
		if d.Crop == crop {
			m := map[string]any{"drip_cm": d.DripCM, "drip_litres": r0(litresFor(d.DripCM*10, acres)), "water_saving_pct": d.SavingPct, "yield_increase_pct": d.YieldIncreasePct,
				"source": agro.DripVsSurface.Source, "verification": agro.DripVsSurface.Verification}
			if d.SurfaceCM != nil {
				m["surface_method"], m["surface_cm"], m["surface_litres"] = d.SurfaceName, *d.SurfaceCM, r0(litresFor(*d.SurfaceCM*10, acres))
			}
			res["drip_vs_surface"] = m
		}
	}
	// Dates, only where the source gives days.
	if in.Sowing != "" {
		start, err := time.Parse("2006-01-02", in.Sowing)
		if err != nil {
			return nil, fmt.Errorf("sowing_date must be YYYY-MM-DD")
		}
		var days []int
		basis := ""
		switch crop {
		case "cotton":
			if !light && !heavy {
				res["dates_note"] = "Cotton dates depend on the soil — say light (sandy/red) or heavy (clay/black) soil."
				break
			}
			if heavy {
				days, basis = []int{0, 5, 20, 40, 55, 70, 85, 100, 115, 130}, "Cotton schedule for heavy soil (varieties other than Suvin and TCHB 213; the source says day 20 or 21); stop after day 150."
			} else {
				days, basis = []int{0, 5, 20, 35, 48, 60, 72, 84, 108, 120, 130, 144}, "Cotton schedule for light soil (varieties other than Suvin and TCHB 213; the source says day 20 or 21 and 35 or 36); stop after day 150."
			}
		case "sugarcane":
			if !light && !heavy {
				res["dates_note"] = "Sugarcane intervals depend on the soil — say sandy or clay soil."
				break
			}
			iv := []int{10, 10, 14}
			if light {
				iv = []int{8, 8, 10}
			}
			basis = fmt.Sprintf("Sugarcane after germination: every %d days in tillering (day 36–100), every %d days in grand growth (101–270), every %d days in maturity (271 to harvest, about day 360). Germination phase (0–35): shallow 2–3 cm at short intervals — no fixed interval stated.", iv[0], iv[1], iv[2])
			for d := 36; d <= 360; {
				days = append(days, d)
				switch {
				case d < 101:
					d += iv[0]
				case d < 271:
					d += iv[1]
				default:
					d += iv[2]
				}
			}
		case "maize":
			basis = "Maize: every 10 days (TNAU)."
			for d := 0; d <= 100; d += 10 {
				days = append(days, d)
			}
		default:
			res["dates_note"] = "The source gives stages, not fixed days, for this crop — follow the stage advice and the soil moisture."
		}
		if len(days) > 0 {
			var dates []string
			for _, d := range days {
				dates = append(dates, start.AddDate(0, 0, d).Format("2006-01-02"))
			}
			res["dates"] = map[string]any{"sowing": in.Sowing, "days_after_sowing": days, "dates": dates, "basis": basis}
		}
	}
	return res, nil
}

func waterBlock(mm float64, days int, acres float64, src agSource, note string) map[string]any {
	l := litresFor(mm, acres)
	return map[string]any{"total_mm": mm, "duration_days": days, "litres": r0(l), "cubic_metres": r1(l / 1000), "average_litres_per_day": r0(l / float64(days)),
		"source": src, "note": note + " Field figures vary with soil, weather and rain."}
}

// ---------- 3. crop calendar ----------

type cycleCrop struct {
	Crop    string  `json:"crop"`
	Variety string  `json:"variety"`
	Month   int     `json:"sow_month"` // 1–12
	Sowing  string  `json:"sowing_date"`
	Acres   float64 `json:"acres"`
}

type cycleIn struct {
	Area     float64     `json:"area"`
	Unit     string      `json:"unit"`
	District string      `json:"district"`
	Water    string      `json:"water"` // irrigated / rainfed
	Crops    []cycleCrop `json:"crops"`
}

func agZoneFor(district string) (zones []agZone) {
	d := strings.ToLower(strings.TrimSpace(district))
	if d == "" {
		return nil
	}
	if a, has := agro.Zones.Aliases[d]; has {
		d = strings.ToLower(a)
	}
	for _, z := range agro.Zones.Rows {
		for _, x := range z.Districts {
			name := strings.ToLower(strings.TrimSpace(strings.TrimSuffix(x, " (part)")))
			if name == d || strings.HasPrefix(d, name) || strings.HasPrefix(name, d) && len(d) >= 4 || len(name) >= 5 && strings.Contains(d, name) {
				zones = append(zones, z)
				break
			}
		}
	}
	return zones
}

// nextMonthStart is the first day of the given month, this year or next (never in the past).
func nextMonthStart(month int, today time.Time) time.Time {
	t := time.Date(today.Year(), time.Month(month), 1, 0, 0, 0, 0, time.UTC)
	if t.Before(time.Date(today.Year(), today.Month(), 1, 0, 0, 0, 0, time.UTC)) {
		t = t.AddDate(1, 0, 0)
	}
	return t
}

// planCycle builds an acre-based crop calendar. Without crops it returns the zone's crops with their verified
// durations and sowing windows, so the assistant can suggest ideas only from those.
func planCycle(in cycleIn, today time.Time) (map[string]any, error) {
	ha, acres, err := agArea(in.Area, in.Unit)
	if err != nil {
		return nil, err
	}
	irrigated := !strings.Contains(strings.ToLower(in.Water), "rain")
	res := map[string]any{"status": "ok", "area": map[string]float64{"acres": r1(acres*100) / 100, "hectares": math.Floor(ha*1000+0.5) / 1000},
		"water": map[bool]string{true: "irrigated", false: "rainfed"}[irrigated]}
	zones := agZoneFor(in.District)
	zl := []map[string]any{}
	for _, z := range zones {
		zl = append(zl, map[string]any{"zone": z.Name + " zone", "crops_grown": z.Crops, "rainfall": z.Rain})
	}
	if in.District != "" {
		res["district"] = in.District
		res["zones"] = zl
		if len(zones) == 0 {
			res["zone_note"] = "This district is not in the TNAU agro-climatic zone list in the knowledge base (the High Rainfall zone's districts are not listed on the page)."
		}
		res["zone_source"] = agro.Zones.Source
	}
	cropInfo := func(c *agCrop) map[string]any {
		m := map[string]any{"crop": c.ID, "name": c.Name["en"], "duration_days": c.DurationDays}
		if c.DurationNote != "" {
			m["duration_note"] = c.DurationNote
		}
		if len(c.Seasons) > 0 {
			var ss []map[string]any
			for _, s := range c.Seasons {
				x := map[string]any{"season": s.Name, "sowing_months": s.Months}
				if s.Zone != "" {
					x["zone"] = s.Zone
				}
				ss = append(ss, x)
			}
			m["sowing_windows"] = ss
			m["sowing_windows_source"] = c.SeasonsSource
			m["sowing_windows_check"] = c.SeasonsVerification
		} else {
			m["sowing_windows"] = "not stated in the knowledge base — ask the Agricultural Officer for your zone"
		}
		return m
	}
	if len(in.Crops) == 0 {
		opts := []map[string]any{}
		grown := map[string]bool{}
		for _, z := range zones {
			for _, c := range z.Crops {
				grown[agCropID(c)] = true
			}
		}
		for i := range agro.Crops {
			c := &agro.Crops[i]
			if len(zones) > 0 && !grown[c.ID] {
				continue
			}
			opts = append(opts, cropInfo(c))
		}
		res["options"] = opts
		res["message"] = "No crops were chosen. Suggest a sequence only from these options (crops grown in the zone with verified durations), then call again with crops and sowing months to get the calendar and inputs."
		return res, nil
	}
	plan := []map[string]any{}
	type span struct {
		name     string
		from, to time.Time
	}
	var spans []span
	var prevSow time.Time
	for _, cc := range in.Crops {
		id := agCropID(cc.Crop)
		c := agCropByID(id)
		if c == nil {
			plan = append(plan, map[string]any{"crop": cc.Crop, "status": "insufficient_evidence", "message": "No verified duration for this crop in the knowledge base."})
			continue
		}
		part := acres
		if cc.Acres > 0 {
			part = cc.Acres
		}
		partHa := part * agro.Constants.HaPerAcre
		days := c.DurationDays
		var variety *agVariety
		if cc.Variety != "" {
			want := strings.ToLower(strings.ReplaceAll(cc.Variety, " ", ""))
			for i := range c.Varieties {
				if strings.ToLower(strings.ReplaceAll(c.Varieties[i].Name, " ", "")) == want || strings.HasPrefix(strings.ToLower(strings.ReplaceAll(c.Varieties[i].Name, " ", "")), want) {
					variety = &c.Varieties[i]
					days = variety.Days
					break
				}
			}
		}
		var sow time.Time
		switch {
		case cc.Sowing != "":
			if sow, err = time.Parse("2006-01-02", cc.Sowing); err != nil {
				return nil, fmt.Errorf("sowing_date must be YYYY-MM-DD")
			}
		case cc.Month >= 1 && cc.Month <= 12:
			// Crops are listed in order: each month is counted from the previous crop's sowing (or today).
			from := today
			if prevSow.After(from) {
				from = prevSow
			}
			sow = nextMonthStart(cc.Month, from)
		default:
			return nil, fmt.Errorf("give a sowing month (1–12) or date for %s", cc.Crop)
		}
		prevSow = sow
		from, to := sow.AddDate(0, 0, days[0]), sow.AddDate(0, 0, days[1])
		item := map[string]any{"crop": c.ID, "name": c.Name["en"], "acres": r1(part*100) / 100, "sowing": sow.Format("2006-01-02"),
			"duration_days": days, "harvest_from": from.Format("2006-01-02"), "harvest_to": to.Format("2006-01-02")}
		if c.DurationNote != "" && variety == nil {
			item["duration_note"] = c.DurationNote
		}
		if c.DurationSource != nil && variety == nil {
			item["duration_source"] = c.DurationSource
		}
		if cc.Variety != "" && variety == nil {
			item["variety_note"] = fmt.Sprintf("Variety %q is not in the knowledge base; the crop's general duration is used.", cc.Variety)
		}
		if variety != nil {
			item["variety"] = variety.Name
			item["duration_source"] = variety.Source
			if variety.Yield > 0 {
				y := map[string]any{"kg_per_ha": variety.Yield, "total_kg_for_area": r0(variety.Yield * partHa), "basis": "Guide-reported average yield — not a guarantee", "source": variety.Source}
				if variety.YieldNote != "" {
					y["note"] = variety.YieldNote
				}
				if variety.Note != "" {
					y["caution"] = variety.Note
				}
				item["expected_yield"] = y
			}
		}
		// Sowing window check (only where windows are known).
		if len(c.Seasons) > 0 {
			inWindow := false
			var names []string
			for _, s := range c.Seasons {
				for _, m := range s.Months {
					if m == int(sow.Month()) {
						inWindow = true
						names = append(names, s.Name)
					}
				}
			}
			if inWindow {
				item["season"] = strings.Join(names, " / ")
			} else {
				item["season_warning"] = "This sowing month is outside the sowing windows listed in the knowledge base for this crop — check with the Agricultural Officer."
			}
			item["sowing_windows_source"] = c.SeasonsSource
		}
		// Inputs for this part of the land.
		if c.SeedRate != nil {
			key := "irrigated"
			if !irrigated {
				key = "rainfed"
			}
			if v, ok := c.SeedRate[key].(float64); ok {
				item["seed"] = map[string]any{"kg": r1(v * partHa), "rate": fmt.Sprintf("%s %s", fmtNum(v), c.SeedRate["unit"]), "note": c.SeedRate["note"], "source": c.SeedRate["source"]}
			}
		} else {
			item["seed"] = "Seed rate not stated in the knowledge base."
		}
		if len(c.Fert) > 0 {
			doseID := c.Fert[0]
			for _, id := range c.Fert {
				if !irrigated && strings.Contains(id, "rainfed") {
					doseID = id
				}
			}
			if f, err := calcFertilizer(fertIn{DoseID: doseID, Area: part, Unit: "acres"}); err == nil {
				item["fertilizer"] = map[string]any{"dose_id": doseID, "dose_label": f["dose_label"], "nutrients_kg": f["nutrients_kg"], "products": f["products"], "source": f["source"],
					"other_doses": c.Fert}
			}
		} else {
			item["fertilizer"] = "No verified fertilizer dose in the knowledge base for this crop."
		}
		for _, w := range agro.WaterRequirement.Rows {
			if w.Crop == c.ID && irrigated {
				item["season_water"] = waterBlock(w.WaterMM, w.DurationDays, part, agro.WaterRequirement.Source, agro.WaterRequirement.Note)
			}
		}
		plan = append(plan, item)
		spans = append(spans, span{c.Name["en"], sow, to})
	}
	// Overlaps between crops on the same land, in sowing order.
	sort.SliceStable(spans, func(i, j int) bool { return spans[i].from.Before(spans[j].from) })
	checks := []string{}
	for i := 1; i < len(spans); i++ {
		gap := int(spans[i].from.Sub(spans[i-1].to).Hours() / 24)
		if gap < 0 {
			checks = append(checks, fmt.Sprintf("%s is sown %d days before %s can be harvested (latest harvest) — on the same land this overlaps, unless they are on different parts of the land.", spans[i].name, -gap, spans[i-1].name))
		} else {
			checks = append(checks, fmt.Sprintf("%d days between the latest %s harvest and %s sowing.", gap, spans[i-1].name, spans[i].name))
		}
	}
	res["plan"] = plan
	res["sequence_checks"] = checks
	res["note"] = "Durations, windows, seed, fertilizer and water are from the cited sources; yields are guide averages, not promises. Confirm the crop choice and timing with the local Agricultural Officer or KVK."
	return res, nil
}

// ---------- knowledge-base passages from the agronomy data ----------

// agronomyPassages turns each fertilizer dose and irrigation schedule into a searchable passage, so questions
// answered from the calculators' data are also found by the knowledge base (same text in knowledge.js and
// uzhavar_rag.py).
func agronomyPassages() []*kbChunk {
	var out []*kbChunk
	nut := func(n, p, k *float64, base [3]float64) string {
		var parts []string
		for i, v := range []*float64{n, p, k} {
			if v != nil {
				parts = append(parts, fmt.Sprintf("%s %s kg", [3]string{"N", "P₂O₅", "K₂O"}[i], fmtNum(r1(*v*base[i]))))
			}
		}
		return strings.Join(parts, ", ")
	}
	for _, f := range agro.Fertilizer {
		text := fmt.Sprintf("Recommended dose per hectare: N %s kg, P₂O₅ %s kg, K₂O %s kg.", fmtNum(f.N), fmtNum(f.P), fmtNum(f.K))
		if len(f.Splits) > 0 {
			var sp []string
			for _, s := range f.Splits {
				sp = append(sp, s.When+": "+nut(s.N, s.P, s.K, [3]float64{f.N, f.P, f.K}))
			}
			text += " Timing (per hectare): " + strings.Join(sp, "; ") + "."
		}
		if f.Note != "" {
			text += " " + f.Note
		}
		out = append(out, &kbChunk{ID: "Agronomy:fert/" + f.ID, Title: "Fertilizer dose — " + f.Label["en"], Text: text,
			Source: f.Source.Title, URL: f.Source.URL, Verification: f.Verification})
	}
	for _, ir := range agro.Irrigation {
		text := "Method: " + ir.Method + "."
		for _, s := range ir.Stages {
			if s.Days != "" {
				text += fmt.Sprintf(" %s (%s): %s", s.Stage, s.Days, s.Advice)
			} else {
				text += fmt.Sprintf(" %s: %s", s.Stage, s.Advice)
			}
		}
		if ir.Critical != nil {
			text += " Critical stages: " + *ir.Critical
		}
		if ir.Drip != "" {
			text += " " + ir.Drip
		}
		if ir.WaterMM != nil && ir.DurationDays != nil {
			text += fmt.Sprintf(" Season water need about %s mm over %d days (surface irrigation).", fmtNum(*ir.WaterMM), *ir.DurationDays)
		}
		out = append(out, &kbChunk{ID: "Agronomy:irr/" + ir.Crop, Title: "Irrigation — " + ir.Label["en"], Text: text,
			Source: ir.Source.Title, URL: ir.Source.URL, Verification: ir.Verification})
	}
	return out
}
