package app

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
)

// Request body for all three registration forms (field names match the React RegisterPage payloads).
type registerReq struct {
	CaptchaID          string `json:"captcha_id"`
	Captcha            string `json:"captcha"`
	Name               string `json:"name"`
	Email              string `json:"email"`
	Phone              string `json:"phone"`
	Phone2             string `json:"phone2"`
	FarmerID           string `json:"farmer_id"`
	Address            string `json:"address"`
	Aadhaar            string `json:"aadhaar"`
	PAN                string `json:"pan"`
	ProfilePhoto       string `json:"profile_photo"`
	ManufacturerName   string `json:"manufacturer_name"`
	CompanyName        string `json:"company_name"`
	CompanyLocation    string `json:"company_location"`
	GSTNumber          string `json:"gst_number"`
	PANNumber          string `json:"pan_number"`
	Service            string `json:"service"`
	CompanyLogo        string `json:"company_logo"`
	CompanyDescription string `json:"company_description"`
	// Agri Entrepreneur
	EntrepreneurName string `json:"entrepreneur_name"`
	EnterpriseName   string `json:"enterprise_name"`
	EnterpriseType   string `json:"enterprise_type"`
	Stage            string `json:"stage"`
	Udyam            string `json:"udyam"`
	Website          string `json:"website"`
	District         string `json:"district"`
	State            string `json:"state"`
}

var entrepreneurStages = map[string]bool{"idea": true, "new": true, "established": true}

const pendingTTL = 30 * time.Minute

func buildUser(role string, b registerReq) (*User, string) {
	u := &User{Role: role, Email: lower(b.Email), Phone: clean(b.Phone)}
	if !reEmail.MatchString(u.Email) {
		return nil, "Please enter a valid email address"
	}
	if !rePhone.MatchString(u.Phone) {
		return nil, "Phone number must be exactly 10 digits"
	}
	aadhaar := clean(b.Aadhaar)
	if aadhaar != "" && !reAadhaar.MatchString(aadhaar) {
		return nil, "Aadhaar number must be 12 digits"
	}
	switch role {
	case "general":
		u.Name = clean(b.Name)
		if u.Name == "" {
			return nil, "Full name is required"
		}
	case "farmer":
		u.Name, u.FarmerID, u.Location, u.PAN, u.Aadhaar, u.AvatarURL = clean(b.Name), clean(b.FarmerID), clean(b.Address), upper(b.PAN), aadhaar, clean(b.ProfilePhoto)
		if u.Name == "" || u.FarmerID == "" || u.Location == "" {
			return nil, "Please fill all required fields"
		}
		if !rePAN.MatchString(u.PAN) {
			return nil, "Invalid PAN format (e.g. ABCDE1234F)"
		}
	case "manufacturer":
		u.Name, u.CompanyName, u.Location = clean(b.ManufacturerName), clean(b.CompanyName), clean(b.CompanyLocation)
		u.Phone2, u.GST, u.PAN, u.Aadhaar = clean(b.Phone2), upper(b.GSTNumber), upper(b.PANNumber), aadhaar
		u.Service, u.Description, u.LogoURL, u.AvatarURL = clean(b.Service), clean(b.CompanyDescription), clean(b.CompanyLogo), clean(b.ProfilePhoto)
		if u.Name == "" || u.CompanyName == "" || u.Location == "" || u.Service == "" {
			return nil, "Please fill all required fields"
		}
		if u.Phone2 != "" && !rePhone.MatchString(u.Phone2) {
			return nil, "Secondary phone number must be exactly 10 digits"
		}
		if !reGST.MatchString(u.GST) {
			return nil, "GST Number must be 15 alphanumeric characters"
		}
		if !rePAN.MatchString(u.PAN) {
			return nil, "Invalid PAN format (e.g. ABCDE1234F)"
		}
		if u.LogoURL == "" {
			return nil, "Company logo is required"
		}
	case "entrepreneur":
		u.Name, u.CompanyName, u.Service, u.Stage = clean(b.EntrepreneurName), clean(b.EnterpriseName), clean(b.EnterpriseType), clean(b.Stage)
		u.District, u.State, u.Location = clean(b.District), clean(b.State), clean(b.District)+", "+clean(b.State)
		u.Udyam, u.GST, u.PAN, u.Aadhaar, u.Website = upper(b.Udyam), upper(b.GSTNumber), upper(b.PANNumber), aadhaar, clean(b.Website)
		u.Description, u.LogoURL, u.AvatarURL = clean(b.CompanyDescription), clean(b.CompanyLogo), clean(b.ProfilePhoto)
		if u.Name == "" || u.CompanyName == "" || u.Service == "" || u.District == "" || u.State == "" {
			return nil, "Please fill all required fields"
		}
		if !entrepreneurStages[u.Stage] {
			return nil, "Please choose the stage of your enterprise"
		}
		if !rePAN.MatchString(u.PAN) {
			return nil, "Invalid PAN format (e.g. ABCDE1234F)"
		}
		if u.Udyam != "" && !reUdyam.MatchString(u.Udyam) {
			return nil, "Udyam number should look like UDYAM-TN-00-0000000"
		}
		if u.GST != "" && !reGST.MatchString(u.GST) {
			return nil, "GST Number must be 15 alphanumeric characters"
		}
		if len(u.Website) > 200 || len(u.Description) > 2000 {
			return nil, "Website or description is too long"
		}
	}
	return u, ""
}

