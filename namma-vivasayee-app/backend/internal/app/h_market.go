package app

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
)

// ---------- Promotions ----------

type promotion struct {
	ID        string `json:"id"`
	MfID      string `json:"mfId"`
	Company   string `json:"company"`
	Category  string `json:"category"`
	Discount  int    `json:"discount"`
	Title     string `json:"title"`
	Text      string `json:"text"`
	ValidTill string `json:"validTill"`
	Code      string `json:"code"`
	Status    string `json:"status"`             // accepted | pending | rejected (others' promotions are always accepted)
	Official  bool   `json:"official,omitempty"` // published by Namma Vivasayee administrators
	VideoURL  string `json:"videoUrl,omitempty"`
}

var promoCategories = map[string]bool{"seeds": true, "fertilizer": true, "machinery": true, "irrigation": true, "organic": true, "services": true}

func (s *Server) listPromotions(c *gin.Context) {
	// Everyone sees accepted promotions; a signed-in manufacturer also sees their own while they wait for review.
	viewer := ""
	if id, valid := s.parseToken(strings.TrimPrefix(c.GetHeader("Authorization"), "Bearer ")); valid {
		viewer = id
	}
	rows, err := s.db.Query(c, `select id, coalesce(mf_id, ''), company, category, discount, title, details, to_char(valid_till,'YYYY-MM-DD'), code,
			status, is_official, coalesce(video_url, '')
		from promotions where valid_till >= current_date - 7 and (status = 'accepted' or ($1 <> '' and mf_id = $1))
		order by is_official desc, created_at desc limit 200`, viewer)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load promotions")
		return
	}
	list, err := pgx.CollectRows(rows, func(r pgx.CollectableRow) (promotion, error) {
		var p promotion
		err := r.Scan(&p.ID, &p.MfID, &p.Company, &p.Category, &p.Discount, &p.Title, &p.Text, &p.ValidTill, &p.Code, &p.Status, &p.Official, &p.VideoURL)
		return p, err
	})
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load promotions")
		return
	}
	ok(c, http.StatusOK, gin.H{"promotions": list})
}

func (s *Server) createPromotion(c *gin.Context) {
	u := me(c)
	if u.Role != "manufacturer" && u.Role != "entrepreneur" {
		fail(c, http.StatusForbidden, "Only manufacturers and agri entrepreneurs can publish promotions")
		return
	}
	var b struct {
		Title     string          `json:"title"`
		Text      string          `json:"text"`
		Category  string          `json:"category"`
		Discount  json.RawMessage `json:"discount"`
		ValidTill string          `json:"validTill"`
		Code      string          `json:"code"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	disc, _ := strconv.Atoi(string(trimQuotes(b.Discount)))
	till, terr := time.Parse("2006-01-02", b.ValidTill)
	if clean(b.Title) == "" || !promoCategories[b.Category] || disc < 1 || disc > 90 || terr != nil || till.Before(today()) {
		fail(c, http.StatusBadRequest, "Please give a title, category, a discount between 1 and 90, and a future end date")
		return
	}
	id := c.Param("id")
	if id == "" {
		id = "PR-" + digits(6)
	}
	p := promotion{ID: id, MfID: u.NvID, Company: u.CompanyName, Category: b.Category, Discount: disc,
		Title: clean(b.Title), Text: clean(b.Text), ValidTill: b.ValidTill, Code: upper(b.Code), Status: "pending"}
	if len(p.Code) > 12 || len(p.Title) > 80 || len(p.Text) > 200 {
		fail(c, http.StatusBadRequest, "Title, details or code is too long")
		return
	}
	if c.Param("id") != "" {
		// Edit: only the manufacturer who published it. A changed offer goes back to the administrators for review.
		tag, err := s.db.Exec(c, `update promotions set category=$3, discount=$4, title=$5, details=$6, valid_till=$7, code=$8,
				status='pending', review_note=null, reviewed_at=null, reviewed_by=null
			where id=$1 and mf_id=$2`, p.ID, p.MfID, p.Category, p.Discount, p.Title, p.Text, b.ValidTill, p.Code)
		if err != nil || tag.RowsAffected() == 0 {
			fail(c, http.StatusNotFound, "You can only change your own promotions")
			return
		}
		s.notice(c, "promo", "Promotion changed", fmt.Sprintf("%s (%s) changed the offer \"%s\". It is waiting for review.", p.Company, p.MfID, p.Title), "/admin/promotions")
		ok(c, http.StatusOK, gin.H{"promotion": p})
		return
	}
	_, err := s.db.Exec(c, `insert into promotions (id, mf_id, company, category, discount, title, details, valid_till, code)
		values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, p.ID, p.MfID, p.Company, p.Category, p.Discount, p.Title, p.Text, b.ValidTill, p.Code)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not publish the promotion")
		return
	}
	s.notice(c, "promo", "New promotion request", fmt.Sprintf("%s (%s) sent the offer \"%s\" (%d%% off). It is waiting for review.", p.Company, p.MfID, p.Title, p.Discount), "/admin/promotions")
	ok(c, http.StatusCreated, gin.H{"promotion": p})
}

