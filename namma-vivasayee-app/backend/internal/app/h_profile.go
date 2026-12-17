package app

import (
	"errors"
	"net/http"
	"strings"
	"sync"
	"time"
	"unicode"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
)

const editWindow = 10 * time.Minute

type editTokenStore struct {
	mu     sync.RWMutex
	tokens map[string]editTokenEntry
}

type editTokenEntry struct {
	nvID      string
	expiresAt time.Time
}

var localEditTokens = editTokenStore{
	tokens: make(map[string]editTokenEntry),
}

func (s *Server) getMe(c *gin.Context) { ok(c, http.StatusOK, gin.H{"user": me(c)}) }

// Step 1 of editing: send an OTP to the registered mobile number or email.
func (s *Server) editOTP(c *gin.Context) {
	u := me(c)
	var b struct {
		Channel string `json:"channel"`
	}
	_ = c.ShouldBindJSON(&b)
	channel := "email"
	if b.Channel == "phone" {
		channel = "phone"
	}
	code, err := s.newOTP(c, "edit:"+u.NvID, true)
	if errors.Is(err, errCooldown) {
		fail(c, http.StatusTooManyRequests, "Please wait "+itoa(s.cooldownLeft(c, "edit:"+u.NvID))+" seconds before asking again")
		return
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not create an OTP")
		return
	}
	sentTo := maskEmail(u.Email)
	if channel == "phone" {
		err = s.notify.SMS(c, u.Phone, otpText(code))
		sentTo = maskPhone(u.Phone)
	} else {
		err = s.notify.Email(c, u.Email, "Your Namma Vivasayee OTP", otpEmailHTML(code))
	}
	if err != nil {
		s.rdb.Del(c, "otp:edit:"+u.NvID, "otp:cd:edit:"+u.NvID)
		fail(c, http.StatusBadGateway, "Could not send the OTP. Please try the other option.")
		return
	}
	// The code is delivered only by SMS / email, never in the reply.
	ok(c, http.StatusOK, gin.H{"channel": channel, "sentTo": sentTo})
}

// Step 2: a correct OTP returns a short-lived edit token.
func (s *Server) editVerify(c *gin.Context) {
	u := me(c)
	var b struct {
		OTP string `json:"otp"`
	}
	_ = c.ShouldBindJSON(&b)

	// Clean OTP to only digits
	otpCode := strings.Map(func(r rune) rune {
		if unicode.IsDigit(r) {
			return r
		}
		return -1
	}, b.OTP)

	if msg := s.checkOTP(c, "edit:"+u.NvID, otpCode); msg != "" {
		fail(c, http.StatusBadRequest, msg)
		return
	}
	token := randomToken()

	// Store in local memory with mutex
	localEditTokens.mu.Lock()
	localEditTokens.tokens[token] = editTokenEntry{
		nvID:      u.NvID,
		expiresAt: time.Now().Add(editWindow),
	}
	localEditTokens.mu.Unlock()

	// Also store in Redis if reachable
	if s.rdb != nil {
		_ = s.rdb.Set(c, "edit:"+token, u.NvID, editWindow).Err()
	}

	ok(c, http.StatusOK, gin.H{"editToken": token, "expiresIn": int(editWindow.Seconds())})
}

