package app

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os/exec"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

// Trending Vivasayee: posts, media uploads, and live counts shared through Redis.
const (
	liveChannel   = "nv:live"
	maxVideos     = 2
	maxPhotos     = 5
	maxVideoSecs  = 40.0
	maxVideoBytes = 60 << 20
	maxPhotoBytes = 10 << 20
)

type mediaItem struct {
	Kind string `json:"kind"`
	Src  string `json:"src"`
}

type post struct {
	Key   string      `json:"key"`
	Type  string      `json:"type"`
	ID    string      `json:"id"`
	Name  string      `json:"name"`
	Title string      `json:"title"`
	Desc  string      `json:"desc"`
	Media []mediaItem `json:"media"`
	// Status is "accepted" for published posts; the author also sees their own "pending" ones (rejected posts are never listed).
	Status string `json:"status,omitempty"`
}

type stat struct {
	Views    int64          `json:"views"`
	Likes    int64          `json:"likes"`
	Shares   int64          `json:"shares"`
	Comments int64          `json:"comments"`
	Reacts   map[string]int `json:"reacts"`
}

type postComment struct {
	ID        int    `json:"id"`
	PostKey   string `json:"postKey"`
	NvID      string `json:"nvId"`
	Name      string `json:"name"`
	Body      string `json:"body"`
	CreatedAt string `json:"createdAt"`
}

var postSocialOnce sync.Once

func (s *Server) ensurePostSocialTables(ctx context.Context) {
	postSocialOnce.Do(func() {
		_, _ = s.db.Exec(ctx, `
			create table if not exists post_comments (
				id serial primary key,
				post_key text not null,
				nv_id text not null,
				body text not null,
				hidden boolean not null default false,
				created_at timestamptz not null default now()
			);
			create index if not exists idx_post_comments_post_key on post_comments(post_key);
			create table if not exists post_shares (
				id serial primary key,
				post_key text not null,
				nv_id text not null,
				created_at timestamptz not null default now()
			);
			create index if not exists idx_post_shares_post_key on post_shares(post_key);
		`)
	})
}

func (s *Server) publish(ctx context.Context, ev gin.H) {
	b, _ := json.Marshal(ev)
	s.rdb.Publish(ctx, liveChannel, b)
}

