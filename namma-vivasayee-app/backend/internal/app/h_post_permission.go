package app

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// Trending Vivasayee upload permission.
// A farmer or manufacturer asks once; an admin allows (or removes) it. Every post is still reviewed before it is shown.

// requestPostPermission: POST /api/me/post-permission
func (s *Server) requestPostPermission(c *gin.Context) {
	u := me(c)
	if u.Role != "farmer" && u.Role != "manufacturer" {
		fail(c, http.StatusForbidden, "Only farmers and manufacturers can post on Trending Vivasayee")
		return
	}
	if u.PostPermission == "allowed" || u.PostPermission == "requested" {
		ok(c, http.StatusOK, gin.H{"postPermission": u.PostPermission})
		return
	}
	if _, err := s.db.Exec(c, `update users set post_permission = 'requested', post_permission_at = now() where nv_id = $1 and post_permission = 'none'`, u.NvID); err != nil {
		fail(c, http.StatusInternalServerError, "Could not send your request. Please try again.")
		return
	}
	invalidateUserCache(u.NvID)
	s.notice(c, "post_permission", "Upload permission requested", u.Name+" ("+u.NvID+") asked to upload on Trending Vivasayee.", "/admin/videos?tab=permissions")
	ok(c, http.StatusOK, gin.H{"postPermission": "requested"})
}

type postPermissionRow struct {
	NvID          string     `json:"nvId"`
	Name          string     `json:"name"`
	Role          string     `json:"role"`
	Email         string     `json:"email"`
	Phone         string     `json:"phone"`
	District      string     `json:"district"`
	Permission    string     `json:"postPermission"`
	PermissionAt  *time.Time `json:"postPermissionAt"`
	AcceptedPosts int        `json:"acceptedPosts"`
}

// adminPostPermissions: GET /api/admin/post-permissions?status=requested|allowed|none
func (s *Server) adminPostPermissions(c *gin.Context) {
	status := c.DefaultQuery("status", "requested")
	if status != "requested" && status != "allowed" && status != "none" {
		fail(c, http.StatusBadRequest, "Unknown status")
		return
	}
	rows, err := s.db.Query(c, `
		select u.nv_id, u.name, u.role, u.email, u.phone, coalesce(u.district,''), u.post_permission, u.post_permission_at,
		       (select count(*) from posts p where p.nv_id = u.nv_id and p.status = 'accepted')::int
		  from users u
		 where u.role in ('farmer','manufacturer') and u.post_permission = $1
		 order by u.post_permission_at desc nulls last, u.created_at desc
		 limit 300`, status)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load upload permissions")
		return
	}
	defer rows.Close()
	list := []postPermissionRow{}
	for rows.Next() {
		var r postPermissionRow
		if err := rows.Scan(&r.NvID, &r.Name, &r.Role, &r.Email, &r.Phone, &r.District, &r.Permission, &r.PermissionAt, &r.AcceptedPosts); err != nil {
			fail(c, http.StatusInternalServerError, "Could not load upload permissions")
			return
		}
		list = append(list, r)
	}
	var waiting int
	_ = s.db.QueryRow(c, `select count(*) from users where post_permission = 'requested'`).Scan(&waiting)
	ok(c, http.StatusOK, gin.H{"members": list, "waiting": waiting})
}

// adminSetPostPermission: POST /api/admin/post-permissions/:nvId  {"allow": true|false}
func (s *Server) adminSetPostPermission(c *gin.Context) {
	var b struct {
		Allow bool `json:"allow"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	nvID := c.Param("nvId")
	to := "none"
	if b.Allow {
		to = "allowed"
	}
	tag, err := s.db.Exec(c, `update users set post_permission = $2, post_permission_at = now() where nv_id = $1 and role in ('farmer','manufacturer')`, nvID, to)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not save the permission")
		return
	}
	if tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Member not found")
		return
	}
	invalidateUserCache(nvID)
	action := "post_permission.removed"
	if b.Allow {
		action = "post_permission.allowed"
		s.userNotice(c, nvID, "You can upload on Trending Vivasayee", "Namma Vivasayee allowed your uploads. Each post is checked before it is shown.", "post_permission", "/trending")
	} else {
		s.userNotice(c, nvID, "Trending Vivasayee uploads paused", "Your upload permission was removed by Namma Vivasayee. You can ask again from the Trending page.", "post_permission", "/trending")
	}
	s.audit(c, currentAdmin(c), action, "users", nvID, map[string]string{"to": to})
	ok(c, http.StatusOK, gin.H{"nvId": nvID, "postPermission": to})
}
