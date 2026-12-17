import { trendingRuleProblem } from "../pages/trending/uploadRules.js";
// In-browser version of the administrator reviews added with the uploaded admin console
// (backend: internal/app/h_admin_reviews.go). Same endpoints and JSON field names as the Go server.
// Decision emails go to the preview's Demo inbox, so "emailSent" is false here, as on a server without SMTP.
import { resolveBmsBooking } from "./demoBms.js";
import { applyOverrides, deleteLocalPost, loadLocalPosts, updateLocalPost } from "../pages/trending/localStore.js";

const media = (f) => `${import.meta.env.BASE_URL}media/${f}`;
const now = () => new Date().toISOString();
const daysAgo = (d, h = 0) => new Date(Date.now() - d * 86400000 - h * 3600000).toISOString();
const inDays = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);

// Sample queue items so each approval screen has something to review in the preview.
const SAMPLE_SUBMISSIONS = [
  { key: "rv-101", nvId: "NV-020010", title: "Mulching for brinjal", description: "Silver-black mulch sheet laid before the rains; drip lines under it.",
    videos: [{ url: media("clip2.mp4"), duration: 8 }], photos: [], createdAt: daysAgo(0, 5) },
  { key: "rv-102", nvId: "NV-020010", title: "Soil and paddy this week", description: "Before and after photos of the samba field.",
    videos: [], photos: [{ url: media("photo-soil.jpg") }, { url: media("photo-paddy.jpg") }, { url: media("gallery-fields.jpg") }], createdAt: daysAgo(1, 2) },
  { key: "rv-103", nvId: "MF-005010", title: "Power weeder in red soil", description: "Two short clips of the 7 HP weeder.",
    videos: [{ url: media("clip3.mp4"), duration: 8 }, { url: media("clip1.mp4"), duration: 8 }], photos: [], createdAt: daysAgo(2, 1) },
];

export function seedReviews(db) {
  if (db.reviewsSeeded) return;
  db.reviewsSeeded = true;
  db.postReviews = db.postReviews || {};
  db.bookings = db.bookings || [];
  db.notifications = db.notifications || [];
  db.promotions = db.promotions || [];
  db.promotions.push({
    id: "PR-310021", mfId: "MF-005010", company: "Kaveri Agro Implements", category: "machinery", discount: 12,
    title: { en: "Power weeder — monsoon offer", ta: "பவர் வீடர் — மழைக்கால சலுகை" }, text: { en: "12% off the 7 HP power weeder for registered farmers.", ta: "பதிவு செய்த விவசாயிகளுக்கு 7 HP பவர் வீடரில் 12% தள்ளுபடி." },
    validTill: inDays(30), code: "WEED12", status: "pending", createdAt: daysAgo(0, 8),
  });
  db.bookings.push({
    id: "BK-410031", nvId: "NV-020010", serviceId: "", serviceName: "Soil testing", location: "Soil Testing Laboratory, Kumbakonam",
    date: inDays(4), time: "09:00–11:00", notes: "Two samples from the samba field.", status: "pending", createdAt: daysAgo(0, 3),
  });
  const n = (type, title, message, link, at) => ({ id: String(db.notifications.length + 1), type, title, message, link, read: false, created_at: at });
  db.notifications.push(
    n("video", "New Trending Vivasayee post", "Murugan Selvam (NV-020010) posted \"Mulching for brinjal\" (1 videos). It is waiting for review.", "/admin/videos", daysAgo(0, 5)),
    n("booking", "New Book My Slot request", "Murugan Selvam asked for Soil testing on " + inDays(4) + ", 09:00–11:00.", "/admin/bookings", daysAgo(0, 3)),
    n("promo", "New promotion request", "Kaveri Agro Implements (MF-005010) sent the offer \"Power weeder — monsoon offer\" (12% off). It is waiting for review.", "/admin/promotions", daysAgo(0, 8)),
    n("farmer", "New Agri Entrepreneur registration", "Priya Raman (AE-040010) registered as a Agri Entrepreneur. The account is waiting for approval.", "/admin/users?status=pending", daysAgo(1)),
  );
}

