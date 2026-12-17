package app

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
	"golang.org/x/crypto/bcrypt"
)

func (s *Server) adminRoutes(r *gin.Engine) {
	r.POST("/api/admin/login", s.rateLimit("admin-login", 120, time.Hour), s.adminLogin)

	a := r.Group("/api/admin", s.requireAdmin)
	a.GET("/me", func(c *gin.Context) { ok(c, http.StatusOK, gin.H{"admin": currentAdmin(c)}) })
	a.POST("/change-password", s.adminChangePassword)
	a.GET("/bms-products", s.adminListBmsProducts)
	a.POST("/bms-products", s.adminSaveBmsProduct)
	a.PUT("/bms-products/:id", s.adminSaveBmsProduct)
	a.DELETE("/bms-products/:id", s.adminDeleteBmsProduct)
	a.GET("/bms-services", s.adminListBmsServices)
	a.POST("/bms-services", s.adminSaveBmsService)
	a.PUT("/bms-services/:id", s.adminSaveBmsService)
	a.DELETE("/bms-services/:id", s.adminDeleteBmsService)
	a.GET("/stats", s.adminStats)
	s.adminReviewRoutes(a)
	s.adminSevaiRoutes(a)
	a.GET("/requests", s.adminRequests)
	a.PATCH("/requests/:id", s.adminRequestStatus)
	a.GET("/feedback", s.adminFeedback)
	a.PATCH("/feedback/:id", s.adminFeedbackRead)
	a.GET("/voice-queries", s.adminVoiceQueries)
	a.GET("/voice-queries/:id/audio", s.adminVoiceAudio)
	a.POST("/voice-queries/:id/reply", s.adminVoiceReply)
	a.GET("/mandi/status", s.adminMandiStatus)
	a.POST("/mandi/import", s.adminMandiImport)

	a.GET("/users", s.adminUsers)
	a.GET("/users/:nvId", s.adminUser)
	a.PUT("/users/:nvId", s.adminUpdateUser)
	a.PATCH("/users/:nvId", s.adminSetUserStatus)

	a.GET("/content/:entity", s.adminContentList)
	a.PUT("/content/:entity/:id", s.adminContentSave)
	a.DELETE("/content/:entity/:id", s.adminContentDelete)
	a.POST("/upload", s.adminUpload)

	a.GET("/promotions", s.adminList(`select coalesce(json_agg(p order by p.created_at desc), '[]') from (select id, mf_id, company, category, discount, title, details, valid_till, code, is_official, video_url, status, created_at from promotions where status = 'accepted') p`))
	a.DELETE("/promotions/:id", s.adminDelete("promotions", "id"))
	a.GET("/posts", s.adminList(`select coalesce(json_agg(p order by p.created_at desc), '[]') from (select p.key, p.nv_id, p.type, p.title, p.description, p.views, p.created_at,
		(select count(*) from post_likes l where l.post_key = p.key) as likes,
		coalesce((select json_agg(m.url order by m.position) from post_media m where m.post_key = p.key), '[]') as media from posts p) p`))
	a.PUT("/posts/:id", s.adminUpdatePost)
	a.DELETE("/posts/:id", s.adminDeletePost)
	a.GET("/users/:nvId/dashboard", s.adminUserDashboard)
	a.GET("/messages", s.adminList(`select coalesce(json_agg(m order by m.created_at desc), '[]') from (select * from contact_messages order by created_at desc limit 500) m`))
	a.GET("/subscribers", s.adminList(`select coalesce(json_agg(n order by n.created_at desc), '[]') from newsletter_subscribers n`))
	a.GET("/audit", s.adminList(`select coalesce(json_agg(x order by x.created_at desc), '[]') from (select l.id, l.action, l.entity, l.entity_id, l.details, l.created_at, a.email as admin_email
		from admin_audit_log l left join admins a on a.id = l.admin_id order by l.created_at desc limit 300) x`))

	sa := a.Group("", s.requireSuperadmin)
	sa.GET("/admins", s.adminList(`select coalesce(json_agg(a order by a.created_at), '[]') from (select id, email, name, role, active, last_login_at, created_at from admins) a`))
	sa.POST("/admins", s.adminCreateAdmin)
	sa.PATCH("/admins/:id", s.adminSetAdminActive)
}