// listPosts is the Trending Vivasayee feed for the app and the website: posts the admin accepted,
// plus the member's own posts still waiting for review. Posts the admin rejected are never shown
// (the member is told by email, with the admin's reason).
func (s *Server) listPosts(c *gin.Context) {
	s.ensurePostSocialTables(c)
	rows, err := s.db.Query(c, `
		select p.key, p.type, p.nv_id, coalesce(nullif(u.company_name,''), u.name), p.title, p.description, p.status, p.views,
		       (select count(*) from post_likes l where l.post_key = p.key),
		       coalesce((select json_agg(json_build_object('kind', m.kind, 'src', m.url) order by m.position) from post_media m where m.post_key = p.key), '[]')
		from posts p join users u on u.nv_id = p.nv_id
		where p.status = 'accepted' or (p.nv_id = $1 and p.status = 'pending')
		order by p.created_at desc limit 100`, me(c).NvID)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not load the feed")
		return
	}
	posts := []post{}
	stats := map[string]*stat{}
	ids := map[string]bool{}
	for rows.Next() {
		var p post
		var st stat
		var media []byte
		if err := rows.Scan(&p.Key, &p.Type, &p.ID, &p.Name, &p.Title, &p.Desc, &p.Status, &st.Views, &st.Likes, &media); err != nil {
			continue
		}
		_ = json.Unmarshal(media, &p.Media)
		if len(p.Media) == 0 {
			continue
		}
		st.Reacts = map[string]int{}
		stats[p.Key] = &st
		ids[p.ID] = true
		posts = append(posts, p)
	}
	rows.Close()

	if r, err := s.db.Query(c, `select post_key, emoji, count(*) from post_reactions group by post_key, emoji`); err == nil {
		for r.Next() {
			var key, emoji string
			var n int
			if r.Scan(&key, &emoji, &n) == nil && stats[key] != nil {
				stats[key].Reacts[emoji] = n
			}
		}
		r.Close()
	}
	followers := map[string]int{}
	if r, err := s.db.Query(c, `select followee, count(*) from follows group by followee`); err == nil {
		for r.Next() {
			var id string
			var n int
			if r.Scan(&id, &n) == nil && ids[id] {
				followers[id] = n
			}
		}
		r.Close()
	}
	// The signed-in person's own likes, reaction and follows, so the page shows them after a refresh.
	u := me(c)
	likes, follows := []string{}, []string{}
	reacts := map[string]string{}
	if r, err := s.db.Query(c, `select post_key from post_likes where nv_id = $1`, u.NvID); err == nil {
		for r.Next() {
			var k string
			if r.Scan(&k) == nil {
				likes = append(likes, k)
			}
		}
		r.Close()
	}
	if r, err := s.db.Query(c, `select post_key, emoji from post_reactions where nv_id = $1`, u.NvID); err == nil {
		for r.Next() {
			var k, e string
			if r.Scan(&k, &e) == nil {
				reacts[k] = e
			}
		}
		r.Close()
	}
	if r, err := s.db.Query(c, `select followee from follows where follower = $1`, u.NvID); err == nil {
		for r.Next() {
			var id string
			if r.Scan(&id) == nil {
				follows = append(follows, id)
			}
		}
		r.Close()
	}
	if r, err := s.db.Query(c, `select post_key, count(*) from post_shares group by post_key`); err == nil {
		for r.Next() {
			var key string
			var n int64
			if r.Scan(&key, &n) == nil && stats[key] != nil {
				stats[key].Shares = n
			}
		}
		r.Close()
	}
	comments := map[string][]postComment{}
	if r, err := s.db.Query(c, `
		select cm.id, cm.post_key, cm.nv_id, coalesce(nullif(u.company_name,''), u.name), cm.body, cm.created_at
		from post_comments cm join users u on u.nv_id = cm.nv_id
		where cm.hidden = false
		order by cm.created_at asc`); err == nil {
		for r.Next() {
			var cm postComment
			var ts time.Time
			if r.Scan(&cm.ID, &cm.PostKey, &cm.NvID, &cm.Name, &cm.Body, &ts) == nil && stats[cm.PostKey] != nil {
				cm.CreatedAt = ts.Format(time.RFC3339)
				comments[cm.PostKey] = append(comments[cm.PostKey], cm)
				stats[cm.PostKey].Comments++
			}
		}
		r.Close()
	}
	ok(c, http.StatusOK, gin.H{"posts": posts, "stats": stats, "followers": followers, "comments": comments,
		"mine": gin.H{"likes": likes, "reacts": reacts, "follows": follows}})
}

