package app

import (
	"log"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

// Config is read from environment variables (see .env.example).
type Config struct {
	AccountApproval bool // ACCOUNT_APPROVAL (default on): new farmer / manufacturer / entrepreneur accounts wait for an administrator
	Port            string
	Env             string // APP_ENV: "production" (default) or "development"; OTPs are never returned in API replies
	DatabaseURL     string // Supabase PostgreSQL connection string
	RedisURL        string // redis:// or rediss:// URL
	SupabaseURL     string // https://<project>.supabase.co
	SupabaseKey     string // service-role key, server side only
	JWTSecret       string
	AllowedOrigins  []string
	SMTPHost        string
	SMTPPort        string
	SMTPUser        string
	SMTPPass        string
	MailFrom        string
	MailFromName    string
	SMSWebhookURL   string // your SMS provider endpoint (receives {"to","message"})
	SMSWebhookToken string
	SessionTTL      time.Duration

	// Farming assistant (chatbot)
	AnthropicKey     string // ANTHROPIC_API_KEY — Claude API key, server side only
	AnthropicModel   string // ANTHROPIC_MODEL, default claude-sonnet-5-5
	AnthropicBaseURL string // ANTHROPIC_BASE_URL, default https://api.anthropic.com
	GoogleMapsKey    string // GOOGLE_MAPS_API_KEY — Weather API + Geocoding API enabled
	WeatherBaseURL   string // WEATHER_API_BASE, default https://weather.googleapis.com
	GeocodeBaseURL   string // GEOCODE_API_BASE, default https://maps.googleapis.com

	// Voice, news and market prices
	TTSProvider    string        // TTS_PROVIDER: "gtts" (default, Python gTTS service, no key) or "google" (Cloud Text-to-Speech)
	GTTSURL        string        // GTTS_SERVICE_URL, default http://127.0.0.1:5005
	GTTSToken      string        // GTTS_SERVICE_TOKEN, optional shared secret for the gTTS service
	GoogleTTSKey   string        // GOOGLE_TTS_API_KEY — Cloud Text-to-Speech API (falls back to GOOGLE_MAPS_API_KEY)
	TTSBaseURL     string        // TTS_API_BASE, default https://texttospeech.googleapis.com
	NewsBaseURL    string        // NEWS_RSS_BASE, default https://news.google.com
	MandiSource    string        // MANDI_SOURCE: "demo" (default, CSV sample data) or "agmarknet" (data.gov.in API)
	MandiDemoCSV   string        // MANDI_DEMO_CSV: your own demo CSV (empty = built-in sample)
	KnowledgeDir   string        // KNOWLEDGE_DIR: folder of extra CSV files for the chatbot's knowledge base
	MandiDemoRoll  bool          // MANDI_DEMO_ROLL (default on): show the newest demo date as today
	DataGovKey     string        // DATA_GOV_IN_API_KEY — data.gov.in key for Agmarknet mandi prices
	DataGovBaseURL string        // DATA_GOV_IN_BASE, default https://api.data.gov.in
	MandiStates    []string      // AGMARKNET_STATES, comma separated; empty = all India
	MandiEvery     time.Duration // AGMARKNET_REFRESH_HOURS, default 6
	MandiBackfill  int           // AGMARKNET_BACKFILL_DAYS, default 7
}

func env(key, def string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return def
}

// LoadDotEnv reads KEY=VALUE lines from a .env file, checking common project relative locations.
// Variables already set in the environment win, so hosting platforms can override the file.
func LoadDotEnv() {
	paths := []string{".env", "backend/.env", "../.env", "../../.env"}
	if exe, e := os.Executable(); e == nil { // also next to the server binary
		dir := filepath.Dir(exe)
		paths = append(paths, filepath.Join(dir, ".env"), filepath.Join(dir, "..", ".env"))
	}
	var b []byte
	var err error
	for _, p := range paths {
		b, err = os.ReadFile(p)
		if err == nil {
			abs, _ := filepath.Abs(p)
			log.Printf("[config] settings read from %s", abs)
			if os.Getenv("NV_ENV_DIR") == "" {
				os.Setenv("NV_ENV_DIR", filepath.Dir(abs)) // local uploads folder sits next to this file
			}
			break
		}
	}
	if err != nil {
		log.Printf("[config] no .env file found (looked for %s) — using the environment only", strings.Join(paths, ", "))
		return
	}
	for _, line := range strings.Split(string(b), "\n") {
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		k, v, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		k, v = strings.TrimSpace(k), strings.Trim(strings.TrimSpace(v), `"'`)
		if _, set := os.LookupEnv(k); !set {
			os.Setenv(k, v)
		}
	}
}

func LoadConfig() Config {
	LoadDotEnv()
	origins := strings.Split(env("ALLOWED_ORIGINS", "http://localhost:5173"), ",")
	for i := range origins {
		origins[i] = strings.TrimSpace(origins[i])
	}
	smtpUser := env("SMTP_USER", "")
	return Config{
		Port:            env("PORT", "8080"),
		Env:             env("APP_ENV", "production"),
		DatabaseURL:     env("DATABASE_URL", ""),
		RedisURL:        env("REDIS_URL", "redis://localhost:6379/0"),
		SupabaseURL:     strings.TrimRight(env("SUPABASE_URL", ""), "/"),
		SupabaseKey:     env("SUPABASE_SERVICE_ROLE_KEY", ""),
		JWTSecret:       env("JWT_SECRET", "namma-vivasayee-jwt-auth-secret-key-2026-production"),
		AllowedOrigins:  origins,
		SMTPHost:        env("SMTP_HOST", ""),
		SMTPPort:        env("SMTP_PORT", "587"),
		SMTPUser:        smtpUser,
		SMTPPass:        env("SMTP_PASS", ""),
		MailFrom:        env("MAIL_FROM", smtpUser),
		MailFromName:    env("MAIL_FROM_NAME", "Namma Vivasayee"),
		SMSWebhookURL:   env("SMS_WEBHOOK_URL", ""),
		SMSWebhookToken: env("SMS_WEBHOOK_TOKEN", ""),
		SessionTTL:      30 * 24 * time.Hour,

		AnthropicKey:     env("ANTHROPIC_API_KEY", ""),
		AnthropicModel:   env("ANTHROPIC_MODEL", "claude-sonnet-5-5"),
		AnthropicBaseURL: strings.TrimRight(env("ANTHROPIC_BASE_URL", "https://api.anthropic.com"), "/"),
		GoogleMapsKey:    env("GOOGLE_MAPS_API_KEY", ""),
		WeatherBaseURL:   strings.TrimRight(env("WEATHER_API_BASE", "https://weather.googleapis.com"), "/"),
		GeocodeBaseURL:   strings.TrimRight(env("GEOCODE_API_BASE", "https://maps.googleapis.com"), "/"),

		TTSProvider:     strings.ToLower(env("TTS_PROVIDER", "gtts")),
		GTTSURL:         strings.TrimRight(env("GTTS_SERVICE_URL", "http://127.0.0.1:5005"), "/"),
		GTTSToken:       env("GTTS_SERVICE_TOKEN", ""),
		GoogleTTSKey:    env("GOOGLE_TTS_API_KEY", env("GOOGLE_MAPS_API_KEY", "")),
		TTSBaseURL:      strings.TrimRight(env("TTS_API_BASE", "https://texttospeech.googleapis.com"), "/"),
		NewsBaseURL:     strings.TrimRight(env("NEWS_RSS_BASE", "https://news.google.com"), "/"),
		MandiSource:     strings.ToLower(env("MANDI_SOURCE", "demo")),
		MandiDemoCSV:    env("MANDI_DEMO_CSV", ""),
		KnowledgeDir:    env("KNOWLEDGE_DIR", ""),
		MandiDemoRoll:   !strings.EqualFold(env("MANDI_DEMO_ROLL", "on"), "off"),
		DataGovKey:      env("DATA_GOV_IN_API_KEY", ""),
		AccountApproval: !strings.EqualFold(env("ACCOUNT_APPROVAL", "on"), "off"),
		DataGovBaseURL:  strings.TrimRight(env("DATA_GOV_IN_BASE", "https://api.data.gov.in"), "/"),
		MandiStates:     splitList(env("AGMARKNET_STATES", "")),
		MandiEvery:      time.Duration(envInt("AGMARKNET_REFRESH_HOURS", 6)) * time.Hour,
		MandiBackfill:   envInt("AGMARKNET_BACKFILL_DAYS", 7),
	}
}

func envInt(key string, def int) int {
	n, err := strconv.Atoi(env(key, ""))
	if err != nil || n <= 0 {
		return def
	}
	return n
}

func splitList(v string) []string {
	out := []string{}
	for _, p := range strings.Split(v, ",") {
		if p = strings.TrimSpace(p); p != "" {
			out = append(out, p)
		}
	}
	return out
}

func (c Config) Dev() bool { return c.Env == "development" }
