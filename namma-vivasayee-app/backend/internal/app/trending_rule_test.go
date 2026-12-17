package app

import "testing"

func TestTrendingRuleProblem(t *testing.T) {
	cases := []struct {
		v, p, long int
		ok         bool
	}{
		{1, 0, 0, true}, {2, 0, 0, true}, {0, 5, 0, true}, {2, 5, 0, true}, {0, 1, 0, true},
		{3, 0, 0, false}, {0, 6, 0, false}, {0, 0, 0, false}, {1, 0, 1, false},
	}
	for _, c := range cases {
		if got := trendingRuleProblem(c.v, c.p, c.long) == ""; got != c.ok {
			t.Errorf("videos=%d photos=%d long=%d: ok=%v want %v", c.v, c.p, c.long, got, c.ok)
		}
	}
}
