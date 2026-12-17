package app

import (
	"embed"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"log"
	"math"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"unicode"
	"unicode/utf8"
)

// Knowledge base for Uzhavar Mitra (retrieval-augmented answers).
//
// Every row of the CSV files in data/knowledge becomes one passage that keeps its source title, source URL and a
// verification note. For each question the server ranks the passages with BM25 (keyword ranking; no embedding
// service or API key needed), gives the best ones to the model with labels [K1], [K2] …, and returns the passages
// the answer cites as "sources", so the app can show where each figure came from.
//
//   data/knowledge/manifest.csv  file, source_label, title_columns, verification  (one line per CSV)
//   KNOWLEDGE_DIR=/path          optional folder of extra CSV files (each needs a source_url or url column)
//
// The same files feed the browser preview (frontend/src/assistant/knowledge.js), so both rank the same passages.

//go:embed data/knowledge/*.csv
var knowledgeFiles embed.FS

type kbChunk struct {
	ID           string `json:"id"` // file:row
	Title        string `json:"title"`
	Text         string `json:"text"`
	Source       string `json:"source"`
	URL          string `json:"url"`
	Verification string `json:"verification"`
	Retrieved    string `json:"retrieved,omitempty"`

	tf  map[string]int
	len int
}

type knowledgeBase struct {
	chunks []*kbChunk
	df     map[string]int
	avgLen float64
	files  []kbFile
}

type kbFile struct {
	File  string `json:"file"`
	Label string `json:"label"`
	Rows  int    `json:"rows"`
}

type kbHit struct {
	*kbChunk
	Score float64 `json:"score"`
}

type kbManifestRow struct {
	label, verification string
	titleCols           []string
}

// Columns that describe the source rather than the fact.
var kbMetaCols = map[string]bool{"source_url": true, "url": true, "source_title": true, "source_note": true, "verification": true, "retrieved": true, "data_status": true}

// Readable labels for the data pack's column names.
var kbColLabel = map[string]string{
	"duration_days": "Duration (days)", "average_yield_kg_ha": "Average yield (kg/ha)", "grain_yield_kg_ha": "Grain yield (kg/ha)",
	"fodder_yield_kg_ha": "Fodder yield (kg/ha)", "water_requirement_cm": "Water requirement (cm)", "water_saving_percent": "Water saving (%)",
	"yield_kg_ha": "Yield (kg/ha)", "yield_increase_percent": "Yield increase (%)", "water_use_efficiency_kg_ha_mm": "Water-use efficiency (kg/ha per mm)",
	"approx_cost_inr": "Approximate cost given in the guide (₹, may be outdated)", "field_capacity": "Field capacity", "what_it_contains": "Contains",
}

func kbLabel(col string) string {
	if l := kbColLabel[col]; l != "" {
		return l
	}
	s := strings.ReplaceAll(col, "_", " ")
	r, n := utf8.DecodeRuneInString(s)
	return string(unicode.ToUpper(r)) + s[n:]
}