// videoSeconds uses ffprobe when it is installed; returns -1 if the length cannot be read.
func videoSeconds(ctx context.Context, data []byte) float64 {
	if _, err := exec.LookPath("ffprobe"); err != nil {
		return -1
	}
	ctx, cancel := context.WithTimeout(ctx, 15*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", "-i", "pipe:0")
	cmd.Stdin = bytes.NewReader(data)
	out, err := cmd.Output()
	if err != nil {
		return -1
	}
	v, err := strconv.ParseFloat(strings.TrimSpace(string(out)), 64)
	if err != nil {
		return -1
	}
	return v
}

func (s *Server) createPost(c *gin.Context) {
	u := me(c)
	if u.Role != "farmer" && u.Role != "manufacturer" {
		fail(c, http.StatusForbidden, "Only farmers and manufacturers can post")
		return
	}
	if u.PostPermission != "allowed" {
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"success": false, "code": "post_permission", "postPermission": u.PostPermission,
			"message": "You need permission from Namma Vivasayee to upload on Trending Vivasayee. Ask for permission and you can upload once an admin allows it."})
		return
	}
	form, err := c.MultipartForm()
	if err != nil {
		fail(c, http.StatusBadRequest, "Invalid upload")
		return
	}
	// The security code is checked here on the server, so it cannot be skipped by changing the page.
	if !s.checkCaptcha(c, c.PostForm("captcha_id"), c.PostForm("captcha")) {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"success": false, "code": "captcha", "message": "The security code is wrong. Type it exactly as shown, with the same capital and small letters."})
		return
	}
	kind := c.PostForm("kind")
	title, desc := clean(c.PostForm("title")), clean(c.PostForm("desc"))
	files := form.File["files"]
	limit := map[string]int{"video": maxVideos, "photo": maxPhotos}[kind]
	if limit == 0 || len(files) == 0 || len(files) > limit {
		fail(c, http.StatusBadRequest, "Up to 2 videos (40 seconds each) or up to 5 photos per post")
		return
	}
	if title == "" || len(title) > 120 || len(desc) > 1000 {
		fail(c, http.StatusBadRequest, "Please add a title (up to 120 characters)")
		return
	}

	key := "p" + strconv.FormatInt(time.Now().UnixNano(), 36) + digits(3)
	var media []mediaItem
	var durations []float64 // seconds per file; -1 when unknown (photos, or no ffprobe)
	for i, fh := range files {
		maxBytes := int64(maxPhotoBytes)
		if kind == "video" {
			maxBytes = maxVideoBytes
		}
		if fh.Size > maxBytes {
			fail(c, http.StatusBadRequest, fmt.Sprintf("%s is too large", fh.Filename))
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
		url, err := s.store.Put(c, "trending-media", fmt.Sprintf("%s/%s/%d.%s", u.NvID, key, i, ext), ctype, data)
		if err != nil {
			fail(c, http.StatusBadGateway, "Upload failed. Please try again.")
			return
		}
		media = append(media, mediaItem{Kind: kind, Src: url})
		durations = append(durations, secs)
	}

	tx, err := s.db.Begin(c)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Could not publish your post")
		return
	}
	defer tx.Rollback(c)
	if _, err := tx.Exec(c, `insert into posts (key, nv_id, type, title, description) values ($1,$2,$3,$4,$5)`, key, u.NvID, u.Role, title, desc); err != nil {
		fail(c, http.StatusInternalServerError, "Could not publish your post")
		return
	}
	for i, m := range media {
		var dur any
		if durations[i] >= 0 {
			dur = durations[i]
		}
		if _, err := tx.Exec(c, `insert into post_media (post_key, position, kind, url, duration) values ($1,$2,$3,$4,$5)`, key, i, m.Kind, m.Src, dur); err != nil {
			fail(c, http.StatusInternalServerError, "Could not publish your post")
			return
		}
	}
	if err := tx.Commit(c); err != nil {
		fail(c, http.StatusInternalServerError, "Could not publish your post")
		return
	}
	name := u.Name
	if u.CompanyName != "" {
		name = u.CompanyName
	}
	s.notice(c, "video", "New Trending Vivasayee post", fmt.Sprintf("%s (%s) posted \"%s\" (%d %s). It is waiting for review.", name, u.NvID, title, len(media), kind+"s"), "/admin/videos")
	ok(c, http.StatusCreated, gin.H{"post": post{Key: key, Type: u.Role, ID: u.NvID, Name: name, Title: title, Desc: desc, Media: media, Status: "pending"}})
}

