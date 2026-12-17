# Namma Vivasayee API reference

Base URL: your Go/Gin server (e.g. `https://api.example.com`). All bodies are JSON unless marked *multipart*.
Every reply has `success: true|false`; errors carry `message` (plain English, safe to show). `GET /api/vivasayam` is the one
exception: it returns the content object directly.

Authentication
- **App users**: `Authorization: Bearer <token>` — token from `verify-otp`, valid 30 days.
- **Administrators**: `Authorization: Bearer <admin token>` — token from `/api/admin/login`, valid 12 hours.
  Admin tokens and user tokens are not interchangeable.

Where the frontend calls each endpoint is listed in the last column (all under `frontend/src/`).

## Sign-in and sign-up (`role` = `general` | `farmer` | `manufacturer` | `entrepreneur`)

| Method | Path | Body | Reply | Client |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/{role}/register` | registration fields (below) | `{ message, sentTo: { email, phone } }` | `api/auth.js → register` |
| POST | `/api/auth/{role}/login` | `{ email, nv_id? , mf_id? }` | `{ message, sentTo: { email, phone } }` | `api/auth.js → login` |
| POST | `/api/auth/{role}/verify-otp` | `{ email, otp, context: "register"|"login" }` | `{ token, user }` | `api/auth.js → verifyOtp` |
| POST | `/api/auth/{role}/resend-otp` | `{ email }` | `{ message, sentTo }` (429 within 60 s) | `api/auth.js → resendOtp` |
| POST | `/api/upload/{logo|avatar|listing|question}` | *multipart* `file` (JPG/PNG/WEBP ≤ 5 MB); `listing` / `question` go to bucket `market` | `{ url }` | `api/auth.js → upload`, `sevaiAPI.uploadPhoto` |
| GET | `/api/captcha` | — | `{ id, image }` (PNG data URL, 5 characters, single use, 10 min) | `api/sevai.js → recoverAPI.captcha` |
| POST | `/api/recover/id` | `{ email, captchaId, captcha }` | `{ message }` — same reply whether or not the email is registered; OTP goes to the registered email and mobile | `recoverAPI.start` |
| POST | `/api/recover/id/verify` | `{ email, otp }` | `{ nvId, role, name }` and the ID is also emailed (general users: `nvId: null` and an email explaining they sign in with email only) | `recoverAPI.verify` |

The same code is sent to the registered **email (SMTP)** and **mobile number (SMS webhook)**; `sentTo` holds the masked addresses.
The code is never part of any API reply. If SMTP / SMS are not configured, the server writes the message to its log (for local testing).

Registration fields
- general: `name, email, phone`
- farmer: `name, farmer_id, phone, email, address, pan, aadhaar?, profile_photo?`
- manufacturer: `manufacturer_name, company_name, company_location, email, phone, phone2?, gst_number, pan_number, aadhaar?, service, company_logo, profile_photo?, company_description?`

## My Profile (signed-in user)

| Method | Path | Body | Reply | Client |
| --- | --- | --- | --- | --- |
| GET | `/api/me` | — | `{ user }` | `api/index.js → profileAPI.me` |
| POST | `/api/me/edit-otp` | `{ channel: "phone"|"email" }` | `{ channel, sentTo }` — code goes only to that channel | `profileAPI.requestEditOtp` |
| POST | `/api/me/edit-verify` | `{ otp }` | `{ editToken, expiresIn: 600 }` | `profileAPI.verifyEditOtp` |
| PUT | `/api/me` | `{ editToken, changes: { … } }` | `{ user }` — 403 if PAN / Aadhaar / NV ID change | `profileAPI.update` |

`user`: `{ role, nvId, name, email, phone, phone2, farmerId, location, companyName, gst, pan, aadhaar, service, description, avatarUrl, logoUrl, status, createdAt }`

## Vivasayam (Farming) and Book My Slot

| Method | Path | Reply | Client |
| --- | --- | --- | --- |
| GET | `/api/vivasayam` | `{ thirukkurals, gallerySlides, categories, topics, bookingServices[ { …, listings[ { id, cities[], en, ta } ] } ] }` — same shape as `defaultData` in `public/vivasayam/js/data.js`. Cached in Redis (`viv:data:v1`, 1 h, cleared on every admin edit). | `api/vivasayam.js → vivasayamAPI.get`, pushed into the page by `pages/VivasayamHost.jsx` |

**Book My Slot city filter.** Each service centre (`viv_listings.cities`, text[]) lists the Indian cities it is in.
The app adds a searchable *Filter by city* checkbox dropdown to the Book My Slot page (36 states / UTs, `frontend/src/data/india-cities.json`)
and filters the centres before handing them to the page, so your page files stay unchanged.

## Trending Vivasayee (signed-in)

| Method | Path | Body | Reply | Client |
| --- | --- | --- | --- | --- |
| GET | `/api/posts` | — | `{ posts, stats, followers, mine: { likes[], reacts{key:emoji}, follows[] } }` — accepted posts, plus the caller's own posts with `status` `pending` / `rejected` | `api/index.js → trendingAPI.list` |
| POST | `/api/posts` | *multipart* `kind` (`video`|`photo`), `title`, `desc`, `files[]` (≤ 2 videos ≤ 40 s, or ≤ 5 photos) | `{ post }` with `status: "pending"` — waits for Admin → Trending Vivasayee. Video length (ffprobe) is stored in `post_media.duration`. | `trendingAPI.create` |
| PUT | `/api/posts/{key}` | `{ title, desc }` — owner only | `{ post }` | `trendingAPI.update` |
| DELETE | `/api/posts/{key}` | — owner only; also deletes the stored files | `{}` | `trendingAPI.remove` |
| POST | `/api/posts/events` | `{ type: "view"|"like"|"react"|"follow", key, id, emoji?, delta: 1|-1 }` | `{}` | `trendingAPI.event` |
| GET | `/api/live?token=<user token>` | Server-Sent Events: every event above, plus the poster's `by` | — | `lib/realtime.js → subscribeLive` |

Realtime path: handler → Redis `PUBLISH nv:live` → every Gin instance's `/api/live` subscriber → browser / app.

## Promotions, contact, newsletter

| Method | Path | Body | Reply | Client |
| --- | --- | --- | --- | --- |
| GET | `/api/promotions` | — (token optional) | `{ promotions }` — accepted offers, official ones first (`official: true`, `videoUrl`, empty `mfId`); with a token, also the caller's own offers with `status` | `promotionsAPI.list` |
| POST | `/api/promotions` | `{ title, text?, category, discount (1–90), validTill (YYYY-MM-DD), code? }` — manufacturers / Agri Entrepreneurs | `{ promotion }` with `status: "pending"` | `promotionsAPI.create` |
| PUT | `/api/promotions/{id}` | same fields as POST — owner only; the edited offer goes back to `pending` | `{ promotion }` | `promotionsAPI.update` |
| DELETE | `/api/promotions/{id}` | — owner only | `{}` | `promotionsAPI.remove` |
| POST | `/api/contact` | `{ name, email, phone?, topic, message, nvId? }` | `{ ticketId }` | `contactAPI.send` |
| POST | `/api/newsletter` | `{ email }` | `{}` | `newsletterAPI.subscribe` |
| POST | `/api/bookings` | `{ serviceId, centreId?, date (today … +90 days), time ("09:00–11:00" | "11:00–13:00" | "14:00–16:00" | "16:00–18:00"), notes? }` — signed-in, approved accounts; service and centre names are taken from the directory | `{ booking: { id "BK-…", serviceName, location, date, time, status } }` | `bookingsAPI.create` |
| GET | `/api/bookings` | — | `{ bookings }` — the caller's own requests with `status` and `reviewNote` | `bookingsAPI.mine` |

## Administrator console (`/admin` in the app)

| Method | Path | Notes | Client (`api/admin.js`) |
| --- | --- | --- | --- |
| POST | `/api/admin/login` | `{ email, password }` → `{ token, admin }`. 5 wrong passwords lock that email for 15 min (Redis). | `login` |
| GET | `/api/admin/me` | current administrator | `me` |
| GET | `/api/admin/stats` | counts + 14-day sign-ups, plus `pendingVideos`, `pendingPromotions`, `pendingBookings`, `unreadNotifications`, `verifiedFarmers` | `stats` |
| GET | `/api/admin/users?q=&role=&status=&page=` | 50 per page, waiting accounts first; `{ items, total, counts: { pending, active, rejected, blocked } }` | `users` |
| GET | `/api/admin/users/{nvId}` | every field of the account, `reviewedBy`, `reviewedAt` | `user` |
| PUT | `/api/admin/users/{nvId}` | `{ changes: { name, email, phone, phone2, farmerId, location, companyName, gst, pan, aadhaar, service, description, udyam, website, stage, district, state } }` — validated like sign-up; role / ID / status refused | `updateUser` |
| PATCH | `/api/admin/users/{nvId}` | `{ status: "pending"|"active"|"rejected"|"blocked", note }` — `note` required for rejected / blocked; member is emailed. Rejected and blocked users cannot sign in or use the API; pending users cannot post (Trending, promotions, listings → 403) | `setUserStatus` |
| GET | `/api/admin/content/{entity}` | entity = `categories`, `topics`, `services`, `listings`, `slides`, `kurals` | `content` |
| PUT | `/api/admin/content/{entity}/{id}` | create or update: `{ sort, en:{…}, ta:{…}, image?, icon?, tag?, category_id?, service_id?, cities?[] }` (`cities` for listings; empty = serves every location) | `saveContent` |
| DELETE | `/api/admin/content/{entity}/{id}` | deleting a category / service also deletes its topics / centres | `deleteContent` |
| POST | `/api/admin/upload` | *multipart* `file` → Supabase Storage bucket `vivasayam` → `{ url }` | `upload` |
| GET / DELETE | `/api/admin/promotions`, `/api/admin/promotions/{id}` | published (accepted) promotions; remove | `list`, `remove` |
| PATCH | `/api/admin/farmers/{nvId}/verify` | `{ verified }` — farmers only → `{ verified }` | `verifyFarmer` |
| GET | `/api/admin/videos?status=pending|accepted|rejected` | `{ items[ { id, nv_id, user_name, user_email, role, title, description, status, videos[{url,duration}], photos[{url}], created_at, reviewed_at, reviewed_by, review_note } ], total }` | `getVideoSubmissions` |
| POST | `/api/admin/videos/{key}/review` | `{ status: "accepted"|"rejected", note? }` → `{ emailSent }` | `reviewVideo` |
| GET | `/api/admin/promotion-requests` | members' offers (not official), pending first: `{ items[ { id, mf_id, user_name, user_email, company, title, details, category, discount, valid_till, code, status, … } ] }` | `getPromotionRequests` |
| POST | `/api/admin/promotion-requests/{id}/review` | `{ status: "accepted"|"rejected", note? }` → `{ emailSent }` | `reviewPromotionRequest` |
| POST | `/api/admin/official-promotions` | `{ title, company?, category, discount (1–90), validTill, code?, details?, videoUrl? }` → `{ id "PR-OFF-…" }`, published at once | `createOfficialPromotion` |
| GET | `/api/admin/bookings?status=pending|accepted|rejected` | `{ items[ { booking_id, nv_id, user_name, user_email, user_phone, service_name, booking_date, booking_time, location, notes, status, … } ] }` | `getBookingRequests` |
| POST | `/api/admin/bookings/{id}/review` | `{ status: "accepted"|"rejected", note? }` → `{ emailSent }`; the email has booking ID, service, date, time and centre | `reviewBooking` |
| GET | `/api/admin/notifications` | latest 100: `{ items[ { id, type (farmer|video|booking|promo|message|system), title, message, link, read, created_at } ], unread }` | `getNotifications` |
| PATCH / POST | `/api/admin/notifications/{id}/read`, `/api/admin/notifications/read-all` | mark read | `markNotificationRead`, `markAllNotificationsRead` |
| GET / DELETE | `/api/admin/posts`, `/api/admin/posts/{key}` | moderation | `list`, `remove` |
| GET | `/api/admin/messages`, `/api/admin/subscribers`, `/api/admin/audit` | read-only | `list` |
| GET / POST | `/api/admin/admins` | super administrators only | `list`, `createAdmin` |
| PATCH | `/api/admin/admins/{id}` | `{ active }` — super administrators only | `setAdminActive` |

Every admin change is written to `admin_audit_log` and shown under **Activity log**. `emailSent` is `true` only when SMTP
is configured and the mail server accepted the message; otherwise the email is written to the server log.

## Uzhavar Sevai (`api/sevai.js → sevaiAPI`)

Public (a token is optional; with one, `listings?mine=1` returns your own listings):

| Method | Path | Query / body | Reply |
| --- | --- | --- | --- |
| GET | `/api/sevai/prices` | `q`, `district`, `category` | `{ prices }` (today, previous, change) |
| GET | `/api/sevai/stock` | `q`, `district`, `type` | `{ stock }` |
| GET | `/api/sevai/schemes` | — | `{ schemes }` (en / ta text, department, link) |
| GET | `/api/sevai/announcements` | — | `{ announcements }` |
| GET | `/api/sevai/listings` | `kind`, `district`, `q`, `mine=1` | `{ listings }` |
| GET | `/api/sevai/questions` | `q` | `{ questions }` |
| GET | `/api/sevai/questions/{id}` | — | `{ question, answers }` |

Signed in (owner checks on every change):

| Method | Path | Body | Reply |
| --- | --- | --- | --- |
| POST / PUT | `/api/sevai/listings`, `/api/sevai/listings/{id}` | `{ kind, category, title, description, price, price_unit, quantity, district, village, phone, photos[], status }` | `{ listing }` |
| DELETE | `/api/sevai/listings/{id}` | — | `{}` |
| POST / PUT | `/api/sevai/questions`, `/api/sevai/questions/{id}` | `{ crop, title, body, photo }` | `{ id }` |
| DELETE | `/api/sevai/questions/{id}` | — | `{}` |
| POST | `/api/sevai/questions/{id}/answers` | `{ body }` | `{}` |
| DELETE | `/api/sevai/answers/{id}` | — | `{}` |
| POST | `/api/sevai/schemes/{id}/apply` | `{ name, phone, district, land_acres?, crop?, note? }` | `{ application }` (`NVA-…`) |
| GET | `/api/sevai/applications` | — | `{ applications }` |

Administrator (`api/admin.js`):

| Method | Path | Purpose |
| --- | --- | --- |
| GET / POST / PUT / DELETE | `/api/admin/sevai/{prices|stock|schemes|announcements}[/{id}]` | manage the data |
| GET, PATCH | `/api/admin/applications`, `/api/admin/applications/{id}` `{ status, status_note }` | review scheme applications |
| GET, DELETE | `/api/admin/listings[/{id}]` | moderate buy & sell |
| GET, DELETE | `/api/admin/questions[/{id}]` | moderate questions |
| POST | `/api/admin/questions/{id}/answers` `{ body }` | answer as "Namma Vivasayee Agri Desk" |

## Voice, news, mandi prices, directory (public; `api/uzhavan.js`)

| Method | Path | Body / query | Reply |
| --- | --- | --- | --- |
| POST | `/api/tts` | `{ text (≤ 3,000 chars), lang: en|ta|hi|kn|ml }` | `audio/mpeg` (Python gTTS service by default, or Google Cloud TTS with `TTS_PROVIDER=google`; `X-Cache: hit|miss`) |
| GET | `/api/news` | `lang=en|ta|hi|kn|ml` | `{ lang, items: [{ title, url, source, published }], updated }` |
| GET | `/api/mandi/meta` | — | states, districts, markets and commodities present, last import |

Mandi replies carry `live: false` while the server uses demo prices (`MANDI_SOURCE=demo`, the default); the app then labels every price as a demo price. `live: true` only with `MANDI_SOURCE=agmarknet` and a data.gov.in key.

| GET | `/api/mandi/prices` | `state, district, market, commodity, q` | `{ prices: [{ state, district, market, commodity, variety, grade, min, max, modal, prev, prevDate, … }] }` (₹ per quintal) |
| GET | `/api/mandi/trend` | `state, district?, market?, commodity, days (2–30, default 7)` | `{ commodity, points: [{ date, avg, min, max, n }], source: redis|postgres }` |
| GET | `/api/directory` | `kind, district` | officers, vets, FPO products, reservoirs, organic sellers |
| POST | `/api/feedback` | `{ rating 1–5?, category, message?, page, lang }` (guests allowed) | `{}` |

## Signed-in services

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/requests/{service}` | e-Sevai form (validated against `forms_spec.json`) → `{ request: { id: "SR-…" } }` |
| GET | `/api/requests` | my requests with status and desk note |
| POST | `/api/requests/{service}/{id}/withdraw` | withdraw while submitted / under review |
| POST | `/api/upload/form` | photo for a form (pest report) → `{ url }` |
| POST | `/api/voice-queries` | *multipart* `audio` (webm/ogg/mp4/m4a), `duration`, `lang`, `topic` → `{ query: { id: "VQ-…" } }` |
| GET | `/api/voice-queries`, `/api/voice-queries/{id}/audio` | my questions and replies; stream my own recording |
| GET / POST / PUT / DELETE | `/api/animals[/{id}]` | livestock register |
| POST / DELETE | `/api/animals/{id}/vaccinations[/{vid}]` | vaccination records |
| GET | `/api/farm/dashboard` | My Farm dashboard (watchlist trends, best market, animals, requests, applications) |
| PUT | `/api/farm/watchlist` | `{ commodities: [≤ 6], state, district, market }` |

