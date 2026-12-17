package app

import (
	"context"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
)

func TestLocalStorageFallback(t *testing.T) {
	dir := t.TempDir()
	os.Setenv("UPLOAD_DIR", dir)
	defer os.Unsetenv("UPLOAD_DIR")
	st := NewStorage(Config{SupabaseURL: "https://[YOUR-PROJECT-REF].supabase.co", SupabaseKey: "[SERVICE-ROLE-KEY]"})
	if st.Remote() {
		t.Fatal("placeholders must count as not configured")
	}
	url, err := st.Put(context.Background(), "vivasayam", "content/a.jpg", "image/jpeg", []byte("hello"))
	if err != nil || url != "/api/files/vivasayam/content/a.jpg" {
		t.Fatalf("put: %q %v", url, err)
	}
	w := httptest.NewRecorder()
	st.ServeLocal(w, httptest.NewRequest("GET", url, nil), "/vivasayam/content/a.jpg")
	if w.Code != 200 || w.Body.String() != "hello" {
		t.Fatalf("serve: %d %q", w.Code, w.Body.String())
	}
	// private bucket and path escapes are refused
	if _, err := st.PutPrivate(context.Background(), "voice", "x/v.webm", "audio/webm", []byte("v")); err != nil {
		t.Fatal(err)
	}
	for _, p := range []string{"/voice/x/v.webm", "/vivasayam/../voice/x/v.webm", "/nobucket"} {
		w = httptest.NewRecorder()
		st.ServeLocal(w, httptest.NewRequest("GET", "/api/files"+p, nil), p)
		if w.Code != 404 {
			t.Fatalf("%s should be 404, got %d", p, w.Code)
		}
	}
	if b, _, err := st.Get(context.Background(), "voice", "x/v.webm"); err != nil || string(b) != "v" {
		t.Fatalf("get private: %q %v", b, err)
	}
	if err := st.Delete(context.Background(), "vivasayam", url); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(dir + "/vivasayam/content/a.jpg"); !os.IsNotExist(err) {
		t.Fatal("file should be deleted")
	}
	if !strings.Contains(StorageStatus(Config{}), "kept on this computer") {
		t.Fatal("status")
	}
	if !NewStorage(Config{SupabaseURL: "https://abc.supabase.co", SupabaseKey: "eyJx"}).Remote() {
		t.Fatal("real values must count as configured")
	}
}
