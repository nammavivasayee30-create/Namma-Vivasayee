package app

import (
	"io/fs"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func mustKB(t *testing.T) *knowledgeBase {
	t.Helper()
	kb, err := loadKnowledge("")
	if err != nil {
		t.Fatal(err)
	}
	return kb
}

func TestKnowledgeLoadsEveryRowWithASource(t *testing.T) {
	kb := mustKB(t)
	want := map[string]int{"Crop_Guide_Extracts.csv": 7, "Variety_Stats.csv": 10, "Sorghum_Yields.csv": 3, "Irrigation_Comparisons.csv": 9,
		"Irrigation_Notes.csv": 3, "Machinery_Extracts.csv": 6, "Dataset_Sources.csv": 14, "Verified_Web_Facts.csv": 18, "agronomy.json": 24}
	got := map[string]int{}
	for _, f := range kb.files {
		got[f.File] = f.Rows
	}
	for f, n := range want {
		if got[f] != n {
			t.Errorf("%s: %d passages, want %d", f, got[f], n)
		}
	}
	if len(kb.chunks) != 94 { // 70 from the CSV files + 24 from agronomy.json
		t.Errorf("%d passages, want 94", len(kb.chunks))
	}
	for _, c := range kb.chunks {
		if !strings.HasPrefix(c.URL, "https://") || c.Title == "" || c.Text == "" || c.Verification == "" {
			t.Errorf("incomplete passage %s: %+v", c.ID, c)
		}
	}
}

func TestEveryKnowledgeCSVIsInTheManifest(t *testing.T) {
	names, _ := fs.Glob(knowledgeFS(), "*.csv")
	kb := mustKB(t)
	listed := map[string]bool{"manifest.csv": true}
	for _, f := range kb.files {
		listed[f.File] = true
	}
	for _, n := range names {
		if !listed[n] {
			t.Errorf("%s is not listed in data/knowledge/manifest.csv", n)
		}
	}
}

func TestKnowledgePassageText(t *testing.T) {
	kb := mustKB(t)
	for _, c := range kb.chunks {
		if c.ID == "Variety_Stats:7" {
			if c.Title != "Rice — ADT 43" || !strings.Contains(c.Text, "Duration (days): 110") || !strings.Contains(c.Text, "Average yield (kg/ha): 5900") {
				t.Errorf("ADT 43 passage: %q / %q", c.Title, c.Text)
			}
			if !strings.Contains(c.Verification, "cold weather") {
				t.Errorf("source note missing: %q", c.Verification)
			}
			return
		}
	}
	t.Fatal("ADT 43 passage not found")
}

func TestKnowledgeSearch(t *testing.T) {
	kb := mustKB(t)
	cases := []struct{ q, wantTop string }{
		{"What is the duration and yield of ADT 43?", "Variety_Stats:7"},
		{"adt43 yield", "Variety_Stats:7"},
		{"How much water does drip save for banana?", "Irrigation_Comparisons:2"},
		{"Rainfall in the Cauvery delta zone", "Verified_Web_Facts:5"},
		{"Which zone is Thanjavur in and how much rain?", "Verified_Web_Facts:5"},
		{"seed rate for rainfed sorghum", "Crop_Guide_Extracts:5"},
		{"CO 30 sorghum fodder yield irrigated", "Sorghum_Yields:4"},
		{"What is ICAR?", "Verified_Web_Facts:14"},
		{"chisel plough field capacity", "Machinery_Extracts:2"},
		{"groundnut sowing season Margazhipattam", "Crop_Guide_Extracts:7"},
		{"where can I download mandi prices data", "Dataset_Sources:8"},
		{"சொட்டு நீர் வாழை", "Irrigation_Comparisons:2"},      // Tamil: drip + banana
		{"நீலகிரி மழை அளவு", "Verified_Web_Facts:8"},          // Tamil: Nilgiris rainfall
		{"केला ड्रिप सिंचाई पानी बचत", "Agronomy:irr/banana"}, // Hindi: TNAU banana irrigation first, the drip trial next
		{"hill soils phosphorus", "Verified_Web_Facts:12"},
	}
	for _, tc := range cases {
		hits := kb.Search(tc.q, 5)
		if len(hits) == 0 {
			t.Errorf("%q: no hits, want %s", tc.q, tc.wantTop)
			continue
		}
		if hits[0].ID != tc.wantTop {
			var ids []string
			for _, h := range hits {
				ids = append(ids, h.ID+" "+h.Title)
			}
			t.Errorf("%q: top %s, want %s; got %v", tc.q, hits[0].ID, tc.wantTop, ids)
		}
	}
	if h := kb.Search("केला ड्रिप सिंचाई पानी बचत", 5); len(h) < 2 || h[1].ID != "Irrigation_Comparisons:2" {
		t.Errorf("Hindi banana drip: the drip-vs-surface trial should be second")
	}
	for _, q := range []string{"Who won the cricket match yesterday?", "hello", "tell me a joke about films", ""} {
		if hits := kb.Search(q, 5); len(hits) != 0 {
			t.Errorf("%q should find nothing, got %s (%.2f)", q, hits[0].ID, hits[0].Score)
		}
	}
}

func TestKnowledgeCitations(t *testing.T) {
	kb := mustKB(t)
	cite := newKBCite()
	p := cite.passages(kb.Search("ADT 43 yield", 3))
	if p[0]["label"] != "K1" {
		t.Fatalf("first label %s", p[0]["label"])
	}
	more := cite.passages(kb.Search("ADT 43 yield", 3)) // same passages keep their labels
	if more[0]["label"] != "K1" {
		t.Fatalf("label changed on second lookup: %s", more[0]["label"])
	}
	src := cite.cited("ADT 43 takes about 110 days [K1] and yields 5,900 kg/ha [K1]. Unknown [K9].")
	if len(src) != 1 || src[0].Label != "K1" || !strings.HasPrefix(src[0].URL, "https://") {
		t.Fatalf("cited: %+v", src)
	}
}

func TestKnowledgeExtraDir(t *testing.T) {
	dir := t.TempDir()
	os.WriteFile(filepath.Join(dir, "Local_Advisories.csv"), []byte("topic,advice,source_url\nBanana wilt,Remove and burn affected plants,https://example.org/a\nNo source row,ignored,\n"), 0o644)
	kb, err := loadKnowledge(dir)
	if err != nil {
		t.Fatal(err)
	}
	hits := kb.Search("banana wilt", 3)
	if len(hits) == 0 || hits[0].ID != "extra/Local_Advisories:2" || !strings.Contains(hits[0].Text, "Advice: Remove and burn") {
		t.Fatalf("extra CSV not searchable: %+v", hits)
	}
	if len(kb.chunks) != 95 {
		t.Fatalf("rows without a source URL must be skipped: %d passages", len(kb.chunks))
	}
}
