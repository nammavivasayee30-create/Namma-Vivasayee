package app

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
)

func TestCaptchaGenerationAndValidation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	// Server with nil Redis to simulate Redis failure/exhaustion
	s := &Server{}

	// Test newCaptcha
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Request = httptest.NewRequest(http.MethodGet, "/api/captcha", nil)

	s.newCaptcha(c)

	if w.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d. body: %s", w.Code, w.Body.String())
	}

	body := w.Body.String()
	if !strings.Contains(body, `"image":"data:image/png;base64,`) {
		t.Fatalf("missing image data URL in response: %s", body)
	}

	// Verify in-memory store contains the entry
	memCaptcha.mu.RLock()
	var testId string
	var testCode string
	for id, item := range memCaptcha.entries {
		testId = id
		testCode = item.code
		break
	}
	memCaptcha.mu.RUnlock()

	if testId == "" {
		t.Fatalf("expected captcha entry to be saved in memory store")
	}

	// Test invalid answer
	if s.checkCaptcha(c, testId, "WRONG1") {
		t.Fatalf("expected wrong captcha answer to fail")
	}

	// Because wrong answer consumed/deleted the single-use token:
	if s.checkCaptcha(c, testId, testCode) {
		t.Fatalf("expected consumed captcha to fail (single-use)")
	}

	// Case-sensitive: the same letters in the wrong case must fail (and use up the code).
	caseID := "test-case-id"
	memCaptcha.Set(caseID, "Ab3Cd5", 10*time.Minute)
	if s.checkCaptcha(c, caseID, "ab3cd5") {
		t.Fatalf("expected wrong capital/small letters to fail")
	}

	// Exact match succeeds; spaces around the answer are ignored.
	newId := "test-valid-id"
	memCaptcha.Set(newId, "Ab3Cd5", 10*time.Minute)
	if !s.checkCaptcha(c, newId, " Ab3Cd5 ") {
		t.Fatalf("expected exact match to succeed")
	}

	// Second check must fail (single-use)
	if s.checkCaptcha(c, newId, "Ab3Cd5") {
		t.Fatalf("expected single-use token to fail on replay")
	}

	// Every generated code mixes capital letters, small letters and numbers.
	for i := 0; i < 200; i++ {
		code := randCode(6)
		var up, low, dig bool
		for _, r := range code {
			switch {
			case r >= 'A' && r <= 'Z':
				up = true
			case r >= 'a' && r <= 'z':
				low = true
			case r >= '0' && r <= '9':
				dig = true
			}
		}
		if !up || !low || !dig {
			t.Fatalf("code %q must contain a capital letter, a small letter and a number", code)
		}
	}
}
