package app

import (
	"bytes"
	"context"
	"crypto/tls"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net"
	"net/http"
	"net/mail"
	"net/smtp"
	"strings"
	"time"
)

// Notifier delivers OTPs by email or SMS.
// Email uses SMTP when SMTP_HOST is set. SMS posts {"to","message"} to SMS_WEBHOOK_URL.
// When unconfigured or failed, an error is returned so callers know the delivery outcome.
type Notifier interface {
	Email(ctx context.Context, to, subject, body string) error
	SMS(ctx context.Context, to, body string) error
}

type notifier struct{ cfg Config }

func NewNotifier(cfg Config) Notifier { return &notifier{cfg: cfg} }

func (n *notifier) Email(_ context.Context, to, subject, body string) error {
	host := strings.TrimSpace(n.cfg.SMTPHost)
	if host == "" {
		log.Printf("[smtp error] SMTP_HOST is not configured; cannot deliver email to %s", maskEmail(to))
		return errors.New("smtp not configured: SMTP_HOST is empty")
	}

	port := strings.TrimSpace(n.cfg.SMTPPort)
	if port == "" {
		port = "587"
	}

	from := strings.TrimSpace(n.cfg.MailFrom)
	if from == "" {
		from = strings.TrimSpace(n.cfg.SMTPUser)
	}
	if from == "" {
		log.Printf("[smtp error] neither MAIL_FROM nor SMTP_USER is set; cannot send email to %s", maskEmail(to))
		return errors.New("smtp not configured: sender address is missing")
	}

	envelopeFrom := from
	fromHeader := from
	if parsed, err := mail.ParseAddress(from); err == nil {
		envelopeFrom = parsed.Address
		fromHeader = parsed.String()
	} else if i := strings.Index(from, "<"); i >= 0 {
		if j := strings.LastIndex(from, ">"); j > i {
			envelopeFrom = strings.TrimSpace(from[i+1 : j])
		} else {
			envelopeFrom = strings.TrimSpace(strings.Trim(from[i:], "<>"))
		}
	}

	if !strings.Contains(fromHeader, "<") {
		name := strings.TrimSpace(n.cfg.MailFromName)
		if name == "" {
			name = "Namma Vivasayee"
		}
		fromHeader = fmt.Sprintf("%s <%s>", name, envelopeFrom)
	}

	contentType := "text/plain; charset=UTF-8"
	trimmedBody := strings.TrimSpace(body)
	if strings.HasPrefix(trimmedBody, "<!") || strings.HasPrefix(trimmedBody, "<html") {
		contentType = "text/html; charset=UTF-8"
	}

	msg := "From: " + fromHeader + "\r\nTo: " + to + "\r\nSubject: " + subject +
		"\r\nMIME-Version: 1.0\r\nContent-Type: " + contentType + "\r\n\r\n" + body + "\r\n"

	user := strings.TrimSpace(n.cfg.SMTPUser)
	pass := smtpPassword(host, n.cfg.SMTPPass)

	err := sendMailWithTimeout(host, port, user, pass, envelopeFrom, []string{to}, []byte(msg), 15*time.Second)
	if err != nil {
		log.Printf("[smtp error] delivery failed to %s via %s:%s: %v", maskEmail(to), host, port, err)
		return err
	}
	log.Printf("[smtp] email successfully delivered to %s via %s:%s", maskEmail(to), host, port)
	return nil
}