// adminList runs a query that returns one JSON array and sends it as {"success":true,"items":[...]}.
func (s *Server) adminList(query string) gin.HandlerFunc {
	return func(c *gin.Context) {
		var items json.RawMessage
		if err := s.db.QueryRow(c, query).Scan(&items); err != nil {
			fail(c, http.StatusInternalServerError, "Could not load the list")
			return
		}
		ok(c, http.StatusOK, gin.H{"items": items})
	}
}

func (s *Server) adminDelete(table, key string) gin.HandlerFunc {
	return func(c *gin.Context) {
		tag, err := s.db.Exec(c, fmt.Sprintf(`delete from %s where %s::text = $1`, table, key), c.Param("id"))
		if err != nil || tag.RowsAffected() == 0 {
			fail(c, http.StatusNotFound, "Not found")
			return
		}
		s.audit(c, currentAdmin(c), "delete", table, c.Param("id"), nil)
		ok(c, http.StatusOK, nil)
	}
}

func (s *Server) adminStats(c *gin.Context) {
	var body json.RawMessage
	err := s.db.QueryRow(c, `select json_build_object(
		'users', (select count(*) from users),
		'farmers', (select count(*) from users where role = 'farmer'),
		'manufacturers', (select count(*) from users where role = 'manufacturer'),
		'entrepreneurs', (select count(*) from users where role = 'entrepreneur'),
		'requestsOpen', (select count(*) from service_requests where status in ('submitted', 'under_review')),
		'voiceWaiting', (select count(*) from voice_queries where status = 'waiting'),
		'feedbackNew', (select count(*) from feedback where status = 'new'),
		'animals', (select count(*) from animals),
		'mandiRows', (select count(*) from mandi_prices where arrival_date >= current_date - 7),
		'general', (select count(*) from users where role = 'general'),
		'blocked', (select count(*) from users where status = 'blocked'),
		'pendingUsers', (select count(*) from users where status = 'pending'),
		'rejected', (select count(*) from users where status = 'rejected'),
		'newThisWeek', (select count(*) from users where created_at > now() - interval '7 days'),
		'posts', (select count(*) from posts where status = 'accepted'),
		'promotions', (select count(*) from promotions where valid_till >= current_date and status = 'accepted'),
		'pendingVideos', (select count(*) from posts where status = 'pending'),
		'pendingPromotions', (select count(*) from promotions where status = 'pending'),
		'pendingBookings', (select count(*) from bookings where status = 'pending'),
		'unreadNotifications', (select count(*) from notifications where not is_read),
		'verifiedFarmers', (select count(*) from users where role = 'farmer' and verified),
		'messages', (select count(*) from contact_messages),
		'subscribers', (select count(*) from newsletter_subscribers),
		'categories', (select count(*) from viv_categories),
		'topics', (select count(*) from viv_topics),
		'services', (select count(*) from viv_services),
		'listings', (select count(*) from viv_listings),
		'signups', coalesce((select json_agg(json_build_object('day', d::date, 'count', (select count(*) from users u where u.created_at::date = d::date)) order by d)
			from generate_series(current_date - 13, current_date, interval '1 day') d), '[]')
	)`).Scan(&body)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load statistics")
		return
	}
	ok(c, http.StatusOK, gin.H{"stats": body})
}

// ---------- Vivasayam content (whitelisted tables and columns only) ----------

type contentSpec struct {
	table  string
	key    string // primary-key column
	intKey bool
	text   []string // plain text columns
	parent string   // foreign-key column, if any
	lists  []string // text[] columns

	required string // key that must be present in both "en" and "ta"
}

var contentSpecs = map[string]contentSpec{
	"kurals":     {table: "viv_kurals", key: "kural_no", intKey: true, required: ""},
	"slides":     {table: "viv_slides", key: "id", text: []string{"image", "tag"}, required: "title"},
	"categories": {table: "viv_categories", key: "id", text: []string{"image"}, required: "title"},
	"topics":     {table: "viv_topics", key: "id", parent: "category_id", required: "title"},
	"services":   {table: "viv_services", key: "id", text: []string{"icon", "image"}, required: "title"},
	"listings":   {table: "viv_listings", key: "id", parent: "service_id", lists: []string{"cities"}, required: "name"},
}

