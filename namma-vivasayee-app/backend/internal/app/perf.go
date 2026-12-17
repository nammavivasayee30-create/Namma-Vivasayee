package app

import (
	"compress/gzip"
	"context"
	"crypto/sha1"
	"encoding/hex"
	"io"
	"log"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
)

// Speed-ups for a server whose database (Supabase) and Redis (Upstash) are far away:
//   - responses are gzip-compressed (farming content shrinks from about 470 KB to a small fraction);
//   - the farming content is kept in memory and only re-read when its version in Redis changes;
//   - browsers get an ETag, so an unchanged page costs a tiny 304 reply instead of the whole body;
//   - each rate-limit check is a single Redis round trip.

// ---------- gzip ----------

var gzPool = sync.Pool{New: func() any { w, _ := gzip.NewWriterLevel(io.Discard, gzip.BestSpeed); return w }}

type gzWriter struct {
	gin.ResponseWriter
	gz      *gzip.Writer
	decided bool
	use     bool
}

// decide turns compression on for text-like bodies only, once the handler has set its headers.
func (w *gzWriter) decide() {
	if w.decided {
		return
	}
	w.decided = true
	h := w.ResponseWriter.Header()
	ct := h.Get("Content-Type")
	textual := ct == "" || strings.Contains(ct, "json") || strings.HasPrefix(ct, "text/") || strings.Contains(ct, "javascript") || strings.Contains(ct, "csv") || strings.Contains(ct, "xml")
	if !textual || h.Get("Content-Encoding") != "" || w.ResponseWriter.Status() == http.StatusNoContent || w.ResponseWriter.Status() == http.StatusNotModified {
		return
	}
	w.use = true
	h.Set("Content-Encoding", "gzip")
	h.Add("Vary", "Accept-Encoding")
	h.Del("Content-Length")
	w.gz = gzPool.Get().(*gzip.Writer)
	w.gz.Reset(w.ResponseWriter)
}

func (w *gzWriter) WriteHeader(code int) {
	w.ResponseWriter.WriteHeader(code)
}

func (w *gzWriter) Write(b []byte) (int, error) {
	w.decide()
	if !w.use {
		return w.ResponseWriter.Write(b)
	}
	return w.gz.Write(b)
}

func (w *gzWriter) WriteString(s string) (int, error) { return w.Write([]byte(s)) }

func (w *gzWriter) close() {
	if w.use && w.gz != nil {
		_ = w.gz.Close()
		gzPool.Put(w.gz)
	}
}

// Gzip compresses API replies for clients that accept it. Live updates (Server-Sent Events), uploaded
// files and audio are left alone.
func Gzip() gin.HandlerFunc {
	return func(c *gin.Context) {
		p := c.Request.URL.Path
		if !strings.Contains(c.GetHeader("Accept-Encoding"), "gzip") || c.Request.Method == http.MethodHead ||
			p == "/api/live" || strings.HasPrefix(p, "/api/files/") || p == "/api/tts" || strings.Contains(p, "/voice") {
			c.Next()
			return
		}
		w := &gzWriter{ResponseWriter: c.Writer}
		c.Writer = w
		defer w.close()
		c.Next()
	}
}

// ---------- farming content: memory cache + version ----------

const (
	vivVersionKey        = "vivasayam:version"
	vivDiskCachePath     = "vivasayam_cache.json"
	vivVersionCheckEvery = 30 * time.Second
)

type vivMemCache struct {
	mu      sync.RWMutex
	fetchMu sync.Mutex
	body    []byte
	etag    string
	version string
	checked time.Time
}

func etagOf(b []byte) string {
	h := sha1.Sum(b)
	return `"` + hex.EncodeToString(h[:10]) + `"`
}

// InitVivasayamCache pre-warms the in-memory cache from disk or DB
func (s *Server) InitVivasayamCache() {
	if data, err := os.ReadFile(vivDiskCachePath); err == nil && len(data) > 0 {
		tag := etagOf(data)
		s.vivMem.mu.Lock()
		s.vivMem.body = data
		s.vivMem.etag = tag
		s.vivMem.checked = time.Now()
		s.vivMem.mu.Unlock()
		log.Printf("[vivasayam] pre-warmed cache from disk (%d bytes)", len(data))
	} else {
		go func() {
			bgCtx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
			defer cancel()
			if b, _, err := s.vivasayamCached(bgCtx); err == nil {
				log.Printf("[vivasayam] warmed cache from db (%d bytes)", len(b))
			}
		}()
	}
}

// vivasayamCached returns the farming content and its ETag, touching the database only when an
// administrator has changed something since the copy in memory was made.
func (s *Server) vivasayamCached(ctx context.Context) ([]byte, string, error) {
	m := &s.vivMem
	m.mu.RLock()
	body, etag, ver, checked := m.body, m.etag, m.version, m.checked
	m.mu.RUnlock()

	// If warm and checked within vivVersionCheckEvery (30s), return immediately
	if body != nil && time.Since(checked) < vivVersionCheckEvery {
		return body, etag, nil
	}

	// Single-flight lock to prevent thundering herd against Redis or Postgres
	m.fetchMu.Lock()
	defer m.fetchMu.Unlock()

	// Re-check under lock in case another request updated it while waiting
	m.mu.RLock()
	body, etag, ver, checked = m.body, m.etag, m.version, m.checked
	m.mu.RUnlock()
	if body != nil && time.Since(checked) < vivVersionCheckEvery {
		return body, etag, nil
	}

	rCtx, rCancel := context.WithTimeout(ctx, 2*time.Second)
	cur, _ := s.rdb.Get(rCtx, vivVersionKey).Result() // "" when never edited or Redis is unreachable
	rCancel()

	if body != nil && cur == ver && time.Since(checked) < vivCacheTTL {
		m.mu.Lock()
		m.checked = time.Now()
		m.mu.Unlock()
		return body, etag, nil
	}

	dbCtx, dCancel := context.WithTimeout(ctx, 20*time.Second)
	defer dCancel()

	var fresh []byte
	if err := s.db.QueryRow(dbCtx, vivQuery).Scan(&fresh); err != nil {
		if body != nil {
			m.mu.Lock()
			m.checked = time.Now() // keep serving the last good copy if database hiccups
			m.mu.Unlock()
			return body, etag, nil
		}
		// Disk fallback
		if diskData, err2 := os.ReadFile(vivDiskCachePath); err2 == nil && len(diskData) > 0 {
			tag := etagOf(diskData)
			m.mu.Lock()
			m.body, m.etag, m.checked = diskData, tag, time.Now()
			m.mu.Unlock()
			return diskData, tag, nil
		}
		return nil, "", err
	}

	tag := etagOf(fresh)
	m.mu.Lock()
	m.body, m.etag, m.version, m.checked = fresh, tag, cur, time.Now()
	m.mu.Unlock()

	// Asynchronously save to disk cache
	go func(b []byte) {
		_ = os.WriteFile(vivDiskCachePath, b, 0644)
	}(fresh)

	return fresh, tag, nil
}

// ---------- rate limit in one round trip ----------

// hitScript counts one request and starts the window on the first one, in a single round trip
// (works on any Redis with Lua, including Upstash).
var hitScript = redis.NewScript(`local n = redis.call("INCR", KEYS[1])
if n == 1 then redis.call("PEXPIRE", KEYS[1], ARGV[1]) end
return n`)

func (s *Server) hit(ctx context.Context, key string, window time.Duration) (int64, error) {
	return hitScript.Run(ctx, s.rdb, []string{key}, window.Milliseconds()).Int64()
}
