package app

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// Administrator reviews added with the uploaded admin console (AdminVideoApproval, AdminBookingApproval,
// AdminPromotions, AdminNotifications, Farmers & Verification). The JSON field names below are the ones those
// screens read. Decisions are emailed to the member; "emailSent" is true only when SMTP is configured and the
// message was accepted by the mail server (without SMTP the email is written to the server log instead).

func (s *Server) adminReviewRoutes(a *gin.RouterGroup) {
	a.PATCH("/farmers/:nvId/verify", s.adminVerifyFarmer)
	a.GET("/videos", s.adminVideoSubmissions)
	a.POST("/videos/:id/review", s.adminReviewVideo)
	a.GET("/post-permissions", s.adminPostPermissions)
	a.POST("/post-permissions/:nvId", s.adminSetPostPermission)
	a.PATCH("/comments/:id/hide", s.adminToggleCommentHide)
	a.POST("/posts", s.adminCreatePost)
	a.GET("/promotion-requests", s.adminPromotionRequests)
	a.POST("/promotion-requests/:id/review", s.adminReviewPromotion)
	a.POST("/official-promotions", s.adminCreateOfficialPromotion)
	a.GET("/bookings", s.adminBookings)
	a.POST("/bookings/:id/review", s.adminReviewBooking)
	a.GET("/notifications", s.adminNotifications)
	a.PATCH("/notifications/:id/read", s.adminNotificationRead)
	a.POST("/notifications/read-all", s.adminNotificationsReadAll)
}

var reviewStatuses = map[string]bool{"pending": true, "accepted": true, "rejected": true, "cancelled": true, "completed": true}

// notice adds an entry to the admin activity feed. Best effort: a failure never stops the member's action.
func (s *Server) notice(ctx context.Context, kind, title, message, link string) {
	if _, err := s.db.Exec(ctx, `insert into notifications (type, title, message, link) values ($1,$2,$3,$4)`,
		kind, title, message, nullable(link)); err != nil {
		log.Printf("admin notification failed: %v", err)
	}
}

// userNotice creates an in-app notification for a registered user.
func (s *Server) userNotice(ctx context.Context, nvID, title, message, kind, link string) {
	if nvID == "" {
		return
	}
	if _, err := s.db.Exec(ctx, `insert into user_notifications (nv_id, title, message, type, link) values ($1, $2, $3, $4, $5)`,
		nvID, title, message, kind, nullable(link)); err != nil {
		log.Printf("user notification failed for %s: %v", nvID, err)
	}
}

// mailMember sends a decision email and reports whether it really went out.
func (s *Server) mailMember(ctx context.Context, to, subject, body string) bool {
	if to == "" {
		return false
	}
	if err := s.notify.Email(ctx, to, subject, body); err != nil {
		log.Printf("decision email to %s failed: %v", maskEmail(to), err)
		return false
	}
	return s.cfg.SMTPHost != ""
}

func reviewBody(c *gin.Context, allowed ...string) (status, note string, okay bool) {
	var b struct {
		Status string `json:"status"`
		Note   string `json:"note"`
	}
	_ = c.ShouldBindJSON(&b)
	for _, a := range allowed {
		if b.Status == a {
			note = clean(b.Note)
			if len(note) > 500 {
				fail(c, http.StatusBadRequest, "Reason is too long (500 characters at most)")
				return "", "", false
			}
			return b.Status, note, true
		}
	}
	fail(c, http.StatusBadRequest, "Status must be "+strings.Join(allowed, " or "))
	return "", "", false
}

func withReason(note string) string {
	if note == "" {
		return ""
	}
	return "\nReason: " + note + "\n"
}

// ---------- Farmers & verification ----------

