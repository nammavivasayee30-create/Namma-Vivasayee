package app

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

// Administrator tools for Uzhavar Sevai: edit prices, stock, schemes and announcements; review scheme applications;
// moderate Buy & Sell listings and questions; answer questions as the Namma Vivasayee agri desk.

type colType int

const (
	cText colType = iota
	cNum
	cJSON
	cBool
)

type sevaiSpec struct {
	table   string
	key     string // primary key column
	textKey bool   // false = bigserial id
	cols    map[string]colType
	order   string
}

var sevaiSpecs = map[string]sevaiSpec{
	"prices": {table: "market_prices", key: "id", order: "price_date desc, category, en", cols: map[string]colType{
		"commodity": cText, "en": cText, "ta": cText, "category": cText, "unit": cText, "market": cText, "market_en": cText, "market_ta": cText,
		"district": cText, "min_price": cNum, "max_price": cNum, "modal_price": cNum, "prev_price": cNum, "price_date": cText}},
	"stock": {table: "input_stock", key: "id", order: "district, outlet, item", cols: map[string]colType{
		"outlet": cText, "outlet_type": cText, "district": cText, "block": cText, "phone": cText, "item_type": cText, "item": cText,
		"variety": cText, "quantity": cNum, "unit": cText}},
	"schemes": {table: "schemes", key: "id", textKey: true, order: "sort, id", cols: map[string]colType{
		"sort": cNum, "category": cText, "department": cText, "link": cText, "active": cBool, "level": cText, "verify": cBool, "checked_on": cText,
		"en": cJSON, "ta": cJSON, "hi": cJSON, "kn": cJSON, "ml": cJSON}},
	"directory": {table: "directory", key: "id", order: "kind, district, sort, id", cols: map[string]colType{
		"kind": cText, "district": cText, "data": cJSON, "sample": cBool, "sort": cNum, "active": cBool}},
	"announcements": {table: "announcements", key: "id", textKey: true, order: "created_at desc", cols: map[string]colType{
		"kind": cText, "link": cText, "active": cBool, "en": cJSON, "ta": cJSON}},
}

func (s *Server) adminSevaiRoutes(a *gin.RouterGroup) {
	a.GET("/sevai/:entity", s.adminSevaiList)
	a.POST("/sevai/:entity", s.adminSevaiSave)
	a.PUT("/sevai/:entity/:id", s.adminSevaiSave)
	a.DELETE("/sevai/:entity/:id", s.adminSevaiDelete)

	a.GET("/applications", s.adminList(`select coalesce(json_agg(t order by t.created_at desc), '[]') from (
		select a.*, s.en->>'title' as scheme from scheme_applications a join schemes s on s.id = a.scheme_id limit 500) t`))
	a.PATCH("/applications/:id", s.adminApplicationStatus)
	a.GET("/listings", s.adminList(`select coalesce(json_agg(t order by t.created_at desc), '[]') from (select * from listings order by created_at desc limit 500) t`))
	a.POST("/listings", s.adminCreateListing)
	a.PUT("/listings/:id", s.adminUpdateListing)
	a.DELETE("/listings/:id", s.adminDelete("listings", "id"))
	a.GET("/questions", s.adminList(`select coalesce(json_agg(t order by t.created_at desc), '[]') from (
		select q.*, (select count(*) from answers a where a.question_id = q.id) as answers,
		       exists (select 1 from answers a where a.question_id = q.id and a.is_expert) as expert_answered
		from questions q order by created_at desc limit 500) t`))
	a.DELETE("/questions/:id", s.adminDelete("questions", "id"))
	a.POST("/questions/:id/answers", s.adminAnswer)
}

func (s *Server) adminSevaiList(c *gin.Context) {
	sp, found := sevaiSpecs[c.Param("entity")]
	if !found {
		fail(c, http.StatusNotFound, "Unknown list")
		return
	}
	s.adminList(fmt.Sprintf(`select coalesce(json_agg(t order by %s), '[]') from %s t`, prefixed(sp.order), sp.table))(c)
}

func prefixed(order string) string {
	parts := strings.Split(order, ",")
	for i, p := range parts {
		parts[i] = "t." + strings.TrimSpace(p)
	}
	return strings.Join(parts, ", ")
}

