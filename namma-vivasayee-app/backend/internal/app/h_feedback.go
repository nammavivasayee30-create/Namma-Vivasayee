package app

import (
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// Feedback (rating + message, guests welcome) and voice questions (a recorded question that the agri desk
// listens to and answers in writing). Recordings live in the private "voice" bucket and are streamed only
// to their owner and to administrators.

var feedbackCategories = map[string]bool{"app": true, "content": true, "service": true, "idea": true, "other": true}

func (s *Server) sendFeedback(c *gin.Context) {
	var b struct {
		Rating   int    `json:"rating"`
		Category string `json:"category"`
		Message  string `json:"message"`
		Page     string `json:"page"`
		Lang     string `json:"lang"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	msg := clean(b.Message)
	if (b.Rating < 1 || b.Rating > 5) && msg == "" {
		fail(c, http.StatusBadRequest, "Please choose a rating or write a message")
		return
	}
	if len(msg) > 3000 {
		fail(c, http.StatusBadRequest, "Message is too long")
		return
	}
	if !feedbackCategories[b.Category] {
		b.Category = "other"
	}
	var rating any
	if b.Rating >= 1 && b.Rating <= 5 {
		rating = b.Rating
	}
	var nv any
	if id, valid := s.parseToken(strings.TrimPrefix(c.GetHeader("Authorization"), "Bearer ")); valid {
		nv = id
	}
	page := clean(b.Page)
	if len(page) > 200 {
		page = page[:200]
	}
	if _, ok := ttsLocale[b.Lang]; !ok {
		b.Lang = "en"
	}
	if _, err := s.db.Exec(c, `insert into feedback (nv_id, rating, category, message, page, lang) values ($1,$2,$3,$4,$5,$6)`,
		nv, rating, b.Category, msg, page, b.Lang); err != nil {
		fail(c, http.StatusInternalServerError, "Could not save your feedback")
		return
	}
	ok(c, http.StatusCreated, nil)
}

var audioExt = map[string]string{
	"audio/webm": "webm", "video/webm": "webm", "audio/ogg": "ogg", "application/ogg": "ogg", "audio/mp4": "m4a", "video/mp4": "m4a",
	"audio/x-m4a": "m4a", "audio/aac": "aac", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/wave": "wav", "audio/x-wav": "wav",
}

func (s *Server) createVoiceQuery(c *gin.Context) {
	u := me(c)
	fh, err := c.FormFile("audio")
	if err != nil {
		fail(c, http.StatusBadRequest, "No recording received")
		return
	}
	if fh.Size > 6<<20 {
		fail(c, http.StatusBadRequest, "The recording is too long (2 minutes at most)")
		return
	}
	f, err := fh.Open()
	if err != nil {
		fail(c, http.StatusBadRequest, "Could not read the recording")
		return
	}
	defer f.Close()
	body, err := io.ReadAll(io.LimitReader(f, 6<<20+1))
	if err != nil || len(body) < 1000 {
		fail(c, http.StatusBadRequest, "The recording is too short")
		return
	}
	declared := strings.ToLower(strings.TrimSpace(strings.Split(fh.Header.Get("Content-Type"), ";")[0]))
	detected := http.DetectContentType(body)
	ctype := declared
	if _, ok := audioExt[ctype]; !ok {
		ctype = detected
	}
	ext, allowed := audioExt[ctype]
	if !allowed || !(strings.HasPrefix(detected, "audio/") || strings.HasPrefix(detected, "video/webm") || strings.HasPrefix(detected, "video/mp4") || detected == "application/ogg") {
		fail(c, http.StatusBadRequest, "Unsupported recording format")
		return
	}
	dur, _ := strconv.Atoi(c.PostForm("duration"))
	if dur < 0 || dur > 180 {
		dur = 0
	}
	lang := c.PostForm("lang")
	if _, ok := ttsLocale[lang]; !ok {
		lang = "en"
	}
	topic := clean(c.PostForm("topic"))
	if len(topic) > 160 {
		topic = topic[:160]
	}
	path := fmt.Sprintf("%s/%s/%d-%s.%s", u.NvID, time.Now().Format("2006-01"), time.Now().UnixNano(), digits(4), ext)
	if _, err := s.store.PutPrivate(c, "voice", path, ctype, body); err != nil {
		fail(c, http.StatusBadGateway, "Could not store the recording. Please try again.")
		return
	}
	var id string
	var created time.Time
	if err := s.db.QueryRow(c, `insert into voice_queries (nv_id, topic, lang, audio_path, audio_type, duration_s) values ($1,$2,$3,$4,$5,$6) returning id, created_at`,
		u.NvID, topic, lang, path, ctype, dur).Scan(&id, &created); err != nil {
		s.store.DeletePath(c, "voice", path)
		fail(c, http.StatusInternalServerError, "Could not save your question")
		return
	}
	ok(c, http.StatusCreated, gin.H{"query": gin.H{"id": id, "topic": topic, "lang": lang, "status": "waiting", "duration_s": dur, "created_at": created}})
}

func (s *Server) myVoiceQueries(c *gin.Context) {
	s.jsonList(c, "queries", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
		select id, topic, lang, duration_s, status, reply, replied_at, created_at from voice_queries where nv_id = $1 order by created_at desc limit 100) t`, me(c).NvID)
}

func (s *Server) voiceAudio(c *gin.Context, ownerOnly string) {
	var path, ctype, owner string
	if err := s.db.QueryRow(c, `select audio_path, audio_type, nv_id from voice_queries where id = $1`, c.Param("id")).Scan(&path, &ctype, &owner); err != nil || (ownerOnly != "" && owner != ownerOnly) {
		fail(c, http.StatusNotFound, "Recording not found")
		return
	}
	body, _, err := s.store.Get(c, "voice", path)
	if err != nil {
		fail(c, http.StatusBadGateway, "Could not load the recording")
		return
	}
	c.Header("Cache-Control", "private, max-age=300")
	c.Data(http.StatusOK, ctype, body)
}

func (s *Server) myVoiceAudio(c *gin.Context) { s.voiceAudio(c, me(c).NvID) }

// ---------- admin ----------

func (s *Server) adminFeedback(c *gin.Context) {
	s.jsonList(c, "feedback", `select coalesce(json_agg(t order by t.created_at desc), '[]') from (
		select f.*, u.name from feedback f left join users u on u.nv_id = f.nv_id order by f.created_at desc limit 500) t`)
}

func (s *Server) adminFeedbackRead(c *gin.Context) {
	if _, err := s.db.Exec(c, `update feedback set status = 'read' where id::text = $1`, c.Param("id")); err != nil {
		fail(c, http.StatusInternalServerError, "Could not update")
		return
	}
	ok(c, http.StatusOK, nil)
}

func (s *Server) adminVoiceQueries(c *gin.Context) {
	s.jsonList(c, "queries", `select coalesce(json_agg(t order by t.status desc, t.created_at), '[]') from (
		select q.id, q.nv_id, q.topic, q.lang, q.duration_s, q.status, q.reply, q.replied_at, q.created_at, u.name, u.phone
		from voice_queries q join users u on u.nv_id = q.nv_id order by q.created_at desc limit 500) t`)
}

func (s *Server) adminVoiceAudio(c *gin.Context) { s.voiceAudio(c, "") }

func (s *Server) adminVoiceReply(c *gin.Context) {
	var b struct {
		Reply string `json:"reply"`
	}
	_ = c.ShouldBindJSON(&b)
	if strings.TrimSpace(b.Reply) == "" || len(b.Reply) > 4000 {
		fail(c, http.StatusBadRequest, "Please write a reply")
		return
	}
	tag, err := s.db.Exec(c, `update voice_queries set reply = $1, status = 'answered', replied_at = now() where id = $2`, strings.TrimSpace(b.Reply), c.Param("id"))
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Question not found")
		return
	}
	s.audit(c, currentAdmin(c), "reply", "voice_queries", c.Param("id"), nil)
	ok(c, http.StatusOK, nil)
}