func (s *Server) adminVerifyFarmer(c *gin.Context) {
	var b struct {
		Verified bool `json:"verified"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	admin := currentAdmin(c)
	tag, err := s.db.Exec(c, `update users set verified = $2,
		status = case when $2 and status = 'pending' then 'active' else status end,
		verified_at = case when $2 then now() else null end, verified_by = case when $2 then $3 else null end
		where nv_id = $1 and role = 'farmer'`, c.Param("nvId"), b.Verified, admin.Email)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not update verification status")
		return
	}
	if tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Farmer not found")
		return
	}
	action := "verify-farmer"
	if !b.Verified {
		action = "revoke-farmer"
	}
	s.audit(c, admin, action, "users", c.Param("nvId"), nil)
	ok(c, http.StatusOK, gin.H{"verified": b.Verified})
}

// ---------- Trending Vivasayee ----------

func (s *Server) adminVideoSubmissions(c *gin.Context) {
	s.ensurePostSocialTables(c)
	status := c.DefaultQuery("status", "pending")
	if !reviewStatuses[status] {
		fail(c, http.StatusBadRequest, "Unknown status")
		return
	}
	var items json.RawMessage
	var total int
	err := s.db.QueryRow(c, `select count(*) from posts where status = $1`, status).Scan(&total)
	if err == nil {
		err = s.db.QueryRow(c, `select coalesce(json_agg(x order by x.created_at desc), '[]') from (
			select p.key as id, p.key, p.nv_id, coalesce(nullif(u.company_name, ''), u.name) as user_name, u.email as user_email, u.role,
			       p.title, p.description, p.status, p.review_note, p.created_at, p.reviewed_at, p.reviewed_by,
			       coalesce((select json_agg(json_build_object('url', m.url, 'duration', m.duration) order by m.position)
			                 from post_media m where m.post_key = p.key and m.kind = 'video'), '[]') as videos,
			       coalesce((select json_agg(json_build_object('url', m.url) order by m.position)
			                 from post_media m where m.post_key = p.key and m.kind = 'photo'), '[]') as photos,
			       (select count(*) from post_likes l where l.post_key = p.key) as likes_count,
			       coalesce((select json_agg(json_build_object('nv_id', l.nv_id, 'name', coalesce(nullif(lu.company_name, ''), lu.name)))
			                 from post_likes l left join users lu on lu.nv_id = l.nv_id where l.post_key = p.key), '[]') as likes_list,
			       (select count(*) from post_shares sh where sh.post_key = p.key) as shares_count,
			       coalesce((select json_agg(json_build_object('nv_id', sh.nv_id, 'name', coalesce(nullif(su.company_name, ''), su.name), 'created_at', sh.created_at) order by sh.created_at desc)
			                 from post_shares sh left join users su on su.nv_id = sh.nv_id where sh.post_key = p.key), '[]') as shares_list,
			       coalesce((select json_agg(json_build_object('id', cm.id, 'nv_id', cm.nv_id, 'name', coalesce(nullif(cu.company_name, ''), cu.name), 'body', cm.body, 'hidden', cm.hidden, 'created_at', cm.created_at) order by cm.created_at desc)
			                 from post_comments cm left join users cu on cu.nv_id = cm.nv_id where cm.post_key = p.key), '[]') as comments_list
			from posts p join users u on u.nv_id = p.nv_id
			where p.status = $1 order by p.created_at desc limit 200) x`, status).Scan(&items)
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load video submissions")
		return
	}
	ok(c, http.StatusOK, gin.H{"items": items, "total": total})
}

func (s *Server) adminToggleCommentHide(c *gin.Context) {
	s.ensurePostSocialTables(c)
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil || id <= 0 {
		fail(c, http.StatusBadRequest, "Invalid comment id")
		return
	}
	var b struct {
		Hidden bool `json:"hidden"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	tag, err := s.db.Exec(c, `update post_comments set hidden = $2 where id = $1`, id, b.Hidden)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Comment not found")
		return
	}
	admin := currentAdmin(c)
	s.audit(c, admin, "toggle-comment-hide", "post_comments", c.Param("id"), map[string]any{"hidden": b.Hidden})
	ok(c, http.StatusOK, gin.H{"hidden": b.Hidden})
}

func (s *Server) adminReviewVideo(c *gin.Context) {
	status, note, valid := reviewBody(c, "accepted", "rejected")
	if !valid {
		return
	}
	admin := currentAdmin(c)
	if status == "accepted" {
		// Trending Vivasayee rule: at most 2 videos (40 seconds each, when measured) and at most 5 photos.
		var videos, photos, long int
		if err := s.db.QueryRow(c, `select count(*) filter (where kind = 'video'), count(*) filter (where kind = 'photo'),
			count(*) filter (where kind = 'video' and duration is not null and duration > $2)
			from post_media where post_key = $1`, c.Param("id"), maxVideoSecs).Scan(&videos, &photos, &long); err != nil {
			fail(c, http.StatusInternalServerError, "Could not check the post")
			return
		}
		if msg := trendingRuleProblem(videos, photos, long); msg != "" {
			fail(c, http.StatusBadRequest, msg)
			return
		}
	}
	var title, name, email string
	err := s.db.QueryRow(c, `update posts p set status = $2, review_note = $3, reviewed_at = now(), reviewed_by = $4
		from users u where p.key = $1 and u.nv_id = p.nv_id
		returning p.title, u.name, u.email`, c.Param("id"), status, nullable(note), admin.Email).Scan(&title, &name, &email)
	if err != nil {
		fail(c, http.StatusNotFound, "Submission not found")
		return
	}
	s.audit(c, admin, "review-video-"+status, "posts", c.Param("id"), map[string]string{"note": note})
	subject, body := "Your Trending Vivasayee post is published",
		"Vanakkam "+name+",\n\nYour post \""+title+"\" was reviewed and is now live on Trending Vivasayee.\n\n— Namma Vivasayee"
	if status == "rejected" {
		subject, body = "Your Trending Vivasayee post was not published",
			"Vanakkam "+name+",\n\nYour post \""+title+"\" was reviewed and was not published."+withReason(note)+
				"\nYou are welcome to post again following the Trending Vivasayee rules.\n\n— Namma Vivasayee"
	}
	ok(c, http.StatusOK, gin.H{"emailSent": s.mailMember(c, email, subject, body)})
}

// trendingRuleProblem explains why a post cannot be accepted ("" when it meets the rule).
func trendingRuleProblem(videos, photos, tooLong int) string {
	switch {
	case videos+photos == 0:
		return "Cannot accept: the post has no videos or photos"
	case videos > maxVideos:
		return fmt.Sprintf("Cannot accept: %d videos (maximum %d)", videos, maxVideos)
	case photos > maxPhotos:
		return fmt.Sprintf("Cannot accept: %d photos (maximum %d)", photos, maxPhotos)
	case tooLong > 0:
		return fmt.Sprintf("Cannot accept: a video is longer than %d seconds", int(maxVideoSecs))
	}
	return ""
}

// ---------- Promotions ----------

