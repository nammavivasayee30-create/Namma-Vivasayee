package app

import (
	"context"
	"strings"
	"testing"
)

func TestNotifier_EmptySMTPHostReturnsError(t *testing.T) {
	n := NewNotifier(Config{
		SMTPHost: "",
		SMTPPort: "587",
		SMTPUser: "test@example.com",
		MailFrom: "test@example.com",
	})

	err := n.Email(context.Background(), "user@example.com", "Test Subject", "Test Body")
	if err == nil {
		t.Fatalf("expected error when SMTPHost is empty, got nil")
	}
	if !strings.Contains(err.Error(), "SMTP_HOST is empty") {
		t.Errorf("unexpected error message: %v", err)
	}
}

func TestNotifier_UnconfiguredSMSReturnsError(t *testing.T) {
	n := NewNotifier(Config{
		SMSWebhookURL: "",
	})

	err := n.SMS(context.Background(), "9876543210", "Test Body")
	if err == nil {
		t.Fatalf("expected error when SMSWebhookURL is empty, got nil")
	}
}

func TestOtpText(t *testing.T) {
	text := otpText("123456")
	if !strings.HasPrefix(text, "123456 ") {
		t.Errorf("expected otpText to start with OTP code, got %s", text)
	}
}

func TestOtpEmailHTML(t *testing.T) {
	html := otpEmailHTML("827039")
	checks := []string{
		"Dear Namma Vivasayee User,",
		"827039",
		"#f1f3f4",
		"letter-spacing",
		"This OTP is valid for 5 minutes and not to be shared with anyone.",
		"If you did not initiate this request, please contact Namma Vivasayee support.",
		"Regards,",
		"Namma Vivasayee Team",
		"This is an auto-generated email. Do not reply to this email.",
	}
	for _, check := range checks {
		if !strings.Contains(html, check) {
			t.Errorf("expected HTML template to contain %q, but was missing", check)
		}
	}
}