type pendingItem struct {
	user      User
	expiresAt time.Time
}

type pendingStore struct {
	mu    sync.RWMutex
	items map[string]pendingItem
}

var memPending = &pendingStore{
	items: make(map[string]pendingItem),
}

func (s *Server) setPending(ctx context.Context, u *User) error {
	em := lower(u.Email)
	memPending.mu.Lock()
	memPending.items[em] = pendingItem{
		user:      *u,
		expiresAt: time.Now().Add(pendingTTL),
	}
	memPending.mu.Unlock()

	if s.rdb != nil {
		pending, err := json.Marshal(u)
		if err == nil {
			_ = s.rdb.Set(ctx, "pending:"+em, pending, pendingTTL).Err()
		}
	}
	return nil
}

func (s *Server) getPending(ctx context.Context, email string) (*User, error) {
	em := lower(email)
	if s.rdb != nil {
		if raw, err := s.rdb.Get(ctx, "pending:"+em).Bytes(); err == nil {
			var p User
			if json.Unmarshal(raw, &p) == nil {
				return &p, nil
			}
		}
	}

	memPending.mu.RLock()
	item, ok := memPending.items[em]
	memPending.mu.RUnlock()
	if ok && time.Now().Before(item.expiresAt) {
		u := item.user
		return &u, nil
	}

	return nil, nil
}

func (s *Server) delPending(ctx context.Context, email string) {
	em := lower(email)
	if s.rdb != nil {
		_ = s.rdb.Del(ctx, "pending:"+em).Err()
	}
	memPending.mu.Lock()
	delete(memPending.items, em)
	memPending.mu.Unlock()
}

// sendAuthOTP sends the OTP to the registered email address and optionally mobile number.
// The code is never included in the API reply; it reaches the user only by email / SMS.
// The request succeeds only when delivering the OTP email succeeds.
func (s *Server) sendAuthOTP(c *gin.Context, email, phone string, cooldown bool) (gin.H, bool) {
	code, err := s.newOTP(c, "auth:"+email, cooldown)
	if errors.Is(err, errCooldown) {
		fail(c, http.StatusTooManyRequests, "Please wait "+itoa(s.cooldownLeft(c, "auth:"+email))+" seconds before asking again")
		return nil, false
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not create an OTP. Please try again.")
		return nil, false
	}

	if err := s.notify.Email(c, email, "Your Namma Vivasayee OTP", otpEmailHTML(code)); err != nil {
		log.Printf("[auth] OTP email delivery to %s failed: %v", maskEmail(email), err)
		if s.cfg.Env != "development" {
			if s.rdb != nil {
				s.rdb.Del(c, "otp:auth:"+email, "otp:cd:auth:"+email)
			}
			fail(c, http.StatusBadGateway, "Could not send the OTP email right now. Please check your configuration and try again.")
			return nil, false
		}
	}

	sentTo := gin.H{
		"email": maskEmail(email),
	}

	if phone != "" && s.cfg.SMSWebhookURL != "" {
		if err := s.notify.SMS(c, phone, otpText(code)); err != nil {
			log.Printf("[auth] OTP sms to %s failed: %v", maskPhone(phone), err)
		} else {
			sentTo["phone"] = maskPhone(phone)
		}
	}

	msg := "OTP sent to your email."
	if _, hasPhone := sentTo["phone"]; hasPhone {
		msg = "OTP sent to your email and mobile number."
	}
	return gin.H{"message": msg, "sentTo": sentTo}, true
}

