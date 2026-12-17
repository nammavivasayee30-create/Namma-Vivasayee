package main

import (
	"context"
	"fmt"
	"os"

	"github.com/jackc/pgx/v5"
	"github.com/nammavivasayee/backend/internal/app"
)

func main() {
	app.LoadDotEnv()
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		fmt.Fprintln(os.Stderr, "DATABASE_URL is empty")
		os.Exit(1)
	}

	ctx := context.Background()
	conn, err := pgx.Connect(ctx, dbURL)
	if err != nil {
		fmt.Fprintf(os.Stderr, "connect error: %v\n", err)
		os.Exit(1)
	}
	defer conn.Close(ctx)

	if len(os.Args) > 1 && os.Args[1] == "admins" {
		rows, err := conn.Query(ctx, `select id, email, name, role, active, created_at from admins`)
		if err != nil {
			fmt.Fprintf(os.Stderr, "query error: %v\n", err)
			os.Exit(1)
		}
		defer rows.Close()
		fmt.Println("Admins:")
		for rows.Next() {
			var id, email, name, role string
			var active bool
			var createdAt any
			_ = rows.Scan(&id, &email, &name, &role, &active, &createdAt)
			fmt.Printf("  - %s: %s (%s, %s, active=%v)\n", id, email, name, role, active)
		}
		return
	}

	if len(os.Args) > 1 && os.Args[1] == "products" {
		rows, err := conn.Query(ctx, `select category_id, count(*) from bms_products group by category_id order by category_id`)
		if err != nil {
			fmt.Fprintf(os.Stderr, "query error: %v\n", err)
			os.Exit(1)
		}
		defer rows.Close()
		fmt.Println("Products by category:")
		total := 0
		for rows.Next() {
			var cat string
			var count int
			_ = rows.Scan(&cat, &count)
			total += count
			fmt.Printf("  • %s: %d products\n", cat, count)
		}
		fmt.Printf("Total: %d products\n", total)
		return
	}

	if len(os.Args) > 1 && os.Args[1] == "run" && len(os.Args) > 2 {
		sqlFile := os.Args[2]
		content, err := os.ReadFile(sqlFile)
		if err != nil {
			fmt.Fprintf(os.Stderr, "read file error: %v\n", err)
			os.Exit(1)
		}
		_, err = conn.Exec(ctx, string(content))
		if err != nil {
			fmt.Fprintf(os.Stderr, "exec error: %v\n", err)
			os.Exit(1)
		}
		fmt.Printf("Successfully applied %s\n", sqlFile)
		return
	}

	if len(os.Args) > 1 && os.Args[1] == "products" {
		rows, err := conn.Query(ctx, `select category_id, count(*) from bms_products group by category_id order by category_id`)
		if err != nil {
			fmt.Fprintf(os.Stderr, "query error: %v\n", err)
			os.Exit(1)
		}
		defer rows.Close()
		fmt.Println("Products by category:")
		total := 0
		for rows.Next() {
			var cat string
			var count int
			_ = rows.Scan(&cat, &count)
			total += count
			fmt.Printf("  • %s: %d products\n", cat, count)
		}
		fmt.Printf("Total: %d products\n", total)
		return
	}

	if len(os.Args) > 1 && os.Args[1] == "export-json" {
		rows, err := conn.Query(ctx, `select coalesce(json_agg(json_build_object(
			'id', id, 'categoryId', category_id, 'categoryName', category_name,
			'title', title, 'titleTa', title_ta, 'image', image,
			'description', description, 'descriptionTa', description_ta,
			'specifications', specifications, 'specificationsTa', specifications_ta,
			'optionType', option_type, 'price', price, 'priceUnit', price_unit,
			'pricePerDay', coalesce(price_per_day, ''), 'pricePerAcre', coalesce(price_per_acre, ''),
			'purchasePrice', coalesce(purchase_price, ''), 'wholesalePrice', coalesce(wholesale_price, ''),
			'packSize', coalesce(pack_size, ''),
			'availability', availability, 'bookingRequirements', booking_requirements,
			'bookingRequirementsTa', booking_requirements_ta,
			'providerName', coalesce(provider_name, 'Namma Vivasayee Verified Hub'),
			'providerInfo', coalesce(provider_info, 'Verified & Certified Service Provider'),
			'serviceLocations', coalesce(service_locations, '{}'),
			'isActive', coalesce(is_active, true),
			'sort', sort
		) order by sort, id), '[]') from bms_products`)
		if err != nil {
			fmt.Fprintf(os.Stderr, "export error: %v\n", err)
			os.Exit(1)
		}
		defer rows.Close()
		var jsonBytes []byte
		if rows.Next() {
			_ = rows.Scan(&jsonBytes)
		}
		outPath := "bms_products_export.json"
		if len(os.Args) > 2 {
			outPath = os.Args[2]
		}
		if err := os.WriteFile(outPath, jsonBytes, 0644); err != nil {
			fmt.Fprintf(os.Stderr, "write error: %v\n", err)
			os.Exit(1)
		}
		fmt.Printf("Exported %d bytes to %s\n", len(jsonBytes), outPath)
		return
	}

	// Default: show bookings columns and check constraints
	rows, err := conn.Query(ctx, `select column_name, data_type, is_nullable from information_schema.columns where table_name = 'bookings' order by ordinal_position`)
	if err != nil {
		fmt.Fprintf(os.Stderr, "query error: %v\n", err)
		os.Exit(1)
	}
	defer rows.Close()

	fmt.Println("Table 'bookings' columns:")
	for rows.Next() {
		var col, dt, nullable string
		_ = rows.Scan(&col, &dt, &nullable)
		fmt.Printf("  - %s (%s, nullable: %s)\n", col, dt, nullable)
	}
}
