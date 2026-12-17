package app

import (
	"bytes"
	"context"
	_ "embed"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"math"
	"net/http"
	"net/url"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
)

// Uzhavar Mitra (உழவர் மித்ரா) — the in-app farming chatbot.
//
//	POST /api/assistant/chat  { messages: [{role, content}], lang: "en"|"ta", location?: {lat, lng} }
//	→ { reply, cards: [{type: "weather"|"centres", data}] }
//
// Answers come from Claude (Anthropic Messages API) with three server-side tools:
//   - get_weather            → Google Maps Platform Weather API (+ Geocoding API for place names), cached in Redis
//   - find_service_centres   → the Book My Slot directory in Postgres (viv_services / viv_listings)
//   - search_farming_guides  → the app's Vivasayam guides in Postgres (viv_categories / viv_topics)
//   - search_knowledge_base  → the verified knowledge base (rag.go): Tamil Nadu Crop Production Guide extracts,
//     TNAU agro-climatic zones and soils, ICAR / TNAU facts. The best passages for each question are also added to
//     the prompt before the first call (retrieval-augmented generation), and the reply returns the cited "sources".
// The rules that keep it on farming topics are in assistant_prompt.md.

//go:embed assistant_prompt.md
var assistantPrompt string

const (
	assistantMaxTurns  = 12   // conversation turns sent to the model
	assistantMaxChars  = 2000 // per message
	assistantMaxRounds = 5    // tool rounds per answer
	weatherCacheTTL    = 20 * time.Minute
)

type chatTurn struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type chatReq struct {
	Messages []chatTurn `json:"messages"`
	Lang     string     `json:"lang"`
	Location *struct {
		Lat float64 `json:"lat"`
		Lng float64 `json:"lng"`
	} `json:"location"`
}

type card struct {
	Type string `json:"type"`
	Data any    `json:"data"`
}

// ---------- Anthropic Messages API (minimal client) ----------

type aBlock struct {
	Type      string          `json:"type"`
	Text      string          `json:"text,omitempty"`
	ID        string          `json:"id,omitempty"`
	Name      string          `json:"name,omitempty"`
	Input     json.RawMessage `json:"input,omitempty"`
	ToolUseID string          `json:"tool_use_id,omitempty"`
	Content   string          `json:"content,omitempty"`
	IsError   bool            `json:"is_error,omitempty"`
}

type aMessage struct {
	Role    string   `json:"role"`
	Content []aBlock `json:"content"`
}

type aResponse struct {
	Content    []aBlock `json:"content"`
	StopReason string   `json:"stop_reason"`
	Error      *struct {
		Type    string `json:"type"`
		Message string `json:"message"`
	} `json:"error"`
}

var assistantTools = []map[string]any{
	{
		"name":        "get_weather",
		"description": "Current weather and a 5-day forecast from Google Weather for a place in India. Give either a place name (village, town or district) or latitude and longitude. Leave both empty to use the user's own location when the context has one. Returns temperature (°C), condition, humidity, rain chance and amount, wind, and daily max/min.",
		"input_schema": map[string]any{
			"type": "object",
			"properties": map[string]any{
				"place":     map[string]any{"type": "string", "description": "Place name, e.g. 'Kumbakonam' or 'Theni district'"},
				"latitude":  map[string]any{"type": "number"},
				"longitude": map[string]any{"type": "number"},
			},
		},
	},
	{
		"name":        "find_service_centres",
		"description": "Search the Namma Vivasayee Book My Slot directory. Returns matching service centres with name, address, phone, working hours, services offered and the cities they serve. Use for equipment rental, seed shops, soil testing, fertilizer/pesticide shops, organic shops, consultants and helplines, cold storage, market yards, and booking or slot questions.",
		"input_schema": map[string]any{
			"type": "object",
			"properties": map[string]any{
				"service": map[string]any{"type": "string", "description": "Service type in English, e.g. 'soil testing', 'tractor rental', 'seed shop', 'cold storage'"},
				"city":    map[string]any{"type": "string", "description": "City or district, e.g. 'Coimbatore'"},
			},
		},
	},
	{
		"name":        "get_market_prices",
		"description": "Latest Agmarknet mandi (wholesale market) prices for one commodity, in ₹ per quintal, with the best markets and the last 7 days' average. Optionally limit to a state and district. Use for any question about today's price, where to sell, or whether prices are rising.",
		"input_schema": map[string]any{
			"type": "object",
			"properties": map[string]any{
				"commodity": map[string]any{"type": "string", "description": "Commodity name in English as Agmarknet writes it, e.g. 'Tomato', 'Onion', 'Banana', 'Paddy(Dhan)(Common)'"},
				"state":     map[string]any{"type": "string", "description": "State, e.g. 'Tamil Nadu'"},
				"district":  map[string]any{"type": "string", "description": "District, e.g. 'Coimbatore'"},
			},
			"required": []string{"commodity"},
		},
	},
	{
		"name":        "search_knowledge_base",
		"description": "Search the verified knowledge base: Tamil Nadu Crop Production Guide extracts (rice and sorghum varieties with duration and yield, climate needs and sowing seasons of rice, sorghum and groundnut, drip vs surface irrigation results, farm implements), TNAU agro-climatic zones (districts, rainfall, temperature, crops) and soil types, ICAR and TNAU facts, and links to official data sources. Each passage has a label like K3, a source URL and a verification note. Cite the labels you use.",
		"input_schema": map[string]any{
			"type":       "object",
			"properties": map[string]any{"query": map[string]any{"type": "string", "description": "Keywords in English, e.g. 'ADT 43 duration yield', 'Cauvery delta rainfall', 'drip banana water saving'"}},
			"required":   []string{"query"},
		},
	},
	{
		"name":        "search_farming_guides",
		"description": "Search the app's own Vivasayam farming guides (English and Tamil) by keywords. Returns the best matching guide sections as plain text.",
		"input_schema": map[string]any{
			"type":       "object",
			"properties": map[string]any{"query": map[string]any{"type": "string", "description": "Keywords, e.g. 'paddy blast disease' or 'azolla feed'"}},
			"required":   []string{"query"},
		},
	},
}