Administrator additions: `GET /api/admin/requests`, `PATCH /api/admin/requests/{id}` `{ status, status_note }`,
`GET /api/admin/feedback`, `PATCH /api/admin/feedback/{id}`, `GET /api/admin/voice-queries`,
`GET /api/admin/voice-queries/{id}/audio`, `POST /api/admin/voice-queries/{id}/reply` `{ reply }`,
`GET /api/admin/mandi/status` (includes `demo`), `POST /api/admin/mandi/import` (re-reads the demo CSV in demo mode), and `/api/admin/sevai/directory[/{id}]`
(schemes now also take `level`, `hi`, `kn`, `ml`, `sources`, `verify`).

## Farming assistant (chatbot)

| Method | Path | Body | Reply | Client |
| --- | --- | --- | --- | --- |
| POST | `/api/assistant/chat` | `{ messages: [{ role: "user"\|"assistant", content }], lang: "en"\|"ta", location?: { lat, lng } }` — sign-in optional (adds the user's role and profile location) | `{ reply (Markdown), cards: [{ type: "weather"\|"centres"\|"fertilizer"\|"irrigation"\|"cropplan"\|"application", data }] }` | `api/assistant.js → assistantAPI.chat` |

How it answers: Claude (Anthropic Messages API, model `ANTHROPIC_MODEL`) with the rules in
`backend/internal/app/assistant_prompt.md` — farming, soil, seeds, irrigation, weather and climate, livestock, pests,
weeds, reservoirs, fertilizers and pesticides, farm upkeep, and the app itself only; anything else is politely declined.
Server-side tools the model may call:

| Tool | Source |
| --- | --- |
| `get_weather` | Google Maps Platform **Weather API** (`/v1/currentConditions:lookup`, `/v1/forecast/days:lookup`) + **Geocoding API** for place names; cached in Redis 20 min |
| `find_service_centres` | Book My Slot directory (`viv_services`, `viv_listings`, incl. `cities`) |
| `search_farming_guides` | Vivasayam guides (`viv_categories`, `viv_topics`) |
| `calculate_fertilizer` | `agronomy.json` → card `fertilizer` |
| `plan_irrigation` | `agronomy.json` → card `irrigation` |
| `plan_crop_cycle` | `agronomy.json` (crops, seasons, zones) → card `cropplan` |
| `find_schemes` | `schemes` table |
| `prepare_scheme_application` | scheme + signed-in profile → card `application` (a draft; nothing is stored) |

Limits: 60 questions per hour per IP and 100 per hour per signed-in account; 12 turns of history, 2,000 characters per message.
Without `ANTHROPIC_API_KEY` the endpoint replies 503; without `GOOGLE_MAPS_API_KEY` weather questions get "weather is not set up".

## Chatbot knowledge base

| Method | Path | Reply |
| --- | --- | --- |
| GET | `/api/knowledge/search?q=…&limit=1–10` | `{ query, results[ { id, title, text, source, url, verification, retrieved?, score } ], files[ { file, label, rows } ] }` — the passages Uzhavar Mitra would use (BM25), best first; empty when nothing is relevant. Public, 300 / hour per IP. |

`POST /api/assistant/chat` now also returns `sources[ { label "K1", title, source, url, verification } ]` — the
knowledge-base passages the reply cites (labels `[K1]` … in the reply text).

## Farm calculators (public, 600 / hour per IP)

| Method | Path | Body | Reply |
| --- | --- | --- | --- |
| POST | `/api/farm/fertilizer` | `{ crop? \| dose_id? \| n,p,k (kg/ha)?, area, unit: "acres"\|"hectares"\|"cents", p_source: "dap"\|"ssp" }` | `{ result: { status: "ok"\|"choose"\|"insufficient_evidence", area, dose_per_ha, nutrients_kg, products[ {product, kg, bags, bags_to_buy, bag_kg, supplies} ], splits[], gypsum?, note, source } \| { options[] } \| { message }, checked }` |
| POST | `/api/farm/irrigation` | `{ crop, area, unit?, soil?: "sandy"\|"clay", sowing_date?: "YYYY-MM-DD" }` | `{ result: { status, label, method, stages[], critical_stages?, season_water { total_mm, duration_days, litres, average_litres_per_day }, drip_vs_surface?, dates?, dates_note?, source }, checked }` |
| POST | `/api/farm/crop-plan` | `{ area, unit?, district?, water?: "irrigated"\|"rainfed", crops?: [{ crop, sow_month? \| sowing_date?, variety?, acres? }], today?: "YYYY-MM-DD" }` | `{ result: { zones[], plan[ {sowing, harvest_from, harvest_to, season, seed, fertilizer, season_water, expected_yield} ], sequence_checks[] } \| { zones[], options[] }, checked }` |

Area must be > 0 (400 otherwise). Values the source does not state are reported as "not stated", never filled in.

## Book My Slot catalogue and requests

`GET /api/vivasayam` → `bookingServices[]` are the 14 categories; each has `services[ { id, categoryId, image, art, en, ta } ]`
and `products[ { id, serviceId, title, titleTa, image, description, specifications, optionType, price, priceUnit,
pricePerDay, pricePerAcre, purchasePrice, wholesalePrice, packSize, availability, bookingRequirements, providerName,
providerInfo, serviceLocations } ]` (active products only).

| Method | Path | Body | Reply |
| --- | --- | --- | --- |
| POST | `/api/bookings` (signed in) | `{ categoryId, bmsServiceId, productId, date, time, appointmentType, village, userName, userPhone, userEmail, notes? }` | 201 `{ booking: { id, categoryName, bmsServiceId, bmsServiceName, productName, date, time, status: "pending" } }`; 400 when the product is unknown, unavailable, or not in that category / service; 409 when the product is already booked for that date and slot |
| GET | `/api/admin/bms-services` | — | `{ services[ { id, categoryId, sort, image, art, en, ta, products } ] }` |
| POST / PUT | `/api/admin/bms-services[/:id]` | `{ categoryId, en: { title, description }, ta: { title }, image?, art?, sort? }` | `{ id }` |
| DELETE | `/api/admin/bms-services/:id` | — | 409 while the service still has products |
| POST / PUT | `/api/admin/bms-products[/:id]` | the product fields + `serviceId` (must be a service of the product's category) | `{ id }` |

## Redis keys

| Key | Purpose | TTL |
| --- | --- | --- |
| `otp:auth:{email}`, `otp:edit:{nvId}` | hashed OTP + attempt count | 5 min |
| `otp:recover:{email}` | forgot-ID OTP | 5 min |
| `captcha:{id}` | hashed captcha answer, deleted on first use (`GETDEL`, Redis ≥ 6.2) | 10 min |
| `otp:cd:{scope}` | resend cooldown | 60 s |
| `pending:{email}` | registration waiting for OTP | 30 min |
| `edit:{token}` | profile edit unlocked | 10 min |
| `rl:{bucket}:{ip}` | rate limits (auth, upload, contact, newsletter, admin-login, captcha, recover, listing, question, answer, apply) | 1 h |
| `admin:fail:{email}` | wrong admin passwords | 15 min |
| `viv:data:v1` | cached Vivasayam content | 1 h |
| `wx:{lat}:{lng}:{lang}` | Google Weather result | 20 min |
| `geo:{place}`, `rgeo:{lat}:{lng}` | geocoded place names | 30 days |
| `rl:assistant:{ip}`, `rl:assistant-user:{nvId}` | assistant rate limits | 1 h |
| `tts:{lang}:{sha}` | voice-over audio (gTTS or Google Cloud TTS) | 30 days |
| `news:v1:{lang}`, `news:last:{lang}` | farm news (fresh / last good copy) | 30 min / 7 days |
| `mp:{state}|{district}|{commodity}` | per-day average mandi price (hash, field = date) | kept |
| `mandi:meta`, `mandi:q:{sha}`, `mandi:status` | filter lists, price query cache, last import | 1 h / 15 min / kept |
| `wl:{id}`, `fp:{id}`, `dash:{id}` | My Farm watchlist, market area, built dashboard | kept / kept / 15 min |
| channel `nv:live` | realtime events | — |