func (s *Server) adminSevaiSave(c *gin.Context) {
	sp, found := sevaiSpecs[c.Param("entity")]
	if !found {
		fail(c, http.StatusNotFound, "Unknown list")
		return
	}
	var b map[string]json.RawMessage
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	cols, vals := []string{}, []any{}
	for name, typ := range sp.cols {
		raw, has := b[name]
		if !has {
			continue
		}
		var v any
		switch typ {
		case cText:
			var t *string
			if json.Unmarshal(raw, &t) != nil {
				fail(c, http.StatusBadRequest, name+" must be text")
				return
			}
			if t != nil {
				v = clean(*t)
			}
		case cNum:
			var n *float64
			if json.Unmarshal(raw, &n) != nil {
				fail(c, http.StatusBadRequest, name+" must be a number")
				return
			}
			if n != nil {
				v = *n
			}
		case cBool:
			var t bool
			_ = json.Unmarshal(raw, &t)
			v = t
		case cJSON:
			var o map[string]any
			if json.Unmarshal(raw, &o) != nil {
				fail(c, http.StatusBadRequest, name+" must be an object")
				return
			}
			isText := len(name) == 2 // en, ta, hi, kn, ml: text of a scheme or announcement
			if o == nil {
				if name == "en" || name == "ta" || name == "data" {
					fail(c, http.StatusBadRequest, name+" is required")
					return
				}
				v = nil // optional language left empty → English is shown
				break
			}
			if isText && strings.TrimSpace(fmt.Sprint(o["title"])) == "" {
				fail(c, http.StatusBadRequest, name+".title is required")
				return
			}
			if name == "data" && strings.TrimSpace(fmt.Sprint(o["name"])) == "" {
				fail(c, http.StatusBadRequest, "Name is required")
				return
			}
			v = o
		}
		cols = append(cols, name)
		vals = append(vals, v)
	}
	if len(cols) == 0 {
		fail(c, http.StatusBadRequest, "Nothing to save")
		return
	}
	id := c.Param("id")
	var sql string
	// POST creates (or replaces) an item with a text ID; PUT /:id only changes the fields sent.
	if sp.textKey && id == "" {
		var key string
		_ = json.Unmarshal(b["id"], &key)
		id = clean(key)
		if !validSlug(id) {
			fail(c, http.StatusBadRequest, "ID may use lower-case letters, digits, - and _ only")
			return
		}
		cols = append(cols, sp.key)
		vals = append(vals, id)
		set := []string{}
		ph := []string{}
		for i, col := range cols {
			ph = append(ph, fmt.Sprintf("$%d", i+1))
			if col != sp.key {
				set = append(set, col+" = excluded."+col)
			}
		}
		sql = fmt.Sprintf(`insert into %s (%s) values (%s) on conflict (%s) do update set %s`, sp.table, strings.Join(cols, ", "), strings.Join(ph, ", "), sp.key, strings.Join(set, ", "))
	} else if id == "" {
		ph := []string{}
		for i := range cols {
			ph = append(ph, fmt.Sprintf("$%d", i+1))
		}
		sql = fmt.Sprintf(`insert into %s (%s) values (%s)`, sp.table, strings.Join(cols, ", "), strings.Join(ph, ", "))
	} else {
		set := []string{}
		for i, col := range cols {
			set = append(set, fmt.Sprintf("%s = $%d", col, i+1))
		}
		vals = append(vals, id)
		sql = fmt.Sprintf(`update %s set %s, updated_at = now() where %s::text = $%d`, sp.table, strings.Join(set, ", "), sp.key, len(vals))
	}
	tag, err := s.db.Exec(c, sql, vals...)
	if err != nil {
		fail(c, http.StatusBadRequest, "Could not save — check the required fields and allowed values")
		return
	}
	if tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Not found")
		return
	}
	s.audit(c, currentAdmin(c), "save", sp.table, id, nil)
	ok(c, http.StatusOK, nil)
}

func (s *Server) adminSevaiDelete(c *gin.Context) {
	sp, found := sevaiSpecs[c.Param("entity")]
	if !found {
		fail(c, http.StatusNotFound, "Unknown list")
		return
	}
	s.adminDelete(sp.table, sp.key)(c)
}

func (s *Server) adminApplicationStatus(c *gin.Context) {
	var b struct {
		Status     string `json:"status"`
		StatusNote string `json:"status_note"`
	}
	_ = c.ShouldBindJSON(&b)
	if b.Status != "submitted" && b.Status != "under_review" && b.Status != "approved" && b.Status != "rejected" {
		fail(c, http.StatusBadRequest, "Invalid status")
		return
	}
	tag, err := s.db.Exec(c, `update scheme_applications set status=$1, status_note=$2, updated_at=now() where id=$3`, b.Status, clean(b.StatusNote), c.Param("id"))
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Application not found")
		return
	}
	s.audit(c, currentAdmin(c), "status-"+b.Status, "scheme_applications", c.Param("id"), nil)
	ok(c, http.StatusOK, nil)
}