func (s *Server) adminPromotionRequests(c *gin.Context) {
	var items json.RawMessage
	err := s.db.QueryRow(c, `select coalesce(json_agg(x order by (x.status = 'pending') desc, x.created_at desc), '[]') from (
		select p.id, p.mf_id, coalesce(u.name, '') as user_name, coalesce(u.email, '') as user_email, p.company,
		       p.title, p.details, p.video_url, p.category, p.discount, to_char(p.valid_till, 'YYYY-MM-DD') as valid_till, p.code,
		       p.status, p.review_note, p.created_at, p.reviewed_at, p.reviewed_by
		from promotions p left join users u on u.nv_id = p.mf_id
		where not p.is_official order by p.created_at desc limit 300) x`).Scan(&items)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load promotion requests")
		return
	}
	ok(c, http.StatusOK, gin.H{"items": items})
}

func (s *Server) adminReviewPromotion(c *gin.Context) {
	status, note, valid := reviewBody(c, "accepted", "rejected")
	if !valid {
		return
	}
	admin := currentAdmin(c)
	var title, name, email string
	err := s.db.QueryRow(c, `update promotions p set status = $2, review_note = $3, reviewed_at = now(), reviewed_by = $4
		from users u where p.id = $1 and not p.is_official and u.nv_id = p.mf_id
		returning p.title, u.name, u.email`, c.Param("id"), status, nullable(note), admin.Email).Scan(&title, &name, &email)
	if err != nil {
		fail(c, http.StatusNotFound, "Promotion not found")
		return
	}
	s.audit(c, admin, "review-promotion-"+status, "promotions", c.Param("id"), map[string]string{"note": note})
	subject, body := "Your promotion is published",
		"Vanakkam "+name+",\n\nYour promotion \""+title+"\" was approved and is now shown on the Promotions page.\n\n— Namma Vivasayee"
	if status == "rejected" {
		subject, body = "Your promotion was not approved",
			"Vanakkam "+name+",\n\nYour promotion \""+title+"\" was not approved."+withReason(note)+
				"\nYou can edit it and send it again from the Promotions page.\n\n— Namma Vivasayee"
	}
	ok(c, http.StatusOK, gin.H{"emailSent": s.mailMember(c, email, subject, body)})
}

