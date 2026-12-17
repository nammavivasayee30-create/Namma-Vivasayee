package app

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"math/big"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

// User is the JSON shape the React app expects (camelCase).
type User struct {
	Role        string    `json:"role"`
	NvID        string    `json:"nvId"`
	Name        string    `json:"name"`
	Email       string    `json:"email"`
	Phone       string    `json:"phone"`
	Phone2      string    `json:"phone2,omitempty"`
	FarmerID    string    `json:"farmerId,omitempty"`
	Location    string    `json:"location,omitempty"`
	CompanyName string    `json:"companyName,omitempty"`
	GST         string    `json:"gst,omitempty"`
	PAN         string    `json:"pan,omitempty"`
	Aadhaar     string    `json:"aadhaar,omitempty"`
	Service     string    `json:"service,omitempty"`
	Description string    `json:"description,omitempty"`
	AvatarURL   string    `json:"avatarUrl,omitempty"`
	LogoURL     string    `json:"logoUrl,omitempty"`
	Udyam       string    `json:"udyam,omitempty"`
	Website     string    `json:"website,omitempty"`
	Stage       string    `json:"stage,omitempty"`
	District    string    `json:"district,omitempty"`
	State       string    `json:"state,omitempty"`
	Status      string    `json:"status"`
	StatusNote  string    `json:"statusNote,omitempty"`
	CreatedAt   time.Time `json:"createdAt"`
	// PostPermission is "none", "requested" or "allowed": Trending Vivasayee uploads need an admin's permission.
	PostPermission string `json:"postPermission"`
}

const userCols = `role, nv_id, name, email, phone, coalesce(phone2,''), coalesce(farmer_id,''), coalesce(location,''),
  coalesce(company_name,''), coalesce(gst,''), coalesce(pan,''), coalesce(aadhaar,''), coalesce(service,''),
  coalesce(description,''), coalesce(avatar_url,''), coalesce(logo_url,''), coalesce(udyam,''), coalesce(website,''),
  coalesce(stage,''), coalesce(district,''), coalesce(state,''), status, coalesce(status_note,''), created_at,
  coalesce(post_permission,'none')`

func scanUser(row pgx.Row) (*User, error) {
	var u User
	err := row.Scan(&u.Role, &u.NvID, &u.Name, &u.Email, &u.Phone, &u.Phone2, &u.FarmerID, &u.Location,
		&u.CompanyName, &u.GST, &u.PAN, &u.Aadhaar, &u.Service, &u.Description, &u.AvatarURL, &u.LogoURL,
		&u.Udyam, &u.Website, &u.Stage, &u.District, &u.State, &u.Status, &u.StatusNote, &u.CreatedAt, &u.PostPermission)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err // never hand back a half-filled user on a database error
	}
	return &u, nil
}

type userCacheEntry struct {
	user      *User
	expiresAt time.Time
}

var userMemCache = struct {
	mu    sync.RWMutex
	items map[string]userCacheEntry
}{
	items: make(map[string]userCacheEntry),
}

const userMemTTL = 30 * time.Second

func invalidateUserCache(nvID string) {
	if nvID == "" {
		return
	}
	userMemCache.mu.Lock()
	delete(userMemCache.items, nvID)
	userMemCache.mu.Unlock()
}

func (s *Server) userByNvID(ctx context.Context, nvID string) (*User, error) {
	userMemCache.mu.RLock()
	if e, ok := userMemCache.items[nvID]; ok && time.Now().Before(e.expiresAt) {
		userCopy := *e.user
		userMemCache.mu.RUnlock()
		return &userCopy, nil
	}
	userMemCache.mu.RUnlock()

	u, err := scanUser(s.db.QueryRow(ctx, `select `+userCols+` from users where nv_id = $1`, nvID))
	if err == nil && u != nil {
		userCopy := *u
		userMemCache.mu.Lock()
		userMemCache.items[nvID] = userCacheEntry{user: &userCopy, expiresAt: time.Now().Add(userMemTTL)}
		userMemCache.mu.Unlock()
	}
	return u, err
}

