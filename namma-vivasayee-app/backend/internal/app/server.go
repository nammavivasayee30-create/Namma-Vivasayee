package app

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

// Server holds shared dependencies for all handlers.
type Server struct {
	cfg    Config
	db     *pgxpool.Pool
	rdb    *redis.Client
	store  *Storage
	vivMem vivMemCache
	notify Notifier
	kb     *knowledgeBase // Uzhavar Mitra knowledge base (rag.go)
}

func New(ctx context.Context, cfg Config) (*Server, error) {
	if cfg.DatabaseURL == "" || cfg.JWTSecret == "" {
		return nil, fmt.Errorf("DATABASE_URL and JWT_SECRET are required")
	}
	pcfg, err := pgxpool.ParseConfig(cfg.DatabaseURL)
	if err != nil {
		return nil, fmt.Errorf("database: %w", err)
	}
	// Keep a few connections open so requests don't wait for a new TLS connection to a far database.
	// Any value written in DATABASE_URL (pool_max_conns=…) wins.
	if !strings.Contains(cfg.DatabaseURL, "pool_min_conns") {
		pcfg.MinConns = 2
	}
	if !strings.Contains(cfg.DatabaseURL, "pool_max_conns") && pcfg.MaxConns < 10 {
		pcfg.MaxConns = 10
	}
	pcfg.MaxConnIdleTime = 15 * time.Minute
	pcfg.HealthCheckPeriod = 30 * time.Second
	db, err := pgxpool.NewWithConfig(ctx, pcfg)
	if err != nil {
		return nil, fmt.Errorf("database: %w", err)
	}
	if err := db.Ping(ctx); err != nil {
		return nil, fmt.Errorf("database ping: %w", err)
	}
	opt, err := redis.ParseURL(cfg.RedisURL)
	if err != nil {
		return nil, fmt.Errorf("redis url: %w", err)
	}
	// Keep Redis connections warm with fast timeouts so an unreachable/slow Redis never stalls requests.
	if opt.MinIdleConns == 0 {
		opt.MinIdleConns = 2
	}
	if opt.ConnMaxIdleTime == 0 {
		opt.ConnMaxIdleTime = 10 * time.Minute
	}
	opt.DialTimeout = 2 * time.Second
	opt.ReadTimeout = 1200 * time.Millisecond
	opt.WriteTimeout = 1200 * time.Millisecond
	opt.MaxRetries = 1
	rdb := redis.NewClient(opt)
	if err := rdb.Ping(ctx).Err(); err != nil {
		log.Printf("[redis] warning: redis ping failed (%v) — proceeding with resilient in-memory fallback", err)
	} else {
		log.Printf("[redis] connected successfully to %s", opt.Addr)
	}
	kb, err := loadKnowledge(cfg.KnowledgeDir)
	if err != nil {
		return nil, fmt.Errorf("knowledge base: %w", err)
	}
	log.Printf("knowledge base: %d passages from %d files", len(kb.chunks), len(kb.files))
	return &Server{cfg: cfg, db: db, rdb: rdb, store: NewStorage(cfg), notify: NewNotifier(cfg), kb: kb}, nil
}

func (s *Server) Close() {
	s.db.Close()
	_ = s.rdb.Close()
}