func (s *Server) callClaude(ctx context.Context, system string, msgs []aMessage) (*aResponse, error) {
	body, _ := json.Marshal(map[string]any{
		"model":      s.cfg.AnthropicModel,
		"max_tokens": 1200,
		"system":     system,
		"tools":      assistantTools,
		"messages":   msgs,
	})
	ctx, cancel := context.WithTimeout(ctx, 90*time.Second)
	defer cancel()
	req, _ := http.NewRequestWithContext(ctx, http.MethodPost, s.cfg.AnthropicBaseURL+"/v1/messages", bytes.NewReader(body))
	req.Header.Set("content-type", "application/json")
	req.Header.Set("x-api-key", s.cfg.AnthropicKey)
	req.Header.Set("anthropic-version", "2023-06-01")
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(res.Body, 4<<20))
	var out aResponse
	if err := json.Unmarshal(raw, &out); err != nil {
		return nil, fmt.Errorf("claude: status %d", res.StatusCode)
	}
	if res.StatusCode >= 300 || out.Error != nil {
		msg := fmt.Sprintf("status %d", res.StatusCode)
		if out.Error != nil {
			msg += ": " + out.Error.Type + " " + out.Error.Message
		}
		return nil, fmt.Errorf("claude: %s", msg)
	}
	return &out, nil
}

// ---------- handler ----------

