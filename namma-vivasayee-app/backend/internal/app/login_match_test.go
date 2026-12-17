package app

import (
	"strings"
	"testing"
)

func TestNormalizeID(t *testing.T) {
	cases := map[string]string{"nv-020010": "NV-020010", "NV020010": "NV-020010", " nv 020010 ": "NV-020010",
		"AE-484442": "E-484442", "ae484442": "E-484442", "e-484442": "E-484442", "mf005010": "MF-005010", "junk": "JUNK"}
	for in, want := range cases {
		if got := normalizeID(in); got != want {
			t.Errorf("normalizeID(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestLoginMismatch(t *testing.T) {
	f := &User{Role: "farmer", NvID: "NV-020010"}
	if loginMismatch(f, "farmer", normalizeID("nv020010")) != "" {
		t.Fatal("matching farmer rejected")
	}
	if m := loginMismatch(nil, "farmer", "NV-020010"); !strings.Contains(m, "No account") {
		t.Fatal(m)
	}
	if m := loginMismatch(f, "manufacturer", "MF-000001"); !strings.Contains(m, "registered as a Farmer") {
		t.Fatal(m)
	}
	if m := loginMismatch(f, "farmer", "NV-999999"); !strings.Contains(m, "does not match") {
		t.Fatal(m)
	}
	e := &User{Role: "entrepreneur", NvID: "E-484442"}
	if loginMismatch(e, "entrepreneur", normalizeID("AE-484442")) != "" {
		t.Fatal("AE- form rejected")
	}
}