func (s *Server) adminContentList(c *gin.Context) {
	spec, found := contentSpecs[c.Param("entity")]
	if !found {
		fail(c, http.StatusNotFound, "Unknown content type")
		return
	}
	s.adminList(fmt.Sprintf(`select coalesce(json_agg(t order by t.sort, t.%s), '[]') from %s t`, spec.key, spec.table))(c)
}

func (s *Server) adminContentSave(c *gin.Context) {
	spec, found := contentSpecs[c.Param("entity")]
	if !found {
		fail(c, http.StatusNotFound, "Unknown content type")
		return
	}
	id := clean(c.Param("id"))
	var keyVal any = id
	if spec.intKey {
		n, err := strconv.Atoi(id)
		if err != nil || n <= 0 {
			fail(c, http.StatusBadRequest, "Kural number must be a positive number")
			return
		}
		keyVal = n
	} else if !validSlug(id) {
		fail(c, http.StatusBadRequest, "ID may use lower-case letters, digits, - and _ only (max 60)")
		return
	}

	var b map[string]json.RawMessage
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	cols := []string{spec.key, "sort", "en", "ta", "updated_at"}
	vals := []any{keyVal, 0, nil, nil, time.Now()}
	if raw, has := b["sort"]; has {
		_ = json.Unmarshal(raw, &vals[1])
		if f, isF := vals[1].(float64); isF {
			vals[1] = int(f)
		}
	}
	for i, lang := range []string{"en", "ta"} {
		var obj map[string]any
		if err := json.Unmarshal(b[lang], &obj); err != nil || obj == nil {
			fail(c, http.StatusBadRequest, fmt.Sprintf("%q must be an object", lang))
			return
		}
		if spec.required != "" {
			if v, _ := obj[spec.required].(string); strings.TrimSpace(v) == "" {
				fail(c, http.StatusBadRequest, fmt.Sprintf("%s.%s is required", lang, spec.required))
				return
			}
		}
		vals[2+i] = obj
	}
	for _, col := range append(spec.text, spec.parent) {
		if col == "" {
			continue
		}
		var v string
		_ = json.Unmarshal(b[col], &v)
		if col == spec.parent && clean(v) == "" {
			fail(c, http.StatusBadRequest, col+" is required")
			return
		}
		cols = append(cols, col)
		vals = append(vals, clean(v))
	}
	for _, col := range spec.lists {
		var items []string
		_ = json.Unmarshal(b[col], &items)
		out := []string{}
		for _, it := range items {
			if v := clean(it); v != "" && len(v) <= 60 && len(out) < 40 {
				out = append(out, v)
			}
		}
		cols = append(cols, col)
		vals = append(vals, out)
	}

	ph := make([]string, len(cols))
	set := []string{}
	for i, col := range cols {
		ph[i] = fmt.Sprintf("$%d", i+1)
		if col != spec.key {
			set = append(set, fmt.Sprintf("%s = excluded.%s", col, col))
		}
	}
	sql := fmt.Sprintf(`insert into %s (%s) values (%s) on conflict (%s) do update set %s`,
		spec.table, strings.Join(cols, ", "), strings.Join(ph, ", "), spec.key, strings.Join(set, ", "))
	if _, err := s.db.Exec(c, sql, vals...); err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23503" {
			fail(c, http.StatusBadRequest, "The parent category / service does not exist")
			return
		}
		fail(c, http.StatusInternalServerError, "Could not save")
		return
	}
	s.clearVivasayamCache(c)
	s.audit(c, currentAdmin(c), "save", spec.table, id, nil)
	ok(c, http.StatusOK, nil)
}

func (s *Server) adminContentDelete(c *gin.Context) {
	spec, found := contentSpecs[c.Param("entity")]
	if !found {
		fail(c, http.StatusNotFound, "Unknown content type")
		return
	}
	tag, err := s.db.Exec(c, fmt.Sprintf(`delete from %s where %s::text = $1`, spec.table, spec.key), c.Param("id"))
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Not found")
		return
	}
	s.clearVivasayamCache(c)
	s.audit(c, currentAdmin(c), "delete", spec.table, c.Param("id"), nil)
	ok(c, http.StatusOK, nil)
}

