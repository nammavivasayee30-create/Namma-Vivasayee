// Command admin manages Namma Vivasayee administrator accounts from the server shell.
//
//	go run ./cmd/admin create -email you@example.com -name "Your Name" -role superadmin
//	go run ./cmd/admin password -email you@example.com
//
// The password is read from NV_ADMIN_PASSWORD if set, otherwise from standard input.
// Needs DATABASE_URL in the environment or in backend/.env.
package main

import (
	"bufio"
	"context"
	"flag"
	"fmt"
	"os"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/nammavivasayee/backend/internal/app"
)

func readPassword() string {
	if pw := os.Getenv("NV_ADMIN_PASSWORD"); pw != "" {
		return pw
	}
	fmt.Fprint(os.Stderr, "Password (min 6 characters, letters and digits): ")
	line, _ := bufio.NewReader(os.Stdin).ReadString('\n')
	return strings.TrimRight(line, "\r\n")
}

func main() {
	if len(os.Args) >= 2 && os.Args[1] == "list" {
		ctx := context.Background()
		app.LoadDotEnv()
		conn, err := pgx.Connect(ctx, os.Getenv("DATABASE_URL"))
		if err != nil {
			fmt.Fprintln(os.Stderr, "database:", err)
			os.Exit(1)
		}
		defer conn.Close(ctx)
		rows, err := conn.Query(ctx, `select id, email, name, role, active, created_at from admins order by created_at`)
		if err != nil {
			fmt.Fprintln(os.Stderr, "query error:", err)
			os.Exit(1)
		}
		defer rows.Close()
		fmt.Println("Administrators:")
		for rows.Next() {
			var id, email, name, role string
			var active bool
			var createdAt any
			_ = rows.Scan(&id, &email, &name, &role, &active, &createdAt)
			fmt.Printf("  • %s: %s (%s, %s, active=%v)\n", id, email, name, role, active)
		}
		return
	}

	if len(os.Args) < 2 || (os.Args[1] != "create" && os.Args[1] != "password") {
		fmt.Fprintln(os.Stderr, "usage: admin create -email E -name N [-role admin|superadmin]\n       admin password -email E\n       admin list")
		os.Exit(2)
	}
	fs := flag.NewFlagSet(os.Args[1], flag.ExitOnError)
	email := fs.String("email", "", "administrator email")
	name := fs.String("name", "", "administrator name")
	role := fs.String("role", "admin", "admin or superadmin")
	_ = fs.Parse(os.Args[2:])
	if *email == "" || (os.Args[1] == "create" && *name == "") {
		fs.Usage()
		os.Exit(2)
	}
	if *role != "admin" && *role != "superadmin" {
		fmt.Fprintln(os.Stderr, "role must be admin or superadmin")
		os.Exit(2)
	}
	pw := readPassword()
	if !app.ValidAdminPassword(pw) {
		fmt.Fprintln(os.Stderr, "password needs at least 6 characters, with letters and digits")
		os.Exit(1)
	}
	hash, err := app.HashPassword(pw)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}

	ctx := context.Background()
	app.LoadDotEnv()
	conn, err := pgx.Connect(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		fmt.Fprintln(os.Stderr, "database:", err)
		os.Exit(1)
	}
	defer conn.Close(ctx)

	addr := strings.ToLower(strings.TrimSpace(*email))
	if os.Args[1] == "create" {
		_, err = conn.Exec(ctx, `insert into admins (email, name, password_hash, role) values ($1, $2, $3, $4)`, addr, strings.TrimSpace(*name), hash, *role)
	} else {
		var tag interface{ RowsAffected() int64 }
		tag, err = conn.Exec(ctx, `update admins set password_hash = $2 where email = $1`, addr, hash)
		if err == nil && tag.RowsAffected() == 0 {
			err = fmt.Errorf("no administrator with email %s", addr)
		}
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	fmt.Println("done:", os.Args[1], addr)
}
