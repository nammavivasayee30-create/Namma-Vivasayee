package app

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
)

// Uzhavar Sevai — farmer services (features modelled on the TN Uzhavan app and Nithra Vivasayam):
// daily market prices, seed & fertilizer stock, government schemes and applications, buy & sell
// (produce, machines for rent, land for lease, cattle, "wanted"), Ask an expert, announcements.

func (s *Server) sevaiRoutes(r *gin.Engine) {
	pub := r.Group("/api/sevai")
	pub.GET("/prices", s.sevaiPrices)
	pub.GET("/stock", s.sevaiStock)
	pub.GET("/schemes", s.sevaiSchemes)
	pub.GET("/announcements", s.sevaiAnnouncements)
	pub.GET("/listings", s.sevaiListings)
	pub.GET("/questions", s.sevaiQuestions)
	pub.GET("/questions/:id", s.sevaiQuestion)

	me := r.Group("/api/sevai", s.requireUser)
	me.POST("/listings", s.rateLimit("listing", 30, time.Hour), s.requireApproved, s.saveListing)
	me.PUT("/listings/:id", s.requireApproved, s.saveListing)
	me.DELETE("/listings/:id", s.ownerDelete("listings"))
	me.POST("/questions", s.rateLimit("question", 20, time.Hour), s.saveQuestion)
	me.PUT("/questions/:id", s.saveQuestion)
	me.DELETE("/questions/:id", s.ownerDelete("questions"))
	me.POST("/questions/:id/answers", s.rateLimit("answer", 60, time.Hour), s.addAnswer)
	me.DELETE("/answers/:id", s.deleteAnswer)
	me.POST("/schemes/:id/apply", s.rateLimit("apply", 20, time.Hour), s.applyScheme)
	me.GET("/applications", s.myApplications)
}

// jsonList runs a query whose single column is a JSON array.
func (s *Server) jsonList(c *gin.Context, key, sql string, args ...any) {
	var items json.RawMessage
	if err := s.db.QueryRow(c, sql, args...).Scan(&items); err != nil {
		fail(c, http.StatusInternalServerError, "Could not load the list")
		return
	}
	ok(c, http.StatusOK, gin.H{key: items})
}

func like(v string) string { return "%" + strings.ToLower(strings.TrimSpace(v)) + "%" }

// ---------- read-only lists ----------

func (s *Server) sevaiPrices(c *gin.Context) {
	// Latest price per commodity and market.
	s.jsonList(c, "prices", `
		select coalesce(json_agg(p order by p.category, p.en, p.market_en), '[]') from (
		  select distinct on (commodity, market) id, commodity, en, ta, category, unit, market, market_en, market_ta, district,
		         min_price, max_price, modal_price, prev_price, price_date
		  from market_prices
		  where ($1 = '' or district = $1) and ($2 = '' or category = $2)
		    and ($3 = '%%' or lower(en) like $3 or ta like $4 or lower(market_en) like $3)
		  order by commodity, market, price_date desc, id desc) p`,
		c.Query("district"), c.Query("category"), like(c.Query("q")), "%"+strings.TrimSpace(c.Query("q"))+"%")
}

func (s *Server) sevaiStock(c *gin.Context) {
	s.jsonList(c, "stock", `
		select coalesce(json_agg(t order by t.district, t.outlet, t.item), '[]') from input_stock t
		where ($1 = '' or district = $1) and ($2 = '' or item_type = $2) and ($3 = '%%' or lower(item) like $3 or lower(outlet) like $3)`,
		c.Query("district"), c.Query("type"), like(c.Query("q")))
}

func (s *Server) sevaiSchemes(c *gin.Context) {
	s.jsonList(c, "schemes", `select coalesce(json_agg(t order by t.sort, t.id), '[]') from schemes t where active`)
}