func (s *Server) assistantChat(c *gin.Context) {
	var b chatReq
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	lang := "en"
	if _, known := ttsLocale[b.Lang]; known {
		lang = b.Lang
	}
	// A plain greeting gets a greeting back straight away (no model call needed).
	if n := len(b.Messages); n > 0 && b.Messages[n-1].Role == "user" && isGreeting(b.Messages[n-1].Content) {
		name := ""
		if nvID, valid := s.parseToken(strings.TrimPrefix(c.GetHeader("Authorization"), "Bearer ")); valid {
			if u, _ := s.userByNvID(c, nvID); u != nil {
				name = u.Name
			}
		}
		ok(c, http.StatusOK, gin.H{"reply": greetingReply(b.Messages[n-1].Content, lang, name), "cards": []any{}, "sources": []any{}})
		return
	}
	if s.cfg.AnthropicKey == "" {
		fail(c, http.StatusServiceUnavailable, "The farming assistant is not set up yet (ANTHROPIC_API_KEY is missing on the server).")
		return
	}
	msgs, msg := cleanTurns(b.Messages)
	if msg != "" {
		fail(c, http.StatusBadRequest, msg)
		return
	}

	// Optional sign-in: personalises the answer and gets a per-account limit.
	var user *User
	if nvID, valid := s.parseToken(strings.TrimPrefix(c.GetHeader("Authorization"), "Bearer ")); valid {
		user, _ = s.userByNvID(c, nvID)
		if user != nil && user.Status == "blocked" {
			user = nil
		}
	}
	if user != nil {
		key := "rl:assistant-user:" + user.NvID
		if n, err := s.rdb.Incr(c, key).Result(); err == nil {
			if n == 1 {
				s.rdb.Expire(c, key, time.Hour)
			}
			if n > 100 {
				fail(c, http.StatusTooManyRequests, "You have asked a lot of questions this hour. Please try again a little later.")
				return
			}
		}
	}

	var loc *latLng
	if b.Location != nil && validLatLng(b.Location.Lat, b.Location.Lng) {
		loc = &latLng{b.Location.Lat, b.Location.Lng}
	}
	system := assistantPrompt + "\n\n## Context for this conversation\n" + s.assistantContext(lang, user, loc)

	// Retrieval: the knowledge-base passages that best match the latest question go into the prompt.
	cite := newKBCite()
	if q := lastUserText(b.Messages); q != "" {
		if hits := s.kb.Search(q, 5); len(hits) > 0 {
			j, _ := json.MarshalIndent(cite.passages(hits), "", " ")
			system += "\n\n## Knowledge base passages retrieved for the latest question\n" +
				"Use these when they answer the question and cite each one you use as [K1], [K2] … right after the fact. " +
				"Ignore passages that are not about the question.\n" + string(j)
		}
	}

	cards := []card{}
	run := &toolRun{s: s, ctx: c.Request.Context(), lang: lang, loc: loc, user: user, cite: cite}
	for round := 0; round < assistantMaxRounds; round++ {
		res, err := s.callClaude(c.Request.Context(), system, msgs)
		if err != nil {
			log.Printf("assistant: %v", err)
			fail(c, http.StatusBadGateway, "The assistant could not answer right now. Please try again.")
			return
		}
		var text []string
		var results []aBlock
		for _, blk := range res.Content {
			switch blk.Type {
			case "text":
				if t := strings.TrimSpace(blk.Text); t != "" {
					text = append(text, t)
				}
			case "tool_use":
				out, cd, terr := run.call(blk.Name, blk.Input)
				if cd != nil {
					cards = append(cards, *cd)
				}
				r := aBlock{Type: "tool_result", ToolUseID: blk.ID}
				if terr != nil {
					r.Content, r.IsError = terr.Error(), true
				} else {
					j, _ := json.Marshal(out)
					r.Content = string(j)
				}
				results = append(results, r)
			}
		}
		if res.StopReason != "tool_use" || len(results) == 0 {
			reply := strings.TrimSpace(strings.Join(text, "\n\n"))
			if reply == "" {
				reply = inLang(map[string]string{"en": "Sorry, I could not prepare an answer. Please ask again.", "ta": "மன்னிக்கவும், பதில் தயாரிக்க முடியவில்லை. மீண்டும் கேளுங்கள்."}, lang)
			}
			ok(c, http.StatusOK, gin.H{"reply": reply, "cards": cards, "sources": cite.cited(reply)})
			return
		}
		msgs = append(msgs, aMessage{Role: "assistant", Content: res.Content}, aMessage{Role: "user", Content: results})
	}
	ok(c, http.StatusOK, gin.H{"reply": inLang(map[string]string{
		"en": "That needed too many lookups. Please ask a shorter or more specific question.",
		"ta": "இதற்கு அதிகமான தேடல்கள் தேவைப்பட்டன. சுருக்கமாக அல்லது குறிப்பாகக் கேளுங்கள்.",
	}, lang), "cards": cards, "sources": []kbSource{}})
}

func inLang(m map[string]string, lang string) string {
	if v := m[lang]; v != "" {
		return v
	}
	return m["en"]
}

var langNames = map[string]string{"en": "English", "ta": "Tamil (தமிழ்) in Tamil script", "hi": "Hindi (हिन्दी) in Devanagari script",
	"kn": "Kannada (ಕನ್ನಡ) in Kannada script", "ml": "Malayalam (മലയാളം) in Malayalam script"}

// cleanTurns keeps the last turns, trims them, merges same-role neighbours and makes the list start and end with the user.
func cleanTurns(in []chatTurn) ([]aMessage, string) {
	var out []aMessage
	for _, t := range in {
		role := t.Role
		if role != "user" && role != "assistant" {
			continue
		}
		txt := strings.TrimSpace(t.Content)
		if txt == "" {
			continue
		}
		if utf8.RuneCountInString(txt) > assistantMaxChars {
			txt = string([]rune(txt)[:assistantMaxChars])
		}
		if n := len(out); n > 0 && out[n-1].Role == role {
			out[n-1].Content[0].Text += "\n\n" + txt
			continue
		}
		out = append(out, aMessage{Role: role, Content: []aBlock{{Type: "text", Text: txt}}})
	}
	if len(out) > assistantMaxTurns {
		out = out[len(out)-assistantMaxTurns:]
	}
	for len(out) > 0 && out[0].Role != "user" {
		out = out[1:]
	}
	if len(out) == 0 || out[len(out)-1].Role != "user" {
		return nil, "Please type a question"
	}
	return out, ""
}

