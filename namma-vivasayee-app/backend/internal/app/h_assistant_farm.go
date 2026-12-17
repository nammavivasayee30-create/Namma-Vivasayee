package app

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"sort"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// Farm-planning tools for Uzhavar Mitra (calculators in agronomy.go) and subsidy help:
//   - calculate_fertilizer      → fertilizer card (nutrients, bags, split timing, source)
//   - plan_irrigation           → irrigation card (schedule, season water for the area, drip vs surface, dates)
//   - plan_crop_cycle           → crop-plan card (acre-based calendar with seed, fertilizer, water, yield)
//   - find_schemes              → the app's verified scheme list (benefit, eligibility, documents, how to apply)
//   - prepare_scheme_application → an application card filled from the chat and the member's profile.
//     Nothing is sent by the assistant: the member reviews the card and taps Submit, which calls
//     POST /api/schemes/{id}/apply like the Schemes page.

var farmTools = []map[string]any{
	{
		"name":        "calculate_fertilizer",
		"description": "Fertilizer for the farmer's land from a verified per-hectare N:P2O5:K2O dose (TNAU) or the farmer's own soil-test values: total nutrients, kg and bags of urea, DAP or SSP and potash, split timing and gypsum where the source gives them. If the crop has several verified doses the tool returns the options — ask the farmer which fits. Never calculate fertilizer amounts yourself.",
		"input_schema": map[string]any{"type": "object", "properties": map[string]any{
			"crop":     map[string]any{"type": "string", "description": "Crop in English, e.g. rice, sorghum, maize, sugarcane, groundnut, cotton"},
			"dose_id":  map[string]any{"type": "string", "description": "A dose_id from the options the tool returned"},
			"area":     map[string]any{"type": "number", "description": "Land area"},
			"unit":     map[string]any{"type": "string", "enum": []string{"acres", "hectares", "cents"}},
			"n":        map[string]any{"type": "number", "description": "Soil-test N in kg/ha (only when the farmer gives soil-test values)"},
			"p":        map[string]any{"type": "number", "description": "Soil-test P2O5 in kg/ha"},
			"k":        map[string]any{"type": "number", "description": "Soil-test K2O in kg/ha"},
			"p_source": map[string]any{"type": "string", "enum": []string{"dap", "ssp"}, "description": "Phosphorus fertilizer (default DAP)"},
		}, "required": []string{"area"}},
	},
	{
		"name":        "plan_irrigation",
		"description": "Verified irrigation schedule for a crop (TNAU): stages and intervals, critical stages, when to stop, the season's water for the farmer's area in litres, drip versus surface water use where a trial exists, and irrigation dates when a sowing date is given and the source states days. Never invent intervals or volumes.",
		"input_schema": map[string]any{"type": "object", "properties": map[string]any{
			"crop":        map[string]any{"type": "string"},
			"area":        map[string]any{"type": "number"},
			"unit":        map[string]any{"type": "string", "enum": []string{"acres", "hectares", "cents"}},
			"soil":        map[string]any{"type": "string", "description": "sandy/light/red, clay/heavy/black or loamy"},
			"sowing_date": map[string]any{"type": "string", "description": "YYYY-MM-DD"},
		}, "required": []string{"crop", "area"}},
	},
	{
		"name":        "plan_crop_cycle",
		"description": "Acre-based crop calendar. Without crops: returns the farmer's agro-climatic zone and the crops grown there with verified durations and sowing windows — suggest ideas only from these. With crops (in order, each with a sowing month or date, optional variety and acres): returns sowing and harvest dates, gaps or overlaps between crops, seed, fertilizer and water for each part of the land, and guide-average yields.",
		"input_schema": map[string]any{"type": "object", "properties": map[string]any{
			"area":     map[string]any{"type": "number"},
			"unit":     map[string]any{"type": "string", "enum": []string{"acres", "hectares", "cents"}},
			"district": map[string]any{"type": "string", "description": "Tamil Nadu district, e.g. Thanjavur"},
			"water":    map[string]any{"type": "string", "enum": []string{"irrigated", "rainfed"}},
			"crops": map[string]any{"type": "array", "items": map[string]any{"type": "object", "properties": map[string]any{
				"crop": map[string]any{"type": "string"}, "variety": map[string]any{"type": "string"},
				"sow_month": map[string]any{"type": "integer", "minimum": 1, "maximum": 12}, "sowing_date": map[string]any{"type": "string"},
				"acres": map[string]any{"type": "number", "description": "Part of the land for this crop (default: all)"},
			}, "required": []string{"crop"}}},
		}, "required": []string{"area"}},
	},
	{
		"name":         "find_schemes",
		"description":  "Search the app's verified list of central and Tamil Nadu farm schemes and subsidies (e.g. drip / micro irrigation, farm machinery, solar pumps, farm ponds, PM-KISAN, crop insurance). Returns benefit (subsidy %), eligibility, documents, how to apply, the official link and the date the list was checked.",
		"input_schema": map[string]any{"type": "object", "properties": map[string]any{"query": map[string]any{"type": "string", "description": "e.g. 'drip irrigation subsidy', 'tractor', 'solar pump'; empty lists all"}}},
	},
	{
		"name":        "prepare_scheme_application",
		"description": "Fill an application for a scheme in the Namma Vivasayee app from what the farmer said and their profile. It does NOT submit: it returns a card the farmer reviews and submits with a tap. Ask for missing fields (name, 10-digit phone, district are required; land in acres and crop are optional). Tell the farmer to check the card and tap Submit; never say it was submitted.",
		"input_schema": map[string]any{"type": "object", "properties": map[string]any{
			"scheme_id": map[string]any{"type": "string"}, "name": map[string]any{"type": "string"}, "phone": map[string]any{"type": "string"},
			"district": map[string]any{"type": "string"}, "land_acres": map[string]any{"type": "number"}, "crop": map[string]any{"type": "string"}, "note": map[string]any{"type": "string"},
		}, "required": []string{"scheme_id"}},
	},
}