// loadKnowledge reads the embedded CSV files and, if set, every CSV in extraDir.
func loadKnowledge(extraDir string) (*knowledgeBase, error) {
	kb := &knowledgeBase{df: map[string]int{}}
	man := map[string]kbManifestRow{}
	order := []string{}
	mf, err := knowledgeFiles.Open("data/knowledge/manifest.csv")
	if err != nil {
		return nil, err
	}
	rows, err := readCSVMaps(mf)
	mf.Close()
	if err != nil {
		return nil, fmt.Errorf("knowledge manifest: %w", err)
	}
	for _, r := range rows {
		man[r["file"]] = kbManifestRow{label: r["source_label"], verification: r["verification"], titleCols: strings.Split(r["title_columns"], "|")}
		order = append(order, r["file"])
	}
	for _, name := range order {
		f, err := knowledgeFiles.Open("data/knowledge/" + name)
		if err != nil {
			return nil, fmt.Errorf("knowledge %s: %w", name, err)
		}
		err = kb.addCSV(name, f, man[name])
		f.Close()
		if err != nil {
			return nil, err
		}
	}
	// TNAU fertilizer doses and irrigation schedules from data/agronomy.json (agronomy.go).
	ap := agronomyPassages()
	kb.chunks = append(kb.chunks, ap...)
	kb.files = append(kb.files, kbFile{File: "agronomy.json", Label: "TNAU fertilizer doses and irrigation schedules", Rows: len(ap)})
	if extraDir != "" {
		paths, _ := filepath.Glob(filepath.Join(extraDir, "*.csv"))
		sort.Strings(paths)
		for _, p := range paths {
			f, err := os.Open(p)
			if err != nil {
				return nil, err
			}
			m, known := man[filepath.Base(p)]
			if !known {
				m = kbManifestRow{label: strings.TrimSuffix(filepath.Base(p), ".csv"), verification: "Added by the Namma Vivasayee team from the source shown; not checked by the app."}
			}
			err = kb.addCSV("extra/"+filepath.Base(p), f, m)
			f.Close()
			if err != nil {
				return nil, err
			}
		}
	}
	total := 0
	for _, c := range kb.chunks {
		if c.tf == nil {
			c.index()
		}
		total += c.len
		for t := range c.tf {
			kb.df[t]++
		}
	}
	if len(kb.chunks) > 0 {
		kb.avgLen = float64(total) / float64(len(kb.chunks))
	}
	return kb, nil
}

func readCSVMaps(r io.Reader) ([]map[string]string, error) {
	cr := csv.NewReader(r)
	recs, err := cr.ReadAll()
	if err != nil || len(recs) == 0 {
		return nil, err
	}
	head := recs[0]
	head[0] = strings.TrimPrefix(head[0], "\uFEFF")
	var out []map[string]string
	for _, rec := range recs[1:] {
		m := map[string]string{"_cols": strings.Join(head, "\x1f")}
		for i, h := range head {
			if i < len(rec) {
				m[strings.TrimSpace(h)] = strings.TrimSpace(rec[i])
			}
		}
		out = append(out, m)
	}
	return out, nil
}

func (kb *knowledgeBase) addCSV(name string, r io.Reader, m kbManifestRow) error {
	rows, err := readCSVMaps(r)
	if err != nil {
		return fmt.Errorf("knowledge %s: %w", name, err)
	}
	if len(m.titleCols) == 0 || m.titleCols[0] == "" {
		if len(rows) > 0 {
			m.titleCols = strings.Split(rows[0]["_cols"], "\x1f")[:1]
		}
	}
	added := 0
	for i, row := range rows {
		url := firstNonEmpty(row["source_url"], row["url"])
		if url == "" {
			log.Printf("knowledge %s row %d has no source URL — skipped", name, i+2)
			continue
		}
		titleCols := map[string]bool{}
		var titleParts []string
		for _, c := range m.titleCols {
			titleCols[c] = true
			if v := row[c]; v != "" {
				titleParts = append(titleParts, v)
			}
		}
		var text string
		if row["content"] != "" {
			text = row["content"]
		} else {
			var parts []string
			for _, col := range strings.Split(row["_cols"], "\x1f") {
				col = strings.TrimSpace(col)
				if v := row[col]; v != "" && !kbMetaCols[col] && !titleCols[col] && col != "content" {
					parts = append(parts, kbLabel(col)+": "+v)
				}
			}
			text = strings.Join(parts, "; ")
		}
		ver := m.verification
		if row["verification"] != "" {
			ver = row["verification"]
		}
		if n := row["source_note"]; n != "" {
			ver = strings.TrimSpace(ver + " Note in the source: " + n)
		}
		if n := row["data_status"]; n != "" {
			ver = strings.TrimSpace(ver + " Status: " + n)
		}
		c := &kbChunk{
			ID: fmt.Sprintf("%s:%d", strings.TrimSuffix(name, ".csv"), i+2), Title: strings.Join(titleParts, " — "), Text: text,
			Source: firstNonEmpty(row["source_title"], row["source"], m.label), URL: url, Verification: ver, Retrieved: row["retrieved"],
		}
		c.index()
		kb.chunks = append(kb.chunks, c)
		added++
	}
	kb.files = append(kb.files, kbFile{File: name, Label: m.label, Rows: added})
	return nil
}

