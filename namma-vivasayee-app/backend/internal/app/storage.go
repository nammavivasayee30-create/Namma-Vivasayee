package app

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// Storage uploads files to Supabase Storage through its REST API (service-role key, server side only).
//
//	upload:  POST {SUPABASE_URL}/storage/v1/object/{bucket}/{path}
//	public:  {SUPABASE_URL}/storage/v1/object/public/{bucket}/{path}
//
// Without Supabase settings (empty or still the .env.example placeholders) files are kept on this computer
// instead, in UPLOAD_DIR (default "uploads" next to the server's .env), and served at /api/files/{bucket}/{path}.
// The private "voice" bucket is never served publicly.
type Storage struct {
	base string
	key  string
	dir  string
	hc   *http.Client
}

// LocalFilesPrefix is the public address of files kept on this computer.
const LocalFilesPrefix = "/api/files/"

var privateBuckets = map[string]bool{"voice": true}

func NewStorage(cfg Config) *Storage {
	base := strings.TrimSuffix(strings.TrimRight(cfg.SupabaseURL, "/"), "/rest/v1")
	dir := strings.TrimSpace(os.Getenv("UPLOAD_DIR"))
	if dir == "" {
		dir = "uploads"
		if envDir := os.Getenv("NV_ENV_DIR"); envDir != "" {
			dir = filepath.Join(envDir, "uploads")
		}
	}
	return &Storage{base: base, key: cfg.SupabaseKey, dir: dir, hc: &http.Client{Timeout: 2 * time.Minute}}
}

// Remote reports whether Supabase Storage is configured (real values, not the .env.example placeholders).
func (st *Storage) Remote() bool {
	bad := func(v string) bool { return v == "" || strings.ContainsAny(v, "[]") || strings.Contains(v, "YOUR-") }
	return !bad(st.base) && !bad(st.key)
}

// localPath maps bucket/path to a file under the upload folder, refusing anything that escapes it.
func (st *Storage) localPath(bucket, path string) (string, error) {
	root, _ := filepath.Abs(st.dir)
	full := filepath.Join(root, filepath.FromSlash(bucket), filepath.FromSlash(path))
	if !strings.HasPrefix(full, root+string(os.PathSeparator)) {
		return "", fmt.Errorf("invalid path")
	}
	return full, nil
}

func (st *Storage) putLocal(bucket, path string, body []byte) error {
	full, err := st.localPath(bucket, path)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
		return err
	}
	return os.WriteFile(full, body, 0o644)
}

// ServeLocal serves a file kept on this computer (public buckets only).
func (st *Storage) ServeLocal(w http.ResponseWriter, r *http.Request, rest string) {
	rest = strings.TrimPrefix(rest, "/")
	bucket, path, found := strings.Cut(rest, "/")
	if !found || privateBuckets[bucket] || strings.Contains(rest, "..") {
		http.NotFound(w, r)
		return
	}
	full, err := st.localPath(bucket, path)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=86400")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	http.ServeFile(w, r, full)
}

func (st *Storage) Put(ctx context.Context, bucket, path, contentType string, body []byte) (string, error) {
	if !st.Remote() {
		if err := st.putLocal(bucket, path, body); err != nil {
			return "", err
		}
		return LocalFilesPrefix + bucket + "/" + path, nil
	}
	url := fmt.Sprintf("%s/storage/v1/object/%s/%s", st.base, bucket, path)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	req.Header.Set("Authorization", "Bearer "+st.key)
	req.Header.Set("apikey", st.key)
	req.Header.Set("Content-Type", contentType)
	req.Header.Set("x-upsert", "false")
	res, err := st.hc.Do(req)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()
	if res.StatusCode >= 300 {
		msg, _ := io.ReadAll(io.LimitReader(res.Body, 512))
		return "", fmt.Errorf("storage upload failed (%d): %s", res.StatusCode, msg)
	}
	return fmt.Sprintf("%s/storage/v1/object/public/%s/%s", st.base, bucket, path), nil
}

// Delete removes an object given its public URL (best effort; a missing object is not an error).
func (st *Storage) Delete(ctx context.Context, bucket, publicURL string) error {
	if lp := LocalFilesPrefix + bucket + "/"; strings.HasPrefix(publicURL, lp) {
		if full, err := st.localPath(bucket, strings.TrimPrefix(publicURL, lp)); err == nil {
			_ = os.Remove(full)
		}
		return nil
	}
	marker := "/storage/v1/object/public/" + bucket + "/"
	i := strings.Index(publicURL, marker)
	if st.base == "" || st.key == "" || i < 0 {
		return nil
	}
	path := publicURL[i+len(marker):]
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, fmt.Sprintf("%s/storage/v1/object/%s/%s", st.base, bucket, path), nil)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+st.key)
	req.Header.Set("apikey", st.key)
	res, err := st.hc.Do(req)
	if err != nil {
		return err
	}
	res.Body.Close()
	return nil
}

// PutPrivate stores a file in a private bucket and returns its object path (no public URL exists).
func (st *Storage) PutPrivate(ctx context.Context, bucket, path, contentType string, body []byte) (string, error) {
	if !st.Remote() {
		return path, st.putLocal(bucket, path, body)
	}
	if _, err := st.Put(ctx, bucket, path, contentType, body); err != nil {
		return "", err
	}
	return path, nil
}

// Get downloads an object from a (private) bucket with the service-role key.
func (st *Storage) Get(ctx context.Context, bucket, path string) ([]byte, string, error) {
	if !st.Remote() {
		full, err := st.localPath(bucket, path)
		if err != nil {
			return nil, "", err
		}
		body, err := os.ReadFile(full)
		return body, http.DetectContentType(body), err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, fmt.Sprintf("%s/storage/v1/object/authenticated/%s/%s", st.base, bucket, path), nil)
	if err != nil {
		return nil, "", err
	}
	req.Header.Set("Authorization", "Bearer "+st.key)
	req.Header.Set("apikey", st.key)
	res, err := st.hc.Do(req)
	if err != nil {
		return nil, "", err
	}
	defer res.Body.Close()
	if res.StatusCode >= 300 {
		return nil, "", fmt.Errorf("storage download failed (%d)", res.StatusCode)
	}
	body, err := io.ReadAll(io.LimitReader(res.Body, 8<<20))
	return body, res.Header.Get("Content-Type"), err
}

// DeletePath removes an object by bucket and path (best effort).
func (st *Storage) DeletePath(ctx context.Context, bucket, path string) {
	if path == "" {
		return
	}
	if !st.Remote() {
		if full, err := st.localPath(bucket, path); err == nil {
			_ = os.Remove(full)
		}
		return
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, fmt.Sprintf("%s/storage/v1/object/%s/%s", st.base, bucket, path), nil)
	if err != nil {
		return
	}
	req.Header.Set("Authorization", "Bearer "+st.key)
	req.Header.Set("apikey", st.key)
	if res, err := st.hc.Do(req); err == nil {
		res.Body.Close()
	}
}

// StorageStatus is a one-line startup note saying where uploaded images and videos are kept.
func StorageStatus(cfg Config) string {
	st := NewStorage(cfg)
	if st.Remote() {
		return "uploads: Supabase Storage"
	}
	abs, _ := filepath.Abs(st.dir)
	return "uploads: kept on this computer in " + abs + " (set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to use Supabase Storage)"
}