func (s *Server) Router() *gin.Engine {
	if !s.cfg.Dev() {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery(), Gzip())
	r.MaxMultipartMemory = 32 << 20
	r.Use(cors.New(cors.Config{
		AllowOriginFunc: func(origin string) bool {
			for _, o := range s.cfg.AllowedOrigins {
				if strings.EqualFold(o, origin) {
					return true
				}
			}
			if s.cfg.Dev() || strings.HasPrefix(origin, "http://localhost:") || strings.HasPrefix(origin, "http://127.0.0.1:") || origin == "http://localhost" || origin == "http://127.0.0.1" {
				return true
			}
			return false
		},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With"},
		AllowCredentials: true,
		CustomSchemas:    []string{"capacitor://"}, // iOS app origin (capacitor://localhost)
		MaxAge:           12 * time.Hour,
	}))

	r.GET("/api/health", func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"success": true}) })

	// Sign-in / sign-up — same contract the React pages use: /api/auth/:role/:action
	authG := r.Group("/api/auth/:role", s.requireRole, s.rateLimit("auth", 300, time.Hour))
	authG.POST("/register", s.register)
	authG.POST("/login", s.login)
	authG.POST("/send-otp", s.resendOTP)
	authG.POST("/resend-otp", s.resendOTP)
	authG.POST("/verify-otp", s.verifyOTP)

	// Captcha + "Forgot your Namma Vivasayee ID?"
	r.GET("/api/captcha", s.rateLimit("captcha", 600, time.Hour), s.newCaptcha)
	r.POST("/api/recover/id", s.rateLimit("recover", 60, time.Hour), s.recoverIDStart)
	r.POST("/api/recover/id/verify", s.rateLimit("recover-verify", 120, time.Hour), s.recoverIDVerify)

	// Logo / profile photo uploads (allowed before sign-up, rate limited per IP)
	r.POST("/api/upload/:kind", s.rateLimit("upload", 20, time.Hour), s.uploadImage)

	// Open to everyone
	r.GET("/api/promotions", s.listPromotions)
	r.POST("/api/contact", s.rateLimit("contact", 10, time.Hour), s.contact)
	r.POST("/api/newsletter", s.rateLimit("newsletter", 10, time.Hour), s.subscribe)
	r.GET("/api/live", s.live)                                                                                   // Server-Sent Events; token in the query string
	r.GET("/api/files/*rest", func(c *gin.Context) { s.store.ServeLocal(c.Writer, c.Request, c.Param("rest")) }) // uploads kept on this computer
	r.GET("/api/vivasayam", s.vivasayamData)                                                                     // Farming + Book My Slot content (Redis-cached)
	// Farming assistant: open to guests (questions about the app), signed-in users get their place as context.
	r.POST("/api/assistant/chat", s.rateLimit("assistant", 60, time.Hour), s.assistantChat)
	r.GET("/api/knowledge/search", s.rateLimit("knowledge", 300, time.Hour), s.knowledgeSearch)
	for _, k := range []string{"fertilizer", "irrigation", "crop-plan"} {
		r.POST("/api/farm/"+k, s.rateLimit("farm-calc", 600, time.Hour), s.farmCalc(k))
	}
	// Google voice for all five languages, farm news, mandi prices, directory, feedback
	r.POST("/api/tts", s.rateLimit("tts", 400, time.Hour), s.tts)
	r.GET("/api/news", s.rateLimit("news", 300, time.Hour), s.news)
	r.GET("/api/mandi/meta", s.mandiMeta)
	r.GET("/api/mandi/prices", s.mandiPrices)
	r.GET("/api/mandi/trend", s.mandiTrend)
	r.GET("/api/directory", s.directory)
	r.POST("/api/feedback", s.rateLimit("feedback", 20, time.Hour), s.sendFeedback)

	// Signed-in users only
	me := r.Group("/api", s.requireUser)
	me.GET("/me", s.getMe)
	me.POST("/me/edit-otp", s.rateLimit("edit-otp", 10, time.Hour), s.editOTP)
	me.POST("/me/edit-verify", s.editVerify)
	me.PUT("/me", s.updateMe)

	me.POST("/promotions", s.requireApproved, s.createPromotion)
	me.PUT("/promotions/:id", s.requireApproved, s.createPromotion)
	me.DELETE("/promotions/:id", s.deletePromotion)

	me.POST("/bookings", s.rateLimit("booking", 30, time.Hour), s.createBooking)
	me.GET("/bookings", s.myBookings)
	me.POST("/bookings/:id/cancel", s.cancelBooking)
	me.GET("/notifications", s.userNotifications)
	me.PATCH("/notifications/:id/read", s.markUserNotificationRead)
	me.POST("/notifications/read-all", s.markAllUserNotificationsRead)

	me.GET("/posts", s.listPosts)
	me.POST("/posts", s.requireApproved, s.createPost)
	me.POST("/me/post-permission", s.requireApproved, s.requestPostPermission)
	me.POST("/posts/events", s.postEvent)
	me.POST("/posts/:key/comments", s.createComment)
	me.DELETE("/posts/:key/comments/:id", s.deleteComment)
	me.PUT("/posts/:key", s.updatePost)
	me.DELETE("/posts/:key", s.deletePost)

	// e-Sevai requests (Uzhavan-style forms)
	me.POST("/requests/:service", s.rateLimit("request", 40, time.Hour), s.createRequest)
	me.GET("/requests", s.myRequests)
	me.POST("/requests/:service/:id/withdraw", s.withdrawRequest)

	// Voice questions
	me.POST("/voice-queries", s.rateLimit("voice-query", 20, time.Hour), s.createVoiceQuery)
	me.GET("/voice-queries", s.myVoiceQueries)
	me.GET("/voice-queries/:id/audio", s.myVoiceAudio)

	// Livestock register
	me.GET("/animals", s.listAnimals)
	me.POST("/animals", s.saveAnimal)
	me.PUT("/animals/:id", s.saveAnimal)
	me.DELETE("/animals/:id", s.deleteAnimal)
	me.POST("/animals/:id/vaccinations", s.addVaccination)
	me.DELETE("/animals/:id/vaccinations/:vid", s.deleteVaccination)

	// Farmer dashboard (Redis-backed)
	me.GET("/farm/dashboard", s.farmDashboard)
	me.PUT("/farm/watchlist", s.saveWatchlist)

	s.sevaiRoutes(r)
	s.adminRoutes(r)
	return r
}