export function notice(db, type, title, message, link) {
  db.notifications = db.notifications || [];
  const id = String(1 + Math.max(0, ...db.notifications.map((x) => Number(x.id) || 0)));
  db.notifications.unshift({ id, type, title, message, link, read: false, created_at: now() });
}

/** Status of a Trending post uploaded in this browser: "pending" until the preview's administrator decides. */
export function demoPostStatus(key) {
  try { return JSON.parse(localStorage.getItem("nv_demo_db_v1"))?.postReviews?.[key]?.status || "pending"; } catch { return "pending"; }
}

async function submissions(db) {
  const userOf = (id) => db.users.find((u) => u.nvId === id) || {};
  const local = (await loadLocalPosts()).map((p) => ({
    key: p.key, nvId: p.id, title: typeof p.title === "object" ? p.title.en : p.title, description: p.desc || "",
    videos: p.media.map((m, i) => ({ ...m, d: p.durations?.[i] })).filter((m) => m.kind === "video")
      .map((m) => ({ url: m.src, duration: Number.isFinite(m.d) ? Math.round(m.d * 10) / 10 : null })),
    photos: p.media.filter((m) => m.kind === "photo").map((m) => ({ url: m.src })), createdAt: p.createdAt || now(),
  }));
  const edited = applyOverrides([...local, ...SAMPLE_SUBMISSIONS]).map((s) => ({
    ...s,
    title: typeof s.title === "object" ? s.title.en : s.title,
    description: s.desc !== undefined ? (typeof s.desc === "object" ? s.desc.en : s.desc) : s.description,
  }));
  return edited.map((s) => {
    const u = userOf(s.nvId);
    const r = db.postReviews?.[s.key] || {};
    return {
      id: s.key, key: s.key, nv_id: s.nvId, user_name: u.companyName || u.name || s.nvId, user_email: u.email || "", role: u.role || "farmer",
      title: s.title, description: s.description, status: r.status || "pending", review_note: r.note || null,
      created_at: s.createdAt, reviewed_at: r.at || null, reviewed_by: r.by || null, videos: s.videos, photos: s.photos,
    };
  });
}

const reviewOf = (body, allowed, fail) => {
  if (!allowed.includes(body.status)) return { err: fail(400, `Status must be ${allowed.join(" or ")}`) };
  const note = String(body.note || "").trim();
  if (note.length > 500) return { err: fail(400, "Reason is too long (500 characters at most)") };
  return { status: body.status, note };
};
const reason = (note) => (note ? `\nReason: ${note}\n` : "");