func init() { assistantTools = append(assistantTools, farmTools...) }

// farmTool runs one of the tools above; ok=false when name is not one of them.
func (r *toolRun) farmTool(name string, input json.RawMessage) (out any, cd *card, err error, handled bool) {
	today := time.Now().In(istZone())
	switch name {
	case "calculate_fertilizer":
		var in fertIn
		if err := json.Unmarshal(input, &in); err != nil {
			return nil, nil, fmt.Errorf("invalid input"), true
		}
		res, err := calcFertilizer(in)
		if err != nil {
			return nil, nil, err, true
		}
		if res["status"] == "ok" {
			return res, &card{Type: "fertilizer", Data: res}, nil, true
		}
		return res, nil, nil, true
	case "plan_irrigation":
		var in irrIn
		if err := json.Unmarshal(input, &in); err != nil {
			return nil, nil, fmt.Errorf("invalid input"), true
		}
		res, err := planIrrigation(in)
		if err != nil {
			return nil, nil, err, true
		}
		if res["status"] == "ok" {
			return res, &card{Type: "irrigation", Data: res}, nil, true
		}
		return res, nil, nil, true
	case "plan_crop_cycle":
		var in cycleIn
		if err := json.Unmarshal(input, &in); err != nil {
			return nil, nil, fmt.Errorf("invalid input"), true
		}
		if in.District == "" && r.user != nil {
			in.District = firstNonEmpty(r.user.District, r.user.Location)
		}
		res, err := planCycle(in, today)
		if err != nil {
			return nil, nil, err, true
		}
		if _, has := res["plan"]; has {
			return res, &card{Type: "cropplan", Data: res}, nil, true
		}
		return res, nil, nil, true
	case "find_schemes":
		var in struct {
			Query string `json:"query"`
		}
		_ = json.Unmarshal(input, &in)
		res, err := r.s.findSchemes(r.ctx, in.Query, r.lang)
		return res, nil, err, true
	case "prepare_scheme_application":
		var in struct {
			SchemeID  string   `json:"scheme_id"`
			Name      string   `json:"name"`
			Phone     string   `json:"phone"`
			District  string   `json:"district"`
			LandAcres *float64 `json:"land_acres"`
			Crop      string   `json:"crop"`
			Note      string   `json:"note"`
		}
		if err := json.Unmarshal(input, &in); err != nil {
			return nil, nil, fmt.Errorf("invalid input"), true
		}
		res, err := r.s.prepareApplication(r.ctx, r.user, in.SchemeID, in.Name, in.Phone, in.District, in.LandAcres, in.Crop, in.Note)
		if err != nil {
			return nil, nil, err, true
		}
		return res, &card{Type: "application", Data: res}, nil, true
	}
	return nil, nil, nil, false
}