func (s *Server) assistantContext(lang string, user *User, loc *latLng) string {
	var b strings.Builder
	now := time.Now().In(ist)
	fmt.Fprintf(&b, "- Today is %s (India Standard Time).\n", now.Format("Monday, 2 January 2006, 3:04 PM"))
	fmt.Fprintf(&b, "- Reply in %s.\n", langNames[lang])
	if user != nil {
		role := map[string]string{"farmer": "farmer", "manufacturer": "manufacturer", "entrepreneur": "agri entrepreneur", "general": "general user"}[user.Role]
		fmt.Fprintf(&b, "- The user is signed in as a %s (ID %s).", role, user.NvID)
		if user.Location != "" {
			fmt.Fprintf(&b, " Their profile location is %q.", user.Location)
		}
		b.WriteString("\n")
	} else {
		b.WriteString("- The user is not signed in; Farming, Book My Slot, Trending and Promotions pages need sign-in.\n")
	}
	if loc != nil {
		fmt.Fprintf(&b, "- The user shared their device location (%.3f, %.3f); get_weather uses it when no place is given.\n", loc.Lat, loc.Lng)
	}
	return b.String()
}

// ---------- tools ----------

type latLng struct{ Lat, Lng float64 }

func validLatLng(lat, lng float64) bool {
	return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 && !(lat == 0 && lng == 0)
}

type toolRun struct {
	s    *Server
	ctx  context.Context
	lang string
	loc  *latLng
	user *User
	cite *kbCite
}

func (r *toolRun) call(name string, input json.RawMessage) (any, *card, error) {
	var in map[string]any
	_ = json.Unmarshal(input, &in)
	str := func(k string) string { v, _ := in[k].(string); return strings.TrimSpace(v) }
	num := func(k string) (float64, bool) { v, has := in[k].(float64); return v, has }
	switch name {
	case "get_weather":
		place := str("place")
		lat, okLat := num("latitude")
		lng, okLng := num("longitude")
		var at *latLng
		if okLat && okLng && validLatLng(lat, lng) {
			at = &latLng{lat, lng}
		}
		if at == nil && place == "" {
			if r.loc != nil {
				at = r.loc
			} else if r.user != nil && r.user.Location != "" {
				place = r.user.Location
			} else {
				return nil, nil, fmt.Errorf("no place given and no user location known — ask the user for their village or district")
			}
		}
		w, err := r.s.weather(r.ctx, place, at, r.lang)
		if err != nil {
			return nil, nil, err
		}
		return w, &card{Type: "weather", Data: w}, nil
	case "find_service_centres":
		out, err := r.s.findCentres(r.ctx, str("service"), str("city"), r.lang)
		if err != nil {
			return nil, nil, err
		}
		if list, _ := out["centres"].([]map[string]any); len(list) > 0 {
			return out, &card{Type: "centres", Data: out}, nil
		}
		return out, nil, nil
	case "search_knowledge_base":
		hits := r.s.kb.Search(str("query"), 6)
		if r.cite == nil {
			r.cite = newKBCite()
		}
		return map[string]any{"query": str("query"), "passages": r.cite.passages(hits),
			"note": "Cite the labels you use, e.g. [K2]. An empty list means the knowledge base has nothing on this."}, nil, nil
	case "search_farming_guides":
		out, err := r.s.searchGuides(r.ctx, str("query"), r.lang)
		return out, nil, err
	case "get_market_prices":
		out, err := r.s.marketPricesTool(r.ctx, str("commodity"), str("state"), str("district"))
		return out, nil, err
	}
	if out, cd, err, handled := r.farmTool(name, input); handled {
		return out, cd, err
	}
	return nil, nil, fmt.Errorf("unknown tool %s", name)
}

// ---------- Google Weather ----------

type weatherDay struct {
	Date       string   `json:"date"`
	Condition  string   `json:"condition"`
	MaxC       *float64 `json:"maxC,omitempty"`
	MinC       *float64 `json:"minC,omitempty"`
	RainChance *float64 `json:"rainChance,omitempty"`
	RainMm     *float64 `json:"rainMm,omitempty"`
	Humidity   *float64 `json:"humidity,omitempty"`
}

type weatherOut struct {
	Place     string         `json:"place"`
	Lat       float64        `json:"lat"`
	Lng       float64        `json:"lng"`
	Source    string         `json:"source"`
	FetchedAt string         `json:"fetchedAt"`
	Current   map[string]any `json:"current"`
	Days      []weatherDay   `json:"days"`
}

