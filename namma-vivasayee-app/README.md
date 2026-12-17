# Namma Vivasayee | நம்ம விவசாயி

One codebase that ships as an **Android app, an iOS app and a website**, plus a separate **Administrator console**.

| Part | Technology | Folder |
| --- | --- | --- |
| Mobile app (Android / iOS) | Capacitor 6 wrapping the React app | `frontend/android`, `frontend/ios` |
| Frontend | React 18 + Vite 5 + React Router + axios | `frontend/src` |
| Farming & Book My Slot | **your own HTML/CSS/JS, byte-for-byte unchanged** | `frontend/public/vivasayam` |
| Backend API | Go 1.22 + Gin | `backend` |
| Database | Supabase PostgreSQL | `supabase/migrations` |
| File storage | Supabase Storage (avatars, logos, trending-media, vivasayam) | — |
| Realtime / OTP / cache | Redis over `rediss://` (TLS) | `backend/internal/app/otp.go`, `h_posts.go`, `h_vivasayam.go` |
| Administrator console | Separate React app (`admin.html`), own login + token, same API | `frontend/src/admin`, `frontend/src/admin-main.jsx`, `backend/internal/app/h_admin.go` |

Full endpoint list, which frontend function calls each one, and every Redis key: **[docs/API.md](docs/API.md)**.

---

## 1. Run everything locally (5 minutes)

```bash
# Database + Redis (runs migrations 001–007 automatically)
docker compose up -d

# Backend
cd backend
cp .env.example .env            # the server reads this file on start; local values: DATABASE_URL=postgres://postgres:postgres@localhost:5432/nammavivasayee?sslmode=disable
                                #               REDIS_URL=redis://localhost:6379/0
go mod tidy                     # downloads modules and writes go.sum
go run ./cmd/server             # → http://localhost:8080

# First administrator (asks for the password; min 10 chars, letters + digits)
go run ./cmd/admin create -email you@yourdomain.in -name "Your Name" -role superadmin

# Frontend
cd ../frontend
npm install
echo "VITE_API_MODE=live" > .env.local       # /api is proxied to :8080 by the dev server
npm run dev                     # → http://localhost:5173   (admin app: http://localhost:5173/admin.html)
```

Photo and logo uploads need a Supabase project even locally: put its `SUPABASE_URL` and service-role key in `backend/.env`.

Without `VITE_API_MODE=live` the frontend runs entirely in the browser (localStorage) so screens can be reviewed
without a server. In that mode only, the admin console accepts `admin@nammavivasayee.in` / `Admin@12345`.
That account does **not** exist on the real server — create real administrators with the CLI above.

## 2. Build the mobile app

```bash
cd frontend
# .env.mobile → set VITE_API_BASE to your deployed API (https://…)
npm run android      # builds, syncs, opens Android Studio  → Run / Build ▸ Generate Signed Bundle
npm run ios          # builds, syncs, opens Xcode (macOS)    → Product ▸ Archive
```

- App id: `in.nammavivasayee.app` (change in `capacitor.config.json` **before** first store upload).
- The mobile build uses hash URLs and relative paths so it loads from the device.
- Add the app origins to the backend: `ALLOWED_ORIGINS=…,https://localhost,capacitor://localhost`
  (`https://localhost` = Android WebView, `capacitor://localhost` = iOS).
- Native extras in `src/native.js`: status-bar colour, Android back button, splash screen. Icons are generated from the yellow logo.

## 3. Deploy to production

1. **Supabase** – create a project, run `supabase/migrations/001_init.sql`, `002_vivasayam.sql`, `003_admin.sql`, `004_sevai.sql`, `005_uzhavan.sql`, `006_content_2026.sql`, `007_accounts.sql`, `008_admin_reviews.sql`, `009_unique_ids.sql` … `015_bms_services.sql`
   in the SQL editor, in that order (they also create the Storage buckets, including the private `voice` bucket). Copy the connection string and the service-role key.
2. **Redis** – any TLS provider (Upstash, Redis Cloud…), **version 6.2 or newer** (captcha and OTP use `GETDEL`). Use the `rediss://` URL.
3. **Backend** – deploy `backend` (Render, Fly.io, Cloud Run, a VM). Set every variable in `.env.example`,
   with `APP_ENV=production`, a long `JWT_SECRET`, SMTP for email OTP, `SMS_WEBHOOK_URL` for mobile OTP,
   the Python gTTS voice service (section 13); mandi prices run on demo data until you set `MANDI_SOURCE=agmarknet` (section 18).
4. **Web** – `npm run build` in `frontend` builds **two apps** into `dist/`: `index.html` (public app) and `admin.html`
   (admin app). Host `dist/` with SPA fallback: send `/admin` and `/admin/*` to `admin.html`, everything else to `index.html`
   (nginx: `location /admin { try_files $uri /admin.html; }` and `location / { try_files $uri /index.html; }`).
   To run the admin app on its own address (e.g. `https://admin.nammavivasayee.in`), deploy the same `dist/` there, open
   `admin.html`, and build the public app with `VITE_ADMIN_URL=https://admin.nammavivasayee.in/admin.html` (and the admin
   app with `VITE_APP_URL=https://nammavivasayee.in/`). Both use the same `VITE_API_BASE`, so every change made in the admin
   app (approvals, offers, content, verification) shows in the public app straight away.
5. **Admin** – run the `cmd/admin create` command once against the production database.

## 4. Farming and Book My Slot (your code, unchanged)

