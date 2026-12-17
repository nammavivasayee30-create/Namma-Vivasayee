package app

import (
	"context"
	"encoding/json"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// Directory: agri officers and their village visit days, veterinary help, FPO products, reservoir levels and
// organic sellers. Administrators keep it up to date (Admin → Uzhavar Sevai → Directory); starting entries are
// marked sample=true and labelled "Sample entry" in the app.

var directoryKinds = map[string]bool{"officer": true, "vet": true, "fpo": true, "reservoir": true, "organic": true}

func (s *Server) directory(c *gin.Context) {
	kind := c.Query("kind")
	if kind != "" && !directoryKinds[kind] {
		fail(c, http.StatusBadRequest, "Unknown list")
		return
	}
	s.jsonList(c, "entries", `select coalesce(json_agg(t order by t.kind, t.district, t.sort, t.id), '[]') from (
		select id, kind, district, data, sample, sort, updated_at from directory
		where active and ($1 = '' or kind = $1) and ($2 = '' or district = $2 or district = '')) t`, kind, c.Query("district"))
}

func (s *Server) adminMandiStatus(c *gin.Context) {
	status := json.RawMessage("null")
	if raw, err := s.rdb.Get(c, "mandi:status").Bytes(); err == nil {
		status = raw
	}
	var counts json.RawMessage
	_ = s.db.QueryRow(c, `select coalesce(json_agg(t order by t.d desc), '[]') from (
		select arrival_date d, count(*) n, count(distinct state) states, count(distinct market) markets
		from mandi_prices where arrival_date >= current_date - 14 group by arrival_date) t`).Scan(&counts)
	ok(c, http.StatusOK, gin.H{"configured": true, "demo": !s.liveMandi(), "states": s.cfg.MandiStates, "status": status, "days": counts})
}

// adminMandiImport starts an import now (in the background).
func (s *Server) adminMandiImport(c *gin.Context) {
	if !s.liveMandi() {
		// Demo mode: re-read the demo CSV now (useful after editing MANDI_DEMO_CSV).
		go func() {
			ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
			defer cancel()
			s.importDemoMandi(ctx)
		}()
		s.audit(c, currentAdmin(c), "import-demo", "mandi_prices", "", nil)
		ok(c, http.StatusAccepted, nil)
		return
	}
	got, _ := s.rdb.SetNX(c, "lock:agmarknet", "1", 50*time.Minute).Result()
	if !got {
		fail(c, http.StatusConflict, "An import is already running")
		return
	}
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 45*time.Minute)
		defer cancel()
		defer s.rdb.Del(context.Background(), "lock:agmarknet")
		s.importMandi(ctx)
	}()
	s.audit(c, currentAdmin(c), "import", "mandi_prices", "", nil)
	ok(c, http.StatusAccepted, nil)
}