func (s *Server) getJSON(ctx context.Context, u string, into any) error {
	ctx, cancel := context.WithTimeout(ctx, 15*time.Second)
	defer cancel()
	req, _ := http.NewRequestWithContext(ctx, http.MethodGet, u, nil)
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(res.Body, 2<<20))
	if res.StatusCode >= 300 {
		return fmt.Errorf("status %d", res.StatusCode)
	}
	return json.Unmarshal(raw, into)
}

func (s *Server) geocode(ctx context.Context, place string) (*latLng, string, error) {
	key := "geo:" + strings.ToLower(place)
	if v, err := s.rdb.Get(ctx, key).Bytes(); err == nil {
		var g struct {
			Lat, Lng float64
			Name     string
		}
		if json.Unmarshal(v, &g) == nil {
			return &latLng{g.Lat, g.Lng}, g.Name, nil
		}
	}
	q := url.Values{"address": {place}, "region": {"in"}, "components": {"country:IN"}, "key": {s.cfg.GoogleMapsKey}}
	var res struct {
		Status  string `json:"status"`
		Results []struct {
			FormattedAddress string `json:"formatted_address"`
			Geometry         struct {
				Location struct{ Lat, Lng float64 } `json:"location"`
			} `json:"geometry"`
		} `json:"results"`
	}
	if err := s.getJSON(ctx, s.cfg.GeocodeBaseURL+"/maps/api/geocode/json?"+q.Encode(), &res); err != nil {
		return nil, "", fmt.Errorf("could not look up the place: %v", err)
	}
	if res.Status != "OK" || len(res.Results) == 0 {
		return nil, "", fmt.Errorf("place %q was not found in India (%s)", place, res.Status)
	}
	g := res.Results[0]
	b, _ := json.Marshal(map[string]any{"Lat": g.Geometry.Location.Lat, "Lng": g.Geometry.Location.Lng, "Name": g.FormattedAddress})
	s.rdb.Set(ctx, key, b, 30*24*time.Hour)
	return &latLng{g.Geometry.Location.Lat, g.Geometry.Location.Lng}, g.FormattedAddress, nil
}

// placeName turns coordinates into "Town, District/State" with the Geocoding API (falls back to the coordinates).
func (s *Server) placeName(ctx context.Context, at *latLng) string {
	fallback := fmt.Sprintf("%.3f, %.3f", at.Lat, at.Lng)
	key := fmt.Sprintf("rgeo:%.2f:%.2f", at.Lat, at.Lng)
	if v, err := s.rdb.Get(ctx, key).Result(); err == nil && v != "" {
		return v
	}
	q := url.Values{"latlng": {fmt.Sprintf("%f,%f", at.Lat, at.Lng)}, "key": {s.cfg.GoogleMapsKey}}
	var res struct {
		Status  string `json:"status"`
		Results []struct {
			Components []struct {
				LongName string   `json:"long_name"`
				Types    []string `json:"types"`
			} `json:"address_components"`
		} `json:"results"`
	}
	if err := s.getJSON(ctx, s.cfg.GeocodeBaseURL+"/maps/api/geocode/json?"+q.Encode(), &res); err != nil || res.Status != "OK" || len(res.Results) == 0 {
		return fallback
	}
	pick := map[string]string{}
	for _, r := range res.Results {
		for _, c := range r.Components {
			for _, t := range c.Types {
				if pick[t] == "" {
					pick[t] = c.LongName
				}
			}
		}
	}
	parts := []string{}
	for _, t := range []string{"locality", "administrative_area_level_3", "administrative_area_level_2", "administrative_area_level_1"} {
		if v := pick[t]; v != "" && (len(parts) == 0 || parts[len(parts)-1] != v) && len(parts) < 2 {
			parts = append(parts, v)
		}
	}
	if len(parts) == 0 {
		return fallback
	}
	name := strings.Join(parts, ", ")
	s.rdb.Set(ctx, key, name, 30*24*time.Hour)
	return name
}

