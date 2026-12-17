package app

import (
	"context"
	"errors"
	"log"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
	"golang.org/x/crypto/bcrypt"
)

// Administrators sign in separately from app users: email + password (bcrypt), 12-hour session,
// and a Redis lock after repeated wrong passwords. Admin tokens use their own issuer, so a user token
// can never open an admin route and an admin token can never act as a user.
const (
	adminIssuer      = "namma-vivasayee-admin"
	adminSessionTTL  = 12 * time.Hour
	adminMaxFailures = 10
	adminLockFor     = 10 * time.Minute
)

type Admin struct {
	ID          string     `json:"id"`
	Email       string     `json:"email"`
	Name        string     `json:"name"`
	Role        string     `json:"role"`
	Active      bool       `json:"active"`
	LastLoginAt *time.Time `json:"lastLoginAt"`
	CreatedAt   time.Time  `json:"createdAt"`
}

var dummyHash, _ = HashPassword("not-a-real-password-0")

const adminCols = `id::text, email, name, role, active, last_login_at, created_at`

func scanAdmin(row pgx.Row) (*Admin, error) {
	var a Admin
	err := row.Scan(&a.ID, &a.Email, &a.Name, &a.Role, &a.Active, &a.LastLoginAt, &a.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	return &a, err
}

// HashPassword is shared with the admin CLI (cmd/admin).
func HashPassword(pw string) (string, error) {
	b, err := bcrypt.GenerateFromPassword([]byte(pw), 12)
	return string(b), err
}

// ValidAdminPassword: at least 6 characters with a letter and a digit.
func ValidAdminPassword(pw string) bool {
	if len(pw) < 6 {
		return false
	}
	hasL, hasD := false, false
	for _, r := range pw {
		switch {
		case r >= '0' && r <= '9':
			hasD = true
		case (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z'):
			hasL = true
		}
	}
	return hasL && hasD
}

func (s *Server) issueAdminToken(a *Admin) (string, error) {
	now := time.Now()
	t := jwt.NewWithClaims(jwt.SigningMethodHS256, claims{
		Role: a.Role,
		RegisteredClaims: jwt.RegisteredClaims{
			Subject: a.ID, IssuedAt: jwt.NewNumericDate(now), ExpiresAt: jwt.NewNumericDate(now.Add(adminSessionTTL)), Issuer: adminIssuer,
		},
	})
	return t.SignedString([]byte(s.cfg.JWTSecret))
}

func (s *Server) adminLogin(c *gin.Context) {
	var b struct {
		Email     string `json:"email"`
		Password  string `json:"password"`
		CaptchaID string `json:"captcha_id"`
		Captcha   string `json:"captcha"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	// Security code is checked on the server (exact capital/small letters), before the password.
	if !s.checkCaptcha(c, b.CaptchaID, b.Captcha) {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"success": false, "code": "captcha", "message": "The security code is wrong. Type it exactly as shown, with the same capital and small letters."})
		return
	}
	email := lower(b.Email)
	lockKey := "admin:fail:" + email
	if n, _ := s.rdb.Get(c, lockKey).Int(); n >= adminMaxFailures {
		fail(c, http.StatusTooManyRequests, "Too many wrong attempts. Try again in 10 minutes.")
		return
	}
	var a Admin
	var hash string
	err := s.db.QueryRow(c, `select `+adminCols+`, password_hash from admins where lower(email) = $1`, email).
		Scan(&a.ID, &a.Email, &a.Name, &a.Role, &a.Active, &a.LastLoginAt, &a.CreatedAt, &hash)
	if hash == "" {
		hash = dummyHash // compare anyway, so unknown emails take as long as wrong passwords
	}
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		// The database did not answer (slow network, pool busy): say so instead of "wrong password".
		log.Printf("[admin] login lookup failed: %v", err)
		fail(c, http.StatusServiceUnavailable, "The server could not reach the database. Please try again in a moment.")
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(hash), []byte(b.Password)) != nil || err != nil || !a.Active {
		if err == nil || errors.Is(err, pgx.ErrNoRows) {
			n, _ := s.rdb.Incr(c, lockKey).Result()
			if n == 1 {
				s.rdb.Expire(c, lockKey, adminLockFor)
			}
		}
		fail(c, http.StatusUnauthorized, "Email or password is incorrect")
		return
	}
	s.rdb.Del(c, lockKey)
	_, _ = s.db.Exec(c, `update admins set last_login_at = now() where id = $1`, a.ID)
	token, err := s.issueAdminToken(&a)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not create a session")
		return
	}
	s.audit(c, &a, "login", "admins", a.ID, nil)
	ok(c, http.StatusOK, gin.H{"token": token, "admin": a})
}

func (s *Server) requireAdmin(c *gin.Context) {
	raw := strings.TrimPrefix(c.GetHeader("Authorization"), "Bearer ")
	var cl claims
	t, err := jwt.ParseWithClaims(raw, &cl, func(t *jwt.Token) (any, error) { return []byte(s.cfg.JWTSecret), nil },
		jwt.WithValidMethods([]string{"HS256"}), jwt.WithIssuer(adminIssuer))
	if err != nil || !t.Valid {
		fail(c, http.StatusUnauthorized, "Please sign in as an administrator")
		return
	}
	a, err := s.adminByID(c, cl.Subject)
	if err != nil || a == nil || !a.Active {
		fail(c, http.StatusUnauthorized, "Please sign in as an administrator")
		return
	}
	c.Set("admin", a)
	c.Next()
}

func (s *Server) requireSuperadmin(c *gin.Context) {
	if currentAdmin(c).Role != "superadmin" {
		fail(c, http.StatusForbidden, "Only a super administrator can do this")
		return
	}
	c.Next()
}

func currentAdmin(c *gin.Context) *Admin { return c.MustGet("admin").(*Admin) }

func (s *Server) audit(ctx context.Context, a *Admin, action, entity, id string, details any) {
	if details == nil {
		details = map[string]any{}
	}
	_, _ = s.db.Exec(ctx, `insert into admin_audit_log (admin_id, action, entity, entity_id, details) values ($1::uuid, $2, $3, $4, $5)`,
		a.ID, action, entity, id, details)
}

// Admin accounts are looked up on every admin request; a 60-second memory copy saves a trip to a far database.
var adminCache = struct {
	sync.Mutex
	m map[string]adminCacheEntry
}{m: map[string]adminCacheEntry{}}

type adminCacheEntry struct {
	a  *Admin
	at time.Time
}

func (s *Server) adminByID(ctx context.Context, id string) (*Admin, error) {
	adminCache.Lock()
	e, found := adminCache.m[id]
	adminCache.Unlock()
	if found && time.Since(e.at) < time.Minute {
		return e.a, nil
	}
	a, err := scanAdmin(s.db.QueryRow(ctx, `select `+adminCols+` from admins where id::text = $1`, id))
	if err == nil && a != nil {
		adminCache.Lock()
		adminCache.m[id] = adminCacheEntry{a: a, at: time.Now()}
		adminCache.Unlock()
	}
	return a, err
}

// forgetAdmin drops a cached admin (after deactivation or a role change) so the change applies at once.
func forgetAdmin(id string) {
	adminCache.Lock()
	delete(adminCache.m, id)
	adminCache.Unlock()
}