func (s *Server) deletePromotion(c *gin.Context) {
	tag, err := s.db.Exec(c, `delete from promotions where id=$1 and mf_id=$2`, c.Param("id"), me(c).NvID)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "You can only delete your own promotions")
		return
	}
	ok(c, http.StatusOK, nil)
}

func trimQuotes(b []byte) []byte {
	if len(b) >= 2 && b[0] == '"' && b[len(b)-1] == '"' {
		return b[1 : len(b)-1]
	}
	return b
}

// ---------- Contact Us ----------

func (s *Server) contact(c *gin.Context) {
	var b struct {
		Name    string `json:"name"`
		Email   string `json:"email"`
		Phone   string `json:"phone"`
		Topic   string `json:"topic"`
		Message string `json:"message"`
		NvID    string `json:"nvId"`
		// Security code from GET /api/captcha, checked here (exact capital/small letters).
		CaptchaID string `json:"captcha_id"`
		Captcha   string `json:"captcha"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	if !s.checkCaptcha(c, b.CaptchaID, b.Captcha) {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"success": false, "code": "captcha", "message": "The security code is wrong. Type it exactly as shown, with the same capital and small letters."})
		return
	}
	if clean(b.Name) == "" || !reEmail.MatchString(lower(b.Email)) || len(clean(b.Message)) < 10 || len(b.Message) > 4000 {
		fail(c, http.StatusBadRequest, "Please fill your name, a valid email and a message")
		return
	}
	var nvID any
	if reNVID.MatchString(b.NvID) {
		if u, _ := s.userByNvID(c, b.NvID); u != nil {
			nvID = u.NvID
		}
	}
	id := "NVT-" + digits(6)
	_, err := s.db.Exec(c, `insert into contact_messages (id, nv_id, name, email, phone, topic, message) values ($1,$2,$3,$4,$5,$6,$7)`,
		id, nvID, clean(b.Name), lower(b.Email), nullable(b.Phone), clean(b.Topic), clean(b.Message))
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not send your message")
		return
	}
	s.notice(c, "message", "New message: "+clean(b.Topic), fmt.Sprintf("%s (%s) wrote: %.140s", clean(b.Name), lower(b.Email), clean(b.Message)), "/admin/notifications")
	ok(c, http.StatusOK, gin.H{"ticketId": id})
}

// ---------- Newsletter ----------

func (s *Server) subscribe(c *gin.Context) {
	var b struct {
		Email string `json:"email"`
	}
	_ = c.ShouldBindJSON(&b)
	email := lower(b.Email)
	if !reEmail.MatchString(email) {
		fail(c, http.StatusBadRequest, "Please enter a valid email address")
		return
	}
	if _, err := s.db.Exec(c, `insert into newsletter_subscribers (email) values ($1) on conflict do nothing`, email); err != nil {
		fail(c, http.StatusInternalServerError, "Could not subscribe")
		return
	}
	ok(c, http.StatusOK, gin.H{"message": "Subscribed"})
}
