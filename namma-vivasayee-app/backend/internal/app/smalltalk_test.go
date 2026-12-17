package app

import (
	"strings"
	"testing"
)

func TestGreeting(t *testing.T) {
	yes := []string{"hi", "Hello!", "hey there", "good morning sir", "வணக்கம்", "नमस्ते", "thanks", "how are you?", "ನಮಸ್ಕಾರ", "നമസ്കാരം"}
	no := []string{"hi what is the price of urea", "how do I sow paddy", "fertilizer for 2 acres", "", "hello how much urea for paddy in 2 acres please"}
	for _, s := range yes {
		if !isGreeting(s) {
			t.Errorf("%q should be a greeting", s)
		}
	}
	for _, s := range no {
		if isGreeting(s) {
			t.Errorf("%q should not be a greeting", s)
		}
	}
	if r := greetingReply("hi", "en", "Murugan Selvam"); !strings.HasPrefix(r, "Vanakkam Murugan!") {
		t.Error(r)
	}
	if r := greetingReply("thanks", "ta", ""); !strings.HasPrefix(r, "மகிழ்ச்சி!") {
		t.Error(r)
	}
}
