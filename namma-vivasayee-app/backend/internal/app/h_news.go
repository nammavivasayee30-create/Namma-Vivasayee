package app

import (
	"encoding/json"
	"encoding/xml"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// Farm news in the five app languages from Google News RSS search feeds.
// Only farming stories are kept: the search asks for farming words in that language and every headline must
// contain one of them. Results are cached in Redis for 30 minutes; the last good list is kept for 7 days and
// served if Google News cannot be reached. Headlines link to the publisher; we never copy the story text.

type newsFeed struct {
	hl, ceid string
	query    string
	words    []string // a headline must contain one of these (lower-case)
}

var newsFeeds = map[string]newsFeed{
	"en": {"en-IN", "IN:en", `(agriculture OR farmers OR farming OR crop OR mandi OR irrigation OR fertiliser OR livestock) when:7d`,
		[]string{"agri", "farm", "crop", "kisan", "mandi", "harvest", "sowing", "irrigation", "fertili", "pesticide", "livestock", "dairy", "paddy", "wheat", "monsoon", "msp", "horticulture", "seed", "cattle", "poultry", "fisher", "pm-kisan", "procurement", "tractor"}},
	"ta": {"ta", "IN:ta", `(விவசாயம் OR விவசாயிகள் OR வேளாண் OR பயிர் OR உழவர்) when:7d`,
		[]string{"விவசாய", "வேளாண்", "பயிர்", "உழவர்", "நெல்", "கால்நடை", "உரம்", "விதை", "அறுவடை", "சாகுபடி", "பாசன", "மகசூல்", "கரும்பு", "தோட்டக்கலை"}},
	"hi": {"hi", "IN:hi", `(कृषि OR किसान OR खेती OR फसल OR मंडी) when:7d`,
		[]string{"कृषि", "किसान", "खेती", "फसल", "मंडी", "बीज", "खाद", "सिंचाई", "पशु", "धान", "गेहूं", "बागवानी", "उर्वरक"}},
	"kn": {"kn", "IN:kn", `(ಕೃಷಿ OR ರೈತ OR ಬೆಳೆ OR ಬಿತ್ತನೆ) when:7d`,
		[]string{"ಕೃಷಿ", "ರೈತ", "ಬೆಳೆ", "ಬಿತ್ತನೆ", "ಬೀಜ", "ಗೊಬ್ಬರ", "ಜಾನುವಾರು", "ಭತ್ತ", "ನೀರಾವರಿ", "ತೋಟಗಾರಿಕೆ", "ಮಾರುಕಟ್ಟೆ"}},
	"ml": {"ml", "IN:ml", `(കൃഷി OR കർഷകർ OR കർഷക OR വിള OR നെൽ) when:7d`,
		[]string{"കൃഷി", "കർഷക", "വിള", "നെൽ", "വിത്ത്", "വളം", "കന്നുകാലി", "ക്ഷീര", "ജലസേചന", "വിളവെടുപ്പ്", "തോട്ടം", "റബ്ബർ", "നാളികേര", "തെങ്ങ്", "വിപണി"}},
}

type newsItem struct {
	Title     string `json:"title"`
	URL       string `json:"url"`
	Source    string `json:"source"`
	SourceURL string `json:"sourceUrl,omitempty"`
	Published string `json:"published"`
}

type rssDoc struct {
	Items []struct {
		Title   string `xml:"title"`
		Link    string `xml:"link"`
		PubDate string `xml:"pubDate"`
		Source  struct {
			URL  string `xml:"url,attr"`
			Name string `xml:",chardata"`
		} `xml:"source"`
	} `xml:"channel>item"`
}

func (s *Server) news(c *gin.Context) {
	lang := c.DefaultQuery("lang", "en")
	feed, known := newsFeeds[lang]
	if !known {
		fail(c, http.StatusBadRequest, "Unsupported language")
		return
	}
	// Optional state filter: ?state=tamil-nadu (ids from indiaStates).
	stateID := strings.TrimSpace(c.Query("state"))
	names, stateKnown := indiaStates[stateID]
	if stateID != "" && !stateKnown {
		fail(c, http.StatusBadRequest, "Unknown state")
		return
	}
	suffix := ""
	if stateKnown {
		suffix = ":" + stateID
		feed.query = withState(feed.query, names[lang], names["en"])
	}
	cacheKey, lastKey := "news:v1:"+lang+suffix, "news:last:"+lang+suffix
	if raw, err := s.rdb.Get(c, cacheKey).Bytes(); err == nil {
		c.Data(http.StatusOK, "application/json; charset=utf-8", raw)
		return
	}
	items, err := s.fetchNews(c, feed)
	if err == nil && len(items) < 3 && lang != "en" && (stateKnown || lang == "kn" || lang == "ml") {
		// Few stories in this language edition: add the India English edition with the same state.
		en := newsFeeds["en"]
		if stateKnown {
			en.query = withState(en.query, names["en"], "")
		}
		more, e2 := s.fetchNews(c, en)
		if e2 == nil {
			items = append(items, more...)
		}
	}
	if err != nil {
		if raw, e := s.rdb.Get(c, lastKey).Bytes(); e == nil {
			c.Data(http.StatusOK, "application/json; charset=utf-8", raw)
			return
		}
		fail(c, http.StatusBadGateway, "News is not available right now")
		return
	}
	out, _ := json.Marshal(gin.H{"success": true, "lang": lang, "items": items, "updated": time.Now().UTC().Format(time.RFC3339)})
	s.rdb.Set(c, cacheKey, out, 30*time.Minute)
	if len(items) > 0 {
		s.rdb.Set(c, lastKey, out, 7*24*time.Hour)
	}
	c.Data(http.StatusOK, "application/json; charset=utf-8", out)
}

func (s *Server) fetchNews(c *gin.Context, f newsFeed) ([]newsItem, error) {
	u := fmt.Sprintf("%s/rss/search?q=%s&hl=%s&gl=IN&ceid=%s", s.cfg.NewsBaseURL, url.QueryEscape(f.query), url.QueryEscape(f.hl), url.QueryEscape(f.ceid))
	req, err := http.NewRequestWithContext(c, http.MethodGet, u, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "NammaVivasayee/1.0 (+farm news)")
	res, err := (&http.Client{Timeout: 15 * time.Second}).Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("news feed %d", res.StatusCode)
	}
	var doc rssDoc
	if err := xml.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(&doc); err != nil {
		return nil, err
	}
	items := []newsItem{}
	seen := map[string]bool{}
	for _, it := range doc.Items {
		title := strings.TrimSpace(it.Title)
		src := strings.TrimSpace(it.Source.Name)
		if src != "" {
			title = strings.TrimSpace(strings.TrimSuffix(title, " - "+src))
		}
		if title == "" || seen[title] || !strings.HasPrefix(it.Link, "https://") || !farmHeadline(title, f.words) {
			continue
		}
		seen[title] = true
		pub := ""
		if t, err := time.Parse(time.RFC1123, strings.TrimSpace(it.PubDate)); err == nil {
			pub = t.UTC().Format(time.RFC3339)
		} else if t, err := time.Parse(time.RFC1123Z, strings.TrimSpace(it.PubDate)); err == nil {
			pub = t.UTC().Format(time.RFC3339)
		}
		items = append(items, newsItem{Title: title, URL: it.Link, Source: src, SourceURL: it.Source.URL, Published: pub})
		if len(items) == 40 {
			break
		}
	}
	return items, nil
}

func farmHeadline(title string, words []string) bool {
	t := strings.ToLower(title)
	for _, w := range words {
		if strings.Contains(t, w) {
			return true
		}
	}
	return false
}

// withState adds a state's names to a Google News search, e.g. `(farmers OR …) ("தமிழ்நாடு" OR "Tamil Nadu") when:7d`.
func withState(query, local, en string) string {
	parts := []string{}
	for _, n := range []string{local, en} {
		if n != "" && (len(parts) == 0 || parts[0] != `"`+n+`"`) {
			parts = append(parts, `"`+n+`"`)
		}
	}
	if len(parts) == 0 {
		return query
	}
	cond := "(" + strings.Join(parts, " OR ") + ")"
	if strings.HasSuffix(query, " when:7d") {
		return strings.TrimSuffix(query, " when:7d") + " " + cond + " when:7d"
	}
	return query + " " + cond
}