func (s *Server) adminCreateOfficialPromotion(c *gin.Context) {
	var b struct {
		Title      string          `json:"title"`
		Company    string          `json:"company"`
		Details    string          `json:"details"`
		Category   string          `json:"category"`
		Discount   json.RawMessage `json:"discount"`
		ValidTill  string          `json:"validTill"`
		ValidTill2 string          `json:"valid_till"`
		Code       string          `json:"code"`
		VideoURL   string          `json:"videoUrl"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	if b.ValidTill == "" {
		b.ValidTill = b.ValidTill2
	}
	disc, _ := strconv.Atoi(string(trimQuotes(b.Discount)))
	till, terr := time.Parse("2006-01-02", b.ValidTill)
	company := clean(b.Company)
	if company == "" {
		company = "Namma Vivasayee"
	}
	video := strings.TrimSpace(b.VideoURL)
	switch {
	case clean(b.Title) == "" || terr != nil || till.Before(today()):
		fail(c, http.StatusBadRequest, "Please give a title and a future end date")
		return
	case !promoCategories[b.Category]:
		fail(c, http.StatusBadRequest, "Please choose a category")
		return
	case disc < 1 || disc > 90:
		fail(c, http.StatusBadRequest, "Discount must be between 1 and 90 per cent")
		return
	case len(clean(b.Title)) > 80 || len(clean(b.Details)) > 400 || len(upper(b.Code)) > 12 || len(company) > 80:
		fail(c, http.StatusBadRequest, "Title, details, company or code is too long")
		return
	case video != "" && !(strings.HasPrefix(video, "https://") || strings.HasPrefix(video, "http://")) || len(video) > 500:
		fail(c, http.StatusBadRequest, "The video link must start with https://")
		return
	}
	admin := currentAdmin(c)
	id := "PR-OFF-" + digits(6)
	if _, err := s.db.Exec(c, `insert into promotions (id, mf_id, company, category, discount, title, details, valid_till, code,
			status, is_official, video_url, reviewed_at, reviewed_by)
		values ($1, null, $2, $3, $4, $5, $6, $7, $8, 'accepted', true, $9, now(), $10)`,
		id, company, b.Category, disc, clean(b.Title), clean(b.Details), b.ValidTill, upper(b.Code), nullable(video), admin.Email); err != nil {
		fail(c, http.StatusInternalServerError, "Could not create the promotion")
		return
	}
	s.audit(c, admin, "create-official-promotion", "promotions", id, nil)
	ok(c, http.StatusCreated, gin.H{"id": id})
}

// ---------- Book My Slot ----------

func (s *Server) adminBookings(c *gin.Context) {
	status := strings.ToLower(c.DefaultQuery("status", "pending"))
	whereClause := "where b.status = $1"
	var args []any
	if status == "all" || status == "" {
		whereClause = ""
	} else if !reviewStatuses[status] {
		fail(c, http.StatusBadRequest, "Unknown status filter")
		return
	} else {
		args = append(args, status)
	}

	query := `select coalesce(json_agg(x order by (x.status = 'pending') desc, x.created_at desc), '[]') from (
		select b.id, b.id as booking_id, b.nv_id,
		       coalesce(nullif(b.user_name, ''), u.name) as user_name,
		       coalesce(nullif(b.user_email, ''), u.email) as user_email,
		       coalesce(nullif(b.user_phone, ''), u.phone) as user_phone,
		       coalesce(nullif(b.category_id, ''), b.service_id) as category_id,
		       coalesce(nullif(b.category_name, ''), b.service_name) as category_name,
		       b.product_id,
		       coalesce(nullif(b.product_name, ''), b.service_name) as product_name,
		       b.service_id, b.service_name,
		       coalesce(b.bms_service_id, '') as bms_service_id, coalesce(b.bms_service_name, '') as bms_service_name,
		       to_char(b.booking_date, 'YYYY-MM-DD') as booking_date,
		       b.time_slot as booking_time,
		       to_char(b.confirmed_date, 'YYYY-MM-DD') as confirmed_date,
		       b.confirmed_time,
		       b.appointment_type,
		       b.meeting_link,
		       b.location,
		       coalesce(b.village, '') as village,
		       coalesce(b.provider_name, '') as provider_name,
		       b.notes,
		       b.admin_instructions,
		       b.status,
		       b.review_note,
		       b.created_at,
		       b.reviewed_at,
		       b.reviewed_by
		from bookings b join users u on u.nv_id = b.nv_id
		` + whereClause + ` order by b.created_at desc limit 400) x`

	var items json.RawMessage
	var err error
	if len(args) > 0 {
		err = s.db.QueryRow(c, query, args...).Scan(&items)
	} else {
		err = s.db.QueryRow(c, query).Scan(&items)
	}
	if err != nil {
		log.Printf("adminBookings query error: %v", err)
		fail(c, http.StatusInternalServerError, "Could not load booking requests")
		return
	}
	ok(c, http.StatusOK, gin.H{"items": items})
}

func (s *Server) adminReviewBooking(c *gin.Context) {
	var b struct {
		Status            string `json:"status"`
		Note              string `json:"note"`
		ConfirmedDate     string `json:"confirmedDate"`
		ConfirmedTime     string `json:"confirmedTime"`
		MeetingLink       string `json:"meetingLink"`
		AdminInstructions string `json:"adminInstructions"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request payload")
		return
	}

	status := strings.ToLower(clean(b.Status))
	if !reviewStatuses[status] || status == "pending" {
		fail(c, http.StatusBadRequest, "Status must be accepted, rejected, cancelled, or completed")
		return
	}

	note := clean(b.Note)
	if len(note) > 500 {
		fail(c, http.StatusBadRequest, "Reason is too long (500 characters max)")
		return
	}
	adminInstructions := clean(b.AdminInstructions)
	if len(adminInstructions) > 1000 {
		fail(c, http.StatusBadRequest, "Instructions are too long (1000 characters max)")
		return
	}

	admin := currentAdmin(c)

	// Fetch existing booking
	var id, nvID, catName, prodName, origDate, origTime, apptType, uName, uEmail, curMeetLink string
	err := s.db.QueryRow(c, `select b.id, b.nv_id,
		coalesce(nullif(b.category_name, ''), b.service_name),
		coalesce(nullif(b.product_name, ''), b.service_name),
		to_char(b.booking_date, 'YYYY-MM-DD'), b.time_slot,
		b.appointment_type,
		coalesce(nullif(b.user_name, ''), u.name),
		coalesce(nullif(b.user_email, ''), u.email),
		b.meeting_link
		from bookings b join users u on u.nv_id = b.nv_id
		where b.id = $1`, c.Param("id")).Scan(&id, &nvID, &catName, &prodName, &origDate, &origTime, &apptType, &uName, &uEmail, &curMeetLink)
	if err != nil {
		fail(c, http.StatusNotFound, "Booking request not found")
		return
	}

	confirmedDate := clean(b.ConfirmedDate)
	if confirmedDate == "" {
		confirmedDate = origDate
	}
	confirmedTime := clean(b.ConfirmedTime)
	if confirmedTime == "" {
		confirmedTime = origTime
	}

	meetLink := clean(b.MeetingLink)
	if meetLink == "" {
		meetLink = curMeetLink
	}

	if status == "accepted" && apptType == "online_meet" {
		if meetLink == "" {
			fail(c, http.StatusBadRequest, "Please provide a valid Google Meet link for online consultations")
			return
		}
		if !strings.HasPrefix(meetLink, "https://meet.google.com/") && !strings.HasPrefix(meetLink, "http://meet.google.com/") && !strings.HasPrefix(meetLink, "meet.google.com/") {
			fail(c, http.StatusBadRequest, "Google Meet link must begin with https://meet.google.com/")
			return
		}
		if !strings.HasPrefix(meetLink, "https://") {
			meetLink = "https://" + strings.TrimPrefix(meetLink, "http://")
		}
	}

	// Update database record
	_, err = s.db.Exec(c, `update bookings set
		status = $2,
		review_note = $3,
		confirmed_date = case when $4 <> '' then $4::date else booking_date end,
		confirmed_time = $5,
		meeting_link = $6,
		admin_instructions = $7,
		reviewed_at = now(),
		reviewed_by = $8
		where id = $1`, id, status, nullable(note), confirmedDate, confirmedTime, meetLink, adminInstructions, admin.Email)
	if err != nil {
		log.Printf("adminReviewBooking update error: %v", err)
		fail(c, http.StatusInternalServerError, "Could not update booking status")
		return
	}

	s.audit(c, admin, "review-booking-"+status, "bookings", id, map[string]string{
		"note":         note,
		"status":       status,
		"meetingLink":  meetLink,
		"instructions": adminInstructions,
	})

	emailSent := false

	if status == "accepted" {
		// In-app user notification
		s.userNotice(c, nvID, "Booking Confirmed: "+id,
			fmt.Sprintf("Your slot request for %s on %s at %s has been confirmed.", prodName, confirmedDate, confirmedTime),
			"booking", "/my-bookings")

		// Send rich HTML confirmation email
		htmlBody := bookingAcceptedEmailHTML(uName, id, catName, prodName, confirmedDate, confirmedTime, apptType, meetLink, adminInstructions)
		subject := fmt.Sprintf("Your Namma Vivasayee Slot Booking is Confirmed - %s", id)
		emailSent = s.mailMember(c, uEmail, subject, htmlBody)

	} else if status == "rejected" {
		// In-app user notification
		s.userNotice(c, nvID, "Booking Declined: "+id,
			fmt.Sprintf("Your slot request for %s could not be confirmed.", prodName),
			"booking", "/my-bookings")

		// Send rejection email
		htmlBody := bookingRejectedEmailHTML(uName, id, catName, prodName, note)
		subject := fmt.Sprintf("Update on Your Namma Vivasayee Slot Request - %s", id)
		emailSent = s.mailMember(c, uEmail, subject, htmlBody)

	} else if status == "completed" {
		s.userNotice(c, nvID, "Booking Completed: "+id,
			fmt.Sprintf("Your appointment for %s has been marked as completed.", prodName),
			"booking", "/my-bookings")
	}

	ok(c, http.StatusOK, gin.H{
		"success":   true,
		"status":    status,
		"emailSent": emailSent,
	})
}