func validSlug(v string) bool {
	if v == "" || len(v) > 60 {
		return false
	}
	for _, r := range v {
		if !((r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') || r == '-' || r == '_') {
			return false
		}
	}
	return true
}

// adminUpload stores a content image in the "vivasayam" bucket and returns its public URL.
func (s *Server) adminUpload(c *gin.Context) {
	fh, err := c.FormFile("file")
	if err != nil || fh.Size > 8<<20 {
		fail(c, http.StatusBadRequest, "Choose an image up to 8 MB")
		return
	}
	f, err := fh.Open()
	if err != nil {
		fail(c, http.StatusBadRequest, "Could not read the file")
		return
	}
	defer f.Close()
	body, _ := io.ReadAll(io.LimitReader(f, 8<<20+1))
	ctype := http.DetectContentType(body)
	ext, allowed := imageExt[ctype]
	if !allowed {
		fail(c, http.StatusBadRequest, "Use a JPG, PNG or WEBP image")
		return
	}
	url, err := s.store.Put(c, "vivasayam", fmt.Sprintf("content/%d-%s.%s", time.Now().UnixNano(), digits(4), ext), ctype, body)
	if err != nil {
		fail(c, http.StatusBadGateway, "Upload failed")
		return
	}
	s.audit(c, currentAdmin(c), "upload", "storage", url, nil)
	ok(c, http.StatusOK, gin.H{"url": url})
}

// ---------- Administrators (super administrators only) ----------

func (s *Server) adminCreateAdmin(c *gin.Context) {
	var b struct {
		Email    string `json:"email"`
		Name     string `json:"name"`
		Password string `json:"password"`
		Role     string `json:"role"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	email := lower(b.Email)
	if !reEmail.MatchString(email) || clean(b.Name) == "" {
		fail(c, http.StatusBadRequest, "Please give a name and a valid email")
		return
	}
	if !ValidAdminPassword(b.Password) {
		fail(c, http.StatusBadRequest, "Password needs at least 10 characters, with letters and digits")
		return
	}
	if b.Role != "superadmin" {
		b.Role = "admin"
	}
	hash, err := HashPassword(b.Password)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not create the administrator")
		return
	}
	a, err := scanAdmin(s.db.QueryRow(c, `insert into admins (email, name, password_hash, role) values ($1,$2,$3,$4) returning `+adminCols,
		email, clean(b.Name), hash, b.Role))
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		fail(c, http.StatusBadRequest, "An administrator with this email already exists")
		return
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not create the administrator")
		return
	}
	s.audit(c, currentAdmin(c), "create", "admins", a.ID, map[string]string{"email": email, "role": b.Role})
	ok(c, http.StatusCreated, gin.H{"admin": a})
}

func (s *Server) adminSetAdminActive(c *gin.Context) {
	var b struct {
		Active bool `json:"active"`
	}
	_ = c.ShouldBindJSON(&b)
	if c.Param("id") == currentAdmin(c).ID {
		fail(c, http.StatusBadRequest, "You cannot deactivate your own account")
		return
	}
	tag, err := s.db.Exec(c, `update admins set active = $2 where id::text = $1`, c.Param("id"), b.Active)
	forgetAdmin(c.Param("id"))
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Administrator not found")
		return
	}
	s.audit(c, currentAdmin(c), map[bool]string{true: "activate", false: "deactivate"}[b.Active], "admins", c.Param("id"), nil)
	ok(c, http.StatusOK, nil)
}

func (s *Server) adminChangePassword(c *gin.Context) {
	admin := currentAdmin(c)
	var b struct {
		CurrentPassword string `json:"currentPassword"`
		NewPassword     string `json:"newPassword"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request payload")
		return
	}
	newPw := strings.TrimSpace(b.NewPassword)
	if !ValidAdminPassword(newPw) {
		fail(c, http.StatusBadRequest, "New password must have at least 6 characters, with letters and numbers.")
		return
	}

	var curHash string
	err := s.db.QueryRow(c, `select password_hash from admins where id::text = $1`, admin.ID).Scan(&curHash)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not verify admin account")
		return
	}

	if b.CurrentPassword != "" {
		if err := bcrypt.CompareHashAndPassword([]byte(curHash), []byte(b.CurrentPassword)); err != nil {
			fail(c, http.StatusUnauthorized, "Current password is incorrect")
			return
		}
	}

	newHash, err := HashPassword(newPw)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not hash new password")
		return
	}

	_, err = s.db.Exec(c, `update admins set password_hash = $1 where id::text = $2`, newHash, admin.ID)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not update password")
		return
	}

	s.audit(c, admin, "change-password", "admins", admin.ID, nil)
	ok(c, http.StatusOK, gin.H{"success": true, "message": "Admin password updated successfully"})
}

