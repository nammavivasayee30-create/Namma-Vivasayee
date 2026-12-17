package app

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
)

// Voice-over for the app's five languages: POST /api/tts {"text","lang"} → audio/mpeg.
//
//   TTS_PROVIDER=gtts (default): the Python gTTS service in backend/tts-gtts (no API key; GTTS_SERVICE_URL).
//   TTS_PROVIDER=google:         Google Cloud Text-to-Speech with GOOGLE_TTS_API_KEY / GOOGLE_MAPS_API_KEY. Text is split
//                                at sentence ends so each request stays under Google's 5,000-byte limit.
//
// Finished audio is cached in Redis for 30 days whichever engine made it.

var ttsLocale = map[string]string{"en": "en-IN", "ta": "ta-IN", "hi": "hi-IN", "kn": "kn-IN", "ml": "ml-IN"}

const (
	ttsMaxChars   = 3000
	ttsChunkBytes = 4500
	ttsCacheMax   = 1 << 20
)

func (s *Server) tts(c *gin.Context) {
	var b struct {
		Text string `json:"text"`
		Lang string `json:"lang"`
	}
	if err := c.ShouldBindJSON(&b); err != nil {
		fail(c, http.StatusBadRequest, "Invalid request")
		return
	}
	locale, known := ttsLocale[b.Lang]
	text := strings.Join(strings.Fields(b.Text), " ")
	if !known || text == "" {
		fail(c, http.StatusBadRequest, "Text and a supported language are required")
		return
	}
	if utf8.RuneCountInString(text) > ttsMaxChars {
		fail(c, http.StatusBadRequest, "Text is too long to read aloud")
		return
	}
	useGTTS := s.cfg.TTSProvider != "google"
	if !useGTTS && s.cfg.GoogleTTSKey == "" {
		fail(c, http.StatusServiceUnavailable, "Google voice is not set up on the server")
		return
	}
	key := "tts:" + b.Lang + ":" + sha(text)
	if cached, err := s.rdb.Get(c, key).Bytes(); err == nil && len(cached) > 0 {
		c.Header("X-Cache", "hit")
		c.Data(http.StatusOK, "audio/mpeg", cached)
		return
	}
	var audio bytes.Buffer
	if useGTTS {
		mp3, err := s.synthesizeGTTS(c, text, b.Lang)
		if err != nil {
			fail(c, http.StatusBadGateway, "The voice service did not answer. Please try again.")
			return
		}
		audio.Write(mp3)
	} else {
		for _, part := range splitForTTS(text, ttsChunkBytes) {
			mp3, err := s.synthesize(c, part, locale)
			if err != nil {
				fail(c, http.StatusBadGateway, "The voice service did not answer. Please try again.")
				return
			}
			audio.Write(mp3)
		}
	}
	if audio.Len() <= ttsCacheMax {
		s.rdb.Set(c, key, audio.Bytes(), 30*24*time.Hour)
	}
	c.Header("X-Cache", "miss")
	c.Data(http.StatusOK, "audio/mpeg", audio.Bytes())
}

// synthesizeGTTS asks the Python gTTS service (backend/tts-gtts/app.py) for MP3 audio. gTTS splits long text itself.
func (s *Server) synthesizeGTTS(c *gin.Context, text, lang string) ([]byte, error) {
	body, _ := json.Marshal(map[string]string{"text": text, "lang": lang})
	req, err := http.NewRequestWithContext(c, http.MethodPost, s.cfg.GTTSURL+"/synthesize", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	if s.cfg.GTTSToken != "" {
		req.Header.Set("X-TTS-Token", s.cfg.GTTSToken)
	}
	res, err := (&http.Client{Timeout: 45 * time.Second}).Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(res.Body, 8<<20))
	if res.StatusCode != http.StatusOK || !strings.HasPrefix(res.Header.Get("Content-Type"), "audio/") || len(raw) == 0 {
		return nil, fmt.Errorf("gtts %d: %.200s", res.StatusCode, raw)
	}
	return raw, nil
}

func (s *Server) synthesize(c *gin.Context, text, locale string) ([]byte, error) {
	body, _ := json.Marshal(map[string]any{
		"input":       map[string]string{"text": text},
		"voice":       map[string]string{"languageCode": locale},
		"audioConfig": map[string]any{"audioEncoding": "MP3", "speakingRate": 0.95},
	})
	req, err := http.NewRequestWithContext(c, http.MethodPost, s.cfg.TTSBaseURL+"/v1/text:synthesize", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-goog-api-key", s.cfg.GoogleTTSKey)
	res, err := (&http.Client{Timeout: 20 * time.Second}).Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(res.Body, 8<<20))
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("tts %d: %.200s", res.StatusCode, raw)
	}
	var out struct {
		AudioContent string `json:"audioContent"`
	}
	if err := json.Unmarshal(raw, &out); err != nil || out.AudioContent == "" {
		return nil, fmt.Errorf("tts: empty audio")
	}
	return base64.StdEncoding.DecodeString(out.AudioContent)
}

// splitForTTS cuts text into pieces of at most maxBytes, preferring sentence ends (. ! ? । and new lines).
func splitForTTS(text string, maxBytes int) []string {
	var parts []string
	var cur strings.Builder
	flush := func() {
		if t := strings.TrimSpace(cur.String()); t != "" {
			parts = append(parts, t)
		}
		cur.Reset()
	}
	sentence := strings.Builder{}
	for _, r := range text {
		sentence.WriteRune(r)
		if r == '.' || r == '!' || r == '?' || r == '।' || r == '\n' {
			if cur.Len()+sentence.Len() > maxBytes {
				flush()
			}
			cur.WriteString(sentence.String())
			sentence.Reset()
		}
	}
	if cur.Len()+sentence.Len() > maxBytes {
		flush()
	}
	cur.WriteString(sentence.String())
	flush()
	// A single sentence longer than the limit is cut at the last space that fits.
	var out []string
	for _, p := range parts {
		for len(p) > maxBytes {
			cut := strings.LastIndex(p[:maxBytes], " ")
			if cut <= 0 {
				cut = maxBytes
				for !utf8.RuneStart(p[cut]) {
					cut--
				}
			}
			out = append(out, strings.TrimSpace(p[:cut]))
			p = strings.TrimSpace(p[cut:])
		}
		if p != "" {
			out = append(out, p)
		}
	}
	return out
}