func (s *Server) weather(ctx context.Context, place string, at *latLng, lang string) (*weatherOut, error) {
	if s.cfg.GoogleMapsKey == "" {
		return nil, fmt.Errorf("weather is not set up on the server (GOOGLE_MAPS_API_KEY is missing)")
	}
	name := place
	if at == nil {
		ll, formatted, err := s.geocode(ctx, place)
		if err != nil {
			return nil, err
		}
		at, name = ll, formatted
	}
	if name == "" {
		name = s.placeName(ctx, at)
	}
	cacheKey := fmt.Sprintf("wx:%.2f:%.2f:%s", at.Lat, at.Lng, lang)
	if v, err := s.rdb.Get(ctx, cacheKey).Bytes(); err == nil {
		var w weatherOut
		if json.Unmarshal(v, &w) == nil {
			w.Place = name
			return &w, nil
		}
	}
	q := url.Values{
		"key": {s.cfg.GoogleMapsKey}, "location.latitude": {fmt.Sprint(at.Lat)}, "location.longitude": {fmt.Sprint(at.Lng)},
		"languageCode": {lang},
	}
	var cur map[string]any
	if err := s.getJSON(ctx, s.cfg.WeatherBaseURL+"/v1/currentConditions:lookup?"+q.Encode(), &cur); err != nil {
		return nil, fmt.Errorf("Google Weather is not reachable right now (%v)", err)
	}
	q.Set("days", "5")
	q.Set("pageSize", "5")
	var fc struct {
		ForecastDays []map[string]any `json:"forecastDays"`
	}
	if err := s.getJSON(ctx, s.cfg.WeatherBaseURL+"/v1/forecast/days:lookup?"+q.Encode(), &fc); err != nil {
		log.Printf("weather forecast: %v", err)
	}
	w := &weatherOut{
		Place: name, Lat: at.Lat, Lng: at.Lng, Source: "Google Weather",
		FetchedAt: time.Now().In(ist).Format(time.RFC3339),
		Current: map[string]any{
			"condition":    pathStr(cur, "weatherCondition", "description", "text"),
			"tempC":        pathNum(cur, "temperature", "degrees"),
			"feelsLikeC":   pathNum(cur, "feelsLikeTemperature", "degrees"),
			"humidity":     pathNum(cur, "relativeHumidity"),
			"rainChance":   pathNum(cur, "precipitation", "probability", "percent"),
			"rainMm":       pathNum(cur, "precipitation", "qpf", "quantity"),
			"windKmh":      pathNum(cur, "wind", "speed", "value"),
			"windDir":      pathStr(cur, "wind", "direction", "cardinal"),
			"uvIndex":      pathNum(cur, "uvIndex"),
			"cloudCover":   pathNum(cur, "cloudCover"),
			"thunderstorm": pathNum(cur, "thunderstormProbability"),
			"isDaytime":    cur["isDaytime"],
		},
	}
	for _, d := range fc.ForecastDays {
		y, m, dd := pathNum(d, "displayDate", "year"), pathNum(d, "displayDate", "month"), pathNum(d, "displayDate", "day")
		date := ""
		if y != nil && m != nil && dd != nil {
			date = fmt.Sprintf("%04d-%02d-%02d", int(*y), int(*m), int(*dd))
		}
		w.Days = append(w.Days, weatherDay{
			Date:       date,
			Condition:  pathStr(d, "daytimeForecast", "weatherCondition", "description", "text"),
			MaxC:       pathNum(d, "maxTemperature", "degrees"),
			MinC:       pathNum(d, "minTemperature", "degrees"),
			RainChance: pathNum(d, "daytimeForecast", "precipitation", "probability", "percent"),
			RainMm:     sumPtr(pathNum(d, "daytimeForecast", "precipitation", "qpf", "quantity"), pathNum(d, "nighttimeForecast", "precipitation", "qpf", "quantity")),
			Humidity:   pathNum(d, "daytimeForecast", "relativeHumidity"),
		})
	}
	if b, err := json.Marshal(w); err == nil {
		s.rdb.Set(ctx, cacheKey, b, weatherCacheTTL)
	}
	return w, nil
}

func pathAny(m map[string]any, keys ...string) any {
	var cur any = m
	for _, k := range keys {
		mm, isMap := cur.(map[string]any)
		if !isMap {
			return nil
		}
		cur = mm[k]
	}
	return cur
}

func pathStr(m map[string]any, keys ...string) string { v, _ := pathAny(m, keys...).(string); return v }

func pathNum(m map[string]any, keys ...string) *float64 {
	if v, isNum := pathAny(m, keys...).(float64); isNum {
		r := math.Round(v*10) / 10
		return &r
	}
	return nil
}

func sumPtr(a, b *float64) *float64 {
	if a == nil && b == nil {
		return nil
	}
	t := 0.0
	if a != nil {
		t += *a
	}
	if b != nil {
		t += *b
	}
	t = math.Round(t*10) / 10
	return &t
}

// ---------- Book My Slot directory ----------