// postEvent records a view, like, reaction or follow, then publishes it to Redis for every open page.
func (s *Server) postEvent(c *gin.Context) {
	s.ensurePostSocialTables(c)
	u := me(c)
	var ev struct {
		Type  string `json:"type"`
		Key   string `json:"key"`
		ID    string `json:"id"`
		Emoji string `json:"emoji"`
		Delta int    `json:"delta"`
	}
	if err := c.ShouldBindJSON(&ev); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	if ev.Delta != -1 {
		ev.Delta = 1
	}
	var err error
	applied := true
	switch ev.Type {
	case "view":
		ev.Delta = 1
		tag, e := s.db.Exec(c, `update posts set views = views + 1 where key = $1`, ev.Key)
		err = e
		applied = e == nil && tag.RowsAffected() == 1
	case "like":
		if ev.Delta == 1 {
			_, err = s.db.Exec(c, `insert into post_likes (post_key, nv_id) values ($1,$2) on conflict do nothing`, ev.Key, u.NvID)
		} else {
			_, err = s.db.Exec(c, `delete from post_likes where post_key=$1 and nv_id=$2`, ev.Key, u.NvID)
		}
	case "react":
		if len([]rune(ev.Emoji)) == 0 || len([]rune(ev.Emoji)) > 4 {
			fail(c, http.StatusBadRequest, "Invalid reaction")
			return
		}
		if ev.Delta == 1 {
			_, err = s.db.Exec(c, `insert into post_reactions (post_key, nv_id, emoji) values ($1,$2,$3)
				on conflict (post_key, nv_id) do update set emoji = excluded.emoji`, ev.Key, u.NvID, ev.Emoji)
		} else {
			_, err = s.db.Exec(c, `delete from post_reactions where post_key=$1 and nv_id=$2 and emoji=$3`, ev.Key, u.NvID, ev.Emoji)
		}
	case "share":
		ev.Delta = 1
		_, err = s.db.Exec(c, `insert into post_shares (post_key, nv_id) values ($1,$2)`, ev.Key, u.NvID)
	case "follow":
		if ev.ID == u.NvID || !reNVID.MatchString(ev.ID) {
			fail(c, http.StatusBadRequest, "Invalid account")
			return
		}
		if ev.Delta == 1 {
			_, err = s.db.Exec(c, `insert into follows (follower, followee) values ($1,$2) on conflict do nothing`, u.NvID, ev.ID)
		} else {
			_, err = s.db.Exec(c, `delete from follows where follower=$1 and followee=$2`, u.NvID, ev.ID)
		}
	default:
		fail(c, http.StatusBadRequest, "Unknown event")
		return
	}
	if err != nil {
		fail(c, http.StatusBadRequest, "Could not record the action")
		return
	}
	if applied {
		s.publish(c, gin.H{"type": ev.Type, "key": ev.Key, "id": ev.ID, "emoji": ev.Emoji, "delta": ev.Delta, "by": u.NvID})
	}
	ok(c, http.StatusOK, nil)
}