// userExists answers a registration for someone who already has an account (made in the app or on the website).
func userExists(c *gin.Context, field string) {
	msg := "User already exists. This email is already registered on the Namma Vivasayee app or website. Please log in with your ID."
	if field == "phone" {
		msg = "User already exists. This mobile number is already registered on the Namma Vivasayee app or website. Please log in with your ID."
	}
	c.AbortWithStatusJSON(http.StatusConflict, gin.H{"success": false, "code": "user_exists", "field": field, "message": msg})
}

func (s *Server) register(c *gin.Context) {
	var b registerReq
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	if !s.checkCaptcha(c, b.CaptchaID, b.Captcha) {
		fail(c, http.StatusBadRequest, "The security code did not match. Please try the new code.")
		return
	}
	u, msg := buildUser(c.Param("role"), b)
	if msg != "" {
		fail(c, http.StatusBadRequest, msg)
		return
	}
	existing, err := s.userByEmail(c, u.Email)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Server error during registration")
		return
	}
	if existing != nil {
		userExists(c, "email")
		return
	}
	// The mobile app and the website use the same accounts, so a mobile number already used
	// on either one cannot open a second account.
	if byPhone, err := s.userByPhone(c, u.Phone); err != nil {
		fail(c, http.StatusInternalServerError, "Server error during registration")
		return
	} else if byPhone != nil {
		userExists(c, "phone")
		return
	}
	if err := s.setPending(c, u); err != nil {
		fail(c, http.StatusInternalServerError, "Could not start registration")
		return
	}
	if out, sent := s.sendAuthOTP(c, u.Email, u.Phone, false); sent {
		ok(c, http.StatusOK, out)
	} else {
		s.delPending(c, u.Email)
	}
}