func (s *Server) userByEmail(ctx context.Context, email string) (*User, error) {
	// Capital letters never matter in an email (see migration 018_email_case.sql).
	return scanUser(s.db.QueryRow(ctx, `select `+userCols+` from users where lower(email) = lower($1)`, strings.TrimSpace(email)))
}

// userByPhone finds an account that already uses this 10-digit mobile number (app and website share one users table).
func (s *Server) userByPhone(ctx context.Context, phone string) (*User, error) {
	return scanUser(s.db.QueryRow(ctx, `select `+userCols+` from users where phone = $1 order by created_at limit 1`, strings.TrimSpace(phone)))
}

// generateCandidateID creates a 6-digit unique ID with the role prefix:
// Farmer: NV-123456
// Manufacturer: MF-123456
// Agri Entrepreneur: E-123456
// General User: GU-123456
func generateCandidateID(role string) string {
	prefix := "GU"
	switch role {
	case "farmer":
		prefix = "NV"
	case "manufacturer":
		prefix = "MF"
	case "entrepreneur":
		prefix = "E"
	}
	v, _ := rand.Int(rand.Reader, big.NewInt(900000))
	num := v.Int64() + 100000
	return fmt.Sprintf("%s-%06d", prefix, num)
}

// insertUser creates the account with a unique ID, handling simultaneous registrations safely by retrying on collision.
func (s *Server) insertUser(ctx context.Context, u *User) (*User, error) {
	const maxRetries = 10
	var lastErr error
	for attempt := 0; attempt < maxRetries; attempt++ {
		candidateID := generateCandidateID(u.Role)
		row := s.db.QueryRow(ctx, `
			insert into users (nv_id, role, name, email, phone, phone2, farmer_id, location, company_name, gst, pan, aadhaar,
			                   service, description, avatar_url, logo_url, udyam, website, stage, district, state, status)
			values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
			returning `+userCols,
			candidateID, u.Role, u.Name, u.Email, u.Phone, nullable(u.Phone2), nullable(u.FarmerID), nullable(u.Location), nullable(u.CompanyName),
			nullable(u.GST), nullable(u.PAN), nullable(u.Aadhaar), nullable(u.Service), nullable(u.Description),
			nullable(u.AvatarURL), nullable(u.LogoURL), nullable(u.Udyam), nullable(u.Website), nullable(u.Stage),
			nullable(u.District), nullable(u.State), s.newAccountStatus(u.Role))

		created, err := scanUser(row)
		if err == nil {
			return created, nil
		}

		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			// If duplicate email, do not retry; fail immediately
			if strings.Contains(pgErr.ConstraintName, "email") || strings.Contains(pgErr.Detail, "email") {
				return nil, err
			}
			// If duplicate nv_id collision, retry with a fresh random ID
			lastErr = err
			continue
		}
		return nil, err
	}
	return nil, fmt.Errorf("could not assign a unique ID after retries: %w", lastErr)
}

// newAccountStatus: farmers, manufacturers and Agri Entrepreneurs wait for an administrator to accept them
// (unless ACCOUNT_APPROVAL=off). General users are active straight away.
func (s *Server) newAccountStatus(role string) string {
	if s.cfg.AccountApproval && role != "general" {
		return "pending"
	}
	return "active"
}

// signInBlocked returns the message for accounts that may not sign in (rejected or blocked), or "".
func signInBlocked(u *User) string {
	switch u.Status {
	case "blocked":
		return "This account has been blocked. Please contact Namma Vivasayee support."
	case "rejected":
		msg := "This account was not approved by Namma Vivasayee."
		if u.StatusNote != "" {
			msg += " Reason: " + u.StatusNote + "."
		}
		return msg + " Please contact support if you think this is a mistake."
	}
	return ""
}