`frontend/public/vivasayam/` holds your `index.html`, `css/style.css`, `js/data.js`, `js/i18n.js`, `js/app.js`
exactly as uploaded. `docs/vivasayam-checksums.txt` lists their SHA-1 so anyone can confirm nothing was edited:

```bash
cd frontend/public/vivasayam && sha1sum index.html css/style.css js/*.js
```

`src/pages/VivasayamHost.jsx` shows that page inside the app and connects it from the outside only:

- replaces `window.getData` with content from `GET /api/vivasayam` (database), then fires your `languageChanged` event;
- your தமிழ்/English toggle and the app's language stay in sync both ways;
- your nav links (Home, Book My Slot, Trending) move the app's tab bar, and the tab bar moves your page;
- login is required, as for the other protected pages.
- a **Request a slot** button is added under the count banner of each service page; it opens the app's booking form
  (centre, date, 2-hour slot, notes). Requests go to Admin → Book My Slot.

Content lives in the tables `viv_categories`, `viv_topics`, `viv_services`, `viv_listings`, `viv_slides`, `viv_kurals`
(English and Tamil in `en` / `ta` JSON columns). `002_vivasayam.sql` is generated from your `data.js`:

```bash
node supabase/seed/generate-vivasayam-sql.cjs   # re-run if you change data.js
```

Administrators edit all of it in **Admin ▸ Content**; the API cache (`viv:data:v1`) is cleared on every save, so the app shows the change at once.

**City filter.** The Book My Slot page gets a searchable *Filter by city* dropdown with checkboxes (cities of all 36 states and
union territories, Tamil names for Tamil Nadu and Puducherry). Each centre's cities are stored in `viv_listings.cities`; the generator
fills them from the English address, and administrators edit them in Admin ▸ Content ▸ Service centres. Centres that serve every
location (for example "Available in all Districts") have no city and are shown unless the person unticks *Also show centres that serve all locations*.

**Note:** the earlier time-slot booking (date / time picker) was removed because your Book My Slot page replaces it.

### Images

Your 33 photos were matched to the image names your `data.js` expects by their subject:

| File | Photo | File | Photo | File | Photo |
| --- | --- | --- | --- | --- | --- |
| farming.webp | #12 | slider1 | #5 | slider2 | #28 |
| slider3 | #26 | slider_plantdiseases | #25 | slider_eatingseeds | #21 |
| slider_homeplants | #23 | slider_feed | #22 | plantdiseases | #10 |
| eatingseeds | #20 | seeds | #24 | homeplants | #11 |
| soildisease | #6 | animalfeed | #13 | livestock | #15 |
| biopesticide | #14 | organic | #30 | flowers | #7 |
| fruits | #8 | vegetables | #29 | fertilizers | #3 |
| dam | #2 | education | #4 | weather | #31 |
| schemes | #19 | market | #32 | jobs | #17 |
| machinery | #9 | futuretech | #16 | herbal | #18 |