func istZone() *time.Location {
	if l, err := time.LoadLocation("Asia/Kolkata"); err == nil {
		return l
	}
	return time.FixedZone("IST", 5*3600+1800)
}

type schemeRow struct {
	ID, Level, Category, Link string
	En, Loc                   map[string]any
	Sources                   []string
	Checked                   *string
}

func (s *Server) loadSchemes(ctx context.Context, lang string) ([]schemeRow, error) {
	col := "en"
	if lang == "ta" || lang == "hi" || lang == "kn" || lang == "ml" {
		col = lang
	}
	rows, err := s.db.Query(ctx, `select id, level, category, link, en, coalesce(`+col+`, en), sources, to_char(checked_on, 'YYYY-MM-DD')
		from schemes where active order by sort, id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []schemeRow
	for rows.Next() {
		var x schemeRow
		var en, loc, src []byte
		if err := rows.Scan(&x.ID, &x.Level, &x.Category, &x.Link, &en, &loc, &src, &x.Checked); err != nil {
			return nil, err
		}
		_ = json.Unmarshal(en, &x.En)
		_ = json.Unmarshal(loc, &x.Loc)
		_ = json.Unmarshal(src, &x.Sources)
		out = append(out, x)
	}
	return out, rows.Err()
}

func strOf(m map[string]any, k string) string { v, _ := m[k].(string); return v }

func (s *Server) findSchemes(ctx context.Context, query, lang string) (map[string]any, error) {
	all, err := s.loadSchemes(ctx, lang)
	if err != nil {
		return nil, fmt.Errorf("could not load schemes")
	}
	ws := words(query + " " + kbExpand(query))
	type hit struct {
		n int
		x schemeRow
	}
	var hits []hit
	for _, x := range all {
		n := len(ws) // empty query lists everything
		if len(ws) > 0 {
			n = score(x.ID+" "+x.Category+" "+strOf(x.En, "title"), ws)*3 + score(strOf(x.En, "summary")+" "+strOf(x.En, "benefit")+" "+strOf(x.En, "eligibility"), ws)
		}
		if n > 0 || len(ws) == 0 {
			hits = append(hits, hit{n, x})
		}
	}
	sort.SliceStable(hits, func(i, j int) bool { return hits[i].n > hits[j].n })
	limit := 5
	if len(ws) == 0 {
		limit = 40
	}
	out := []map[string]any{}
	for i, h := range hits {
		if i >= limit {
			break
		}
		m := map[string]any{"scheme_id": h.x.ID, "level": h.x.Level, "title": strOf(h.x.Loc, "title"), "official_link": h.x.Link}
		if len(ws) > 0 {
			for _, k := range []string{"summary", "benefit", "eligibility", "documents", "how", "note"} {
				if v := strOf(h.x.Loc, k); v != "" {
					m[k] = v
				}
			}
			m["sources"] = h.x.Sources
		}
		if h.x.Checked != nil {
			m["checked_on"] = *h.x.Checked
		}
		out = append(out, m)
	}
	return map[string]any{"query": query, "schemes": out, "note": "From the app's scheme list, checked on the date shown. Amounts and rules change; the official link is final. The member can apply in the app (Uzhavar Sevai → Schemes) or through the assistant's application card."}, nil
}

// kbExpand adds the English words for Tamil / Hindi / Kannada / Malayalam farm words (knowledge synonyms).
func kbExpand(q string) string { return strings.Join(kbQueryTokens(q), " ") }

func (s *Server) prepareApplication(ctx context.Context, u *User, schemeID, name, phone, district string, land *float64, crop, note string) (map[string]any, error) {
	all, err := s.loadSchemes(ctx, "en")
	if err != nil {
		return nil, fmt.Errorf("could not load schemes")
	}
	var sc *schemeRow
	for i := range all {
		if all[i].ID == schemeID {
			sc = &all[i]
		}
	}
	if sc == nil {
		return nil, fmt.Errorf("unknown scheme_id %q — use find_schemes first", schemeID)
	}
	fromProfile := []string{}
	if u != nil {
		if strings.TrimSpace(name) == "" && u.Name != "" {
			name = u.Name
			fromProfile = append(fromProfile, "name")
		}
		if strings.TrimSpace(phone) == "" && u.Phone != "" {
			phone = u.Phone
			fromProfile = append(fromProfile, "phone")
		}
		if strings.TrimSpace(district) == "" {
			if d := firstNonEmpty(u.District, u.Location); d != "" {
				district = d
				fromProfile = append(fromProfile, "district")
			}
		}
	}
	phone = strings.TrimPrefix(strings.ReplaceAll(strings.ReplaceAll(strings.TrimSpace(phone), " ", ""), "-", ""), "+91")
	missing := []string{}
	problems := []string{}
	if clean(name) == "" {
		missing = append(missing, "name")
	}
	if phone == "" {
		missing = append(missing, "phone")
	} else if !rePhone.MatchString(phone) {
		problems = append(problems, "phone must be 10 digits")
	}
	if clean(district) == "" {
		missing = append(missing, "district")
	}
	if land != nil && (*land < 0 || *land > 10000) {
		problems = append(problems, "land area must be between 0 and 10,000 acres")
	}
	fields := map[string]any{"name": clean(name), "phone": phone, "district": clean(district), "land_acres": land, "crop": clean(crop), "note": strings.TrimSpace(note)}
	res := map[string]any{
		"status": "draft", "scheme_id": sc.ID, "scheme_title": strOf(sc.En, "title"), "official_link": sc.Link,
		"benefit": strOf(sc.En, "benefit"), "documents": strOf(sc.En, "documents"), "how": strOf(sc.En, "how"),
		"fields": fields, "missing": missing, "problems": problems, "filled_from_profile": fromProfile, "signed_in": u != nil,
		"message": "Draft only — nothing has been sent. The farmer must check the card and tap Submit. Submitting sends the request to the Namma Vivasayee agri desk, which follows up; it is not itself the government application.",
	}
	if u == nil {
		res["sign_in_needed"] = "The farmer must sign in to submit."
	}
	return res, nil
}

// ---------- public calculator endpoints (same results as the assistant's tools) ----------
//   POST /api/farm/fertilizer  body = calculate_fertilizer input
//   POST /api/farm/irrigation  body = plan_irrigation input
//   POST /api/farm/crop-plan   body = plan_crop_cycle input (+ optional "today": "YYYY-MM-DD" for repeatable tests)

func (s *Server) farmCalc(kind string) gin.HandlerFunc {
	return func(c *gin.Context) {
		raw, err := c.GetRawData()
		if err != nil || len(raw) > 8192 {
			fail(c, http.StatusBadRequest, "Invalid request")
			return
		}
		var res map[string]any
		switch kind {
		case "fertilizer":
			var in fertIn
			if err = json.Unmarshal(raw, &in); err == nil {
				res, err = calcFertilizer(in)
			}
		case "irrigation":
			var in irrIn
			if err = json.Unmarshal(raw, &in); err == nil {
				res, err = planIrrigation(in)
			}
		case "crop-plan":
			var in struct {
				cycleIn
				Today string `json:"today"`
			}
			if err = json.Unmarshal(raw, &in); err == nil {
				today := time.Now().In(istZone())
				if t, perr := time.Parse("2006-01-02", in.Today); perr == nil {
					today = t
				}
				res, err = planCycle(in.cycleIn, today)
			}
		}
		if err != nil {
			fail(c, http.StatusBadRequest, err.Error())
			return
		}
		ok(c, http.StatusOK, gin.H{"result": res, "checked": agro.Checked})
	}
}
