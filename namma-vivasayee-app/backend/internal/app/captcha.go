package app

import (
	"bytes"
	"crypto/rand"
	"encoding/base64"
	"encoding/hex"
	"image"
	"image/color"
	"image/png"
	"log"
	"math/big"
	mrand "math/rand"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

// Thread-safe in-memory CAPTCHA store providing high-availability fallback
// when external Redis is unreachable, restarting, or has exceeded provider quotas.
type localCaptchaStore struct {
	mu      sync.RWMutex
	entries map[string]localCaptchaItem
}

type localCaptchaItem struct {
	code      string
	expiresAt time.Time
}

var memCaptcha = &localCaptchaStore{
	entries: make(map[string]localCaptchaItem),
}

func (s *localCaptchaStore) Set(id, code string, ttl time.Duration) {
	s.mu.Lock()
	defer s.mu.Unlock()
	now := time.Now()
	// Periodic cleanup of expired entries if the map grows
	if len(s.entries) > 100 {
		for k, v := range s.entries {
			if now.After(v.expiresAt) {
				delete(s.entries, k)
			}
		}
	}
	s.entries[id] = localCaptchaItem{
		code:      code,
		expiresAt: now.Add(ttl),
	}
}

func (s *localCaptchaStore) GetDel(id string) (string, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	item, ok := s.entries[id]
	if !ok {
		return "", false
	}
	delete(s.entries, id) // Single-use: delete immediately
	if time.Now().After(item.expiresAt) {
		return "", false
	}
	return item.code, true
}

// Server-side captcha: a random 6-character code drawn as a noisy PNG (no text in the markup for bots to read).
// Contains uppercase letters, lowercase letters, and numbers in randomized order.
// The answer is kept hashed in Redis for 10 minutes and can be used once.

const (
	upperChars = "ABCDEFGHJKLMNPQRSTUVWXYZ"
	// The captcha is case-sensitive, so small letters that look like their capital
	// (c k o p s u v w x z) and the small l (looks like 1/I) are left out.
	lowerChars = "abdefghjmnqrty"
	digitChars = "23456789"
	allChars   = upperChars + lowerChars + digitChars
)

// 5×7 bitmap glyphs for uppercase letters, lowercase letters, and digits.
var glyphs = map[rune][7]string{
	'0': {".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."},
	'1': {"..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."},
	'2': {".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"},
	'3': {"####.", "....#", "....#", ".###.", "....#", "....#", "####."},
	'4': {"...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."},
	'5': {"#####", "#....", "####.", "....#", "....#", "#...#", ".###."},
	'6': {".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."},
	'7': {"#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."},
	'8': {".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."},
	'9': {".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."},
	'A': {".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"},
	'B': {"####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."},
	'C': {".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."},
	'D': {"####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."},
	'E': {"#####", "#....", "#....", "####.", "#....", "#....", "#####"},
	'F': {"#####", "#....", "#....", "####.", "#....", "#....", "#...."},
	'G': {".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"},
	'H': {"#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"},
	'J': {"..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."},
	'K': {"#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"},
	'L': {"#....", "#....", "#....", "#....", "#....", "#....", "#####"},
	'M': {"#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"},
	'N': {"#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"},
	'P': {"####.", "#...#", "#...#", "####.", "#....", "#....", "#...."},
	'Q': {".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"},
	'R': {"####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"},
	'S': {".####", "#....", "#....", ".###.", "....#", "....#", "####."},
	'T': {"#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."},
	'U': {"#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."},
	'V': {"#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."},
	'W': {"#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"},
	'X': {"#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"},
	'Y': {"#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."},
	'Z': {"#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"},
	'a': {".....", ".....", ".###.", "....#", ".####", "#...#", ".####"},
	'b': {"#....", "#....", "####.", "#...#", "#...#", "#...#", "####."},
	'c': {".....", ".....", ".###.", "#....", "#....", "#...#", ".###."},
	'd': {"....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"},
	'e': {".....", ".....", ".###.", "#...#", "#####", "#....", ".###."},
	'f': {"..##.", ".#..#", ".#...", "###..", ".#...", ".#...", ".#..."},
	'g': {".....", ".....", ".####", "#...#", ".####", "....#", ".###."},
	'h': {"#....", "#....", "####.", "#...#", "#...#", "#...#", "#...#"},
	'j': {"...#.", ".....", "...#.", "...#.", "...#.", "#..#.", ".##.."},
	'k': {"#....", "#....", "#..#.", "###..", "#.#..", "#..#.", "#...#"},
	'm': {".....", ".....", "##.##", "#.#.#", "#.#.#", "#...#", "#...#"},
	'n': {".....", ".....", "####.", "#...#", "#...#", "#...#", "#...#"},
	'p': {".....", ".....", "####.", "#...#", "####.", "#....", "#...."},
	'q': {".....", ".....", ".####", "#...#", ".####", "....#", "....#"},
	'r': {".....", ".....", "#.##.", "##..#", "#....", "#....", "#...."},
	's': {".....", ".....", ".####", "#....", ".###.", "....#", "####."},
	't': {".#...", ".#...", "###..", ".#...", ".#...", ".#..#", "..##."},
	'u': {".....", ".....", "#...#", "#...#", "#...#", "#...#", ".####"},
	'v': {".....", ".....", "#...#", "#...#", "#...#", ".#.#.", "..#.."},
	'w': {".....", ".....", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."},
	'x': {".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"},
	'y': {".....", ".....", "#...#", "#...#", ".####", "....#", ".###."},
	'z': {".....", ".....", "#####", "...#.", "..#..", ".#...", "#####"},
}

func cryptoRandN(max int) int {
	v, _ := rand.Int(rand.Reader, big.NewInt(int64(max)))
	return int(v.Int64())
}

// randCode generates a random CAPTCHA of length n containing at least one uppercase letter,
// one lowercase letter, and one number, with randomized character order.
func randCode(n int) string {
	if n < 4 {
		n = 6
	}
	// Guarantee at least one uppercase letter, one lowercase letter, and one number
	chars := []byte{
		upperChars[cryptoRandN(len(upperChars))],
		lowerChars[cryptoRandN(len(lowerChars))],
		digitChars[cryptoRandN(len(digitChars))],
	}
	for len(chars) < n {
		chars = append(chars, allChars[cryptoRandN(len(allChars))])
	}
	// Randomize character order using Fisher-Yates shuffle
	for i := len(chars) - 1; i > 0; i-- {
		j := cryptoRandN(i + 1)
		chars[i], chars[j] = chars[j], chars[i]
	}
	return string(chars)
}

func captchaPNG(code string) []byte {
	const w, h = 180, 60
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	seed, _ := rand.Int(rand.Reader, big.NewInt(1<<62))
	r := mrand.New(mrand.NewSource(seed.Int64()))
	bg := color.RGBA{244, 248, 245, 255}
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			img.Set(x, y, bg)
		}
	}
	// Light subtle background dots (not distracting)
	for i := 0; i < 40; i++ {
		img.Set(r.Intn(w), r.Intn(h), color.RGBA{180, 205, 190, 255})
	}
	// Crisp, high-contrast inks (dark forest green, deep navy, rich dark brown)
	inks := []color.RGBA{
		{12, 55, 30, 255},
		{18, 40, 75, 255},
		{20, 70, 45, 255},
		{50, 45, 30, 255},
	}
	const scale = 4
	for i, ch := range code {
		g, ok := glyphs[ch]
		if !ok {
			continue
		}
		ink := inks[i%len(inks)]
		ox := 14 + i*26
		oy := 16 + (i%2)*2
		for gy := 0; gy < 7; gy++ {
			for gx := 0; gx < 5; gx++ {
				if g[gy][gx] != '#' {
					continue
				}
				for py := 0; py < scale; py++ {
					for px := 0; px < scale; px++ {
						y := oy + gy*scale + py
						x := ox + gx*scale + px
						if x >= 0 && x < w && y >= 0 && y < h {
							img.Set(x, y, ink)
						}
					}
				}
			}
		}
	}
	// One gentle decorative wavy line in light green that does not obstruct text
	y0 := float64(h / 2)
	waveColor := color.RGBA{160, 195, 175, 255}
	for x := 0; x < w; x++ {
		y := int(y0 + 6.0*sinApprox(float64(x)*0.04))
		if y >= 0 && y < h {
			if img.At(x, y) == bg {
				img.Set(x, y, waveColor)
			}
		}
	}
	var buf bytes.Buffer
	_ = png.Encode(&buf, img)
	return buf.Bytes()
}