func (s *Server) adminAnswer(c *gin.Context) {
	a := currentAdmin(c)
	var b struct {
		Body string `json:"body"`
	}
	_ = c.ShouldBindJSON(&b)
	if strings.TrimSpace(b.Body) == "" {
		fail(c, http.StatusBadRequest, "Please write an answer")
		return
	}
	tag, err := s.db.Exec(c, `insert into answers (question_id, admin_id, name, body, is_expert)
		select $1, $2::uuid, 'Namma Vivasayee Agri Desk', $3, true where exists (select 1 from questions where id = $1)`, c.Param("id"), a.ID, strings.TrimSpace(b.Body))
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Question not found")
		return
	}
	s.audit(c, a, "answer", "questions", c.Param("id"), nil)
	ok(c, http.StatusCreated, nil)
}

// adminCreateListing lets administrators add a new Buy & Sell listing.
func (s *Server) adminCreateListing(c *gin.Context) {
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
	title := clean(b.Title)
	district := clean(b.District)
	phone := clean(b.Phone)
	if title == "" {
		fail(c, http.StatusBadRequest, "Title is required")
		return
	}
	if district == "" {
		fail(c, http.StatusBadRequest, "District is required")
		return
	}
	if !rePhone.MatchString(phone) {
		fail(c, http.StatusBadRequest, "Phone number must be exactly 10 digits")
		return
	}
	if b.Kind != "sell" && b.Kind != "buy" && b.Kind != "rent_machine" && b.Kind != "lease_land" && b.Kind != "cattle" {
		fail(c, http.StatusBadRequest, "Invalid listing type")
		return
	}
	if b.Status != "active" && b.Status != "sold" && b.Status != "closed" {
		b.Status = "active"
	}
	var ownerNvID string
	if err := s.db.QueryRow(c, `select nv_id from users where status = 'active' order by case when nv_id = 'NV-020014' then 0 else 1 end, created_at asc limit 1`).Scan(&ownerNvID); err != nil || ownerNvID == "" {
		fail(c, http.StatusBadRequest, "No active member account found to host the listing")
		return
	}
	photos := []string{}
	for _, p := range b.Photos {
		if v := clean(p); v != "" {
			photos = append(photos, v)
		}
	}
	var id string
	err := s.db.QueryRow(c, `insert into listings (nv_id, kind, category, title, description, price, price_unit, quantity, district, village, phone, photos, status)
		values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id`,
		ownerNvID, b.Kind, clean(b.Category), title, clean(b.Description), b.Price, clean(b.PriceUnit),
		clean(b.Quantity), district, clean(b.Village), phone, photos, b.Status).Scan(&id)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not create listing")
		return
	}
	s.audit(c, currentAdmin(c), "create-listing", "listings", id, map[string]any{"title": title})
	ok(c, http.StatusCreated, gin.H{"id": id})
}

// adminUpdateListing lets administrators edit any Buy & Sell listing.
func (s *Server) adminUpdateListing(c *gin.Context) {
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
	title := clean(b.Title)
	district := clean(b.District)
	phone := clean(b.Phone)
	if title == "" {
		fail(c, http.StatusBadRequest, "Title is required")
		return
	}
	if district == "" {
		fail(c, http.StatusBadRequest, "District is required")
		return
	}
	if !rePhone.MatchString(phone) {
		fail(c, http.StatusBadRequest, "Phone number must be exactly 10 digits")
		return
	}
	if b.Kind != "sell" && b.Kind != "buy" && b.Kind != "rent_machine" && b.Kind != "lease_land" && b.Kind != "cattle" {
		fail(c, http.StatusBadRequest, "Invalid listing type")
		return
	}
	if b.Status != "active" && b.Status != "sold" && b.Status != "closed" {
		b.Status = "active"
	}
	photos := []string{}
	for _, p := range b.Photos {
		if v := clean(p); v != "" {
			photos = append(photos, v)
		}
	}
	id := c.Param("id")
	tag, err := s.db.Exec(c, `update listings set kind=$2, category=$3, title=$4, description=$5, price=$6, price_unit=$7,
		quantity=$8, district=$9, village=$10, phone=$11, photos=$12, status=$13, updated_at=now() where id=$1`,
		id, b.Kind, clean(b.Category), title, clean(b.Description), b.Price, clean(b.PriceUnit),
		clean(b.Quantity), district, clean(b.Village), phone, photos, b.Status)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Listing not found")
		return
	}
	s.audit(c, currentAdmin(c), "edit-listing", "listings", id, map[string]any{"title": title, "status": b.Status})
	ok(c, http.StatusOK, nil)
}