func (s *Server) login(c *gin.Context) {
	var b struct {
		Email     string `json:"email"`
		NvID      string `json:"nv_id"`
		MfID      string `json:"mf_id"`
		AeID      string `json:"ae_id"`
		CaptchaID string `json:"captcha_id"`
		Captcha   string `json:"captcha"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	if !s.checkCaptcha(c, b.CaptchaID, b.Captcha) {
		fail(c, http.StatusBadRequest, "The security code did not match. Please try the new code.")
		return
	}
	role, email := c.Param("role"), lower(b.Email)
	u, err := s.userByEmail(c, email)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Server error during login")
		return
	}
	wantAeID := b.AeID
	if strings.TrimSpace(wantAeID) == "" {
		wantAeID = b.NvID
	}
	wantID := normalizeID(map[string]string{"farmer": b.NvID, "manufacturer": b.MfID, "entrepreneur": wantAeID}[role])
	if u != nil && signInBlocked(u) != "" {
		fail(c, http.StatusForbidden, signInBlocked(u))
		return
	}
	if msg := loginMismatch(u, role, wantID); msg != "" {
		fail(c, http.StatusNotFound, msg)
		return
	}
	if out, sent := s.sendAuthOTP(c, email, u.Phone, false); sent {
		ok(c, http.StatusOK, out)
	}
}

func (s *Server) resendOTP(c *gin.Context) {
	var b struct {
		Email string `json:"email"`
	}
	_ = c.ShouldBindJSON(&b)
	email := lower(b.Email)
	if !reEmail.MatchString(email) {
		fail(c, http.StatusBadRequest, "Email is required")
		return
	}
	// Only for emails with an account or a registration in progress; the code goes to the same email and mobile.
	phone := ""
	u, err := s.userByEmail(c, email)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Server error. Please try again.")
		return
	}
	if u != nil {
		phone = u.Phone
	} else if p, _ := s.getPending(c, email); p != nil {
		phone = p.Phone
	} else {
		fail(c, http.StatusNotFound, "No account or registration found for this email")
		return
	}
	if out, sent := s.sendAuthOTP(c, email, phone, true); sent {
		out["message"] = "A new OTP has been sent."
		ok(c, http.StatusOK, out)
	}
}

func (s *Server) verifyOTP(c *gin.Context) {
	var b struct {
		Email   string `json:"email"`
		OTP     string `json:"otp"`
		Context string `json:"context"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request. Please provide email and OTP.")
		return
	}
	email := lower(strings.TrimSpace(b.Email))
	if email == "" {
		fail(c, http.StatusBadRequest, "Email is required")
		return
	}
	otpCode := clean(b.OTP)
	if len(otpCode) != 6 {
		fail(c, http.StatusBadRequest, "Please enter the complete 6-digit OTP")
		return
	}
	if msg := s.checkOTP(c, "auth:"+email, otpCode); msg != "" {
		fail(c, http.StatusBadRequest, msg)
		return
	}

	var u *User
	var err error

	pendingUser, _ := s.getPending(c, email)
	if b.Context == "register" || (pendingUser != nil && b.Context != "login") {
		if pendingUser != nil {
			targetRole := c.Param("role")
			if targetRole != "" && targetRole != "general" && pendingUser.Role != targetRole {
				pendingUser.Role = targetRole
			}
			u, err = s.insertUser(c, pendingUser)
			var pgErr *pgconn.PgError
			if errors.As(err, &pgErr) && pgErr.Code == "23505" {
				// Email was already registered, fetch the existing record
				u, err = s.userByEmail(c, email)
			}
			if err == nil && u != nil {
				s.delPending(c, email)
				link, what := "/admin/users?status="+u.Status, map[string]string{"farmer": "farmer", "manufacturer": "manufacturer", "entrepreneur": "Agri Entrepreneur", "general": "general user"}[u.Role]
				if u.Role == "farmer" {
					link = "/admin/farmers"
				}
				msg := u.Name + " (" + u.NvID + ") registered as a " + what + "."
				if u.Role == "general" {
					msg = u.Name + " registered as a general user."
				}
				if u.Status == "pending" {
					msg += " The account is waiting for approval."
				}
				s.notice(c, "farmer", "New "+what+" registration", msg, link)
			}
		} else if b.Context == "register" {
			u, err = s.userByEmail(c, email)
			if u == nil {
				fail(c, http.StatusNotFound, "Registration session expired. Please register again.")
				return
			}
		}
	}

	// Login flow or fallback lookup
	if u == nil {
		u, err = s.userByEmail(c, email)
	}

	if err != nil {
		log.Printf("[auth] Database query failed for %s: %v", maskEmail(email), err)
		fail(c, http.StatusInternalServerError, "Database error during authentication. Please try again.")
		return
	}

	if u == nil {
		fail(c, http.StatusNotFound, "No account found matching this email. Please register.")
		return
	}

	if msg := signInBlocked(u); msg != "" {
		fail(c, http.StatusForbidden, msg)
		return
	}

	token, err := s.issueToken(u)
	if err != nil {
		log.Printf("[auth] Failed to issue JWT token for %s: %v", maskEmail(email), err)
		fail(c, http.StatusInternalServerError, "Could not create session token. Please try again.")
		return
	}

	ok(c, http.StatusOK, gin.H{"message": "OTP verified successfully", "token": token, "user": u})
}

func itoa(n int) string {
	b, _ := json.Marshal(n)
	return string(b)
}

// ---------- Forgot Namma Vivasayee ID ----------
// Step 1: email + captcha → an OTP goes to the registered email and mobile number.
// The reply is the same whether or not the email has an account, so nobody can probe which emails are registered.
func (s *Server) recoverIDStart(c *gin.Context) {
	var b struct {
		Email     string `json:"email"`
		CaptchaID string `json:"captchaId"`
		Captcha   string `json:"captcha"`
	}
	_ = c.ShouldBindJSON(&b)
	email := lower(b.Email)
	if !reEmail.MatchString(email) {
		fail(c, http.StatusBadRequest, "Please enter a valid email address")
		return
	}
	if !s.checkCaptcha(c, b.CaptchaID, b.Captcha) {
		fail(c, http.StatusBadRequest, "The captcha did not match. Please try the new one.")
		return
	}
	generic := gin.H{"message": "If this email has a Namma Vivasayee account, a 6-digit code has been sent to it and to the registered mobile number."}
	u, err := s.userByEmail(c, email)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Server error. Please try again.")
		return
	}
	if u == nil || u.Status == "blocked" || u.Status == "rejected" {
		ok(c, http.StatusOK, generic)
		return
	}
	code, err := s.newOTP(c, "recover:"+email, true)
	if errors.Is(err, errCooldown) {
		fail(c, http.StatusTooManyRequests, "Please wait "+itoa(s.cooldownLeft(c, "recover:"+email))+" seconds before asking again")
		return
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not create an OTP. Please try again.")
		return
	}
	if err := s.notify.Email(c, email, "Your Namma Vivasayee OTP", otpEmailHTML(code)); err != nil {
		log.Printf("[recover] OTP email delivery failed for %s: %v", maskEmail(email), err)
	}
	if u.Phone != "" && s.cfg.SMSWebhookURL != "" {
		if err := s.notify.SMS(c, u.Phone, otpText(code)); err != nil {
			log.Printf("[recover] OTP SMS delivery failed for %s: %v", maskPhone(u.Phone), err)
		}
	}
	ok(c, http.StatusOK, generic)
}