func (s *Server) createComment(c *gin.Context) {
	s.ensurePostSocialTables(c)
	u := me(c)
	key := c.Param("key")
	var b struct {
		Body string `json:"body"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid comment")
		return
	}
	body := clean(b.Body)
	if body == "" || len([]rune(body)) > 500 {
		fail(c, http.StatusBadRequest, "Comment must be 1 to 500 characters")
		return
	}
	var exists int
	if err := s.db.QueryRow(c, `select 1 from posts where key = $1`, key).Scan(&exists); err != nil {
		fail(c, http.StatusNotFound, "Post not found")
		return
	}
	var id int
	var ts time.Time
	if err := s.db.QueryRow(c, `insert into post_comments (post_key, nv_id, body) values ($1,$2,$3) returning id, created_at`, key, u.NvID, body).Scan(&id, &ts); err != nil {
		fail(c, http.StatusInternalServerError, "Could not save comment")
		return
	}
	name := u.Name
	if u.CompanyName != "" {
		name = u.CompanyName
	}
	cm := postComment{ID: id, PostKey: key, NvID: u.NvID, Name: name, Body: body, CreatedAt: ts.Format(time.RFC3339)}
	s.publish(c, gin.H{"type": "comment", "key": key, "delta": 1, "comment": cm, "by": u.NvID})
	ok(c, http.StatusCreated, gin.H{"comment": cm})
}

// live streams Redis messages to the browser as Server-Sent Events.
// EventSource cannot send headers, so the session token comes in the query string.
func (s *Server) live(c *gin.Context) {
	if _, valid := s.parseToken(c.Query("token")); !valid {
		fail(c, http.StatusUnauthorized, "Please sign in to continue")
		return
	}
	sub := s.rdb.Subscribe(c, liveChannel)
	defer sub.Close()
	msgs := sub.Channel()

	c.Header("Content-Type", "text/event-stream")
	c.Header("Cache-Control", "no-cache")
	c.Header("Connection", "keep-alive")
	c.Header("X-Accel-Buffering", "no")
	c.Status(http.StatusOK)
	c.Writer.Flush()

	ping := time.NewTicker(25 * time.Second)
	defer ping.Stop()
	for {
		select {
		case <-c.Request.Context().Done():
			return
		case m, open := <-msgs:
			if !open {
				return
			}
			fmt.Fprintf(c.Writer, "data: %s\n\n", m.Payload)
			c.Writer.Flush()
		case <-ping.C:
			fmt.Fprint(c.Writer, ": ping\n\n")
			c.Writer.Flush()
		}
	}
}

// updatePost lets the farmer / manufacturer who posted change the title and description.
func (s *Server) updatePost(c *gin.Context) {
	var b struct {
		Title string `json:"title"`
		Desc  string `json:"desc"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	title, desc := clean(b.Title), clean(b.Desc)
	if title == "" || len(title) > 120 || len(desc) > 1000 {
		fail(c, http.StatusBadRequest, "Please add a title (up to 120 characters)")
		return
	}
	tag, err := s.db.Exec(c, `update posts set title=$1, description=$2 where key=$3 and nv_id=$4`, title, desc, c.Param("key"), me(c).NvID)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "You can only change your own posts")
		return
	}
	ok(c, http.StatusOK, gin.H{"key": c.Param("key"), "title": title, "desc": desc})
}

// deletePost removes the post (likes, reactions and media rows go with it) and its files in Storage.
func (s *Server) deletePost(c *gin.Context) {
	u := me(c)
	rows, err := s.db.Query(c, `select m.url from post_media m join posts p on p.key = m.post_key where p.key=$1 and p.nv_id=$2`, c.Param("key"), u.NvID)
	var urls []string
	if err == nil {
		for rows.Next() {
			var v string
			if rows.Scan(&v) == nil {
				urls = append(urls, v)
			}
		}
		rows.Close()
	}
	tag, err := s.db.Exec(c, `delete from posts where key=$1 and nv_id=$2`, c.Param("key"), u.NvID)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "You can only delete your own posts")
		return
	}
	for _, v := range urls {
		_ = s.store.Delete(c, "trending-media", v)
	}
	s.publish(c, gin.H{"type": "delete", "key": c.Param("key"), "by": u.NvID})
	ok(c, http.StatusOK, nil)
}

// deleteComment lets a member remove their own comment (used by the website's Trending page).
func (s *Server) deleteComment(c *gin.Context) {
	s.ensurePostSocialTables(c)
	u := me(c)
	key := c.Param("key")
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil || id <= 0 {
		fail(c, http.StatusBadRequest, "Invalid comment id")
		return
	}
	tag, err := s.db.Exec(c, `delete from post_comments where id = $1 and post_key = $2 and nv_id = $3`, id, key, u.NvID)
	if err != nil || tag.RowsAffected() == 0 {
		fail(c, http.StatusNotFound, "Comment not found")
		return
	}
	s.publish(c, gin.H{"type": "comment", "key": key, "delta": -1, "commentId": id, "by": u.NvID})
	ok(c, http.StatusOK, nil)
}
