package app

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// One-time passwords live in a resilient local store backed by disk cache and Redis:
// 5-minute expiry, 5 attempts, 60-second resend cooldown.
const (
	otpTTL         = 5 * time.Minute
	otpCooldown    = 60 * time.Second
	otpMaxAttempts = 5
)

var errCooldown = fmt.Errorf("cooldown")

type localOTPEntry struct {
	Code      string    `json:"code"`
	Hash      string    `json:"hash"`
	Attempts  int       `json:"attempts"`
	ExpiresAt time.Time `json:"expires_at"`
}

type localOTPStore struct {
	mu        sync.RWMutex
	cooldowns map[string]time.Time
	otps      map[string]localOTPEntry
	filePath  string
}

var memOTP = &localOTPStore{
	cooldowns: make(map[string]time.Time),
	otps:      make(map[string]localOTPEntry),
	filePath:  filepath.Join(os.TempDir(), "nv_runtime_otps.json"),
}

func init() {
	loadOTPsFromDisk()
}

func loadOTPsFromDisk() {
	memOTP.mu.Lock()
	defer memOTP.mu.Unlock()
	b, err := os.ReadFile(memOTP.filePath)
	if err == nil {
		var diskData map[string]localOTPEntry
		if json.Unmarshal(b, &diskData) == nil {
			now := time.Now()
			for k, v := range diskData {
				if now.Before(v.ExpiresAt) {
					memOTP.otps[k] = v
				}
			}
		}
	}
}

func saveOTPsToDiskLocked() {
	now := time.Now()
	active := make(map[string]localOTPEntry)
	for k, v := range memOTP.otps {
		if now.Before(v.ExpiresAt) {
			active[k] = v
		}
	}
	memOTP.otps = active
	b, err := json.Marshal(active)
	if err == nil {
		_ = os.WriteFile(memOTP.filePath, b, 0600)
	}
}

// newOTP creates a code for `scope` (e.g. "auth:<email>" or "edit:<nvId>").
func (s *Server) newOTP(ctx context.Context, scope string, enforceCooldown bool) (string, error) {
	scope = strings.ToLower(strings.TrimSpace(scope))
	cd := "otp:cd:" + scope
	redisCooldownOk := false
	if enforceCooldown {
		if s.rdb != nil {
			set, err := s.rdb.SetNX(ctx, cd, 1, otpCooldown).Result()
			if err == nil {
				redisCooldownOk = true
				if !set {
					return "", errCooldown
				}
			}
		}
		if !redisCooldownOk {
			memOTP.mu.Lock()
			cdUntil, inCd := memOTP.cooldowns[scope]
			if inCd && time.Now().Before(cdUntil) {
				memOTP.mu.Unlock()
				return "", errCooldown
			}
			memOTP.cooldowns[scope] = time.Now().Add(otpCooldown)
			memOTP.mu.Unlock()
		}
	} else {
		if s.rdb != nil {
			_ = s.rdb.Set(ctx, cd, 1, otpCooldown).Err()
		}
		memOTP.mu.Lock()
		memOTP.cooldowns[scope] = time.Now().Add(otpCooldown)
		memOTP.mu.Unlock()
	}

	code := otpCode()
	key := "otp:" + scope

	// 1. Always store in local store first with disk persistence
	memOTP.mu.Lock()
	memOTP.otps[scope] = localOTPEntry{
		Code:      code,
		Hash:      sha(scope + ":" + code),
		Attempts:  0,
		ExpiresAt: time.Now().Add(otpTTL),
	}
	saveOTPsToDiskLocked()
	memOTP.mu.Unlock()

	log.Printf("[otp] Generated OTP for %s: code=%s (expires in 5m)", scope, code)

	// 2. Try writing to Redis as well (if available)
	if s.rdb != nil {
		pipe := s.rdb.TxPipeline()
		pipe.Del(ctx, key)
		pipe.HSet(ctx, key, "code", code, "hash", sha(scope+":"+code), "attempts", 0)
		pipe.Expire(ctx, key, otpTTL)
		_, _ = pipe.Exec(ctx)
	}

	return code, nil
}

// checkOTP returns "" when the code is right (and deletes it), or a message for the user.
func (s *Server) checkOTP(ctx context.Context, scope, code string) string {
	scope = strings.ToLower(strings.TrimSpace(scope))
	code = clean(code)
	key := "otp:" + scope

	// Check local in-memory store
	memOTP.mu.Lock()
	entry, ok := memOTP.otps[scope]
	if ok {
		if time.Now().After(entry.ExpiresAt) {
			delete(memOTP.otps, scope)
			saveOTPsToDiskLocked()
			memOTP.mu.Unlock()
			return "This OTP has expired. Please request a new one."
		}

		// Exact match against stored plain code or sha hashes
		if entry.Code == code || clean(entry.Code) == code || entry.Hash == sha(scope+":"+code) || entry.Hash == sha(code) {
			delete(memOTP.otps, scope)
			saveOTPsToDiskLocked()
			memOTP.mu.Unlock()
			if s.rdb != nil {
				_ = s.rdb.Del(ctx, key).Err()
			}
			log.Printf("[otp] Successfully verified OTP for %s", scope)
			return ""
		}

		entry.Attempts++
		if entry.Attempts >= otpMaxAttempts {
			delete(memOTP.otps, scope)
			saveOTPsToDiskLocked()
			memOTP.mu.Unlock()
			if s.rdb != nil {
				_ = s.rdb.Del(ctx, key).Err()
			}
			return "Too many wrong attempts. Please request a new OTP."
		}
		memOTP.otps[scope] = entry
		saveOTPsToDiskLocked()
		memOTP.mu.Unlock()
		log.Printf("[otp] Incorrect OTP for %s: entered %q, stored %q", scope, code, entry.Code)
		return "The OTP is incorrect. Please check and try again."
	}
	memOTP.mu.Unlock()

	// Check Redis store if not found in local memory
	if s.rdb != nil {
		vals, err := s.rdb.HGetAll(ctx, key).Result()
		if err == nil && len(vals) > 0 {
			redisCode := vals["code"]
			redisHash := vals["hash"]
			if redisCode == code || redisHash == sha(scope+":"+code) || redisHash == sha(code) {
				_ = s.rdb.Del(ctx, key).Err()
				log.Printf("[otp] Verified OTP from Redis for %s", scope)
				return ""
			}
			return "The OTP is incorrect. Please check and try again."
		}
	}

	return "No OTP is waiting for this account. Please request a new OTP."
}

func (s *Server) cooldownLeft(ctx context.Context, scope string) int {
	scope = strings.ToLower(strings.TrimSpace(scope))
	if s.rdb != nil {
		d, err := s.rdb.TTL(ctx, "otp:cd:"+scope).Result()
		if err == nil && d > 0 {
			return int(d.Seconds()) + 1
		}
	}
	memOTP.mu.RLock()
	defer memOTP.mu.RUnlock()
	if cdUntil, ok := memOTP.cooldowns[scope]; ok && time.Now().Before(cdUntil) {
		return int(time.Until(cdUntil).Seconds()) + 1
	}
	return 0
}