// Step 2: the OTP proves the person owns the email; the ID is shown and also emailed.
func (s *Server) recoverIDVerify(c *gin.Context) {
	var b struct {
		Email string `json:"email"`
		OTP   string `json:"otp"`
	}
	_ = c.ShouldBindJSON(&b)
	email := lower(b.Email)
	if msg := s.checkOTP(c, "recover:"+email, clean(b.OTP)); msg != "" {
		fail(c, http.StatusBadRequest, msg)
		return
	}
	u, err := s.userByEmail(c, email)
	if err != nil || u == nil {
		fail(c, http.StatusNotFound, "Account not found")
		return
	}
	if u.Role == "general" {
		// General users have no Namma Vivasayee ID: they sign in with their email address only.
		_ = s.notify.Email(c, email, "Signing in to Namma Vivasayee",
			"Vanakkam "+u.Name+",\n\nYour account is a general user account. It does not use a Namma Vivasayee ID: choose \"General user\" on the sign-in page and enter this email address.\n\nIf you did not ask for this, please contact Namma Vivasayee support.")
		ok(c, http.StatusOK, gin.H{"nvId": nil, "role": u.Role, "name": u.Name})
		return
	}
	_ = s.notify.Email(c, email, "Your Namma Vivasayee ID",
		"Vanakkam "+u.Name+",\n\nYour Namma Vivasayee ID is "+u.NvID+".\nUse it with this email address to sign in.\n\nIf you did not ask for this, please contact Namma Vivasayee support.")
	ok(c, http.StatusOK, gin.H{"nvId": u.NvID, "role": u.Role, "name": u.Name})
}

var reLooseID = regexp.MustCompile(`^(NV|MF|AE|E|GU)\s*-?\s*(\d{6})$`)

// normalizeID accepts an ID as people type it — any case, with or without the dash, with spaces — and
// returns it as stored ("nv020010" → "NV-020010"). Agri Entrepreneur IDs are stored as "E-…"; the app has
// also shown them as "AE-…", so both forms are accepted.
func normalizeID(s string) string {
	s = strings.ToUpper(strings.Join(strings.Fields(s), ""))
	if m := reLooseID.FindStringSubmatch(s); m != nil {
		p := m[1]
		if p == "AE" {
			p = "E"
		}
		return p + "-" + m[2]
	}
	return s
}

var roleNames = map[string]string{"farmer": "Farmer", "manufacturer": "Manufacturer", "entrepreneur": "Agri Entrepreneur", "general": "General User"}
var idNames = map[string]string{"farmer": "Namma Vivasayee ID (NV-…)", "manufacturer": "Manufacturer ID (MF-…)", "entrepreneur": "Agri Entrepreneur ID (E-…)"}

// loginMismatch explains exactly what is wrong when a sign-in does not match an account ("" = it matches).
func loginMismatch(u *User, role, wantID string) string {
	switch {
	case u == nil:
		return "No account was found with this email. Check the spelling of the email, or register as a new user."
	case u.Role != role:
		return "This email is registered as a " + roleNames[u.Role] + ". Choose \"" + roleNames[u.Role] + "\" and sign in again."
	case role != "general" && normalizeID(u.NvID) != wantID:
		return "This " + idNames[role] + " does not match the email. Check the ID, or use \"Forgot your ID?\" to get it by email."
	}
	return ""
}
