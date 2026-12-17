package app

import (
	"strings"
	"testing"
)

func TestSmtpPasswordAndStatus(t *testing.T) {
	if got := smtpPassword("smtp.gmail.com", " abcd efgh ijkl mnop "); got != "abcdefghijklmnop" {
		t.Fatalf("gmail app password spaces not removed: %q", got)
	}
	if got := smtpPassword("mail.example.com", " pa ss "); got != "pa ss" {
		t.Fatalf("other providers must keep inner spaces: %q", got)
	}
	st := MailStatus(Config{SMTPHost: "smtp.gmail.com", SMTPPort: "587", SMTPUser: "nammavivasayee30@gmail.com", SMTPPass: "p", MailFrom: "Namma Vivasayee <nammavivasayee30@gmail.com>"})
	if !strings.Contains(st, "smtp.gmail.com:587") || strings.Contains(st, "missing") || strings.Contains(st, "nammavivasayee30@") {
		t.Fatalf("status: %s", st)
	}
	if st := MailStatus(Config{}); !strings.Contains(st, "NOT configured") {
		t.Fatalf("empty status: %s", st)
	}
}