// Step 3: save. PAN, Aadhaar, NV ID and role can never change (also enforced by a database trigger).
func (s *Server) updateMe(c *gin.Context) {
	u := me(c)
	var b struct {
		EditToken string            `json:"editToken"`
		Changes   map[string]string `json:"changes"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}

	var owner string
	localEditTokens.mu.RLock()
	entry, exists := localEditTokens.tokens[b.EditToken]
	localEditTokens.mu.RUnlock()
	if exists && time.Now().Before(entry.expiresAt) {
		owner = entry.nvID
	} else if s.rdb != nil {
		owner, _ = s.rdb.Get(c, "edit:"+b.EditToken).Result()
	}

	if owner == "" || owner != u.NvID {
		fail(c, http.StatusForbidden, "Please verify with OTP again before saving changes.")
		return
	}
	for _, locked := range []string{"pan", "aadhaar", "nvId", "role"} {
		if v, has := b.Changes[locked]; has {
			cur := map[string]string{"pan": u.PAN, "aadhaar": u.Aadhaar, "nvId": u.NvID, "role": u.Role}[locked]
			if v != cur {
				fail(c, http.StatusForbidden, "PAN, Aadhaar and Namma Vivasayee ID are permanent and cannot be changed.")
				return
			}
		}
	}

	next := *u
	set := func(key string, dst *string) {
		if v, has := b.Changes[key]; has {
			*dst = clean(v)
		}
	}
	set("name", &next.Name)
	set("email", &next.Email)
	set("phone", &next.Phone)
	switch u.Role {
	case "farmer":
		set("farmerId", &next.FarmerID)
		set("location", &next.Location)
		set("avatarUrl", &next.AvatarURL)
	case "manufacturer":
		set("companyName", &next.CompanyName)
		set("phone2", &next.Phone2)
		set("location", &next.Location)
		set("gst", &next.GST)
		set("service", &next.Service)
		set("description", &next.Description)
		set("avatarUrl", &next.AvatarURL)
		set("logoUrl", &next.LogoURL)
		next.GST = upper(next.GST)
	case "entrepreneur":
		set("companyName", &next.CompanyName)
		set("phone2", &next.Phone2)
		set("service", &next.Service)
		set("stage", &next.Stage)
		set("udyam", &next.Udyam)
		set("gst", &next.GST)
		set("website", &next.Website)
		set("district", &next.District)
		set("state", &next.State)
		set("description", &next.Description)
		set("avatarUrl", &next.AvatarURL)
		set("logoUrl", &next.LogoURL)
		next.GST, next.Udyam = upper(next.GST), upper(next.Udyam)
		next.Location = next.District + ", " + next.State
	}
	next.Email = lower(next.Email)
	if msg := validateProfile(u.Role, &next); msg != "" {
		fail(c, http.StatusBadRequest, msg)
		return
	}

	updated, err := scanUser(s.db.QueryRow(c, `
		update users set name=$2, email=$3, phone=$4, phone2=$5, farmer_id=$6, location=$7, company_name=$8, gst=$9,
		       service=$10, description=$11, avatar_url=$12, logo_url=$13, udyam=$14, website=$15, stage=$16, district=$17, state=$18
		where nv_id=$1 returning `+userCols,
		u.NvID, next.Name, next.Email, next.Phone, nullable(next.Phone2), nullable(next.FarmerID), nullable(next.Location),
		nullable(next.CompanyName), nullable(next.GST), nullable(next.Service), nullable(next.Description),
		nullable(next.AvatarURL), nullable(next.LogoURL), nullable(next.Udyam), nullable(next.Website), nullable(next.Stage),
		nullable(next.District), nullable(next.State)))
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		fail(c, http.StatusBadRequest, "This email is already used by another account")
		return
	}
	if err != nil || updated == nil {
		fail(c, http.StatusInternalServerError, "Could not save your changes")
		return
	}
	invalidateUserCache(u.NvID)
	localEditTokens.mu.Lock()
	delete(localEditTokens.tokens, b.EditToken)
	localEditTokens.mu.Unlock()
	if s.rdb != nil {
		_ = s.rdb.Del(c, "edit:"+b.EditToken).Err()
	}
	ok(c, http.StatusOK, gin.H{"user": updated})
}

// validateProfile checks the editable fields of an account (used by members and administrators).
func validateProfile(role string, next *User) string {
	switch {
	case next.Name == "":
		return "Name cannot be empty"
	case !reEmail.MatchString(next.Email):
		return "Please enter a valid email address"
	case !rePhone.MatchString(next.Phone):
		return "Phone number must be exactly 10 digits"
	case role == "manufacturer" && next.Phone2 != "" && !rePhone.MatchString(next.Phone2):
		return "Secondary phone number must be exactly 10 digits"
	case role == "manufacturer" && (!reGST.MatchString(next.GST) || next.CompanyName == "" || next.Location == ""):
		return "Please check company name, location and GST number"
	case role == "entrepreneur" && (next.CompanyName == "" || next.Service == "" || next.District == "" || next.State == "" || !entrepreneurStages[next.Stage]):
		return "Please check enterprise name, type, stage, district and state"
	case role == "entrepreneur" && ((next.GST != "" && !reGST.MatchString(next.GST)) || (next.Udyam != "" && !reUdyam.MatchString(next.Udyam))):
		return "Please check the GST and Udyam numbers"
	case role == "farmer" && (next.FarmerID == "" || next.Location == ""):
		return "Farmer ID and location are required"
	}
	return ""
}