func (s *Server) adminListBmsProducts(c *gin.Context) {
	query := `select coalesce(json_agg(p order by p."categoryId", p.sort, p.id), '[]') from (
		select id, category_id as "categoryId", category_name as "categoryName",
		       title, coalesce(title_ta, '') as "titleTa",
		       image, description, coalesce(description_ta, '') as "descriptionTa",
		       specifications, coalesce(specifications_ta, '') as "specificationsTa",
		       coalesce(option_type, 'Service') as "optionType", coalesce(price, 'Contact for Price') as price, coalesce(price_unit, '') as "priceUnit",
		       coalesce(price_per_day, '') as "pricePerDay",
		       coalesce(price_per_acre, '') as "pricePerAcre",
		       coalesce(purchase_price, '') as "purchasePrice",
		       coalesce(wholesale_price, '') as "wholesalePrice",
		       coalesce(pack_size, '') as "packSize",
		       availability, coalesce(booking_requirements, '') as "bookingRequirements",
		       coalesce(booking_requirements_ta, '') as "bookingRequirementsTa",
		       coalesce(provider_name, 'Namma Vivasayee Verified Hub') as "providerName",
		       coalesce(provider_info, 'Verified & Certified Service Provider') as "providerInfo",
		       coalesce(service_locations, '{}') as "serviceLocations",
		       coalesce(is_active, true) as "isActive",
		       coalesce(service_id, '') as "serviceId",
		       sort, created_at as "createdAt"
		from bms_products) p`
	var items json.RawMessage
	if err := s.db.QueryRow(c, query).Scan(&items); err != nil {
		fail(c, http.StatusInternalServerError, "Could not load products")
		return
	}
	ok(c, http.StatusOK, gin.H{"products": items})
}