func (s *Server) sevaiAnnouncements(c *gin.Context) {
	s.jsonList(c, "announcements", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (select * from announcements where active order by created_at desc limit 20) t`)
}

const listingCols = `l.id, l.nv_id, l.kind, l.category, l.title, l.description, l.price, l.price_unit, l.quantity, l.district, l.village,
	l.phone, l.photos, l.status, l.created_at, l.updated_at, coalesce(nullif(u.company_name,''), u.name) as seller, u.role as seller_role`

func (s *Server) sevaiListings(c *gin.Context) {
	mine := ""
	if c.Query("mine") == "1" {
		if nv, valid := s.parseToken(strings.TrimPrefix(c.GetHeader("Authorization"), "Bearer ")); valid {
			mine = nv
		}
	}
	s.jsonList(c, "listings", `
		select coalesce(json_agg(t order by t.created_at desc), '[]') from (
		  select `+listingCols+` from listings l join users u on u.nv_id = l.nv_id
		  where ($1 = '' or l.kind = $1) and ($2 = '' or l.district = $2)
		    and ($3 = '%%' or lower(l.title) like $3 or lower(l.description) like $3)
		    and (case when $4 <> '' then l.nv_id = $4 else l.status = 'active' end)
		  order by l.created_at desc limit 200) t`,
		c.Query("kind"), c.Query("district"), like(c.Query("q")), mine)
}

func (s *Server) sevaiQuestions(c *gin.Context) {
	s.jsonList(c, "questions", `
		select coalesce(json_agg(t order by t.created_at desc), '[]') from (
		  select q.id, q.nv_id, q.crop, q.title, q.body, q.photo, q.created_at, q.updated_at, u.name as asked_by,
		         (select count(*) from answers a where a.question_id = q.id) as answers,
		         exists (select 1 from answers a where a.question_id = q.id and a.is_expert) as expert_answered
		  from questions q join users u on u.nv_id = q.nv_id
		  where ($1 = '%%' or lower(q.title) like $1 or lower(q.body) like $1 or lower(q.crop) like $1)
		  order by q.created_at desc limit 200) t`, like(c.Query("q")))
}

func (s *Server) sevaiQuestion(c *gin.Context) {
	var out json.RawMessage
	err := s.db.QueryRow(c, `
		select json_build_object(
		  'question', (select row_to_json(x) from (select q.id, q.nv_id, q.crop, q.title, q.body, q.photo, q.created_at, q.updated_at, u.name as asked_by
		               from questions q join users u on u.nv_id = q.nv_id where q.id = $1) x),
		  'answers', coalesce((select json_agg(a order by a.is_expert desc, a.created_at) from (
		               select id, nv_id, name, body, is_expert, created_at from answers where question_id = $1) a), '[]'))`, c.Param("id")).Scan(&out)
	if err != nil || strings.Contains(string(out), `"question" : null`) || strings.Contains(string(out), `"question":null`) {
		fail(c, http.StatusNotFound, "Question not found")
		return
	}
	c.Data(http.StatusOK, "application/json; charset=utf-8", []byte(`{"success":true,`+strings.TrimPrefix(string(out), "{")))
}

// ---------- buy & sell ----------

var listingKinds = map[string]bool{"sell": true, "buy": true, "rent_machine": true, "lease_land": true, "cattle": true}

func (s *Server) saveListing(c *gin.Context) {
	u := me(c)
	var b struct {
		Kind        string   `json:"kind"`
		Category    string   `json:"category"`
		Title       string   `json:"title"`
		Description string   `json:"description"`
		Price       *float64 `json:"price"`
		PriceUnit   string   `json:"price_unit"`
		Quantity    string   `json:"quantity"`
		District    string   `json:"district"`
		Village     string   `json:"village"`
		Phone       string   `json:"phone"`
		Photos      []string `json:"photos"`
		Status      string   `json:"status"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	b.Title, b.District, b.Phone = clean(b.Title), clean(b.District), clean(b.Phone)
	switch {
	case !listingKinds[b.Kind]:
		fail(c, http.StatusBadRequest, "Choose what you want to do: sell, buy, rent out a machine, lease land or sell cattle")
		return
	case b.Title == "" || len([]rune(b.Title)) > 120:
		fail(c, http.StatusBadRequest, "Please add a title (up to 120 characters)")
		return
	case len([]rune(b.Description)) > 2000:
		fail(c, http.StatusBadRequest, "Description is too long (2,000 characters)")
		return
	case b.District == "":
		fail(c, http.StatusBadRequest, "Please choose your district")
		return
	case !rePhone.MatchString(b.Phone):
		fail(c, http.StatusBadRequest, "Phone number must be exactly 10 digits")
		return
	case b.Price != nil && (*b.Price < 0 || *b.Price > 1e9):
		fail(c, http.StatusBadRequest, "Please enter a valid price")
		return
	case len(b.Photos) > 5:
		fail(c, http.StatusBadRequest, "Up to 5 photos")
		return
	}
	if b.Status == "" {
		b.Status = "active"
	}
	if b.Status != "active" && b.Status != "sold" && b.Status != "closed" {
		fail(c, http.StatusBadRequest, "Invalid status")
		return
	}
	if b.Photos == nil {
		b.Photos = []string{}
	}
	args := []any{b.Kind, clean(b.Category), b.Title, strings.TrimSpace(b.Description), b.Price, clean(b.PriceUnit), clean(b.Quantity), b.District, clean(b.Village), b.Phone, b.Photos, b.Status}
	var id string
	var err error
	if c.Param("id") == "" {
		err = s.db.QueryRow(c, `insert into listings (kind, category, title, description, price, price_unit, quantity, district, village, phone, photos, status, nv_id)
			values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id`, append(args, u.NvID)...).Scan(&id)
	} else {
		err = s.db.QueryRow(c, `update listings set kind=$1, category=$2, title=$3, description=$4, price=$5, price_unit=$6, quantity=$7, district=$8,
			village=$9, phone=$10, photos=$11, status=$12, updated_at=now() where id=$13 and nv_id=$14 returning id`, append(args, c.Param("id"), u.NvID)...).Scan(&id)
	}
	if errors.Is(err, pgx.ErrNoRows) {
		fail(c, http.StatusNotFound, "You can only change your own listings")
		return
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not save the listing")
		return
	}
	var listing json.RawMessage
	_ = s.db.QueryRow(c, `select row_to_json(t) from (select `+listingCols+` from listings l join users u on u.nv_id = l.nv_id where l.id = $1) t`, id).Scan(&listing)
	ok(c, map[bool]int{true: http.StatusCreated, false: http.StatusOK}[c.Param("id") == ""], gin.H{"listing": listing})
}

// ownerDelete removes a row the signed-in user owns (listings, questions).
func (s *Server) ownerDelete(table string) gin.HandlerFunc {
	return func(c *gin.Context) {
		tag, err := s.db.Exec(c, fmt.Sprintf(`delete from %s where id = $1 and nv_id = $2`, table), c.Param("id"), me(c).NvID)
		if err != nil || tag.RowsAffected() == 0 {
			fail(c, http.StatusNotFound, "You can only delete your own posts")
			return
		}
		ok(c, http.StatusOK, nil)
	}
}

// ---------- Ask an expert ----------

func (s *Server) saveQuestion(c *gin.Context) {
	u := me(c)
	var b struct {
		Crop  string `json:"crop"`
		Title string `json:"title"`
		Body  string `json:"body"`
		Photo string `json:"photo"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	b.Title = clean(b.Title)
	if b.Title == "" || len([]rune(b.Title)) > 160 || len([]rune(b.Body)) > 3000 {
		fail(c, http.StatusBadRequest, "Please write your question (title up to 160 characters)")
		return
	}
	var id string
	var err error
	if c.Param("id") == "" {
		err = s.db.QueryRow(c, `insert into questions (nv_id, crop, title, body, photo) values ($1,$2,$3,$4,$5) returning id`,
			u.NvID, clean(b.Crop), b.Title, strings.TrimSpace(b.Body), clean(b.Photo)).Scan(&id)
	} else {
		err = s.db.QueryRow(c, `update questions set crop=$1, title=$2, body=$3, photo=$4, updated_at=now() where id=$5 and nv_id=$6 returning id`,
			clean(b.Crop), b.Title, strings.TrimSpace(b.Body), clean(b.Photo), c.Param("id"), u.NvID).Scan(&id)
	}
	if errors.Is(err, pgx.ErrNoRows) {
		fail(c, http.StatusNotFound, "You can only change your own questions")
		return
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not save the question")
		return
	}
	ok(c, http.StatusOK, gin.H{"id": id})
}

func (s *Server) addAnswer(c *gin.Context) {
	u := me(c)
	var b struct {
		Body string `json:"body"`
	}
	_ = c.ShouldBindJSON(&b)
	body := strings.TrimSpace(b.Body)
	if body == "" || len([]rune(body)) > 3000 {
		fail(c, http.StatusBadRequest, "Please write an answer (up to 3,000 characters)")
		return
	}
	name := u.Name
	if u.CompanyName != "" {
		name = u.CompanyName
	}
	tag, err := s.db.Exec(c, `insert into answers (question_id, nv_id, name, body) select $1, $2, $3, $4 where exists (select 1 from questions where id = $1)`,
		c.Param("id"), u.NvID, name, body)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Question not found")
		return
	}
	ok(c, http.StatusCreated, nil)
}

func (s *Server) deleteAnswer(c *gin.Context) {
	tag, err := s.db.Exec(c, `delete from answers where id::text = $1 and nv_id = $2`, c.Param("id"), me(c).NvID)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "You can only delete your own answers")
		return
	}
	ok(c, http.StatusOK, nil)
}

// ---------- schemes ----------

func (s *Server) applyScheme(c *gin.Context) {
	u := me(c)
	var b struct {
		Name      string   `json:"name"`
		Phone     string   `json:"phone"`
		District  string   `json:"district"`
		LandAcres *float64 `json:"land_acres"`
		Crop      string   `json:"crop"`
		Note      string   `json:"note"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	if clean(b.Name) == "" || !rePhone.MatchString(clean(b.Phone)) || clean(b.District) == "" {
		fail(c, http.StatusBadRequest, "Please give your name, a 10-digit phone number and your district")
		return
	}
	if b.LandAcres != nil && (*b.LandAcres < 0 || *b.LandAcres > 10000) {
		fail(c, http.StatusBadRequest, "Please enter a valid land area")
		return
	}
	var app json.RawMessage
	err := s.db.QueryRow(c, `with a as (
		  insert into scheme_applications (scheme_id, nv_id, name, phone, district, land_acres, crop, note)
		  select id, $2, $3, $4, $5, $6, $7, $8 from schemes where id = $1 and active returning *)
		select row_to_json(a) from a`, c.Param("id"), u.NvID, clean(b.Name), clean(b.Phone), clean(b.District), b.LandAcres, clean(b.Crop), strings.TrimSpace(b.Note)).Scan(&app)
	if errors.Is(err, pgx.ErrNoRows) {
		fail(c, http.StatusNotFound, "Scheme not found")
		return
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not submit the application")
		return
	}
	ok(c, http.StatusCreated, gin.H{"application": app})
}

func (s *Server) myApplications(c *gin.Context) {
	s.jsonList(c, "applications", `
		select coalesce(json_agg(t order by t.created_at desc), '[]') from (
		  select a.*, s.en->>'title' as scheme_en, s.ta->>'title' as scheme_ta from scheme_applications a join schemes s on s.id = a.scheme_id
		  where a.nv_id = $1) t`, me(c).NvID)
}
