# Namma Vivasayee — Standalone Admin Portal

This is the independent Administrator Portal for **Namma Vivasayee**. It is decoupled from the main user web application and communicates with the `nv-latest` Go/Gin backend purely through REST APIs.

---

## Architecture Overview

* **Admin Portal:** Runs independently (default dev port: `http://localhost:5174`).
* **Backend API (`nv-latest`):** Runs on `http://localhost:8080`.
* **API Endpoints:**
  * Authentication: `POST /api/admin/login` (Returns JWT bearer token)
  * Book My Slot Catalog: `GET|POST|PUT|DELETE /api/admin/bms-products` & `/api/admin/bms-services`
  * Trending Vivasayee Approvals: `GET /api/admin/videos`, `POST /api/admin/videos/:id/review`
  * Farmer & User Management: `GET|PUT|PATCH /api/admin/users/:nvId`
  * Sevai & Schemes Management: `GET|POST|PUT|DELETE /api/admin/sevai/:entity`
  * System Stats & Analytics: `GET /api/admin/stats`

---

## Quick Start

### 1. Start the Backend (`nv-latest`)
```powershell
cd ../nv/backend
go run ./cmd/server
```
Backend will be listening on `http://localhost:8080`.

### 2. Start the Standalone Admin Portal
```powershell
cd ../nv-admin
npm run dev
```
Open **`http://localhost:5174/`** in your browser. It will automatically route to the Admin Login screen.

---

## Production Build
```powershell
cd nv-admin
npm run build
```
Generates a static web application in `dist/` that can be deployed to any static host or subdomain (e.g., `admin.nammavivasayee.com`).

---

## Configuration (`.env`)
```env
VITE_API_BASE=http://localhost:8080
VITE_API_MODE=live
```