/** /api/admin/… routes for the review screens. Returns undefined when the path is not one of them. */
export async function reviewAdminRoute(db, admin, method, path, body, query, h) {
  const { ok, fail, save, audit, inbox } = h;
  seedReviews(db);
  let m;
  const mail = (to, subject, text) => { if (to) inbox.add({ channel: "email", to, subject, text }); return false; };

  // Trending posts: an administrator can correct the title / description or delete any post.
  if ((m = path.match(/^\/api\/admin\/posts\/([^/]+)$/)) && (method === "PUT" || method === "DELETE")) {
    const key = decodeURIComponent(m[1]);
    if (!(await submissions(db)).some((x) => x.key === key)) return fail(404, "Post not found");
    if (method === "DELETE") {
      await deleteLocalPost(key);
      audit(db, admin, "delete", "posts", key); save(db);
      return ok({});
    }
    const title = String(body.title || "").trim(), description = String(body.description || "").trim();
    if (!title || title.length > 120 || description.length > 1000) return fail(400, "Please give a title (up to 120 characters) and a description up to 1,000 characters");
    await updateLocalPost(key, { title, desc: description });
    audit(db, admin, "update", "posts", key); save(db);
    return ok({});
  }

  // One member's dashboard, as the member sees it.
  if ((m = path.match(/^\/api\/admin\/users\/([A-Z]{1,2}-\d{6})\/dashboard$/)) && method === "GET") {
    const id = m[1];
    const u = db.users.find((x) => x.nvId === id);
    if (!u) return fail(404, "User not found");
    const { password, ...user } = u;
    const posts = (await submissions(db)).filter((x) => x.nv_id === id).map((x) => ({
      key: x.key, title: x.title, description: x.description, status: x.status, views: 0, created_at: x.created_at,
      media: [...(x.videos || []).map((v) => ({ kind: "video", url: v.url })), ...(x.photos || []).map((v) => ({ kind: "photo", url: v.url }))],
    }));
    const bookings = db.bookings.filter((b) => b.nvId === id).map((b) => ({
      id: b.id, category_name: b.categoryName || b.serviceName, bms_service_name: b.bmsServiceName || "", product_name: b.productName || "",
      service_name: b.serviceName, booking_date: b.date, time_slot: b.time, status: b.status, review_note: b.reviewNote || null, created_at: b.createdAt,
    }));
    const promotions = (db.promotions || []).filter((p) => p.mfId === id).map((p) => ({ id: p.id, title: p.title?.en ?? p.title, discount: p.discount, valid_till: p.validTill, status: p.status || "accepted", created_at: p.createdAt }));
    return ok({ user, bookings, posts, requests: [], applications: [], animals: [], listings: [], questions: [], promotions });
  }

  if ((m = path.match(/^\/api\/admin\/farmers\/([A-Z]{2}-\d{6})\/verify$/)) && method === "PATCH") {
    const u = db.users.find((x) => x.nvId === m[1] && x.role === "farmer");
    if (!u) return fail(404, "Farmer not found");
    u.verified = !!body.verified; u.verifiedAt = u.verified ? now() : null; u.verifiedBy = u.verified ? admin.email : null;
    audit(db, admin, u.verified ? "verify-farmer" : "revoke-farmer", "users", u.nvId); save(db);
    return ok({ verified: u.verified });
  }

  if (path === "/api/admin/videos" && method === "GET") {
    const status = query.status || "pending";
    const items = (await submissions(db)).filter((x) => x.status === status).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return ok({ items, total: items.length });
  }
  if ((m = path.match(/^\/api\/admin\/videos\/([^/]+)\/review$/)) && method === "POST") {
    const r = reviewOf(body, ["accepted", "rejected"], fail);
    if (r.err) return r.err;
    const item = (await submissions(db)).find((x) => x.key === decodeURIComponent(m[1]));
    if (!item) return fail(404, "Submission not found");
    const rule = r.status === "accepted" ? trendingRuleProblem(item.videos, item.photos) : "";
    if (rule) return fail(400, rule);
    db.postReviews[item.key] = { status: r.status, note: r.note || null, at: now(), by: admin.email };
    audit(db, admin, `review-video-${r.status}`, "posts", item.key); save(db);
    const sent = r.status === "accepted"
      ? mail(item.user_email, "Your Trending Vivasayee post is published", `Vanakkam ${item.user_name},\n\nYour post "${item.title}" was reviewed and is now live on Trending Vivasayee.`)
      : mail(item.user_email, "Your Trending Vivasayee post was not published", `Vanakkam ${item.user_name},\n\nYour post "${item.title}" was reviewed and was not published.${reason(r.note)}`);
    return ok({ emailSent: sent });
  }

  const promoRow = (p) => {
    const u = db.users.find((x) => x.nvId === p.mfId) || {};
    return { id: p.id, mf_id: p.mfId || null, user_name: u.name || "", user_email: u.email || "", company: p.company, title: p.title?.en ?? p.title,
      details: p.text?.en ?? "", video_url: p.videoUrl || null, category: p.category, discount: p.discount, valid_till: p.validTill, code: p.code,
      status: p.status || "accepted", review_note: p.reviewNote || null, created_at: p.createdAt || null, reviewed_at: p.reviewedAt || null, reviewed_by: p.reviewedBy || null };
  };
  if (path === "/api/admin/promotion-requests" && method === "GET") {
    const items = db.promotions.filter((p) => !p.official).map(promoRow)
      .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || String(b.created_at).localeCompare(String(a.created_at)));
    return ok({ items });
  }
  if ((m = path.match(/^\/api\/admin\/promotion-requests\/([^/]+)\/review$/)) && method === "POST") {
    const r = reviewOf(body, ["accepted", "rejected"], fail);
    if (r.err) return r.err;
    const p = db.promotions.find((x) => x.id === decodeURIComponent(m[1]) && !x.official);
    if (!p) return fail(404, "Promotion not found");
    Object.assign(p, { status: r.status, reviewNote: r.note || null, reviewedAt: now(), reviewedBy: admin.email });
    audit(db, admin, `review-promotion-${r.status}`, "promotions", p.id); save(db);
    const row = promoRow(p);
    const sent = r.status === "accepted"
      ? mail(row.user_email, "Your promotion is published", `Vanakkam ${row.user_name},\n\nYour promotion "${row.title}" was approved and is now shown on the Promotions page.`)
      : mail(row.user_email, "Your promotion was not approved", `Vanakkam ${row.user_name},\n\nYour promotion "${row.title}" was not approved.${reason(r.note)}`);
    return ok({ emailSent: sent });
  }
  if (path === "/api/admin/official-promotions" && method === "POST") {
    const till = body.validTill || body.valid_till;
    const disc = Number(body.discount);
    const video = String(body.videoUrl || "").trim();
    if (!String(body.title || "").trim() || !till || till < new Date().toISOString().slice(0, 10)) return fail(400, "Please give a title and a future end date");
    if (!["seeds", "fertilizer", "machinery", "irrigation", "organic", "services"].includes(body.category)) return fail(400, "Please choose a category");
    if (!(disc >= 1 && disc <= 90)) return fail(400, "Discount must be between 1 and 90 per cent");
    if (video && !/^https?:\/\//.test(video)) return fail(400, "The video link must start with https://");
    const title = String(body.title).trim(); const text = String(body.details || "").trim();
    const p = { id: `PR-OFF-${String(Math.floor(100000 + Math.random() * 900000))}`, mfId: "", company: String(body.company || "").trim() || "Namma Vivasayee",
      category: body.category, discount: disc, title: { en: title, ta: title }, text: { en: text, ta: text }, validTill: till,
      code: String(body.code || "").toUpperCase(), status: "accepted", official: true, videoUrl: video || "", createdAt: now(), reviewedAt: now(), reviewedBy: admin.email };
    db.promotions.unshift(p);
    audit(db, admin, "create-official-promotion", "promotions", p.id); save(db);
    return ok({ id: p.id }, 201);
  }

  if (path === "/api/admin/bookings" && method === "GET") {
    const status = query.status || "pending";
    const items = db.bookings.filter((b) => b.status === status).map((b) => {
      const u = db.users.find((x) => x.nvId === b.nvId) || {};
      return { id: b.id, booking_id: b.id, nv_id: b.nvId, user_name: b.userName || u.name || b.nvId, user_email: b.userEmail || u.email || "", user_phone: b.userPhone || u.phone || "",
        category_id: b.categoryId || b.serviceId, category_name: b.categoryName || b.serviceName, bms_service_id: b.bmsServiceId || "", bms_service_name: b.bmsServiceName || "",
        product_id: b.productId || "", product_name: b.productName || b.serviceName, appointment_type: b.appointmentType || "physical", village: b.village || "", provider_name: b.providerName || "",
        service_id: b.serviceId, service_name: b.serviceName, booking_date: b.date, booking_time: b.time, location: b.location, notes: b.notes || null,
        status: b.status, review_note: b.reviewNote || null, created_at: b.createdAt, reviewed_at: b.reviewedAt || null, reviewed_by: b.reviewedBy || null };
    }).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return ok({ items });
  }
  if ((m = path.match(/^\/api\/admin\/bookings\/([^/]+)\/review$/)) && method === "POST") {
    const r = reviewOf(body, ["accepted", "rejected"], fail);
    if (r.err) return r.err;
    const b = db.bookings.find((x) => x.id === decodeURIComponent(m[1]));
    if (!b) return fail(404, "Booking not found");
    Object.assign(b, { status: r.status, reviewNote: r.note || null, reviewedAt: now(), reviewedBy: admin.email });
    audit(db, admin, `review-booking-${r.status}`, "bookings", b.id); save(db);
    const u = db.users.find((x) => x.nvId === b.nvId) || {};
    const details = `\nBooking ID: ${b.id}\nService: ${b.serviceName}\nDate: ${b.date}\nTime: ${b.time}\nCentre: ${b.location}\n`;
    const sent = r.status === "accepted"
      ? mail(u.email, "Your Book My Slot request is confirmed", `Vanakkam ${u.name},\n\nYour booking is confirmed.${details}\nPlease call the centre before you go.`)
      : mail(u.email, "Your Book My Slot request could not be confirmed", `Vanakkam ${u.name},\n\nWe could not confirm your booking.${details}${reason(r.note)}`);
    return ok({ emailSent: sent });
  }

  if (path === "/api/admin/notifications" && method === "GET") {
    const items = [...db.notifications].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 100);
    return ok({ items, unread: db.notifications.filter((n) => !n.read).length });
  }
  if ((m = path.match(/^\/api\/admin\/notifications\/([^/]+)\/read$/)) && method === "PATCH") {
    const n = db.notifications.find((x) => x.id === decodeURIComponent(m[1]));
    if (n) { n.read = true; save(db); }
    return ok({});
  }
  if (path === "/api/admin/notifications/read-all" && method === "POST") {
    db.notifications.forEach((n) => { n.read = true; });
    save(db);
    return ok({});
  }
  return undefined;
}