func firstNonEmpty(v ...string) string {
	for _, s := range v {
		if s != "" {
			return s
		}
	}
	return ""
}

// ---------- tokens ----------

var kbWordRe = regexp.MustCompile(`[\p{L}\p{M}\p{N}]+`)
var kbStop = map[string]bool{}

func init() {
	for _, w := range strings.Fields(`a an the and or of to in on at for from by with is are was were be been it its this that these those
		what which who whom how when where why do does did can could should would will shall may might must i me my we our you your
		he she they them their tell give show about please much many any some per as than then there here into also not no yes
		best good get got have has had like want need know very more most use used using`) {
		kbStop[w] = true
	}
}

// kbTokens: lower-case words of 2+ letters and all numbers, plurals folded ("varieties" → "variety"),
// and letter+number names joined as well ("CO 51" → "co", "51", "co51").
func kbTokens(s string) []string {
	raw := kbWordRe.FindAllString(strings.ToLower(s), -1)
	var out []string
	for i, w := range raw {
		isNum := strings.IndexFunc(w, func(r rune) bool { return !unicode.IsDigit(r) }) < 0
		if i > 0 && isNum {
			prev := raw[i-1]
			if utf8.RuneCountInString(prev) <= 5 && strings.IndexFunc(prev, func(r rune) bool { return !unicode.IsLetter(r) || r > unicode.MaxASCII }) < 0 {
				out = append(out, prev+w)
			}
		}
		if kbStop[w] || (!isNum && utf8.RuneCountInString(w) < 2) {
			continue
		}
		out = append(out, kbStem(w))
	}
	return out
}

func kbStem(w string) string {
	if !isASCIIWord(w) || len(w) <= 4 {
		return w
	}
	switch {
	case strings.HasSuffix(w, "ies"):
		return w[:len(w)-3] + "y"
	case strings.HasSuffix(w, "ss"):
		return w
	case strings.HasSuffix(w, "s"):
		return w[:len(w)-1]
	}
	return w
}

func isASCIIWord(w string) bool {
	for _, r := range w {
		if r > unicode.MaxASCII {
			return false
		}
	}
	return true
}

// kbSynonyms maps words farmers use (Tamil, Hindi, Kannada, Malayalam and local English) to the English words in
// the knowledge files (data/knowledge/synonyms.json, shared with the app's preview). Non-English keys match as word
// prefixes, so "நெல்லுக்கு" finds "நெல்".
//
//go:embed data/knowledge/synonyms.json
var kbSynonymsJSON []byte

var kbSynonyms = func() map[string]string {
	var f struct {
		Synonyms map[string]string `json:"synonyms"`
	}
	if err := json.Unmarshal(kbSynonymsJSON, &f); err != nil {
		panic("data/knowledge/synonyms.json: " + err.Error())
	}
	return f.Synonyms
}()

func kbQueryTokens(q string) []string {
	toks := kbTokens(q)
	seen := map[string]bool{}
	var out []string
	add := func(t string) {
		if !seen[t] {
			seen[t] = true
			out = append(out, t)
		}
	}
	for _, t := range toks {
		add(t)
		if syn, has := kbSynonyms[t]; has {
			for _, s := range kbTokens(syn) {
				add(s)
			}
			continue
		}
		if !isASCIIWord(t) {
			best := ""
			for k := range kbSynonyms {
				if !isASCIIWord(k) && strings.HasPrefix(t, k) && len(k) > len(best) {
					best = k
				}
			}
			if best != "" {
				for _, s := range kbTokens(kbSynonyms[best]) {
					add(s)
				}
			}
		}
	}
	return out
}

// ---------- ranking ----------

