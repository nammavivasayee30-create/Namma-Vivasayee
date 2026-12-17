package app

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"sort"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
)

// Administrators review every account: accept or reject new ones, block or unblock, and correct any profile field
// (PAN and Aadhaar included). Role and the Namma Vivasayee ID never change. Every action is in the audit log.

func (s *Server) adminUsers(c *gin.Context) {
	q := "%" + strings.ToLower(clean(c.Query("q"))) + "%"
	role, status := c.Query("role"), c.Query("status")
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	if page < 1 {
		page = 1
	}
	const where = `($1 = '' or role = $1) and ($2 = '' or status = $2)
		and (lower(name) like $3 or lower(email) like $3 or lower(nv_id) like $3 or phone like $3 or lower(coalesce(company_name,'')) like $3
		or lower(coalesce(farmer_id,'')) like $3 or lower(coalesce(location,'')) like $3)`
	var items, counts json.RawMessage
	var total int
	err := s.db.QueryRow(c, `select count(*) from users where `+where, role, status, q).Scan(&total)
	if err == nil {
		err = s.db.QueryRow(c, `select coalesce(json_agg(u), '[]') from (
			select nv_id, role, name, email, phone, company_name, location, district, state, status, status_note, reviewed_at, reviewed_by, created_at,
			       farmer_id, gst, pan, case when aadhaar is null then null else 'XXXXXXXX' || right(aadhaar, 4) end as aadhaar,
			       verified, verified_at, verified_by
			from users where `+where+` order by (status = 'pending') desc, created_at desc limit 50 offset $4) u`,
			role, status, q, (page-1)*50).Scan(&items)
	}
	if err == nil {
		err = s.db.QueryRow(c, `select coalesce(json_object_agg(status, n), '{}') from (select status, count(*) n from users group by status) x`).Scan(&counts)
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load users")
		return
	}
	ok(c, http.StatusOK, gin.H{"items": items, "total": total, "page": page, "pageSize": 50, "counts": counts})
}

func (s *Server) adminUser(c *gin.Context) {
	u, err := s.userByNvID(c, c.Param("nvId"))
	if err != nil || u == nil {
		fail(c, http.StatusNotFound, "User not found")
		return
	}
	var reviewedBy *string
	var reviewedAt *string
	_ = s.db.QueryRow(c, `select reviewed_by, to_char(reviewed_at, 'YYYY-MM-DD"T"HH24:MI:SSOF') from users where nv_id = $1`, u.NvID).Scan(&reviewedBy, &reviewedAt)
	ok(c, http.StatusOK, gin.H{"user": u, "reviewedBy": reviewedBy, "reviewedAt": reviewedAt})
}

var userStatuses = map[string]bool{"pending": true, "active": true, "approved": true, "rejected": true, "blocked": true}

func (s *Server) adminSetUserStatus(c *gin.Context) {
	var b struct {
		Status string `json:"status"`
		Note   string `json:"note"`
	}
	_ = c.ShouldBindJSON(&b)
	b.Status = strings.ToLower(clean(b.Status))
	if b.Status == "approved" {
		b.Status = "active"
	}
	b.Note = clean(b.Note)
	if !userStatuses[b.Status] {
		fail(c, http.StatusBadRequest, "Status must be pending, active, rejected or blocked")
		return
	}
	if (b.Status == "rejected" || b.Status == "blocked") && b.Note == "" {
		fail(c, http.StatusBadRequest, "Please give a reason; the member will see it")
		return
	}
	if len(b.Note) > 500 {
		fail(c, http.StatusBadRequest, "Reason is too long (500 characters at most)")
		return
	}
	u, err := s.userByNvID(c, c.Param("nvId"))
	if err != nil || u == nil {
		fail(c, http.StatusNotFound, "User not found")
		return
	}
	admin := currentAdmin(c)
	if _, err := s.db.Exec(c, `update users set status = $2, status_note = $3, reviewed_at = now(), reviewed_by = $4 where nv_id = $1`,
		u.NvID, b.Status, nullable(b.Note), admin.Email); err != nil {
		fail(c, http.StatusInternalServerError, "Could not update the account")
		return
	}
	invalidateUserCache(u.NvID)
	action := map[string]string{"active": "accept-user", "rejected": "reject-user", "blocked": "block-user", "pending": "reset-user"}[b.Status]
	if u.Status == "blocked" && b.Status == "active" {
		action = "unblock-user"
	}
	s.audit(c, admin, action, "users", u.NvID, map[string]string{"from": u.Status, "to": b.Status, "note": b.Note})

	// Tell the member when the decision changes what they can do.
	var subject, body string
	switch {
	case b.Status == "active" && u.Status == "pending":
		subject, body = "Your Namma Vivasayee account is approved", "Vanakkam "+u.Name+",\n\nYour account has been approved. You can now use every part of the app, including posting on Trending Vivasayee, promotions and buy & sell."
	case b.Status == "active" && u.Status != "active":
		subject, body = "Your Namma Vivasayee account is active again", "Vanakkam "+u.Name+",\n\nYour account is active again. You can sign in as before."
	case b.Status == "rejected":
		subject, body = "Your Namma Vivasayee account was not approved", "Vanakkam "+u.Name+",\n\nYour account was not approved.\nReason: "+b.Note+"\n\nPlease contact Namma Vivasayee support if you think this is a mistake."
	case b.Status == "blocked":
		subject, body = "Your Namma Vivasayee account is blocked", "Vanakkam "+u.Name+",\n\nYour account has been blocked.\nReason: "+b.Note+"\n\nPlease contact Namma Vivasayee support."
	}
	if subject != "" {
		if err := s.notify.Email(c, u.Email, subject, body); err != nil {
			log.Printf("account status email failed: %v", err)
		}
	}
	ok(c, http.StatusOK, nil)
}

