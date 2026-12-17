package app

import (
	"encoding/json"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

// Admin view of one member's dashboard (farmer, manufacturer, Agri Entrepreneur or general user): everything
// the member sees in their own app — profile, Book My Slot requests, Trending posts, e-Sevai requests, scheme
// applications, animals, Buy & Sell listings, questions and (for manufacturers) promotions.
func (s *Server) adminUserDashboard(c *gin.Context) {
	u, err := s.userByNvID(c, strings.ToUpper(strings.TrimSpace(c.Param("nvId"))))
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load the member")
		return
	}
	if u == nil {
		fail(c, http.StatusNotFound, "User not found")
		return
	}
	id := u.NvID
	parts := []struct {
		key, sql string
	}{
		{"bookings", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
			select id, category_name, bms_service_name, product_name, service_name, booking_date, time_slot, status, review_note,
			       confirmed_date, confirmed_time, appointment_type, created_at
			from bookings where nv_id = $1 order by created_at desc limit 50) t`},
		{"posts", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
			select p.key, p.title, p.description, p.status, p.views, p.created_at,
			       coalesce((select json_agg(json_build_object('kind', m.kind, 'url', m.url) order by m.position) from post_media m where m.post_key = p.key), '[]') as media
			from posts p where p.nv_id = $1 order by p.created_at desc limit 50) t`},
		{"requests", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
			select id, service, status, status_note, created_at from service_requests where nv_id = $1 order by created_at desc limit 50) t`},
		{"applications", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
			select a.id, a.status, a.created_at, s.en->>'title' as scheme from scheme_applications a
			left join schemes s on s.id = a.scheme_id where a.nv_id = $1 order by a.created_at desc limit 50) t`},
		{"animals", `select coalesce(json_agg(t order by t.created_at), '[]') from (
			select id, species, name, tag, breed, head_count, created_at from animals where nv_id = $1) t`},
		{"listings", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
			select id, kind, category, title, price, price_unit, status, created_at from listings where nv_id = $1 order by created_at desc limit 50) t`},
		{"questions", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
			select id, crop, title, created_at from questions where nv_id = $1 order by created_at desc limit 50) t`},
		{"promotions", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
			select id, title, discount, valid_till, status, created_at from promotions where mf_id = $1 order by created_at desc limit 50) t`},
	}
	out := gin.H{"user": u}
	for _, p := range parts {
		var raw json.RawMessage
		if err := s.db.QueryRow(c, p.sql, id).Scan(&raw); err != nil {
			raw = json.RawMessage("[]") // a missing table on an older database leaves that section empty
		}
		out[p.key] = raw
	}
	ok(c, http.StatusOK, out)
}

// adminUpdatePost lets an administrator correct the title or description of any Trending post.
func (s *Server) adminUpdatePost(c *gin.Context) {
	var b struct {
		Title       string `json:"title"`
		Description string `json:"description"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	title, desc := clean(b.Title), clean(b.Description)
	if title == "" || len(title) > 120 || len(desc) > 1000 {
		fail(c, http.StatusBadRequest, "Please give a title (up to 120 characters) and a description up to 1,000 characters")
		return
	}
	tag, err := s.db.Exec(c, `update posts set title = $2, description = $3 where key = $1`, c.Param("id"), title, desc)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Post not found")
		return
	}
	s.audit(c, currentAdmin(c), "update", "posts", c.Param("id"), map[string]string{"title": title})
	ok(c, http.StatusOK, nil)
}

// adminDeletePost removes a Trending post, its media rows and its stored files.
func (s *Server) adminDeletePost(c *gin.Context) {
	key := c.Param("id")
	var urls []string
	rows, err := s.db.Query(c, `select url from post_media where post_key = $1`, key)
	if err == nil {
		for rows.Next() {
			var u string
			if rows.Scan(&u) == nil {
				urls = append(urls, u)
			}
		}
		rows.Close()
	}
	tx, err := s.db.Begin(c)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not delete the post")
		return
	}
	defer tx.Rollback(c)
	_, _ = tx.Exec(c, `delete from post_media where post_key = $1`, key)
	tag, err := tx.Exec(c, `delete from posts where key = $1`, key)
	if err != nil || tag.RowsAffected() == 0 || tx.Commit(c) != nil {
		fail(c, http.StatusNotFound, "Post not found")
		return
	}
	for _, u := range urls {
		_ = s.store.Delete(c, "trending-media", u)
	}
	s.audit(c, currentAdmin(c), "delete", "posts", key, nil)
	ok(c, http.StatusOK, nil)
}