const (
	kbK1       = 1.2
	kbB        = 0.75
	kbMinScore = 2.0  // weakest best match that still counts as relevant
	kbRelative = 0.35 // other passages must reach this share of the best score
)

// Search returns up to limit passages relevant to q, best first; nil when nothing is relevant enough.
func (kb *knowledgeBase) Search(q string, limit int) []kbHit {
	if kb == nil || len(kb.chunks) == 0 {
		return nil
	}
	qt := kbQueryTokens(q)
	if len(qt) == 0 {
		return nil
	}
	n := float64(len(kb.chunks))
	var hits []kbHit
	for _, c := range kb.chunks {
		sc := 0.0
		for _, t := range qt {
			f := float64(c.tf[t])
			if f == 0 {
				continue
			}
			df := float64(kb.df[t])
			idf := math.Log(1 + (n-df+0.5)/(df+0.5))
			sc += idf * f * (kbK1 + 1) / (f + kbK1*(1-kbB+kbB*float64(c.len)/kb.avgLen))
		}
		if sc > 0 {
			hits = append(hits, kbHit{c, math.Round(sc*100) / 100})
		}
	}
	sort.SliceStable(hits, func(i, j int) bool { return hits[i].Score > hits[j].Score })
	if len(hits) == 0 || hits[0].Score < kbMinScore {
		return nil
	}
	cut := hits[0].Score * kbRelative
	var out []kbHit
	for _, h := range hits {
		if h.Score < cut || len(out) >= limit {
			break
		}
		out = append(out, h)
	}
	return out
}

// ---------- per-answer citation labels ----------

// kbCite numbers the passages given to the model in one answer ([K1], [K2] …) and remembers them,
// so the reply's citations can be turned back into source links.
type kbCite struct {
	byLabel map[string]*kbChunk
	byID    map[string]string
	n       int
}

func newKBCite() *kbCite { return &kbCite{byLabel: map[string]*kbChunk{}, byID: map[string]string{}} }

func (k *kbCite) label(c *kbChunk) string {
	if l, has := k.byID[c.ID]; has {
		return l
	}
	k.n++
	l := fmt.Sprintf("K%d", k.n)
	k.byID[c.ID], k.byLabel[l] = l, c
	return l
}

// passages formats hits for the model, each with its label, source and verification note.
func (k *kbCite) passages(hits []kbHit) []map[string]string {
	out := []map[string]string{}
	for _, h := range hits {
		out = append(out, map[string]string{
			"label": k.label(h.kbChunk), "title": h.Title, "text": h.Text, "source": h.Source, "url": h.URL, "verification": h.Verification,
		})
	}
	return out
}

var kbCiteRe = regexp.MustCompile(`\[(K\d+)\]`)

type kbSource struct {
	Label        string `json:"label"`
	Title        string `json:"title"`
	Source       string `json:"source"`
	URL          string `json:"url"`
	Verification string `json:"verification"`
}

// cited lists the passages a reply cites, in the order first cited.
func (k *kbCite) cited(reply string) []kbSource {
	out := []kbSource{}
	seen := map[string]bool{}
	for _, m := range kbCiteRe.FindAllStringSubmatch(reply, -1) {
		if c := k.byLabel[m[1]]; c != nil && !seen[m[1]] {
			seen[m[1]] = true
			out = append(out, kbSource{Label: m[1], Title: c.Title, Source: c.Source, URL: c.URL, Verification: c.Verification})
		}
	}
	return out
}

// knowledgeFS is used by tests to list the embedded files.
func knowledgeFS() fs.FS { sub, _ := fs.Sub(knowledgeFiles, "data/knowledge"); return sub }

// index counts the passage's words. The title counts twice, so a passage about "ADT 43" outranks one that only
// mentions it.
func (c *kbChunk) index() {
	toks := kbTokens(c.Title + " " + c.Title + " " + c.Text + " " + c.Source)
	c.tf = map[string]int{}
	for _, t := range toks {
		c.tf[t]++
	}
	c.len = len(toks)
}