// Member side: POST /api/bookings and GET /api/bookings (own requests).

func (s *Server) createBooking(c *gin.Context) {
	u := me(c)
	var b struct {
		ServiceID       string `json:"serviceId"`
		CategoryID      string `json:"categoryId"`
		CategoryName    string `json:"categoryName"`
		ProductID       string `json:"productId"`
		ProductName     string `json:"productName"`
		CentreID        string `json:"centreId"`
		Date            string `json:"date"`
		Time            string `json:"time"`
		AppointmentType string `json:"appointmentType"`
		Notes           string `json:"notes"`
		UserName        string `json:"userName"`
		UserPhone       string `json:"userPhone"`
		UserEmail       string `json:"userEmail"`
		Village         string `json:"village"`
		Location        string `json:"location"`
		ProviderID      string `json:"providerId"`
		ProviderName    string `json:"providerName"`
		BmsServiceID    string `json:"bmsServiceId"`
		BmsServiceName  string `json:"bmsServiceName"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request payload")
		return
	}

	catID := clean(b.CategoryID)
	if catID == "" {
		catID = clean(b.ServiceID)
	}
	if catID == "" {
		fail(c, http.StatusBadRequest, "Please select a category")
		return
	}

	day, derr := time.Parse("2006-01-02", b.Date)
	if derr != nil || day.Before(today()) || day.After(today().AddDate(0, 0, 90)) {
		fail(c, http.StatusBadRequest, "Please choose a date from today up to 90 days ahead")
		return
	}

	timeSlot := clean(b.Time)
	if timeSlot == "" {
		fail(c, http.StatusBadRequest, "Please choose a preferred time slot")
		return
	}

	apptType := strings.ToLower(clean(b.AppointmentType))
	if apptType == "" || apptType == "physical appointment" {
		apptType = "physical"
	} else if apptType == "online_meet" || apptType == "online" || strings.Contains(apptType, "online") || strings.Contains(apptType, "meet") {
		apptType = "online_meet"
	}
	if apptType != "physical" && apptType != "online_meet" {
		apptType = "physical"
	}

	notes := clean(b.Notes)
	if len(notes) > 500 {
		fail(c, http.StatusBadRequest, "Notes are too long (500 characters maximum)")
		return
	}

	userName := clean(b.UserName)
	if userName == "" {
		userName = u.Name
	}
	userEmail := strings.ToLower(clean(b.UserEmail))
	if userEmail == "" {
		userEmail = u.Email
	}
	userPhone := clean(b.UserPhone)
	if userPhone == "" {
		userPhone = u.Phone
	}

	// Resolve Category Name
	catName := clean(b.CategoryName)
	if catName == "" {
		_ = s.db.QueryRow(c, `select coalesce(en->>'title', id) from viv_services where id = $1`, catID).Scan(&catName)
		if catName == "" {
			catName = catID
		}
	}

	// Resolve Product Name, Provider Name, and check availability & active status
	prodID := clean(b.ProductID)
	prodName := clean(b.ProductName)
	var prodAvail string
	var prodActive bool
	var prodProvName, prodCat, prodService string
	err := s.db.QueryRow(c, `select title, availability, coalesce(is_active, true), coalesce(provider_name, ''), category_id, coalesce(service_id, '') from bms_products where id = $1`, prodID).Scan(&prodName, &prodAvail, &prodActive, &prodProvName, &prodCat, &prodService)
	if prodID != "" && err != nil {
		fail(c, http.StatusBadRequest, "This product is no longer listed. Please choose it again from Book My Slot.")
		return
	}
	// The request must match the Category → Service → Product the farmer chose.
	bmsServiceID, bmsServiceName := clean(b.BmsServiceID), ""
	if err == nil {
		if prodCat != catID {
			fail(c, http.StatusBadRequest, "This product does not belong to the selected category")
			return
		}
		if bmsServiceID != "" && prodService != "" && bmsServiceID != prodService {
			fail(c, http.StatusBadRequest, "This product does not belong to the selected service")
			return
		}
		if bmsServiceID == "" {
			bmsServiceID = prodService
		}
	}
	if bmsServiceID != "" {
		if e := s.db.QueryRow(c, `select coalesce(en->>'title', id) from bms_services where id = $1 and category_id = $2`, bmsServiceID, catID).Scan(&bmsServiceName); e != nil {
			fail(c, http.StatusBadRequest, "Unknown service for this category")
			return
		}
	}
	if err == nil {
		if !prodActive || strings.EqualFold(prodAvail, "unavailable") {
			fail(c, http.StatusBadRequest, "This service / equipment is currently unavailable for booking.")
			return
		}
		if b.ProviderName == "" && prodProvName != "" {
			b.ProviderName = prodProvName
		}
	}
	if prodName == "" {
		prodName = catName
	}

	// Prevent overlapping double-booking for the same equipment/provider on the same date and time slot
	if prodID != "" {
		var doubleBooked int
		_ = s.db.QueryRow(c, `select count(*) from bookings 
			where product_id = $1 and booking_date = $2 and time_slot = $3 
			and status in ('pending', 'accepted')`,
			prodID, b.Date, timeSlot).Scan(&doubleBooked)
		if doubleBooked > 0 {
			fail(c, http.StatusConflict, "This service / equipment is already booked for this time slot on the selected date. Please choose another time slot or date.")
			return
		}
	}

	// Prevent duplicate requests within last 60 seconds (anti-double-click)
	var dupCount int
	_ = s.db.QueryRow(c, `select count(*) from bookings where nv_id = $1 and category_id = $2 and product_id = $3 and booking_date = $4 and created_at > now() - interval '60 seconds'`,
		u.NvID, catID, prodID, b.Date).Scan(&dupCount)
	if dupCount > 0 {
		fail(c, http.StatusConflict, "A booking request for this product on this date was already submitted a moment ago. Please check My Bookings.")
		return
	}

	var open int
	_ = s.db.QueryRow(c, `select count(*) from bookings where nv_id = $1 and status = 'pending'`, u.NvID).Scan(&open)
	if open >= 20 {
		fail(c, http.StatusTooManyRequests, "You have pending requests waiting. Please wait for an administrator response.")
		return
	}

	id := "BMS-" + digits(6)
	location := clean(b.Location)
	if location == "" {
		location = "Namma Vivasayee Service Centre"
		if apptType == "online_meet" {
			location = "Google Meet Online Consultation"
		}
	}

	village := clean(b.Village)
	if village == "" {
		village = clean(b.Location)
	}
	if village == "" {
		village = "Namma Vivasayee Service Area"
	}

	providerName := clean(b.ProviderName)
	if providerName == "" {
		providerName = "Namma Vivasayee Verified Hub"
	}

	_, err = s.db.Exec(c, `insert into bookings (
		id, nv_id, service_id, service_name, centre_id, location, booking_date, time_slot, notes,
		appointment_type, category_id, category_name, product_id, product_name,
		user_name, user_phone, user_email, village, provider_id, provider_name, status, bms_service_id, bms_service_name
	) values ($1, $2, $3, $4, null, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, 'pending', $20, $21)`,
		id, u.NvID, catID, catName, location, b.Date, timeSlot, nullable(notes),
		apptType, catID, catName, prodID, prodName,
		userName, userPhone, userEmail, village, clean(b.ProviderID), providerName, bmsServiceID, bmsServiceName)
	if err != nil {
		log.Printf("create booking db error: %v", err)
		fail(c, http.StatusInternalServerError, "Could not save your booking request")
		return
	}

	// Send in-app notification to Admin
	s.notice(c, "booking", "New Book My Slot Request: "+id,
		fmt.Sprintf("%s requested %s (%s) on %s, %s (Location: %s).", userName, prodName, apptType, b.Date, timeSlot, village),
		"/admin/bookings")

	// Also notify user in-app that request has been submitted
	s.userNotice(c, u.NvID, "Slot Request Submitted ("+id+")",
		fmt.Sprintf("Your request for %s on %s (%s) is pending administrator approval.", prodName, b.Date, apptType),
		"booking", "/my-bookings")

	ok(c, http.StatusCreated, gin.H{
		"booking": gin.H{
			"id":              id,
			"bookingId":       id,
			"categoryId":      catID,
			"categoryName":    catName,
			"productId":       prodID,
			"productName":     prodName,
			"bmsServiceId":    bmsServiceID,
			"bmsServiceName":  bmsServiceName,
			"serviceName":     catName,
			"location":        location,
			"village":         village,
			"providerName":    providerName,
			"date":            b.Date,
			"time":            timeSlot,
			"appointmentType": apptType,
			"status":          "pending",
			"userName":        userName,
			"userEmail":       userEmail,
			"userPhone":       userPhone,
		},
	})
}

func (s *Server) cancelBooking(c *gin.Context) {
	u := me(c)
	bookingID := clean(c.Param("id"))
	var b struct {
		Reason string `json:"reason"`
	}
	_ = c.ShouldBindJSON(&b)
	reason := clean(b.Reason)
	if reason == "" {
		reason = "Cancelled by farmer"
	}

	var curStatus, prodName string
	err := s.db.QueryRow(c, `select status, coalesce(nullif(product_name, ''), service_name) from bookings where id = $1 and nv_id = $2`, bookingID, u.NvID).Scan(&curStatus, &prodName)
	if err != nil {
		fail(c, http.StatusNotFound, "Booking request not found")
		return
	}
	if curStatus == "cancelled" {
		fail(c, http.StatusBadRequest, "Booking is already cancelled")
		return
	}
	if curStatus == "completed" {
		fail(c, http.StatusBadRequest, "Completed bookings cannot be cancelled")
		return
	}

	_, err = s.db.Exec(c, `update bookings set status = 'cancelled', review_note = $1, reviewed_at = now() where id = $2 and nv_id = $3`,
		reason, bookingID, u.NvID)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not cancel booking")
		return
	}

	s.notice(c, "booking", "Booking Cancelled by Farmer: "+bookingID,
		fmt.Sprintf("Farmer %s cancelled booking %s (%s). Reason: %s", u.Name, bookingID, prodName, reason),
		"/admin/bookings")

	s.userNotice(c, u.NvID, "Booking Cancelled ("+bookingID+")",
		"Your booking request "+bookingID+" has been cancelled.", "booking", "/my-bookings")

	ok(c, http.StatusOK, gin.H{"success": true, "status": "cancelled"})
}

func (s *Server) myBookings(c *gin.Context) {
	var items json.RawMessage
	err := s.db.QueryRow(c, `select coalesce(json_agg(x order by x."createdAt" desc), '[]') from (
		select b.id, b.id as "bookingId",
		       coalesce(nullif(b.category_id, ''), b.service_id) as "categoryId",
		       coalesce(nullif(b.category_name, ''), b.service_name) as "categoryName",
		       b.product_id as "productId",
		       coalesce(nullif(b.product_name, ''), b.service_name) as "productName",
		       coalesce(b.bms_service_name, '') as "bmsServiceName",
		       b.service_name as "serviceName",
		       b.location,
		       coalesce(b.village, '') as "village",
		       coalesce(b.provider_name, 'Namma Vivasayee Verified Hub') as "providerName",
		       to_char(b.booking_date, 'YYYY-MM-DD') as "date",
		       b.time_slot as "time",
		       to_char(b.confirmed_date, 'YYYY-MM-DD') as "confirmedDate",
		       b.confirmed_time as "confirmedTime",
		       b.appointment_type as "appointmentType",
		       b.meeting_link as "meetingLink",
		       b.admin_instructions as "adminInstructions",
		       b.status,
		       b.review_note as "reviewNote",
		       b.notes,
		       b.created_at as "createdAt"
		from bookings b
		where b.nv_id = $1 order by b.created_at desc limit 150) x`, me(c).NvID).Scan(&items)
	if err != nil {
		log.Printf("myBookings error: %v", err)
		fail(c, http.StatusInternalServerError, "Could not load your bookings")
		return
	}
	ok(c, http.StatusOK, gin.H{"bookings": items})
}

// User-facing In-App Notifications
func (s *Server) userNotifications(c *gin.Context) {
	u := me(c)
	var items json.RawMessage
	var unread int
	_ = s.db.QueryRow(c, `select count(*) from user_notifications where nv_id = $1 and not is_read`, u.NvID).Scan(&unread)
	err := s.db.QueryRow(c, `select coalesce(json_agg(x order by x.created_at desc), '[]') from (
		select id::text as id, title, message, type, link, is_read as read, created_at
		from user_notifications where nv_id = $1 order by created_at desc limit 100) x`, u.NvID).Scan(&items)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load notifications")
		return
	}
	ok(c, http.StatusOK, gin.H{"items": items, "unread": unread})
}

func (s *Server) markUserNotificationRead(c *gin.Context) {
	u := me(c)
	id := c.Param("id")
	_, err := s.db.Exec(c, `update user_notifications set is_read = true where id = $1 and nv_id = $2`, id, u.NvID)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not mark notification as read")
		return
	}
	ok(c, http.StatusOK, gin.H{"success": true})
}

func (s *Server) markAllUserNotificationsRead(c *gin.Context) {
	u := me(c)
	_, err := s.db.Exec(c, `update user_notifications set is_read = true where nv_id = $1 and not is_read`, u.NvID)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not mark all notifications as read")
		return
	}
	ok(c, http.StatusOK, gin.H{"success": true})
}

// ---------- Activity feed ----------

func (s *Server) adminNotifications(c *gin.Context) {
	var items json.RawMessage
	var unread int
	err := s.db.QueryRow(c, `select count(*) from notifications where not is_read`).Scan(&unread)
	if err == nil {
		err = s.db.QueryRow(c, `select coalesce(json_agg(x order by x.created_at desc), '[]') from (
			select id::text as id, type, title, message, link, is_read as read, created_at
			from notifications order by created_at desc limit 100) x`).Scan(&items)
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load notifications")
		return
	}
	ok(c, http.StatusOK, gin.H{"items": items, "unread": unread})
}

func (s *Server) adminNotificationRead(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		fail(c, http.StatusNotFound, "Notification not found")
		return
	}
	if _, err := s.db.Exec(c, `update notifications set is_read = true where id = $1`, id); err != nil {
		fail(c, http.StatusInternalServerError, "Could not update the notification")
		return
	}
	ok(c, http.StatusOK, nil)
}

func (s *Server) adminNotificationsReadAll(c *gin.Context) {
	if _, err := s.db.Exec(c, `update notifications set is_read = true where not is_read`); err != nil {
		fail(c, http.StatusInternalServerError, "Could not update notifications")
		return
	}
	ok(c, http.StatusOK, nil)
}

// adminCreatePost allows an administrator to upload videos/photos and publish a Trending Vivasayee post directly.
func (s *Server) adminCreatePost(c *gin.Context) {
	title := clean(c.PostForm("title"))
	desc := clean(c.PostForm("description"))
	kind := clean(c.PostForm("kind"))
	if kind != "video" && kind != "photo" {
		kind = "photo"
	}
	if title == "" {
		fail(c, http.StatusBadRequest, "Please enter a title")
		return
	}
	if len(title) > 120 || len(desc) > 1000 {
		fail(c, http.StatusBadRequest, "Title or description is too long")
		return
	}
	form, err := c.MultipartForm()
	if err != nil {
		fail(c, http.StatusBadRequest, "Please choose at least one video or photo")
		return
	}
	files := form.File["files"]
	if len(files) == 0 {
		fail(c, http.StatusBadRequest, "Please choose at least one video or photo")
		return
	}
	if kind == "video" && len(files) > maxVideos {
		fail(c, http.StatusBadRequest, fmt.Sprintf("At most %d videos per post", maxVideos))
		return
	}
	if kind == "photo" && len(files) > maxPhotos {
		fail(c, http.StatusBadRequest, fmt.Sprintf("At most %d photos per post", maxPhotos))
		return
	}
	maxBytes := int64(maxPhotoBytes)
	if kind == "video" {
		maxBytes = maxVideoBytes
	}

	// Find a valid active member nv_id (posts.nv_id references users(nv_id)).
	var ownerNvID, ownerRole string
	err = s.db.QueryRow(c, `select nv_id, role from users where status = 'active' and role in ('farmer', 'manufacturer') order by case when nv_id = 'NV-020014' then 0 else 1 end, created_at asc limit 1`).Scan(&ownerNvID, &ownerRole)
	if err != nil || ownerNvID == "" {
		fail(c, http.StatusBadRequest, "No active farmer or manufacturer account found to host the official post")
		return
	}

	key := fmt.Sprintf("p_%d_%s", time.Now().UnixMilli(), digits(4))
	media := make([]mediaItem, 0, len(files))
	durations := make([]float64, 0, len(files))

	for i, fh := range files {
		if fh.Size > maxBytes {
			fail(c, http.StatusBadRequest, fmt.Sprintf("%s is larger than %d MB", fh.Filename, maxBytes>>20))
			return
		}
		f, err := fh.Open()
		if err != nil {
			fail(c, http.StatusBadRequest, "Could not read a file")
			return
		}
		data, _ := io.ReadAll(io.LimitReader(f, maxBytes+1))
		f.Close()
		ctype := http.DetectContentType(data)
		if (kind == "photo" && imageExt[ctype] == "") || (kind == "video" && !strings.HasPrefix(ctype, "video/")) {
			fail(c, http.StatusBadRequest, fmt.Sprintf("%s is not a supported %s file", fh.Filename, kind))
			return
		}
		secs := -1.0
		if kind == "video" {
			if secs = videoSeconds(c, data); secs > maxVideoSecs {
				fail(c, http.StatusBadRequest, fmt.Sprintf("%s is longer than 40 seconds", fh.Filename))
				return
			}
		}
		ext := imageExt[ctype]
		if kind == "video" {
			ext = strings.TrimPrefix(ctype, "video/")
		}
		url, err := s.store.Put(c, "trending-media", fmt.Sprintf("admin/%s/%d.%s", key, i, ext), ctype, data)
		if err != nil {
			fail(c, http.StatusBadGateway, "Upload failed. Please try again.")
			return
		}
		media = append(media, mediaItem{Kind: kind, Src: url})
		durations = append(durations, secs)
	}

	tx, err := s.db.Begin(c)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not publish the post")
		return
	}
	defer tx.Rollback(c)
	if _, err := tx.Exec(c, `insert into posts (key, nv_id, type, title, description, status, reviewed_at, reviewed_by) values ($1,$2,$3,$4,$5,'accepted',now(),$6)`,
		key, ownerNvID, ownerRole, title, desc, currentAdmin(c).Email); err != nil {
		fail(c, http.StatusInternalServerError, "Could not publish the post")
		return
	}
	for i, m := range media {
		var dur any
		if durations[i] >= 0 {
			dur = durations[i]
		}
		if _, err := tx.Exec(c, `insert into post_media (post_key, position, kind, url, duration) values ($1,$2,$3,$4,$5)`, key, i, m.Kind, m.Src, dur); err != nil {
			fail(c, http.StatusInternalServerError, "Could not publish the post")
			return
		}
	}
	if err := tx.Commit(c); err != nil {
		fail(c, http.StatusInternalServerError, "Could not publish the post")
		return
	}
	s.audit(c, currentAdmin(c), "create-post", "posts", key, map[string]any{"title": title, "kind": kind, "count": len(media)})
	ok(c, http.StatusCreated, gin.H{"key": key, "media": media})
}