// adminUpdateUser changes any editable field of an account. Body: {"changes": {"name": "…", "pan": "…", …}}.
func (s *Server) adminUpdateUser(c *gin.Context) {
	var b struct {
		Changes map[string]string `json:"changes"`
	}
	if err := c.ShouldBindJSON(&b); err != nil || len(b.Changes) == 0 {
		fail(c, http.StatusBadRequest, "Nothing to save")
		return
	}
	u, err := s.userByNvID(c, c.Param("nvId"))
	if err != nil || u == nil {
		fail(c, http.StatusNotFound, "User not found")
		return
	}
	for _, k := range []string{"nvId", "role", "status"} {
		if _, has := b.Changes[k]; has {
			fail(c, http.StatusBadRequest, "Role and Namma Vivasayee ID cannot be changed; use Accept / Reject / Block for the status")
			return
		}
	}
	next := *u
	fields := map[string]*string{
		"name": &next.Name, "email": &next.Email, "phone": &next.Phone, "phone2": &next.Phone2, "farmerId": &next.FarmerID,
		"location": &next.Location, "companyName": &next.CompanyName, "gst": &next.GST, "pan": &next.PAN, "aadhaar": &next.Aadhaar,
		"service": &next.Service, "description": &next.Description, "udyam": &next.Udyam, "website": &next.Website,
		"stage": &next.Stage, "district": &next.District, "state": &next.State, "avatarUrl": &next.AvatarURL, "logoUrl": &next.LogoURL,
	}
	changed := []string{}
	for k, v := range b.Changes {
		dst, known := fields[k]
		if !known {
			fail(c, http.StatusBadRequest, "Unknown field: "+k)
			return
		}
		if clean(v) != *dst {
			*dst = clean(v)
			changed = append(changed, k)
		}
	}
	if len(changed) == 0 {
		ok(c, http.StatusOK, gin.H{"user": u})
		return
	}
	sort.Strings(changed)
	next.Email, next.GST, next.PAN, next.Udyam = lower(next.Email), upper(next.GST), upper(next.PAN), upper(next.Udyam)
	if msg := validateProfile(u.Role, &next); msg != "" {
		fail(c, http.StatusBadRequest, msg)
		return
	}
	switch {
	case u.Role != "general" && !rePAN.MatchString(next.PAN):
		fail(c, http.StatusBadRequest, "PAN must look like ABCDE1234F")
		return
	case u.Role == "general" && next.PAN != "" && !rePAN.MatchString(next.PAN):
		fail(c, http.StatusBadRequest, "PAN must look like ABCDE1234F")
		return
	case next.Aadhaar != "" && !reAadhaar.MatchString(next.Aadhaar):
		fail(c, http.StatusBadRequest, "Aadhaar must be 12 digits")
		return
	}

	tx, err := s.db.Begin(c)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not save the changes")
		return
	}
	defer tx.Rollback(c)
	// Lets the database trigger accept a PAN / Aadhaar correction in this transaction only.
	if _, err := tx.Exec(c, `select set_config('nv.admin_edit', 'on', true)`); err != nil {
		fail(c, http.StatusInternalServerError, "Could not save the changes")
		return
	}
	updated, err := scanUser(tx.QueryRow(c, `
		update users set name=$2, email=$3, phone=$4, phone2=$5, farmer_id=$6, location=$7, company_name=$8, gst=$9,
		       service=$10, description=$11, avatar_url=$12, logo_url=$13, udyam=$14, website=$15, stage=$16, district=$17, state=$18,
		       pan=$19, aadhaar=$20
		where nv_id=$1 returning `+userCols,
		u.NvID, next.Name, next.Email, next.Phone, nullable(next.Phone2), nullable(next.FarmerID), nullable(next.Location),
		nullable(next.CompanyName), nullable(next.GST), nullable(next.Service), nullable(next.Description),
		nullable(next.AvatarURL), nullable(next.LogoURL), nullable(next.Udyam), nullable(next.Website), nullable(next.Stage),
		nullable(next.District), nullable(next.State), nullable(next.PAN), nullable(next.Aadhaar)))
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		fail(c, http.StatusBadRequest, "This email is already used by another account")
		return
	}
	if err != nil || updated == nil {
		fail(c, http.StatusBadRequest, "Could not save — please check the values")
		return
	}
	if err := tx.Commit(c); err != nil {
		fail(c, http.StatusInternalServerError, "Could not save the changes")
		return
	}
	invalidateUserCache(u.NvID)
	// The audit log records which fields changed, never the PAN / Aadhaar values themselves.
	s.audit(c, currentAdmin(c), "edit-user", "users", u.NvID, map[string]any{"fields": changed})
	ok(c, http.StatusOK, gin.H{"user": updated})
}
