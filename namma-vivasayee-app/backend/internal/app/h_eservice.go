package app

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// e-Sevai requests: the form-based services of the Uzhavan app (beneficiary registration, input pre-booking,
// machinery hire, soil test booking, crop registration, pest reports, crop insurance help, training,
// officer visits, free saplings, palm-tree felling permission). One table holds every request; the
// answers are checked against forms_spec.json, generated from frontend/src/data/forms.json.

//go:embed forms_spec.json
var formsSpecRaw []byte

type formField struct {
	Name     string   `json:"name"`
	Type     string   `json:"type"`
	Required bool     `json:"required"`
	Pattern  string   `json:"pattern"`
	Min      *float64 `json:"min"`
	Options  []string `json:"options"`
}

var formsSpec = func() map[string][]formField {
	var m map[string][]formField
	if err := json.Unmarshal(formsSpecRaw, &m); err != nil {
		panic("forms_spec.json: " + err.Error())
	}
	return m
}()

var (
	reDate     = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}$`)
	rePhotoURL = regexp.MustCompile(`^(https?://|/api/files/)\S+$`)
)

var requestStatuses = map[string]bool{"submitted": true, "under_review": true, "approved": true, "scheduled": true, "completed": true, "rejected": true}

// checkForm returns cleaned answers or a message naming the first problem.
func checkForm(service string, in map[string]any) (map[string]any, string) {
	spec, known := formsSpec[service]
	if !known {
		return nil, "Unknown service"
	}
	out := map[string]any{}
	for _, f := range spec {
		raw, has := in[f.Name]
		if f.Type == "checks" {
			list := []string{}
			if arr, ok := raw.([]any); ok {
				for _, v := range arr {
					if sv, ok := v.(string); ok && contains(f.Options, sv) {
						list = append(list, sv)
					}
				}
			}
			if f.Required && len(list) == 0 {
				return nil, "Please answer: " + f.Name
			}
			out[f.Name] = list
			continue
		}
		val := ""
		if has && raw != nil {
			switch v := raw.(type) {
			case string:
				val = strings.TrimSpace(v)
			case float64:
				val = strconv.FormatFloat(v, 'f', -1, 64)
			default:
				return nil, "Please check: " + f.Name
			}
		}
		if val == "" {
			if f.Required {
				return nil, "Please answer: " + f.Name
			}
			continue
		}
		if len(val) > 2000 {
			return nil, "Answer too long: " + f.Name
		}
		switch f.Type {
		case "number":
			n, err := strconv.ParseFloat(val, 64)
			if err != nil || n > 1e7 || (f.Min != nil && n < *f.Min) {
				return nil, "Please check the number: " + f.Name
			}
			out[f.Name] = n
			continue
		case "date":
			if !reDate.MatchString(val) {
				return nil, "Please check the date: " + f.Name
			}
		case "tel":
			if !rePhone.MatchString(val) {
				return nil, "Mobile number must be 10 digits"
			}
		case "select":
			if !contains(f.Options, val) {
				return nil, "Please choose a valid option: " + f.Name
			}
		case "photo":
			if !rePhotoURL.MatchString(val) {
				return nil, "Please upload the photo again: " + f.Name
			}
		}
		if f.Pattern != "" && !regexp.MustCompile(f.Pattern).MatchString(val) {
			return nil, "Please check: " + f.Name
		}
		out[f.Name] = val
	}
	return out, ""
}

func contains(list []string, v string) bool {
	for _, x := range list {
		if x == v {
			return true
		}
	}
	return false
}

func (s *Server) createRequest(c *gin.Context) {
	u := me(c)
	var in map[string]any
	if err := c.ShouldBindJSON(&in); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	data, msg := checkForm(c.Param("service"), in)
	if msg != "" {
		fail(c, http.StatusBadRequest, msg)
		return
	}
	district, _ := data["district"].(string)
	raw, _ := json.Marshal(data)
	var id string
	var created time.Time
	err := s.db.QueryRow(c, `insert into service_requests (service, nv_id, district, data) values ($1, $2, $3, $4) returning id, created_at`,
		c.Param("service"), u.NvID, nullable(district), raw).Scan(&id, &created)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not save your request")
		return
	}
	s.rdb.Del(c, "dash:"+u.NvID)
	s.notice(c, "request", "New e-Sevai request", fmt.Sprintf("%s (%s) submitted a %s request.", u.Name, u.NvID, c.Param("service")), "/admin/requests")
	ok(c, http.StatusCreated, gin.H{"request": gin.H{"id": id, "service": c.Param("service"), "status": "submitted", "data": data, "created_at": created}})
}

func (s *Server) myRequests(c *gin.Context) {
	s.jsonList(c, "requests", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
		select id, service, district, data, status, status_note, created_at, updated_at from service_requests where nv_id = $1 order by created_at desc limit 200) t`, me(c).NvID)
}

func (s *Server) withdrawRequest(c *gin.Context) {
	u := me(c)
	tag, err := s.db.Exec(c, `update service_requests set status = 'withdrawn', updated_at = now()
		where id = $1 and nv_id = $2 and status in ('submitted', 'under_review')`, c.Param("id"), u.NvID)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusBadRequest, "This request can no longer be withdrawn")
		return
	}
	s.rdb.Del(c, "dash:"+u.NvID)
	ok(c, http.StatusOK, nil)
}

// ---------- admin ----------

func (s *Server) adminRequests(c *gin.Context) {
	s.jsonList(c, "requests", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
		select r.*, u.name, u.phone from service_requests r join users u on u.nv_id = r.nv_id
		where ($1 = '' or r.service = $1) and ($2 = '' or r.status = $2)
		order by r.created_at desc limit 500) t`, c.Query("service"), c.Query("status"))
}

func (s *Server) adminRequestStatus(c *gin.Context) {
	var b struct {
		Status     string `json:"status"`
		StatusNote string `json:"status_note"`
	}
	_ = c.ShouldBindJSON(&b)
	if !requestStatuses[b.Status] {
		fail(c, http.StatusBadRequest, "Invalid status")
		return
	}
	var owner string
	err := s.db.QueryRow(c, `update service_requests set status = $1, status_note = $2, updated_at = now() where id = $3 returning nv_id`,
		b.Status, clean(b.StatusNote), c.Param("id")).Scan(&owner)
	if err != nil {
		fail(c, http.StatusNotFound, "Request not found")
		return
	}
	s.rdb.Del(c, "dash:"+owner)
	s.audit(c, currentAdmin(c), "status-"+b.Status, "service_requests", c.Param("id"), nil)
	ok(c, http.StatusOK, nil)
}