/** Counts for the admin dashboard. */
export async function reviewStats(db) {
  seedReviews(db);
  const subs = await submissions(db);
  return {
    pendingVideos: subs.filter((x) => x.status === "pending").length,
    pendingPromotions: db.promotions.filter((p) => p.status === "pending").length,
    pendingBookings: db.bookings.filter((b) => b.status === "pending").length,
    unreadNotifications: db.notifications.filter((n) => !n.read).length,
    verifiedFarmers: db.users.filter((u) => u.role === "farmer" && u.verified).length,
  };
}

export const BOOKING_SLOTS = ["09:00–11:00", "11:00–13:00", "14:00–16:00", "16:00–18:00"];

/** Member side: POST /api/bookings and GET /api/bookings — same checks and fields as the Go server's createBooking. */
export function bookingRoute(db, me, method, path, body, h) {
  const { ok, fail, save, vivLoad } = h;
  if (path === "/api/notifications" && method === "GET") {
    const items = (db.userNotices || []).filter((n) => n.nvId === me.nvId).slice(0, 50);
    return ok({ items, unread: items.filter((n) => !n.read).length });
  }
  let nm;
  if ((nm = path.match(/^\/api\/notifications\/([^/]+)\/read$/)) && method === "PATCH") {
    const n = (db.userNotices || []).find((x) => x.id === decodeURIComponent(nm[1]) && x.nvId === me.nvId);
    if (n) { n.read = true; save(db); }
    return ok({});
  }
  if (path === "/api/notifications/read-all" && method === "POST") {
    (db.userNotices || []).forEach((n) => { if (n.nvId === me.nvId) n.read = true; });
    save(db);
    return ok({});
  }
  let cm;
  if ((cm = path.match(/^\/api\/bookings\/([^/]+)\/cancel$/)) && method === "POST") {
    const b = db.bookings.find((x) => x.id === decodeURIComponent(cm[1]) && x.nvId === me.nvId);
    if (!b) return fail(404, "Booking request not found");
    if (b.status === "cancelled") return fail(400, "Booking is already cancelled");
    if (b.status === "completed") return fail(400, "Completed bookings cannot be cancelled");
    Object.assign(b, { status: "cancelled", reviewNote: String(body?.reason || "").trim() || "Cancelled by farmer", reviewedAt: now() });
    notice(db, "booking", `Booking Cancelled by Farmer: ${b.id}`, `${b.userName || me.name} cancelled ${b.productName || b.serviceName} on ${b.date}, ${b.time}.`, "/admin/bookings");
    save(db);
    return ok({});
  }
  if (path !== "/api/bookings") return undefined;
  seedReviews(db);
  const view = (b) => ({ id: b.id, bookingId: b.id, categoryId: b.categoryId || b.serviceId, categoryName: b.categoryName || b.serviceName, bmsServiceName: b.bmsServiceName || "",
    productId: b.productId || "", productName: b.productName || b.serviceName, serviceName: b.serviceName, location: b.location, village: b.village || "",
    providerName: b.providerName || "", appointmentType: b.appointmentType || "physical", date: b.date, time: b.time, status: b.status,
    reviewNote: b.reviewNote || null, createdAt: b.createdAt });
  if (method === "GET") {
    const bookings = db.bookings.filter((b) => b.nvId === me.nvId).map(view).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return ok({ bookings });
  }
  if (method !== "POST") return undefined;
  if (me.status === "pending") return fail(403, "Your account is waiting for approval by Namma Vivasayee. You can post once it is approved.");
  const today = new Date().toISOString().slice(0, 10);
  if (!body.date || body.date < today || body.date > inDays(90)) return fail(400, "Please choose a date from today up to 90 days ahead");
  if (!BOOKING_SLOTS.includes(body.time)) return fail(400, "Please choose a time slot");
  if (String(body.notes || "").length > 500) return fail(400, "Notes are too long (500 characters at most)");
  const r = resolveBmsBooking(vivLoad(), body);
  if (r.error) return fail(400, r.error);
  if (r.productId && db.bookings.some((b) => b.productId === r.productId && b.date === body.date && b.time === body.time && ["pending", "accepted"].includes(b.status))) {
    return fail(409, "This service / equipment is already booked for this time slot on the selected date. Please choose another time slot or date.");
  }
  if (db.bookings.filter((b) => b.nvId === me.nvId && b.status === "pending").length >= 20) return fail(429, "You have pending requests waiting. Please wait for an administrator response.");
  const appt = /online|meet/i.test(String(body.appointmentType || "")) ? "online_meet" : "physical";
  const village = String(body.village || body.location || "").trim() || "Namma Vivasayee Service Area";
  const b = { id: `BMS-${String(Math.floor(100000 + Math.random() * 900000))}`, nvId: me.nvId,
    serviceId: r.categoryId, serviceName: r.categoryName, categoryId: r.categoryId, categoryName: r.categoryName,
    bmsServiceId: r.bmsServiceId, bmsServiceName: r.bmsServiceName, productId: r.productId, productName: r.productName,
    providerName: r.providerName || "Namma Vivasayee Verified Hub", appointmentType: appt, village,
    location: String(body.location || "").trim() || (appt === "online_meet" ? "Google Meet Online Consultation" : "Namma Vivasayee Service Centre"),
    userName: String(body.userName || me.name || "").trim(), userEmail: String(body.userEmail || me.email || "").trim().toLowerCase(), userPhone: String(body.userPhone || me.phone || "").trim(),
    date: body.date, time: body.time, notes: String(body.notes || "").trim(), status: "pending", createdAt: now() };
  db.bookings.unshift(b);
  notice(db, "booking", `New Book My Slot Request: ${b.id}`, `${b.userName} requested ${b.productName} (${b.bmsServiceName || b.categoryName}) on ${b.date}, ${b.time} (Location: ${village}).`, "/admin/bookings");
  db.userNotices = db.userNotices || [];
  db.userNotices.unshift({ id: `un-${Date.now()}`, nvId: me.nvId, title: `Slot Request Submitted (${b.id})`, message: `Your request for ${b.productName} on ${b.date} is pending administrator approval.`, type: "booking", link: "/my-bookings", read: false, created_at: now() });
  save(db);
  return ok({ booking: view(b) }, 201);
}
