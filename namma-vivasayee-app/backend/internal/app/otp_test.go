package app

import (
	"context"
	"testing"
)

func TestOTPGenerationAndVerification(t *testing.T) {
	s := &Server{}
	ctx := context.Background()
	scope := "auth:testfarmer@gmail.com"

	code, err := s.newOTP(ctx, scope, false)
	if err != nil {
		t.Fatalf("expected newOTP to succeed, got %v", err)
	}
	if len(code) != 6 {
		t.Fatalf("expected 6-digit code, got %s", code)
	}

	// Test wrong code
	msg := s.checkOTP(ctx, scope, "000000")
	if msg != "The OTP is incorrect. Please check and try again." {
		t.Fatalf("expected wrong OTP message, got %s", msg)
	}

	// Test correct code
	msg = s.checkOTP(ctx, scope, code)
	if msg != "" {
		t.Fatalf("expected valid OTP verification, got %s", msg)
	}

	// Test after consumed (expired or already used)
	msg = s.checkOTP(ctx, scope, code)
	if msg == "" {
		t.Fatalf("expected code to be consumed already")
	}
}
