package app

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"math/big"
	"net/http"
	"regexp"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

var (
	reEmail   = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`)
	rePhone   = regexp.MustCompile(`^\d{10}$`)
	rePAN     = regexp.MustCompile(`^[A-Z]{5}[0-9]{4}[A-Z]$`)
	reAadhaar = regexp.MustCompile(`^\d{12}$`)
	reGST     = regexp.MustCompile(`^[0-9A-Z]{15}$`)
	reNVID    = regexp.MustCompile(`^(NV|MF|GU|AE|E)-\d{6}$`)
	reUdyam   = regexp.MustCompile(`^UDYAM-[A-Z]{2}-\d{2}-\d{7}$`)
)

func ok(c *gin.Context, status int, data gin.H) {
	if data == nil {
		data = gin.H{}
	}
	data["success"] = true
	c.JSON(status, data)
}

func fail(c *gin.Context, status int, msg string) {
	c.AbortWithStatusJSON(status, gin.H{"success": false, "message": msg})
}

// digits returns n cryptographically random decimal digits.
func digits(n int) string {
	var b strings.Builder
	for i := 0; i < n; i++ {
		v, _ := rand.Int(rand.Reader, big.NewInt(10))
		b.WriteString(v.String())
	}
	return b.String()
}

func otpCode() string {
	v, _ := rand.Int(rand.Reader, big.NewInt(900000))
	return fmt.Sprintf("%06d", v.Int64()+100000)
}

func randomToken() string {
	b := make([]byte, 24)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func sha(s string) string {
	h := sha256.Sum256([]byte(s))
	return hex.EncodeToString(h[:])
}

func clean(s string) string { return strings.TrimSpace(s) }
func lower(s string) string { return strings.ToLower(strings.TrimSpace(s)) }
func upper(s string) string { return strings.ToUpper(strings.TrimSpace(s)) }

func nullable(s string) any {
	if strings.TrimSpace(s) == "" {
		return nil
	}
	return strings.TrimSpace(s)
}

func maskEmail(e string) string {
	parts := strings.SplitN(e, "@", 2)
	if len(parts) != 2 || len(parts[0]) < 2 {
		return e
	}
	return parts[0][:2] + strings.Repeat("•", max(1, len(parts[0])-2)) + "@" + parts[1]
}

func maskPhone(p string) string {
	if len(p) < 4 {
		return p
	}
	return "•••••• " + p[len(p)-4:]
}

var ist = time.FixedZone("IST", 5*3600+1800)

// rateLimit allows `limit` requests per window per client IP for one bucket name (stored in Redis).
func (s *Server) rateLimit(bucket string, limit int64, window time.Duration) gin.HandlerFunc {
	return func(c *gin.Context) {
		key := "rl:" + bucket + ":" + c.ClientIP()
		n, err := s.hit(c, key, window)
		if err == nil && n > limit {
			fail(c, http.StatusTooManyRequests, "Too many requests. Please try again later.")
			return
		}
		c.Next()
	}
}

// today is midnight in India Standard Time.
func today() time.Time {
	n := time.Now().In(ist)
	return time.Date(n.Year(), n.Month(), n.Day(), 0, 0, 0, 0, ist)
}