- No photo was supplied for **mushroom** or **beekeeping**; your own `onerror` shows `farming.webp` there.
- `eatingseeds.jpg` (#20) carries a stock-photo watermark — replace it before publishing.
- To swap any image: Admin ▸ Content ▸ edit ▸ *Upload new image* (goes to Storage bucket `vivasayam`).

## 5. Administrator console

The admin console is a **separate app** (`frontend/admin.html` → `src/admin-main.jsx`), built and deployed beside the
public app and talking to the same server and database, so its changes appear in the public app immediately. The public
app links to it from the side menu (☰ / More ▸ *Administrator login*); old `/admin` links forward to it. Its layout follows
the LinkedIn style of the public app: top bar with section search and icon tabs (Home, Posts, Farmers, Bookings, Alerts),
a left profile + section card, content in cards, and bottom tabs on phones. In the single-file preview it is published as
`admin.html` next to the app page, so both share the preview's data.

It is a separate login: email + password (bcrypt) + an on-screen captcha,
a 12-hour admin token that is not accepted by user endpoints (and vice-versa), lock-out after 5 wrong passwords
for 15 minutes. The layout, captcha sign-in, control-centre dashboard and the approval screens come from the
admin console you uploaded (`namma-vivasayee-frontend.zip` / `-backend.zip`); this app's own sections are kept beside them.

| Section | What it does |
| --- | --- |
| Dashboard | six control centres (Trending, Farmers, Book My Slot, Promotions, Notifications, Farming content) with live counts, plus tiles for users by role, accounts waiting for approval, e-Sevai, voice questions, feedback, mandi prices, livestock, and the 14-day sign-up chart |
| Trending Vivasayee | every new post waits here (**Pending / Accepted / Rejected**). The card checks the app's upload rule — 1–2 videos of up to 40 seconds each (length read by `ffprobe` on the server), or 1–5 photos — and **Accept** stays off until it is met. Accept / Reject emails the member. Only accepted posts appear in the feed; authors see their own posts marked *Waiting for review* / *Not published*. |
| Farmers & Verification | farmer directory with farmer-card ID, PAN and masked Aadhaar; **Verify Farmer / Revoke** (genuine-farmer badge), **Block / Unblock** (reason required, emailed), and **Export Farmers (Excel)** — a UTF-8 CSV of the whole directory (every page) |
| Book My Slot | members' slot requests (**Request a slot** on each Book My Slot service page). **Accept / Reject** emails the member with the booking ID, service, date, time and centre |
| Promotions & Ads | **requests** from manufacturers / Agri Entrepreneurs (new and edited offers wait for approval), the **published** list, and **Upload Admin Promotion** — official Namma Vivasayee offers with an optional video link, shown first on the Promotions page |
| Notifications & Messages | activity feed (new registrations, posts, promotion requests, bookings, Contact Us messages) with unread count on the bell; Contact Us messages tab |
| Farming Content | categories, guide topics, slider, Thirukkural (English + Tamil) |
| All Users Directory | tabs **Waiting for approval / Active / Rejected / Blocked**, search and role filter. **Accept** or **Reject** new accounts, **Block / Unblock**, and **View / edit** every field of any account (PAN and Aadhaar corrections included; role and ID never change). Reject and block need a reason, which the member sees; the member is emailed. |
| Services & Centers | Book My Slot services & centres (with cities), plus all Farming content |
| Uzhavar Sevai, e-Sevai requests, Feedback & voice questions, Buy & sell listings, Subscribers | this app's own sections, unchanged |
| Activity log | every admin action (PAN / Aadhaar values are never logged) |
| Administrators | super administrators add / deactivate admins |

**Emails.** Decisions are emailed through SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` in
`backend/.env`). The API answers `emailSent: true` only when SMTP is set up and the mail server accepted the message;
without SMTP the email is written to the server log and the screen says it was not sent. The browser preview delivers
these emails to its Demo inbox.

**Database.** Run `supabase/migrations/008_admin_reviews.sql` after 001–007 (Docker runs it automatically on a new
volume). Posts and promotions that already exist are marked *accepted*, so nothing disappears from the feed.

**What was adapted from the uploaded code, and why**

- *Video rule.* The uploaded screen accepted only "exactly 2 videos of at least 40 seconds + 5 photos". The app's upload
  rule (and the server) allows 1–2 videos of **at most** 40 seconds, or 1–5 photos, in one post, so with the uploaded
  rule nothing could ever be accepted. The screen now checks the app's rule. If you want the 2-videos-≥40 s-plus-5-photos
  rule instead, the upload form, `uploadRules.js` and `h_posts.go` must change with it.
- *Emails.* The uploaded server returned `emailSent: true` without sending anything; it now sends the email and reports the truth.
- *Field names.* The uploaded screens and the uploaded server used different names (e.g. `read` vs `is_read`,
  `service_name` vs `service_type`, `videos[]` vs `media[]`); the server now returns the names the screens read.
- *Bookings and notifications* had tables but nothing created them; members' slot requests, registrations, posts,
  promotions and Contact Us messages now create them.
- *Blocking* needs a reason (the member is told why), so the farmers screen asks for one.
- *Verify dialog.* The uploaded dialog showed a made-up farmer-card ID and PAN when a field was empty; it now shows "—".
- `cmd/admin/migrate.go` from the backend zip was not added: it declares a second `main()` in the same package, so the
  server would not compile. Use `psql -f supabase/migrations/008_admin_reviews.sql` (or the Supabase SQL editor).

## 6. Profiles, IDs and OTP

- IDs come from database sequences: farmers `NV-020010…`, manufacturers `MF-005010…`, Agri Entrepreneurs `AE-040010…`.
- **General users do not get a Namma Vivasayee ID**: they sign in with email + OTP, and the app never shows an ID for them
  (the database keeps a hidden internal account key, because other tables refer to members by it). "Forgot ID" tells a
  general user to sign in with their email instead.
- **Account approval:** new farmer, manufacturer and Agri Entrepreneur accounts start as *waiting for approval*. They can
  sign in and use the app, but cannot post on Trending, promotions or buy & sell until an administrator accepts them
  (Admin → Users). Rejected and blocked accounts cannot sign in. Set `ACCOUNT_APPROVAL=off` in `backend/.env` to make new
  accounts active straight away. General users are always active at once.
- Sign-up and login: one 6-digit OTP, random every time, is sent to the registered **email and mobile number**. The app never
  shows or auto-fills it; the person types it from the email or SMS. The screen only says where it was sent (masked).
- Every profile edit needs an OTP sent by SMS or email, as the person chooses (Redis, 5-minute expiry, 60-second resend cooldown).
- **Forgot Namma Vivasayee ID** (link under the sign-in form, route `/recover-id`): email + captcha → OTP to the registered email and mobile →
  the ID is shown and also emailed; "Sign in with this ID" fills the login form. The reply is the same whether or not the
  email is registered, the captcha is single-use (10 minutes), and requests are rate-limited.
- PAN, Aadhaar, NV ID and role are locked by a database trigger — not only by the app.
- All tables have Row Level Security switched on with no public policies; only the Go server (service role) reads them.

**Sending the OTP email with Gmail** (`backend/.env`):

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=youraccount@gmail.com
SMTP_PASS=<16-character app password>     # Google Account → Security → 2-Step Verification → App passwords
MAIL_FROM=Namma Vivasayee <youraccount@gmail.com>
```

Gmail needs 2-Step Verification switched on before it offers app passwords; your normal Gmail password will not work.
**SMS:** set `SMS_WEBHOOK_URL` (and `SMS_WEBHOOK_TOKEN`) to any SMS gateway or a small relay; the server POSTs
`{"to":"+91XXXXXXXXXX","message":"…"}`. Without these settings the server writes the message to its log (local testing only).

**In-browser preview (no server):** a page in the preview cannot reach the internet, so it cannot send real email or SMS.
Instead the OTP (random each time) is delivered to a **Demo inbox** — the envelope button above the language button on the
right. It exists only in preview mode and disappears with `VITE_API_MODE=live`.

## 7. Languages

Five built-in languages: **English** (default), **Tamil, Hindi, Kannada and Malayalam**. The round language button on the right edge
of every page (above the Uzhavar Mitra bot) switches the whole app, the chatbot, voice input and voice-over at once; the sign-in,
sign-up and OTP screens have the same switch.

- English and Tamil text: `src/i18n/strings*.js`. Hindi, Kannada and Malayalam (and Tamil for newer screens): one dictionary per
  language in `src/i18n/dict/<code>.json`, keyed by the English text. They also cover the FAQ, schemes, livestock guide and forms.
- After changing English text: `node scripts/i18n.mjs extract` lists what needs translating (`i18n-work/missing-<lang>.json`),
  `merge <lang> <file>` adds translations, `check` reports coverage (currently 1,675 of 1,675 strings in every language) and
  `prune` removes unused ones.
- Telugu, Marathi, Bengali and Gujarati are offered as extra, machine-translated languages through GTranslate (online only).
- Your Farming / Book My Slot page keeps its own English / Tamil `i18n.js` (unchanged).
- The translations were made with AI assistance and checked automatically for completeness and placeholders; have a native speaker
  review them before launch.

## 8. Trending Vivasayee storage

Uploads go to Supabase Storage (bucket `trending-media`) and the post to Postgres (`posts`, `post_media`); likes, reactions and follows
are in `post_likes`, `post_reactions`, `follows`. Everything is read back from the database on every page load. In the in-browser
preview, uploads are kept in the browser's IndexedDB instead.

## 9. Farming assistant (chatbot)

A round **Uzhavar Mitra** (உழவர் மித்ரா) bot button on every page (bottom-right) opens a chat. A "Hi! I'm Uzhavar Mitra" help-desk greeting pops up by itself once per visit (after the welcome splash) and can be dismissed. The chat that answers only about farming,
land and soil, plantation, irrigation, seeds, weather / season / regional climate, livestock, insects, weeds, trending
farming styles, reservoirs, farm maintenance, fertilizers and pesticides, Book My Slot centres and the app itself.

- **Answers:** Claude, called from the Go server (`backend/internal/app/h_assistant.go`). Rules: `assistant_prompt.md`.
- **Weather:** Google Weather API for the place the user names, their shared location ("Use my location" pin) or their
  profile location, shown as a weather card with a 5-day forecast and "Source: Google Weather".
- **Book My Slot:** answers from the real directory, shown as a card with Call buttons and a link into Book My Slot.
- **Language:** answers in the app's language (English, Tamil, Hindi, Kannada or Malayalam).
- **Voice:** mic button (speech to text) and read-aloud per answer, plus a "read every answer aloud" switch. Uses the
  phone's or browser's own speech engines (no key): `@capacitor-community/speech-recognition` and
  `@capacitor-community/text-to-speech` in the Android / iOS app, the Web Speech API in browsers. Tamil voice needs a
  Tamil text-to-speech voice on the device (Android: Settings → Text-to-speech → Google → install Tamil).

**Keys needed** (put them in `backend/.env`, never in the app):

| Variable | Where to get it |
| --- | --- |
| `ANTHROPIC_API_KEY` | console.anthropic.com → API keys |
| `GOOGLE_MAPS_API_KEY` | Google Cloud console → enable **Weather API** and **Geocoding API** → Credentials → API key (restrict it to those two APIs) |

**Ready answers:** 16 common questions (all five languages, `frontend/src/assistant/faq.js`) are answered instantly without
Claude and are listed under "More questions" in the chat. Edit that file to change them.

In the claude.ai preview (no server) the assistant never calls Claude and does not use any claude.ai account or its limits:
it answers the ready questions and finds Book My Slot centres in the browser, and says other questions are answered in the
installed app. Only the installed app / website calls Claude — from the Go server, with your own `ANTHROPIC_API_KEY`
(billed to that Anthropic API account, separate from any claude.ai subscription).

## 10. Responsive layout

Checked on every page (home, about, contact, sign-in / sign-up, promotions, trending, farming, Book My Slot, profile, admin)
at 320, 360, 390, 600, 768, 834, 1024, 1280, 1440 and 1920 px: no sideways scrolling and no element off-screen.
Phones and tablets (up to 1024 px) use the bottom tab bar; the floating call / WhatsApp / enquiry rail appears only on
wide screens (1360 px and up) where it does not cover content; the chat opens full-screen on phones.
The profile bar (top right) shows photo, full name (company name for manufacturers), role and ID, and opens a menu with
My Profile, My uploads, My listings, My applications and Logout; on narrow phones it shrinks to the photo.

## 11. Editing and deleting your uploads

Owners (farmers and manufacturers) can edit or delete what they posted; the server checks the owner on every change and
deletes the stored photos/videos when a post is removed.

| What | Where in the app | Edit | Delete |
| --- | --- | --- | --- |
| Trending Vivasayee posts | ⋯ menu on your post | title, description | yes (with confirmation) |
| Promotions / offers (manufacturers) | Edit / Delete on your offer | every field | yes |
| Buy & sell listings | Uzhavar Sevai → Buy & sell → My listings | every field, mark sold | yes |
| Ask an expert questions / answers | the question page | question | question and own answers |

Administrators can remove any listing or question from the console.

## 12. Uzhavar Sevai (extra farmer services)

Modelled on the services offered by the Tamil Nadu agriculture department's Uzhavan app and the Nithra Vivasayam app.
Menu "Uzhavar Sevai" (`/sevai`) and a section on the home page:

| Module | What it does | Data managed in |
| --- | --- | --- |
| Market prices | price per kg at markets, change vs. previous day, search by crop or district | Admin → Uzhavar Sevai → Market prices |
| Seed & fertilizer stock | availability at outlets, by district | Admin → Stock |
| Schemes & subsidies | details, eligibility, documents, apply in the app, track status (`NVA-…` numbers) | Admin → Schemes / Applications |
| Buy & sell | produce, machines for rent, land for lease, cattle; photos; call / WhatsApp the seller | owners; Admin → Buy & sell listings |
| Ask an expert | questions with photo; answers from farmers and the "Namma Vivasayee Agri Desk" | Admin → Ask an expert |
| Fertilizer calculator | bags of urea, DAP/SSP and potash for an N:P:K dose and field size | — |
| Tip of the day, announcements | on the Uzhavar Sevai page | Admin → Announcements |

**Before going live, replace the sample data:** the market prices, stock rows, listings and questions in `004_sevai.sql`
are examples for demonstration, not real figures. Check each scheme's text against the official department page linked on it;
scheme rules change. The calculator presets are general starting points — farmers should use their soil-test recommendation.

## 13. Voice everywhere (Google voice-over in five languages)

- **Voice assistant button** (microphone, right edge, every page). Say where to go or what to do, in any of the five languages:
  "market prices", "my farm", "livestock", "schemes", "e-Sevai", "news", "feedback", "read this page" and more
  (`src/components/VoiceAssistant.jsx`). Anything else is handed to Uzhavar Mitra as a question.
- **Read aloud:** "Listen" buttons on pages, cards and chatbot answers, and "read this page" for the whole page.
- **Fill forms by voice:** every e-Sevai text box has a mic button that types what you say.
- **Voice-over engine** (`src/assistant/voice.js`): in the installed app and website the server reads text aloud with
  **Python gTTS** — no API key and no billing (`POST /api/tts`, all five languages; English uses the Indian accent).
  The Go server sends the text to a small Python service (`backend/tts-gtts/app.py`) and caches the MP3 in Redis for 30 days.
  If the service is down, the app falls back to the phone's or browser's own voice.
- **Running the voice service:** `cd backend/tts-gtts && pip install -r requirements.txt && python app.py` (listens on
  127.0.0.1:5005), or `docker compose up -d tts`. Settings in `backend/.env`: `TTS_PROVIDER=gtts`, `GTTS_SERVICE_URL`, and
  optionally `GTTS_SERVICE_TOKEN` (same value as `GTTS_TOKEN` for the service). Keep the service private — only the Go server
  should reach it.
- **About gTTS:** it uses the voice of Google Translate. It is free and needs no key, but it is not an official, supported
  Google API: Google may slow it down or change it, and very heavy use can be blocked. The Redis cache keeps repeated text
  (page read-outs, ready answers) from being sent again. For a guaranteed service later, set `TTS_PROVIDER=google` and add a
  Google Cloud Text-to-Speech key — nothing else changes.
- Speech recognition (what the user says) uses the phone's or browser's own engine for the chosen language.

## 14. e-Sevai: Uzhavan-style forms

Menu Uzhavar Sevai → **e-Sevai services**. Eleven farmer forms, modelled on the services of the Tamil Nadu Agriculture
Department's Uzhavan app: beneficiary registration, input pre-booking, hire farm machinery, soil test booking, register my crop,
report a pest or disease (with photo), crop insurance help, training & demonstration, request an officer visit, free saplings,
and palm tree felling permission.

- One definition drives everything: `frontend/src/data/forms.json` (fields, options, required, patterns).
  `node scripts/i18n.mjs forms` writes `backend/internal/app/forms_spec.json`, which the server uses to validate every request.
- Each request gets an `SR-…` number; members follow it under **My requests** (and can withdraw it while it is waiting).
  Administrators work through them in **Admin → e-Sevai requests** (status and a note the member sees).
- Every form says clearly that it is a request to the Namma Vivasayee agri desk, which helps with the official application —
  it is not itself an official government application.

## 15. Feedback and voice questions

A **Feedback** tab on the right edge of every page: star rating and message (guests too), **Ask by voice** (record up to
2 minutes, listen back, send) and **My questions** (replies from the agri desk, with read-aloud). Recordings are kept in the
private Storage bucket `voice` and are only streamed through the server to the member and to administrators
(**Admin → Feedback & voice questions**, where the desk listens and replies in writing).

## 16. Agri Entrepreneur registration

A fourth account type next to farmer, manufacturer and general user: **Agri Entrepreneur** (`AE-…` IDs) for custom hiring
centres, drone services, input shops, processing units, nurseries and similar businesses. Sign-up asks for enterprise name and
type, stage, state and district, PAN, optional Aadhaar, Udyam and GST numbers, website, description and logo. Entrepreneurs can post
promotions (including a "Farm services" category) and appear in the admin user list and statistics.

## 17. Schemes 2026, farm news, livestock, directory

- **Schemes:** 32 central and Tamil Nadu schemes (`frontend/src/data/schemes-2026.json` → migration 006), with Central / State tabs,
  official links, the sources used and a "check before applying" note where a fact could not be confirmed. Checked on
  12 October 2026, including Tamil Nadu's 2026-27 agriculture budget (6 August 2026); an independent check found and fixed 9 issues.
  Scheme rules change often — review this list every season. Administrators can edit any scheme in all five languages.
- **Farm news** (dashboard section and `/news`): farming-only headlines in the app's language from Google News, filtered on the
  server to farming words and cached in Redis for 30 minutes. Each headline opens the publisher's page. No key needed.
- **Livestock care** (`/sevai/livestock`): vaccination schedules for cattle & buffalo, sheep & goats, poultry and pigs, deworming,
  farm care, the 1962 helpline and NADCP — each row links to its source (NDDB, TNAU/TANUVAS, DAHD, CIRG, ICAR). **My animals**
  keeps each animal's vaccinations and shows what is due or overdue. Always follow the local veterinarian; schedules differ between sources.
- **Directory** (`/sevai/directory`): agri officers and visit days, veterinary help, FPO products, reservoir levels, organic sellers.
  The entries shipped are **samples** — replace them in Admin → Uzhavar Sevai → Directory.

## 18. Mandi prices by state, district and market

- `/sevai/prices` → **Mandi prices**: filter by state, district and market, search a crop, see min / max / modal price per kg and
  the change from the previous day, and open a 7-day trend for any row. The older tab keeps the admin-managed Uzhavar Sandhai prices.
- **Default: demo prices (`MANDI_SOURCE=demo`).** No API key and no data.gov.in / Aadhaar sign-up needed. Prices come from a CSV file:
  the built-in `backend/internal/app/data/sample_mandi_prices.csv` (15 Tamil Nadu markets, marked DEMO ONLY), or your own file
  named in `MANDI_DEMO_CSV`. They are **not real market prices**: the price pages, the My Farm dashboard and the chatbot all say
  "demo prices". The newest date in the file is shown as today (`MANDI_DEMO_ROLL=on`), and for any market and crop with fewer days
  in the file, the missing days of the last week are filled within ±6% of its newest price so the 7-day charts work — the same
  numbers on every load. Days that are in the file are used as they are, so a file with real history shows that history.
  Edit the CSV and press **Admin → Uzhavar Sevai → Mandi prices source → Reload demo file** (or restart the server).
- The in-browser preview uses the same CSV and the same rules, so it shows the same prices as the server.
- **Real prices later:** set `MANDI_SOURCE=agmarknet` and `DATA_GOV_IN_API_KEY` (Agmarknet daily prices from data.gov.in). The demo
  rows are removed and real rows are loaded every `AGMARKNET_REFRESH_HOURS`. The resource IDs used are
  `9ef84268-d588-465a-a308-a864a43d0070` (today) and `35985678-0d79-46b4-9ed6-6f13308a1d24` (history; not confirmed from here).

## 19. My Farm dashboard (Redis)

A separate dashboard per member (`/my-farm`, also "my farm" by voice):

- **Prices I follow:** up to 6 vegetables or fruits in the member's market area, today's price, 7-day change, week high / low and
  the best market today, plus a **7-day comparison chart** (one line per crop, hover for values, Chart / Table switch, "Listen").
- Vaccinations due for the member's animals, their e-Sevai requests, registered crops and scheme applications.
- Redis: the followed list (`wl:{id}`), the market area (`fp:{id}`), per-day price averages (`mp:{state}|{district}|{crop}`) and the
  finished dashboard (`dash:{id}`, 15 minutes). If Redis is emptied, everything is rebuilt from Postgres on the next visit.
- The prices are labelled **demo prices** while `MANDI_SOURCE=demo` (the default), on the server and in the preview.

## 20. Millets, nuts & sprouts

A dashboard widget ("Know your millets, nuts & sprouts") and a page (`/sevai/foods`, also in Uzhavar Sevai and by voice):

- **Millets:** eight millets with protein, fibre, iron, calcium and energy per 100 g (ICAR-IIMR 2023, based on the National
  Institute of Nutrition tables) and Tamil Nadu seasons, duration, yield and soil notes (TNAU Agritech).
- **Nuts & oilseeds:** groundnut, gingelly and cashew — nutrients where TNAU publishes them, and growing facts for Tamil Nadu;
  NIN's advice of about 35 g of nuts and seeds a day.
- **Sprouts:** how to sprout at home and food-safety advice (cook sprouts thoroughly; the US FDA advises children, older adults,
  pregnant women and people with weak immunity not to eat raw or lightly cooked sprouts).
- Every fact links to its source. No verified figures were found for cashew, almond, walnut or coconut nutrients, so none are shown.
  Content: `frontend/src/data/foods.json` (translated through the dictionaries like the rest of the app).

## 21. Logo, icons and contact details

- **Logo:** `frontend/public/media/logo-en.jpg` (English wordmark) is used by default — splash screen, header, footer, sign-in page,
  admin console, browser tab — and `logo-ta.jpg` (Tamil wordmark) replaces it everywhere when the app language is Tamil
  (`logoFor(lang)` in `src/data/content.js`). The Android and iOS app icons use the English logo.

- One icon set for every Uzhavar Sevai module, e-Sevai service and dashboard widget: `frontend/src/components/AgriIcons.jsx`,
  shown on the same brand-green badge.
- Contact details are in `frontend/src/data/content.js` (`CONTACT`) and the social links in `components/AppHeader.jsx` (`SOCIAL`):
  phone / WhatsApp +91 81484 02208, nammavivasayee30@gmail.com, YouTube, Instagram and Facebook.

## 22. Chatbot knowledge base (RAG)

Uzhavar Mitra answers from a **verified knowledge base** before general knowledge, and shows its sources under the answer.

**What is in it** (`backend/internal/app/data/knowledge/`, 70 passages, plus 24 generated from `agronomy.json` — 94 in all):

| File | Passages | From |
| --- | --- | --- |
| `Crop_Guide_Extracts.csv`, `Variety_Stats.csv`, `Sorghum_Yields.csv`, `Irrigation_Comparisons.csv`, `Irrigation_Notes.csv`, `Machinery_Extracts.csv` | 38 | Your *Namma Vivasayee Agriculture CSV Data Pack* (Tamil Nadu Crop Production Guide extracts), unchanged except the byte-order mark |
| `Dataset_Sources.csv` | 14 | The pack's register of official data sources (AGMARKNET, DES, IMD, Soil Health Card, FAOSTAT …) |
| `Verified_Web_Facts.csv` | 18 | Read on the official pages on 26 Oct 2026: TNAU agro-climatic zones (7 zones) and soil types (5), ICAR, TNAU, and TNAU Agritech cross-checks of rice varieties |
| `manifest.csv` | — | One line per file: source label, title columns, how it was verified |
| `synonyms.json` | — | Farmers' words in Tamil, Hindi, Kannada, Malayalam and local English → the English words in the files |

**How it works.** For each question the server ranks every passage with BM25 keyword ranking (no embedding
service and no extra API key), puts the best five in the prompt with labels `[K1]`, `[K2]` …, and also offers the
model a `search_knowledge_base` tool for follow-up searches. The model must cite a label after every fact it takes
from a passage, give both values when sources disagree, and repeat cautions (e.g. "costs may be outdated"). The
reply returns `sources` — only the passages actually cited — and the app shows them under the answer with the link
and the verification note. Citation labels are not read aloud. The browser preview uses the same files and the
same ranking (`frontend/src/assistant/knowledge.js`) and answers by quoting the best passages with their sources.

**Verification status — read before you rely on it**
- The crop-guide PDFs on tnagriculture.in could not be opened from the build workspace, so the data-pack values are
  marked "not re-checked against the PDF". Open the PDFs and confirm them before telling farmers they are verified.
- Cross-checks against TNAU Agritech: ADT 37 matches (105 days, 6,200 kg/ha); **CO 51** differs slightly
  (6,641 in the pack vs 6,623 kg/ha on TNAU Agritech); **ADT 36** differs (5,500 vs 4,000 kg/ha); **ADT 43** —
  two TNAU pages disagree (5,900 and 5,500 kg/ha). The chatbot quotes both values.
- `https://icar.org.in/` itself could not be opened from the build workspace; the ICAR facts come from its
  "organisation, functions and duties" page (icar.org.in/node/6702).
- Implement costs are the guide's approximate figures and may be outdated; irrigation figures are trial results.

**Adding knowledge.** Add a CSV with a `source_url` (or `url`) column, then either add a line for it to
`manifest.csv` and rebuild, or put it in a folder named by `KNOWLEDGE_DIR` (read at server start, no rebuild).
Rows without a source URL are skipped. Use a `content` column for free text, or any columns — they become
"Column name: value" text. `GET /api/knowledge/search?q=…` shows what the chatbot would find.

## 23. Chatbot farm tools — fertilizer, irrigation, crop plan, subsidy application

Uzhavar Mitra can now work things out for the farmer, not only quote passages. The model calls server-side tools;
every number is computed in code (`backend/internal/app/agronomy.go`) from `backend/internal/app/data/agronomy.json`
(TNAU Agritech values, each with its source link, checked 26 Oct 2026). The answer comes with a card.

| Ask (any of the 5 languages) | Tool | Card |
| --- | --- | --- |
| "Fertilizer for 2 acres of short-duration paddy" | `calculate_fertilizer` | N·P₂O₅·K₂O for the area; urea, DAP or SSP, MOP in kg and bags (DAP's nitrogen is counted); split doses with timing; source. Soil-test values (kg/ha) can replace the blanket dose |
| "How often to irrigate 1 acre of sugarcane, sandy soil, planted 1 Jan?" | `plan_irrigation` | stages, critical stages, season water in litres, drip vs surface trial, dates when the source gives fixed intervals |
| "Plan 2 acres in Thanjavur: rice in June then groundnut in December" | `plan_crop_cycle` | zone, sowing → harvest dates, season (Kuruvai, Samba …), seed, fertilizer, water, guide-average yield, gaps/overlaps |
| "Which subsidies for drip?" | `find_schemes` | schemes 2026 with benefit, eligibility, official link |
| "Apply for the drip subsidy" | `prepare_scheme_application` | an editable form filled from the profile. **Nothing is sent until the farmer taps Submit** (then `POST /api/sevai/schemes/{id}/apply`); signed-out users see "Sign in to submit" |

The same calculators are public at `POST /api/farm/fertilizer`, `/api/farm/irrigation`, `/api/farm/crop-plan`
(600 / hour per IP) and the Uzhavar Sevai fertilizer calculator now uses the same verified presets. The browser
preview runs the same calculators in JavaScript (`frontend/src/assistant/agronomy.js`, identical results on 36 test
cases) with a simple rule-based reader instead of the AI model.

**What it will not guess:** banana fertilizer (TNAU page unreadable → "insufficient evidence", asks for soil-test
values); rice P₂O₅ timing (not stated by TNAU); groundnut figures (TNAU does not say whether they are oxides);
sugarcane (TNAU pages disagree — all three doses are offered with sources); crops without fixed irrigation
intervals get stage advice but no dates. The earlier maize preset (250:75:75) had no source and was replaced with
TNAU's 135:62.5:50 (irrigated) and 150:75:75 (hybrid).

## 24. LinkedIn-style layout

The whole app follows the LinkedIn app's structure in Namma Vivasayee's own colours and logo:
- **Top bar**: logo, one search box for pages, Uzhavar Sevai tools, farming guides, Book My Slot services and schemes
  (matches English and Tamil words), icon navigation with labels (Home, Trending, Farming, Book My Slot, Uzhavar Sevai, Offers),
  **Me** (profile menu with language and sign-out) and **More** (side menu with contact details, *Follow us* and the
  administrator login). Signed-out visitors see *Join now* and *Sign in*.
- **Home** is a feed: profile (or welcome) card and shortcuts on the left; *Start a post* (Video, Photo, Ask an expert)
  and the posts of farmers and manufacturers with Like, Share and Send (WhatsApp), with suggestion cards for services,
  farming guides, offers and millets in between; farm news, Uzhavar Sevai tools, today's Thirukkural and small links on
  the right. Likes and follows are the same as on the Trending page; posts the administrator approves appear in the feed.
- **Inner pages** open with a white header card (cover photo, page icon, title, actions) on a light background.
- **Phones**: your photo (or the logo) opens the side menu, the search fills the top bar, and the bottom tabs are
  Home, Trending, Post, Book Slot and Sevai. Tablets use the top icon bar.
- Code: `src/styles/linkedin.css`, `components/AppHeader.jsx`, `components/GlobalSearch.jsx`, `components/TabBar.jsx`,
  `components/PageHead.jsx`, `pages/Dashboard.jsx`, text in `src/i18n/strings4.js` (+ ta/hi/kn/ml dictionaries).

## 25. Book My Slot — Category → Service → Product → Request for a Slot

Book My Slot runs in the app (`frontend/src/bms/`), in four levels, for all **14 categories** (`viv_services`):

| Level | Address | Shows |
| --- | --- | --- |
| 1 Category | `/book-slot` | the 14 categories, each with its number of services and products |
| 2 Service | `/book-slot/<category>` | the category's services as cards (e.g. Farming Equipment Rental → Tractors, Rotavators…, Harvesters, Sprayers…) |
| 3 Product | `/book-slot/<category>/<service>` | only that service's products (e.g. Tractors → 24 HP, 45–50 HP, 75 HP) with picture, provider, price |
| 4 Details | `/book-slot/<category>/<service>/<product>` | picture, name, provider, type, availability, every price the product has (rental / per day / per acre / purchase / sale / wholesale), pack size, description, specifications, booking conditions, service areas — and **Request for a Slot** directly below |

The request form opens with the category, service, product and action (Rent / Buy / Book service / Book a test)
filled in. The server checks that the product belongs to that category and service, is active and not already booked
for the same date and slot, saves the request (`bookings` + `bms_service_id`, `bms_service_name`), notifies the
administrators and the farmer, and the app shows **"Request sent successfully!"** with the request ID the server
returned. The request appears in Admin ▸ Book My Slot ▸ Slot requests with category › service and product.

**Services** were not in the project before (products pointed straight at a category), so they were added as data:
`bms_services` (migration `015_bms_services.sql`, generated from `frontend/src/data/bms-services.json` by
`node scripts/gen-bms-services-sql.mjs`). The 140 existing products are grouped into **66 services** by
what each product is; no product, price or detail was added or changed. Administrators edit services (add, rename,
delete when empty) and move products between services in Admin ▸ Book My Slot ▸ Product & Service Catalogue; every
product form now has a *Service* field limited to the product's category.

**Pictures.** All 140 product photos were checked one by one: 38 show the actual item; the others are unrelated stock
photos (e.g. a cake for rice milling, a bear for napier slips, a cat for a disc harrow). Those products show a drawn
illustration — the category's colours, an icon of the kind of item and the product's name — marked "Illustration —
photo to be added", until an administrator uploads a real photo in the catalogue (the photo then replaces it).

## 26. Home in the Airtel Thanks style

Home follows the Airtel Thanks app's layout in Namma Vivasayee's colours: a greeting band ("Hi, Murugan"), an
account card (Namma Vivasayee ID, role, place, slot requests waiting / confirmed — from the server, My Farm, Request
for a Slot), **short widgets** (one-tap round-cornered shortcuts: Book My Slot, market prices, schemes, fertilizer
calculator, ask an expert, my slot bookings, Trending, and *More* for livestock, buy & sell, seed stock, millets,
farming guides), the 14 Book My Slot categories as round widgets, offer banners, posts from farmers, farm news and
today's Thirukkural. Code: `pages/Dashboard.jsx`, `pages/home-thanks.css`.

## Folder map

```
backend/
  cmd/server        API entry point
  cmd/admin         create / reset administrators
  internal/app      handlers, auth, OTP, Redis, storage, admin
frontend/
  src/api           axios clients (index.js, auth.js, vivasayam.js, admin.js, demoServer.js)
  src/pages         dashboard, auth, profile, trending, promotions, contact, about, VivasayamHost
  src/admin         administrator console
  src/assistant     farming chatbot (chat window, voice engine, cards, preview mode)
  src/i18n          languages: strings, dictionaries (dict/*.json), language list
  src/data          schemes-2026.json, livestock.json, forms.json (e-Sevai forms), commodities.json
  scripts/i18n.mjs  translation tooling (extract / merge / check / prune / forms)
  public/vivasayam  your unchanged Farming / Book My Slot code + images
  android, ios      Capacitor native projects
supabase/
  migrations        001_init, 002_vivasayam, 003_admin, 004_sevai, 005_uzhavan, 006_content_2026, 007_accounts
  seed              generators: 002 from data.js; 004 (sevai-seed.py → sevai-seed.json → 004_sevai.sql);
                    006 (frontend/src/data/schemes-2026.json + directory-seed.json + dictionaries → 006_content_2026.sql)
  local             storage stub for docker-compose
docs/API.md         API, client mapping, Redis keys
```