func (s *Server) adminSaveBmsProduct(c *gin.Context) {
	admin := currentAdmin(c)
	var p struct {
		ID                    string   `json:"id"`
		CategoryID            string   `json:"categoryId"`
		CategoryName          string   `json:"categoryName"`
		Title                 string   `json:"title"`
		TitleTa               string   `json:"titleTa"`
		Image                 string   `json:"image"`
		Description           string   `json:"description"`
		DescriptionTa         string   `json:"descriptionTa"`
		Specifications        string   `json:"specifications"`
		SpecificationsTa      string   `json:"specificationsTa"`
		OptionType            string   `json:"optionType"`
		Price                 string   `json:"price"`
		PriceUnit             string   `json:"priceUnit"`
		PricePerDay           string   `json:"pricePerDay"`
		PricePerAcre          string   `json:"pricePerAcre"`
		PurchasePrice         string   `json:"purchasePrice"`
		WholesalePrice        string   `json:"wholesalePrice"`
		PackSize              string   `json:"packSize"`
		Availability          string   `json:"availability"`
		BookingRequirements   string   `json:"bookingRequirements"`
		BookingRequirementsTa string   `json:"bookingRequirementsTa"`
		ProviderName          string   `json:"providerName"`
		ProviderInfo          string   `json:"providerInfo"`
		ServiceLocations      []string `json:"serviceLocations"`
		IsActive              *bool    `json:"isActive"`
		Sort                  int      `json:"sort"`
		ServiceID             string   `json:"serviceId"`
	}
	if err := c.ShouldBindJSON(&p); err != nil {
		fail(c, http.StatusBadRequest, "Invalid product payload")
		return
	}
	id := clean(c.Param("id"))
	if id == "" {
		id = clean(p.ID)
	}
	if id == "" {
		id = strings.ToLower(strings.ReplaceAll(clean(p.Title), " ", "-")) + "-" + digits(4)
	}
	if clean(p.Title) == "" || clean(p.CategoryID) == "" {
		fail(c, http.StatusBadRequest, "Title and Category are required")
		return
	}
	if p.Availability == "" {
		p.Availability = "Available"
	}
	if p.OptionType == "" {
		p.OptionType = "rental"
	}
	provName := clean(p.ProviderName)
	if provName == "" {
		provName = "Namma Vivasayee Verified Hub"
	}
	provInfo := clean(p.ProviderInfo)
	if provInfo == "" {
		provInfo = "Verified & Certified Service Provider"
	}
	isActive := true
	if p.IsActive != nil {
		isActive = *p.IsActive
	}
	locs := p.ServiceLocations
	if locs == nil {
		locs = []string{"All Districts"}
	}
	// A product belongs to one service of its own category (Category → Service → Product).
	var serviceID any
	if sid := clean(p.ServiceID); sid != "" {
		var cat string
		if err := s.db.QueryRow(c, `select category_id from bms_services where id = $1`, sid).Scan(&cat); err != nil || cat != clean(p.CategoryID) {
			fail(c, http.StatusBadRequest, "Choose a service that belongs to this product's category")
			return
		}
		serviceID = sid
	}

	_, err := s.db.Exec(c, `insert into bms_products (
		id, category_id, category_name, title, title_ta, image, description, description_ta,
		specifications, specifications_ta, option_type, price, price_unit, price_per_day, price_per_acre,
		purchase_price, wholesale_price, pack_size, availability, booking_requirements, booking_requirements_ta,
		provider_name, provider_info, service_locations, is_active, sort, service_id
	) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27)
	on conflict (id) do update set
		category_id = excluded.category_id,
		category_name = excluded.category_name,
		title = excluded.title,
		title_ta = excluded.title_ta,
		image = excluded.image,
		description = excluded.description,
		description_ta = excluded.description_ta,
		specifications = excluded.specifications,
		specifications_ta = excluded.specifications_ta,
		option_type = excluded.option_type,
		price = excluded.price,
		price_unit = excluded.price_unit,
		price_per_day = excluded.price_per_day,
		price_per_acre = excluded.price_per_acre,
		purchase_price = excluded.purchase_price,
		wholesale_price = excluded.wholesale_price,
		pack_size = excluded.pack_size,
		availability = excluded.availability,
		booking_requirements = excluded.booking_requirements,
		booking_requirements_ta = excluded.booking_requirements_ta,
		provider_name = excluded.provider_name,
		provider_info = excluded.provider_info,
		service_locations = excluded.service_locations,
		is_active = excluded.is_active,
		sort = excluded.sort,
		service_id = excluded.service_id`,
		id, clean(p.CategoryID), clean(p.CategoryName), clean(p.Title), clean(p.TitleTa),
		clean(p.Image), clean(p.Description), clean(p.DescriptionTa), clean(p.Specifications), clean(p.SpecificationsTa),
		clean(p.OptionType), clean(p.Price), clean(p.PriceUnit), clean(p.PricePerDay), clean(p.PricePerAcre),
		clean(p.PurchasePrice), clean(p.WholesalePrice), clean(p.PackSize), clean(p.Availability),
		clean(p.BookingRequirements), clean(p.BookingRequirementsTa),
		provName, provInfo, locs, isActive, p.Sort, serviceID)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not save product")
		return
	}

	s.clearVivasayamCache(c)
	s.audit(c, admin, "save-bms-product", "bms_products", id, nil)
	ok(c, http.StatusOK, gin.H{"id": id, "success": true})
}

func (s *Server) adminDeleteBmsProduct(c *gin.Context) {
	admin := currentAdmin(c)
	id := clean(c.Param("id"))
	tag, err := s.db.Exec(c, `delete from bms_products where id = $1`, id)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Product not found")
		return
	}
	s.clearVivasayamCache(c)
	s.audit(c, admin, "delete-bms-product", "bms_products", id, nil)
	ok(c, http.StatusOK, gin.H{"success": true})
}