func sendMailWithTimeout(host, port, user, pass, from string, to []string, msg []byte, timeout time.Duration) error {
	addr := net.JoinHostPort(host, port)
	dialer := &net.Dialer{Timeout: timeout}

	var auth smtp.Auth
	if user != "" || pass != "" {
		auth = smtp.PlainAuth("", user, pass, host)
	}

	if port == "465" {
		tlsConfig := &tls.Config{ServerName: host}
		conn, err := tls.DialWithDialer(dialer, "tcp", addr, tlsConfig)
		if err != nil {
			return fmt.Errorf("tls connection to %s failed: %w", addr, err)
		}
		defer conn.Close()

		client, err := smtp.NewClient(conn, host)
		if err != nil {
			return fmt.Errorf("smtp client init failed: %w", err)
		}
		defer client.Close()

		if auth != nil {
			if ok, _ := client.Extension("AUTH"); ok {
				if err := client.Auth(auth); err != nil {
					return fmt.Errorf("smtp authentication failed: %w", err)
				}
			}
		}
		if err := client.Mail(from); err != nil {
			return fmt.Errorf("smtp MAIL FROM failed: %w", err)
		}
		for _, rcpt := range to {
			if err := client.Rcpt(rcpt); err != nil {
				return fmt.Errorf("smtp RCPT TO failed: %w", err)
			}
		}
		w, err := client.Data()
		if err != nil {
			return fmt.Errorf("smtp DATA command failed: %w", err)
		}
		if _, err := w.Write(msg); err != nil {
			_ = w.Close()
			return fmt.Errorf("smtp write data failed: %w", err)
		}
		if err := w.Close(); err != nil {
			return fmt.Errorf("smtp complete transaction failed: %w", err)
		}
		return client.Quit()
	}

	conn, err := dialer.Dial("tcp", addr)
	if err != nil {
		return fmt.Errorf("smtp connection to %s failed: %w", addr, err)
	}
	defer conn.Close()

	client, err := smtp.NewClient(conn, host)
	if err != nil {
		return fmt.Errorf("smtp client init failed: %w", err)
	}
	defer client.Close()

	if ok, _ := client.Extension("STARTTLS"); ok {
		tlsConfig := &tls.Config{ServerName: host}
		if err := client.StartTLS(tlsConfig); err != nil {
			return fmt.Errorf("smtp STARTTLS failed: %w", err)
		}
	}

	if auth != nil {
		if ok, _ := client.Extension("AUTH"); ok {
			if err := client.Auth(auth); err != nil {
				return fmt.Errorf("smtp authentication failed: %w", err)
			}
		}
	}

	if err := client.Mail(from); err != nil {
		return fmt.Errorf("smtp MAIL FROM failed: %w", err)
	}
	for _, rcpt := range to {
		if err := client.Rcpt(rcpt); err != nil {
			return fmt.Errorf("smtp RCPT TO failed: %w", err)
		}
	}
	w, err := client.Data()
	if err != nil {
		return fmt.Errorf("smtp DATA command failed: %w", err)
	}
	if _, err := w.Write(msg); err != nil {
		_ = w.Close()
		return fmt.Errorf("smtp write data failed: %w", err)
	}
	if err := w.Close(); err != nil {
		return fmt.Errorf("smtp complete transaction failed: %w", err)
	}
	return client.Quit()
}

