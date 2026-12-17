package app

import (
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

type claims struct {
	Role string `json:"role"`
	jwt.RegisteredClaims
}

func (s *Server) issueToken(u *User) (string, error) {
	now := time.Now()
	t := jwt.NewWithClaims(jwt.SigningMethodHS256, claims{
		Role: u.Role,
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   u.NvID,
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(s.cfg.SessionTTL)),
			Issuer:    "namma-vivasayee",
		},
	})
	return t.SignedString([]byte(s.cfg.JWTSecret))
}

// parseToken returns the NV ID inside a valid session token.
func (s *Server) parseToken(raw string) (string, bool) {
	var cl claims
	t, err := jwt.ParseWithClaims(raw, &cl, func(t *jwt.Token) (any, error) { return []byte(s.cfg.JWTSecret), nil },
		jwt.WithValidMethods([]string{"HS256"}), jwt.WithIssuer("namma-vivasayee"))
	if err != nil || !t.Valid || !reNVID.MatchString(cl.Subject) {
		return "", false
	}
	return cl.Subject, true
}

// requireUser loads the signed-in user into the context as "user".
func (s *Server) requireUser(c *gin.Context) {
	raw := strings.TrimPrefix(c.GetHeader("Authorization"), "Bearer ")
	nvID, valid := s.parseToken(raw)
	if !valid {
		fail(c, http.StatusUnauthorized, "Please sign in to continue")
		return
	}
	u, err := s.userByNvID(c, nvID)
	if err != nil || u == nil {
		fail(c, http.StatusUnauthorized, "Please sign in to continue")
		return
	}
	if msg := signInBlocked(u); msg != "" {
		fail(c, http.StatusForbidden, msg)
		return
	}
	c.Set("user", u)
	c.Next()
}

// requireApproved: posting things other members see (Trending posts, promotions, buy & sell listings)
// waits until an administrator has accepted the account.
func (s *Server) requireApproved(c *gin.Context) {
	if me(c).Status == "pending" {
		fail(c, http.StatusForbidden, "Your account is waiting for approval by Namma Vivasayee. You can post once it is approved.")
		return
	}
	c.Next()
}

func me(c *gin.Context) *User { return c.MustGet("user").(*User) }

func (s *Server) requireRole(c *gin.Context) {
	switch c.Param("role") {
	case "general", "farmer", "manufacturer", "entrepreneur":
		c.Next()
	default:
		fail(c, http.StatusNotFound, "Unknown user type")
	}
}
