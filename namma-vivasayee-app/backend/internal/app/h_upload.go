package app

import (
	"fmt"
	"io"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

var imageExt = map[string]string{"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}

// uploadImage stores a company logo, profile photo, a Buy & Sell / Ask-an-expert photo or an e-Sevai form photo in Supabase Storage and returns its public URL.
func (s *Server) uploadImage(c *gin.Context) {
	bucket := map[string]string{"logo": "logos", "avatar": "avatars", "listing": "market", "question": "market", "form": "forms"}[c.Param("kind")]
	if bucket == "" {
		fail(c, http.StatusNotFound, "Unknown upload type")
		return
	}
	fh, err := c.FormFile("file")
	if err != nil {
		fh, err = c.FormFile("logo") // field name used by the original sign-up client
	}
	if err != nil {
		fail(c, http.StatusBadRequest, "No file received")
		return
	}
	if fh.Size > 5<<20 {
		fail(c, http.StatusBadRequest, "File too large. Max size is 5MB")
		return
	}
	f, err := fh.Open()
	if err != nil {
		fail(c, http.StatusBadRequest, "Could not read the file")
		return
	}
	defer f.Close()
	body, err := io.ReadAll(io.LimitReader(f, 5<<20+1))
	if err != nil {
		fail(c, http.StatusBadRequest, "Could not read the file")
		return
	}
	ctype := http.DetectContentType(body)
	ext, allowed := imageExt[ctype]
	if !allowed {
		fail(c, http.StatusBadRequest, "Invalid file type. Use JPG, PNG or WEBP")
		return
	}
	path := fmt.Sprintf("%s/%d-%s.%s", time.Now().Format("2006/01"), time.Now().UnixNano(), digits(6), ext)
	url, err := s.store.Put(c, bucket, path, ctype, body)
	if err != nil {
		fail(c, http.StatusBadGateway, "Upload failed. Please try again.")
		return
	}
	ok(c, http.StatusOK, gin.H{"url": url})
}