func (n *notifier) SMS(ctx context.Context, to, body string) error {
	if n.cfg.SMSWebhookURL == "" {
		return errors.New("sms webhook not configured")
	}
	payload, _ := json.Marshal(map[string]string{"to": "+91" + to, "message": body})
	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	req, _ := http.NewRequestWithContext(ctx, http.MethodPost, n.cfg.SMSWebhookURL, bytes.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	if n.cfg.SMSWebhookToken != "" {
		req.Header.Set("Authorization", "Bearer "+n.cfg.SMSWebhookToken)
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode >= 300 {
		return fmt.Errorf("sms provider returned %d", res.StatusCode)
	}
	return nil
}

func otpText(code string) string {
	return code + " is your Namma Vivasayee OTP. It is valid for 5 minutes. Do not share it with anyone."
}

func otpEmailHTML(code string) string {
	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Namma Vivasayee OTP</title>
</head>
<body style="margin:0;padding:24px 16px;background-color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#222222;line-height:1.6;">
  <div style="max-width:520px;margin:0 auto;">
    <p style="margin:0 0 16px 0;font-size:15px;color:#222222;">Dear Namma Vivasayee User,</p>
    <p style="margin:0 0 14px 0;font-size:15px;color:#333333;">You are attempting to sign in or verify your Namma Vivasayee account.</p>
    <p style="margin:0 0 16px 0;font-size:15px;color:#333333;">Your One-Time Password (OTP) for validating your Namma Vivasayee request is:</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:16px 0 20px 0;">
      <tr>
        <td style="background-color:#f1f3f4;padding:14px 20px;border-radius:6px;text-align:left;">
          <span style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:32px;font-weight:700;letter-spacing:6px;color:#111111;display:inline-block;">` + code + `</span>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 6px 0;font-size:14px;color:#333333;">This OTP is valid for 5 minutes and not to be shared with anyone.</p>
    <p style="margin:0 0 22px 0;font-size:14px;color:#444444;">If you did not initiate this request, please contact Namma Vivasayee support.</p>
    <p style="margin:0 0 24px 0;font-size:14px;color:#222222;line-height:1.5;">
      Regards,<br>
      <strong style="color:#111111;">Namma Vivasayee Team</strong>
    </p>
    <p style="margin:20px 0 0 0;padding-top:14px;font-size:12px;font-style:italic;color:#666666;border-top:1px solid #eeeeee;">
      This is an auto-generated email. Do not reply to this email.
    </p>
  </div>
</body>
</html>`
}

func bookingAcceptedEmailHTML(userName, id, category, product, date, timeSlot, apptType, meetLink, instructions string) string {
	apptLabel := "Physical Appointment (On-Site / Service Centre)"
	if apptType == "online_meet" {
		apptLabel = "Online Consultation (Google Meet)"
	}
	if userName == "" {
		userName = "User"
	}

	meetBox := ""
	if apptType == "online_meet" && meetLink != "" {
		meetBox = `
    <div style="background-color:#e8f4ec;border:1px solid #c3e6cb;border-radius:8px;padding:18px;margin:20px 0;">
      <h3 style="margin:0 0 8px 0;color:#00863f;font-size:16px;">📹 Google Meet Online Consultation</h3>
      <p style="margin:0 0 14px 0;font-size:14px;color:#222222;">Please join the video meeting at your confirmed appointment time using the button below:</p>
      <a href="` + meetLink + `" target="_blank" style="display:inline-block;background-color:#009E4F;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:700;font-size:15px;">Join Google Meet Call</a>
      <p style="margin:10px 0 0 0;font-size:12px;color:#555555;">Direct Link: <a href="` + meetLink + `" style="color:#009E4F;">` + meetLink + `</a></p>
    </div>`
	}

	instBox := ""
	if instructions != "" {
		instBox = `
    <div style="background-color:#f8f9fa;border-left:4px solid #009E4F;padding:12px 16px;margin:16px 0;">
      <strong style="font-size:14px;color:#222222;">Admin Instructions / Notes:</strong>
      <p style="margin:6px 0 0 0;font-size:14px;color:#444444;">` + instructions + `</p>
    </div>`
	}

	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Slot Request is Confirmed - Namma Vivasayee</title>
</head>
<body style="margin:0;padding:24px 16px;background-color:#f4f7f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#222222;line-height:1.6;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px 24px;box-shadow:0 2px 10px rgba(0,0,0,0.06);">
    <div style="border-bottom:2px solid #009E4F;padding-bottom:14px;margin-bottom:20px;">
      <h2 style="margin:0;color:#009E4F;font-size:22px;letter-spacing:0.5px;">Namma Vivasayee</h2>
      <p style="margin:4px 0 0 0;font-size:13px;color:#666666;">Book My Slot Confirmation</p>
    </div>
    
    <p style="margin:0 0 14px 0;font-size:15px;">Dear <strong>` + userName + `</strong>,</p>
    <p style="margin:0 0 18px 0;font-size:15px;color:#333333;">Your Book My Slot appointment request has been <strong>confirmed</strong> by the Namma Vivasayee administration team.</p>

    <div style="background-color:#f9fbf9;border:1px solid #e1efe4;border-radius:8px;padding:16px;margin:16px 0;">
      <table style="width:100%;font-size:14px;border-collapse:collapse;">
        <tr><td style="padding:6px 0;color:#666666;width:40%;">Booking ID:</td><td style="padding:6px 0;font-weight:700;color:#009E4F;font-family:monospace;font-size:15px;">` + id + `</td></tr>
        <tr><td style="padding:6px 0;color:#666666;">Category:</td><td style="padding:6px 0;font-weight:600;color:#222222;">` + category + `</td></tr>
        <tr><td style="padding:6px 0;color:#666666;">Product / Service:</td><td style="padding:6px 0;font-weight:600;color:#222222;">` + product + `</td></tr>
        <tr><td style="padding:6px 0;color:#666666;">Confirmed Date:</td><td style="padding:6px 0;font-weight:600;color:#222222;">` + date + `</td></tr>
        <tr><td style="padding:6px 0;color:#666666;">Confirmed Time:</td><td style="padding:6px 0;font-weight:600;color:#222222;">` + timeSlot + `</td></tr>
        <tr><td style="padding:6px 0;color:#666666;">Appointment Type:</td><td style="padding:6px 0;font-weight:600;color:#222222;">` + apptLabel + `</td></tr>
        <tr><td style="padding:6px 0;color:#666666;">Status:</td><td style="padding:6px 0;font-weight:700;color:#00863f;">ACCEPTED</td></tr>
      </table>
    </div>

    ` + meetBox + `
    ` + instBox + `

    <div style="margin:24px 0 16px 0;padding:16px;background-color:#fbfcfb;border:1px solid #eeeeee;border-radius:8px;font-size:13px;color:#444444;">
      <strong style="color:#222222;">For more details, contact us:</strong><br>
      📞 Phone: <a href="tel:+918148402208" style="color:#009E4F;text-decoration:none;font-weight:600;">+91 81484 02208</a><br>
      ✉️ Email: <a href="mailto:nammavivasayee30@gmail.com" style="color:#009E4F;text-decoration:none;font-weight:600;">nammavivasayee30@gmail.com</a>
    </div>

    <p style="margin:20px 0 0 0;font-size:14px;color:#222222;line-height:1.5;">
      Regards,<br>
      <strong style="color:#009E4F;">Namma Vivasayee Team</strong>
    </p>
    <p style="margin:22px 0 0 0;padding-top:14px;font-size:12px;font-style:italic;color:#777777;border-top:1px solid #eeeeee;">
      This is an automated notification from Namma Vivasayee. Please do not reply directly to this email.
    </p>
  </div>
</body>
</html>`
}

func bookingRejectedEmailHTML(userName, id, category, product, reason string) string {
	if userName == "" {
		userName = "User"
	}
	reasonBox := ""
	if reason != "" {
		reasonBox = `
    <div style="background-color:#fff5f5;border-left:4px solid #dc3545;padding:12px 16px;margin:16px 0;">
      <strong style="font-size:14px;color:#721c24;">Reason for Decline:</strong>
      <p style="margin:6px 0 0 0;font-size:14px;color:#495057;">` + reason + `</p>
    </div>`
	}

	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Update on Your Slot Request - Namma Vivasayee</title>
</head>
<body style="margin:0;padding:24px 16px;background-color:#f4f7f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#222222;line-height:1.6;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px 24px;box-shadow:0 2px 10px rgba(0,0,0,0.06);">
    <div style="border-bottom:2px solid #dc3545;padding-bottom:14px;margin-bottom:20px;">
      <h2 style="margin:0;color:#009E4F;font-size:22px;letter-spacing:0.5px;">Namma Vivasayee</h2>
      <p style="margin:4px 0 0 0;font-size:13px;color:#666666;">Book My Slot Status Update</p>
    </div>
    
    <p style="margin:0 0 14px 0;font-size:15px;">Dear <strong>` + userName + `</strong>,</p>
    <p style="margin:0 0 18px 0;font-size:15px;color:#333333;">We regret to inform you that your Book My Slot appointment request could not be confirmed at this time.</p>

    <div style="background-color:#fcfcfc;border:1px solid #eeeeee;border-radius:8px;padding:16px;margin:16px 0;">
      <table style="width:100%;font-size:14px;border-collapse:collapse;">
        <tr><td style="padding:6px 0;color:#666666;width:40%;">Booking ID:</td><td style="padding:6px 0;font-weight:700;color:#222222;font-family:monospace;font-size:15px;">` + id + `</td></tr>
        <tr><td style="padding:6px 0;color:#666666;">Category:</td><td style="padding:6px 0;font-weight:600;color:#222222;">` + category + `</td></tr>
        <tr><td style="padding:6px 0;color:#666666;">Product / Service:</td><td style="padding:6px 0;font-weight:600;color:#222222;">` + product + `</td></tr>
        <tr><td style="padding:6px 0;color:#666666;">Status:</td><td style="padding:6px 0;font-weight:700;color:#dc3545;">REJECTED</td></tr>
      </table>
    </div>

    ` + reasonBox + `

    <p style="margin:16px 0;font-size:14px;color:#444444;">
      You are welcome to choose an alternative date or time and submit a new request on the Book My Slot page.
    </p>

    <div style="margin:24px 0 16px 0;padding:16px;background-color:#fbfcfb;border:1px solid #eeeeee;border-radius:8px;font-size:13px;color:#444444;">
      <strong style="color:#222222;">For more details or assistance, contact us:</strong><br>
      📞 Phone: <a href="tel:+918148402208" style="color:#009E4F;text-decoration:none;font-weight:600;">+91 81484 02208</a><br>
      ✉️ Email: <a href="mailto:nammavivasayee30@gmail.com" style="color:#009E4F;text-decoration:none;font-weight:600;">nammavivasayee30@gmail.com</a>
    </div>

    <p style="margin:20px 0 0 0;font-size:14px;color:#222222;line-height:1.5;">
      Regards,<br>
      <strong style="color:#009E4F;">Namma Vivasayee Team</strong>
    </p>
    <p style="margin:22px 0 0 0;padding-top:14px;font-size:12px;font-style:italic;color:#777777;border-top:1px solid #eeeeee;">
      This is an automated notification from Namma Vivasayee. Please do not reply directly to this email.
    </p>
  </div>
</body>
</html>`
}

// smtpPassword: Google shows app passwords as four groups ("abcd efgh ijkl mnop") but they contain no spaces,
// so for Gmail the spaces are removed. Other providers' passwords are used as written (trimmed).
func smtpPassword(host, pass string) string {
	pass = strings.TrimSpace(pass)
	if strings.HasSuffix(strings.ToLower(host), "gmail.com") || strings.HasSuffix(strings.ToLower(host), "googlemail.com") {
		pass = strings.Join(strings.Fields(pass), "")
	}
	return pass
}

// MailStatus describes the OTP email setup for the startup log (no secrets).
func MailStatus(cfg Config) string {
	host := strings.TrimSpace(cfg.SMTPHost)
	if host == "" {
		return "email OTP is NOT configured (SMTP_HOST is empty) — sign-in and sign-up OTPs will fail"
	}
	from := strings.TrimSpace(cfg.MailFrom)
	if from == "" {
		from = strings.TrimSpace(cfg.SMTPUser)
	}
	missing := []string{}
	if strings.TrimSpace(cfg.SMTPUser) == "" {
		missing = append(missing, "SMTP_USER")
	}
	if strings.TrimSpace(cfg.SMTPPass) == "" {
		missing = append(missing, "SMTP_PASS")
	}
	if from == "" {
		missing = append(missing, "MAIL_FROM")
	}
	port := strings.TrimSpace(cfg.SMTPPort)
	if port == "" {
		port = "587"
	}
	s := fmt.Sprintf("email OTP via %s:%s as %s", host, port, maskEmail(addrOnly(from)))
	if len(missing) > 0 {
		s += " — missing " + strings.Join(missing, ", ")
	}
	if cfg.SMSWebhookURL == "" {
		s += "; SMS OTP off (SMS_WEBHOOK_URL empty)"
	}
	return s
}

func addrOnly(from string) string {
	if a, err := mail.ParseAddress(from); err == nil {
		return a.Address
	}
	return from
}
