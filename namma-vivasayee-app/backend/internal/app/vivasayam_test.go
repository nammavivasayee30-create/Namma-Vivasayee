package app

import (
	"context"
	"encoding/json"
	"testing"
)

func TestVivasayamAndTrendingDataIntegration(t *testing.T) {
	cfg := LoadConfig()
	if cfg.DatabaseURL == "" {
		t.Skip("skipping integration test; DATABASE_URL not set")
	}

	ctx := context.Background()
	srv, err := New(ctx, cfg)
	if err != nil {
		t.Fatalf("failed to create server: %v", err)
	}
	defer srv.Close()

	// 1. Clear vivasayam cache to ensure fresh DB read
	srv.clearVivasayamCache(ctx)

	// 2. Load vivasayam data
	dataBytes, err := srv.loadVivasayam(ctx)
	if err != nil {
		t.Fatalf("loadVivasayam failed: %v", err)
	}

	var viv struct {
		BookingServices []struct {
			ID       string      `json:"id"`
			En       interface{} `json:"en"`
			Ta       interface{} `json:"ta"`
			Services []struct {
				ID         string      `json:"id"`
				CategoryID string      `json:"categoryId"`
				En         interface{} `json:"en"`
			} `json:"services"`
			Products []struct {
				ID           string `json:"id"`
				CategoryID   string `json:"categoryId"`
				CategoryName string `json:"categoryName"`
				Title        string `json:"title"`
				Price        string `json:"price"`
			} `json:"products"`
		} `json:"bookingServices"`
	}

	if err := json.Unmarshal(dataBytes, &viv); err != nil {
		t.Fatalf("failed to unmarshal vivasayam JSON: %v", err)
	}

	if len(viv.BookingServices) != 14 {
		t.Errorf("expected 14 booking services (categories), got %d", len(viv.BookingServices))
	}

	totalServices := 0
	totalProducts := 0
	for _, cat := range viv.BookingServices {
		totalServices += len(cat.Services)
		totalProducts += len(cat.Products)
		t.Logf("Category: %s (%s) - %d services, %d products", cat.En, cat.ID, len(cat.Services), len(cat.Products))
	}

	if totalServices != 66 {
		t.Errorf("expected 66 services, got %d", totalServices)
	}
	if totalProducts != 136 {
		t.Errorf("expected 136 products, got %d", totalProducts)
	}

	// 3. Verify Trending Posts in DB
	var postCount int
	err = srv.db.QueryRow(ctx, "select count(*) from posts where status = 'accepted'").Scan(&postCount)
	if err != nil {
		t.Fatalf("failed to query posts: %v", err)
	}
	t.Logf("Accepted posts in DB: %d", postCount)
	if postCount < 9 {
		t.Errorf("expected at least 9 accepted posts, got %d", postCount)
	}

	// 4. Verify Post Stats in DB
	var viewSum, likeCount, reactionCount int
	err = srv.db.QueryRow(ctx, "select coalesce(sum(views), 0) from posts where status = 'accepted'").Scan(&viewSum)
	if err != nil {
		t.Fatalf("failed to query views: %v", err)
	}
	err = srv.db.QueryRow(ctx, "select count(*) from post_likes").Scan(&likeCount)
	if err != nil {
		t.Fatalf("failed to query post_likes: %v", err)
	}
	err = srv.db.QueryRow(ctx, "select count(*) from post_reactions").Scan(&reactionCount)
	if err != nil {
		t.Fatalf("failed to query post_reactions: %v", err)
	}

	t.Logf("Trending stats: Total views = %d, Likes = %d, Reactions = %d", viewSum, likeCount, reactionCount)
	if viewSum == 0 || likeCount == 0 || reactionCount == 0 {
		t.Errorf("expected non-zero trending counts, got views=%d, likes=%d, reactions=%d", viewSum, likeCount, reactionCount)
	}
}
