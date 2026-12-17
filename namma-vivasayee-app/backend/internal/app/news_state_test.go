package app

import "testing"

func TestWithState(t *testing.T) {
	got := withState(`(farmers OR crop) when:7d`, "தமிழ்நாடு", "Tamil Nadu")
	want := `(farmers OR crop) ("தமிழ்நாடு" OR "Tamil Nadu") when:7d`
	if got != want {
		t.Fatalf("got %s", got)
	}
	if withState(`(farmers) when:7d`, "Kerala", "Kerala") != `(farmers) ("Kerala") when:7d` {
		t.Fatal("duplicate names should appear once")
	}
	if len(indiaStates) != 36 {
		t.Fatalf("want 36 states and union territories, got %d", len(indiaStates))
	}
}
