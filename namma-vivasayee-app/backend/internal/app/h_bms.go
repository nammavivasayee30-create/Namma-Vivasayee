package app

import (
	"encoding/json"
	"net/http"
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"
)

// Book My Slot services: the level between a category (viv_services) and its products (bms_products).
// Category → Service → Product → details + Request for a Slot.

var slugRe = regexp.MustCompile(`[^a-z0-9]+`)

func slugify(s string) string {
	return strings.Trim(slugRe.ReplaceAllString(strings.ToLower(s), "-"), "-")
}

func (s *Server) adminListBmsServices(c *gin.Context) {
	var items json.RawMessage
	err := s.db.QueryRow(c, `select coalesce(json_agg(x order by x."categoryId", x.sort, x.id), '[]') from (
		select ms.id, ms.category_id as "categoryId", ms.sort, ms.image, ms.art, ms.en, ms.ta,
		       (select count(*) from bms_products p where p.service_id = ms.id) as products
		from bms_services ms) x`).Scan(&items)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load services")
		return
	}
	ok(c, http.StatusOK, gin.H{"services": items})
}

type bmsText struct {
	Title       string `json:"title"`
	Description string `json:"description,omitempty"`
}

func (s *Server) adminSaveBmsService(c *gin.Context) {
	admin := currentAdmin(c)
	var b struct {
		ID         string  `json:"id"`
		CategoryID string  `json:"categoryId"`
		Sort       int     `json:"sort"`
		Image      string  `json:"image"`
		Art        string  `json:"art"`
		En         bmsText `json:"en"`
		Ta         bmsText `json:"ta"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid service")
		return
	}
	b.En.Title, b.En.Description = clean(b.En.Title), clean(b.En.Description)
	b.Ta.Title, b.Ta.Description = clean(b.Ta.Title), clean(b.Ta.Description)
	if b.En.Title == "" || clean(b.CategoryID) == "" {
		fail(c, http.StatusBadRequest, "Service name and category are required")
		return
	}
	if len(b.En.Title) > 120 || len(b.Ta.Title) > 160 || len(b.En.Description) > 400 || len(b.Ta.Description) > 600 {
		fail(c, http.StatusBadRequest, "Service name or description is too long")
		return
	}
	var n int
	if err := s.db.QueryRow(c, `select count(*) from viv_services where id = $1`, clean(b.CategoryID)).Scan(&n); err != nil || n == 0 {
		fail(c, http.StatusBadRequest, "Unknown category")
		return
	}
	id := clean(c.Param("id"))
	if id == "" {
		id = clean(b.ID)
	}
	if id == "" {
		id = slugify(b.En.Title)
		if id == "" {
			id = "service"
		}
		id += "-" + digits(4)
	}
	en, _ := json.Marshal(b.En)
	ta, _ := json.Marshal(b.Ta)
	_, err := s.db.Exec(c, `insert into bms_services (id, category_id, sort, image, art, en, ta) values ($1, $2, $3, $4, $5, $6, $7)
		on conflict (id) do update set category_id = excluded.category_id, sort = excluded.sort, image = excluded.image,
		art = excluded.art, en = excluded.en, ta = excluded.ta`,
		id, clean(b.CategoryID), b.Sort, clean(b.Image), clean(b.Art), en, ta)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not save service")
		return
	}
	// Products keep their category: a service moved to another category takes none of them along.
	_, _ = s.db.Exec(c, `update bms_products set service_id = null where service_id = $1 and category_id <> $2`, id, clean(b.CategoryID))
	s.clearVivasayamCache(c)
	s.audit(c, admin, "save-bms-service", "bms_services", id, nil)
	ok(c, http.StatusOK, gin.H{"id": id})
}

func (s *Server) adminDeleteBmsService(c *gin.Context) {
	admin := currentAdmin(c)
	id := clean(c.Param("id"))
	var products int
	_ = s.db.QueryRow(c, `select count(*) from bms_products where service_id = $1`, id).Scan(&products)
	if products > 0 {
		fail(c, http.StatusConflict, "Move or delete this service's products first")
		return
	}
	tag, err := s.db.Exec(c, `delete from bms_services where id = $1`, id)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Service not found")
		return
	}
	s.clearVivasayamCache(c)
	s.audit(c, admin, "delete-bms-service", "bms_services", id, nil)
	ok(c, http.StatusOK, gin.H{})
}