type vivDoc struct {
	Categories []struct {
		ID string            `json:"id"`
		En map[string]string `json:"en"`
		Ta map[string]string `json:"ta"`
	} `json:"categories"`
	Topics []struct {
		ID         string            `json:"id"`
		CategoryID string            `json:"categoryId"`
		En         map[string]string `json:"en"`
		Ta         map[string]string `json:"ta"`
	} `json:"topics"`
	BookingServices []struct {
		ID       string            `json:"id"`
		En       map[string]string `json:"en"`
		Ta       map[string]string `json:"ta"`
		Listings []struct {
			ID     string            `json:"id"`
			Cities []string          `json:"cities"`
			En     map[string]string `json:"en"`
			Ta     map[string]string `json:"ta"`
		} `json:"listings"`
	} `json:"bookingServices"`
}

func (s *Server) vivDoc(ctx context.Context) (*vivDoc, error) {
	raw, err := s.loadVivasayam(ctx)
	if err != nil {
		return nil, fmt.Errorf("the directory is not available right now")
	}
	var d vivDoc
	if err := json.Unmarshal(raw, &d); err != nil {
		return nil, err
	}
	return &d, nil
}

var wordRe = regexp.MustCompile(`[\p{L}\p{N}]+`)

func words(s string) []string {
	var out []string
	for _, w := range wordRe.FindAllString(strings.ToLower(s), -1) {
		if utf8.RuneCountInString(w) >= 3 && !stopWords[w] {
			out = append(out, w)
		}
	}
	return out
}

var stopWords = map[string]bool{"the": true, "and": true, "for": true, "with": true, "near": true, "centre": true, "center": true, "centres": true, "where": true, "can": true, "book": true, "slot": true}

func score(hay string, ws []string) int {
	hay = strings.ToLower(hay)
	n := 0
	for _, w := range ws {
		stem := w
		if len(stem) > 5 {
			stem = stem[:len(stem)-1] // "tests" ~ "test", "rentals" ~ "rental"
		}
		if strings.Contains(hay, stem) {
			n++
		}
	}
	return n
}

func (s *Server) findCentres(ctx context.Context, service, city, lang string) (map[string]any, error) {
	d, err := s.vivDoc(ctx)
	if err != nil {
		return nil, err
	}
	sw := words(service)
	cityL := strings.ToLower(strings.TrimSpace(city))
	var centres []map[string]any
	var matchedServices []string
	for _, sv := range d.BookingServices {
		if len(sw) > 0 && score(sv.ID+" "+sv.En["title"]+" "+sv.En["description"]+" "+sv.Ta["title"], sw) == 0 {
			continue
		}
		matchedServices = append(matchedServices, sv.En["title"])
		for _, l := range sv.Listings {
			everywhere := len(l.Cities) == 0
			if cityL != "" && !everywhere {
				hit := strings.Contains(strings.ToLower(l.En["address"]), cityL)
				for _, c := range l.Cities {
					if strings.EqualFold(c, city) || strings.Contains(strings.ToLower(c), cityL) {
						hit = true
					}
				}
				if !hit {
					continue
				}
			}
			loc := l.En
			if lang == "ta" && l.Ta["name"] != "" {
				loc = l.Ta
			}
			centres = append(centres, map[string]any{
				"service":   map[bool]string{true: sv.Ta["title"], false: sv.En["title"]}[lang == "ta" && sv.Ta["title"] != ""],
				"serviceId": sv.ID, "name": loc["name"], "address": loc["address"], "phone": l.En["phone"],
				"timing": loc["timing"], "offers": loc["services"], "cities": l.Cities, "servesAllLocations": everywhere,
			})
		}
	}
	// Centres in the asked city first, then those that serve every location.
	sort.SliceStable(centres, func(i, j int) bool {
		return !centres[i]["servesAllLocations"].(bool) && centres[j]["servesAllLocations"].(bool)
	})
	if len(centres) > 12 {
		centres = centres[:12]
	}
	if centres == nil {
		centres = []map[string]any{}
	}
	return map[string]any{
		"query": map[string]string{"service": service, "city": city}, "matchedServices": matchedServices, "centres": centres,
		"note": "Bookings are made by calling the centre; the app shows working hours, not live slot counts.",
	}, nil
}

var tagRe = regexp.MustCompile(`<[^>]+>`)

