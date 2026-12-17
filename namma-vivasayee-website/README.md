# Namma Vivasayee – Website

A responsive React + Vite + Tailwind CSS website for **Namma Vivasayee**.
It uses **the same Go/Gin backend, the same database and the same admin portal as the mobile app**.

## One platform: app + website + admin

| Part | Folder | Local address |
|---|---|---|
| Backend (Go/Gin, Supabase Postgres, Redis) | `namma-vivasayee-app/backend` | http://localhost:8080 |
| Mobile app (web build / Android) | `namma-vivasayee-app/frontend` | http://localhost:5173 |
| Admin portal | `namma-vivasayee-admin` | http://localhost:5174 |
| **Website (this folder)** | `namma-vivasayee-website` | http://localhost:5175 |

* **One set of accounts.** Someone who registered in the app can sign in on the website with the same ID and email, and the other way round.
  Registering again with an email or mobile number that is already used (in the app or on the website) shows **"User already exists"** with *Log in* and *Forgot your ID?* links.
* **One admin.** Every user, post, booking and request from the app and the website appears in the same admin portal.
* The website's old separate backend copy (port 8081) has been removed. Its one extra feature (members deleting their own comment) is now in the shared backend.

## Same features as the app

The app's own screens are included in `src/app-shared/` and shown inside the website:
Uzhavar Sevai and all its pages (mandi prices, seed & fertilizer stock, schemes, buy & sell, ask an expert,
fertilizer calculator, e-Sevai services and requests, livestock care, millets & foods, **Agri Directory / contacts & information**),
Agri Divisions, Farm News, My Farm dashboard, My Bookings, Profile, Promotions, About and the classic farming guide.

The website's home page and dashboard also show the app's **Thirukkural of the day**, the **7 feature widgets**,
the tool shortcuts, the photo slideshow and the **photo marquee**. The site opens with the app's **splash screen**
(once per visit) and pages slide in when you move between sections.

The app's styles are scoped to `.nv-app` (see `postcss.config.js`), so they never change the website's own pages.
When the app's screens change, copy the changed files from `namma-vivasayee-app/frontend/src/` into `src/app-shared/`
(do not overwrite `src/app-shared/api/http.js`, `src/app-shared/auth/AuthContext.jsx` or `src/app-shared/assistant/voice.js`, which connect the screens to the website).

## Running locally
1. Start the shared backend (from `namma-vivasayee-app/backend`): `go run ./cmd/server` → port 8080.
2. Apply the new database migration once: `namma-vivasayee-app/supabase/migrations/019_users_phone_index.sql`.
3. Start the website:
   ```bash
   npm install
   npm run dev
   ```
   Open `http://localhost:5175`.

## Going live
* Set `VITE_API_BASE_URL` in `.env` to the backend's public address, then `npm run build` and host `dist/`.
* Add the website's and admin portal's public addresses to `ALLOWED_ORIGINS` in the backend's `.env`
  (for example `https://www.nammavivasayee.in,https://admin.nammavivasayee.in`), or the browser will block their requests.
* In the admin portal's `.env`, set `VITE_WEBSITE_URL` to the website's public address for its "View website" button.