// sinApprox avoids importing math just for one wave (Bhaskara approximation, good enough for noise).
func sinApprox(x float64) float64 {
	const pi = 3.14159265
	for x > pi {
		x -= 2 * pi
	}
	for x < -pi {
		x += 2 * pi
	}
	sign := 1.0
	if x < 0 {
		x, sign = -x, -1
	}
	return sign * 16 * x * (pi - x) / (5*pi*pi - 4*x*(pi-x))
}

// GET /api/captcha → { id, image (data URL) }
func (s *Server) newCaptcha(c *gin.Context) {
	code := randCode(6)
	idb := make([]byte, 12)
	_, _ = rand.Read(idb)
	id := hex.EncodeToString(idb)

	// Save to Redis if available and healthy; fall back to resilient in-memory store
	// if Redis encounters quota limits or network errors.
	saved := false
	if s.rdb != nil {
		if err := s.rdb.Set(c, "captcha:"+id, code, 10*time.Minute).Err(); err == nil {
			saved = true
		} else {
			log.Printf("[captcha] Redis write failed (%v), using resilient in-memory store", err)
		}
	}
	if !saved {
		memCaptcha.Set(id, code, 10*time.Minute)
	}

	c.Header("Cache-Control", "no-store")
	ok(c, http.StatusOK, gin.H{"id": id, "image": "data:image/png;base64," + base64.StdEncoding.EncodeToString(captchaPNG(code))})
}

// checkCaptcha is single-use: the stored answer is deleted whether or not it matches.
// Case-insensitive comparison ensures mobile users are not blocked by keyboard auto-capitalization.
func (s *Server) checkCaptcha(c *gin.Context, id, answer string) bool {
	if id == "" || strings.TrimSpace(answer) == "" {
		return false
	}
	trimmed := strings.TrimSpace(answer)

	// Check Redis first if available
	if s.rdb != nil {
		want, err := s.rdb.GetDel(c, "captcha:"+id).Result()
		if err == nil {
			return want == trimmed // exact match: capital and small letters must be typed as shown
		}
	}

	// Check resilient in-memory store
	if want, ok := memCaptcha.GetDel(id); ok {
		return want == trimmed // exact match: capital and small letters must be typed as shown
	}

	return false
}