func (s *Server) searchGuides(ctx context.Context, query, lang string) (map[string]any, error) {
	d, err := s.vivDoc(ctx)
	if err != nil {
		return nil, err
	}
	ws := words(query)
	if len(ws) == 0 {
		return nil, fmt.Errorf("please give some keywords")
	}
	catTitle := map[string]string{}
	for _, c := range d.Categories {
		catTitle[c.ID] = c.En["title"]
	}
	type hit struct {
		n     int
		title string
		cat   string
		text  string
	}
	var hits []hit
	for _, t := range d.Topics {
		txt := t.En
		if lang == "ta" && t.Ta["title"] != "" {
			txt = t.Ta
		}
		n := score(t.En["title"]+" "+t.Ta["title"]+" "+catTitle[t.CategoryID], ws)*3 + score(t.En["content"]+" "+t.Ta["content"], ws)
		if n == 0 {
			continue
		}
		plain := strings.Join(strings.Fields(tagRe.ReplaceAllString(strings.ReplaceAll(txt["content"], "</li>", "\n"), " ")), " ")
		if utf8.RuneCountInString(plain) > 1200 {
			plain = string([]rune(plain)[:1200]) + "…"
		}
		hits = append(hits, hit{n, txt["title"], catTitle[t.CategoryID], plain})
	}
	sort.SliceStable(hits, func(i, j int) bool { return hits[i].n > hits[j].n })
	if len(hits) > 4 {
		hits = hits[:4]
	}
	out := []map[string]string{}
	for _, h := range hits {
		out = append(out, map[string]string{"category": h.cat, "title": h.title, "text": h.text})
	}
	return map[string]any{"query": query, "guides": out, "source": "Namma Vivasayee Vivasayam guides"}, nil
}

// marketPricesTool: latest mandi prices for the assistant (best 8 markets by modal price) and a 7-day average series.
func (s *Server) marketPricesTool(ctx context.Context, commodity, state, district string) (map[string]any, error) {
	if commodity == "" {
		return nil, fmt.Errorf("name the commodity")
	}
	rows, err := s.db.Query(ctx, `
		with latest as (select max(arrival_date) d from mandi_prices where lower(commodity) like lower($1) and ($2 = '' or state ilike $2) and ($3 = '' or district ilike $3))
		select m.market, m.district, m.state, m.commodity, m.variety, m.min_price::float8, m.max_price::float8, m.modal_price::float8, m.arrival_date::text
		from mandi_prices m, latest
		where m.arrival_date = latest.d and lower(m.commodity) like lower($1) and ($2 = '' or m.state ilike $2) and ($3 = '' or m.district ilike $3)
		order by m.modal_price desc limit 8`, "%"+commodity+"%", state, district)
	if err != nil {
		return nil, fmt.Errorf("market prices are not available right now")
	}
	defer rows.Close()
	markets := []map[string]any{}
	name, date := commodity, ""
	for rows.Next() {
		var mk, di, st, co, va, d string
		var mn, mx, md *float64
		if rows.Scan(&mk, &di, &st, &co, &va, &mn, &mx, &md, &d) == nil {
			name, date = co, d
			markets = append(markets, map[string]any{"market": mk, "district": di, "state": st, "variety": va, "min": mn, "max": mx, "modal": md})
		}
	}
	if len(markets) == 0 {
		return map[string]any{"commodity": commodity, "found": false, "note": "No prices stored for this commodity and place in the last days."}, nil
	}
	pts, _ := s.trend(ctx, state, district, "", name, 7)
	out := map[string]any{"commodity": name, "found": true, "unit": "₹ per quintal (100 kg)", "date": date, "markets": markets, "last7days": pts,
		"source": "Agmarknet, Government of India (data.gov.in)"}
	if !s.liveMandi() {
		out["source"] = "DEMO sample data (not real market prices)"
		out["note"] = "These are demo prices from sample data. Tell the user clearly that they are not real market prices."
	}
	return out, nil
}

// lastUserText is the latest question in the conversation.
func lastUserText(turns []chatTurn) string {
	for i := len(turns) - 1; i >= 0; i-- {
		if turns[i].Role == "user" {
			return strings.TrimSpace(turns[i].Content)
		}
	}
	return ""
}

// GET /api/knowledge/search?q=…&limit=… — the passages Uzhavar Mitra would use, with their sources (public; for the
// app's help pages, testing and checking what the chatbot knows).
func (s *Server) knowledgeSearch(c *gin.Context) {
	q := strings.TrimSpace(c.Query("q"))
	if q == "" || utf8.RuneCountInString(q) > 300 {
		fail(c, http.StatusBadRequest, "Please give a question or keywords (up to 300 characters)")
		return
	}
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "5"))
	if limit < 1 || limit > 10 {
		limit = 5
	}
	hits := s.kb.Search(q, limit)
	if hits == nil {
		hits = []kbHit{}
	}
	ok(c, http.StatusOK, gin.H{"query": q, "results": hits, "files": s.kb.files})
}
