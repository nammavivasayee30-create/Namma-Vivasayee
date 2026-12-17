// In-browser server used when VITE_API_MODE is not "live".
// It answers the same endpoints, with the same request and response shapes, as the Go/Gin API in ../backend,
// and keeps its data in this browser's localStorage.
import { AxiosError } from "axios";
import { PROMOTIONS } from "../data/content.js";
import VIV_SEED from "../data/vivasayam-seed.json";
import { demoInbox } from "./demoInbox.js";
import { makeDemoCaptcha, sevaiAdminRoute, sevaiRoute } from "./demoSevai.js";
import { uzhavanAdminRoute, uzhavanRoute, uzhavanStats } from "./demoUzhavan.js";
import { bookingRoute, notice, reviewAdminRoute, reviewStats } from "./demoReviews.js";
import { bmsAdminRoute, bmsForCategory, ensureBms } from "./demoBms.js";

const DB_KEY = "nv_demo_db_v1";
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const EDIT_WINDOW_MS = 10 * 60 * 1000;

const SEED_USERS = [
  { role: "general", nvId: "GU-030010", name: "Ramesh Kumar", email: "ramesh@example.com", phone: "9876543210", createdAt: "2026-08-02T09:30:00Z" },
  {
    role: "farmer", nvId: "NV-020010", name: "Murugan Selvam", farmerId: "TN-FARM-98721", email: "farmer@example.com", phone: "9876500010",
    location: "Kumbakonam, Thanjavur District, Tamil Nadu", pan: "ABCPM1234K", aadhaar: "123412341234", avatarUrl: "", createdAt: "2026-07-14T06:10:00Z",
  },
  {
    role: "manufacturer", nvId: "MF-005010", name: "Senthil Kumar R", companyName: "Kaveri Agro Implements", phone: "9840012345", phone2: "9840054321",
    location: "Erode, Tamil Nadu", email: "manufacturer@example.com", gst: "33ABCDE1234F1Z5", pan: "ABCDE1234F", aadhaar: "987698769876",
    service: "Farm Machinery", description: "Power tillers, sprayers and small farm implements.", avatarUrl: "", logoUrl: "", createdAt: "2026-06-20T11:00:00Z",
  },
  {
    role: "entrepreneur", nvId: "AE-040010", name: "Priya Raman", companyName: "Kaveri Agri Drone Services", phone: "9840098400", email: "entrepreneur@example.com",
    service: "custom_hiring", stage: "new", district: "Thanjavur", state: "Tamil Nadu", location: "Thanjavur, Tamil Nadu", pan: "AFGPR4321M", aadhaar: "",
    udyam: "", gst: "", website: "", description: "Drone spraying and farm machinery on hire for delta farmers.", avatarUrl: "", logoUrl: "", createdAt: "2026-10-01T08:00:00Z",
  },
];

const fresh = () => ({
  users: SEED_USERS,
  pending: {},          // email → registration waiting for OTP
  otps: {},             // key → { otp, expires, created }
  edits: {},            // editToken → { nvId, expires }
  seq: { NV: 20010, MF: 5010, GU: 30010, AE: 40010 },
  promotions: [],
  tickets: [],
});

const load = () => {
  let db;
  try { db = { ...fresh(), ...JSON.parse(localStorage.getItem(DB_KEY) || "{}") }; } catch { return fresh(); }
  // Sample accounts added in later versions appear in older saved previews too.
  for (const u of SEED_USERS) if (!db.users.some((x) => x.nvId === u.nvId || x.email === u.email)) db.users = [...db.users, u];
  return db;
};
const save = (db) => { try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch { /* storage full or blocked */ } };

const ok = (data, status = 200) => ({ status, data: { success: true, ...data } });
const fail = (status, message, extra) => ({ status, data: { success: false, message, ...extra } });

// A fresh random code every time. Without the server no real email / SMS can leave the browser, so the preview
// delivers the same messages to its Demo inbox (see demoInbox.js); the live server sends them to the email and mobile.
const otp6 = () => String(Math.floor(100000 + Math.random() * 900000));
const otpText = (code) => `${code} is your Namma Vivasayee OTP. It is valid for 5 minutes. Do not share it with anyone.`;
const deliver = (code, { email, phone }) => {
  if (phone) demoInbox.add({ channel: "sms", to: `+91 ${phone}`, subject: "NV-NAMMAV", text: otpText(code) });
  if (email) demoInbox.add({ channel: "email", to: email, subject: "Your Namma Vivasayee OTP", text: otpText(code) });
};
const rid = (p) => `${p}-${String(Math.floor(100000 + Math.random() * 900000))}`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\d{10}$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const AADHAAR_RE = /^\d{12}$/;
const GST_RE = /^[0-9A-Z]{15}$/;

const generateUniqueId = (db, role) => {
  const prefix = { farmer: "NV", manufacturer: "MF", entrepreneur: "E" }[role] || "GU";
  for (let attempt = 0; attempt < 100; attempt++) {
    const num = Math.floor(100000 + Math.random() * 900000);
    const candidate = `${prefix}-${num}`;
    if (!db.users.some((u) => u.nvId === candidate)) {
      return candidate;
    }
  }
  db.seq[prefix] = (db.seq[prefix] || 100000) + 1;
  return `${prefix}-${String(db.seq[prefix]).padStart(6, "0")}`;
};
const nextId = generateUniqueId;

const signInBlocked = (u) => {
  if (u?.status === "blocked") return "This account has been blocked. Please contact Namma Vivasayee support.";
  if (u?.status === "rejected") return `This account was not approved by Namma Vivasayee.${u.statusNote ? ` Reason: ${u.statusNote}.` : ""} Please contact support if you think this is a mistake.`;
  return "";
};
const NOT_APPROVED = "Your account is waiting for approval by Namma Vivasayee. You can post once it is approved.";
export const isPending = (u) => u?.status === "pending";

const maskEmail = (e) => { const [u, d] = e.split("@"); return `${u.slice(0, 2)}${"•".repeat(Math.max(1, u.length - 2))}@${d}`; };
const maskPhone = (p) => `•••••• ${p.slice(-4)}`;

const issueOtp = (db, key) => {
  const now = Date.now();
  const code = otp6();
  db.otps[key] = { otp: code, expires: now + OTP_TTL_MS, created: now };
  return code;
};

const checkOtp = (db, key, code) => {
  const rec = db.otps[key];
  if (!rec) return "No OTP is waiting for this account. Please request a new one.";
  if (Date.now() > rec.expires) return "This OTP has expired. Please request a new one.";
  if (rec.otp !== String(code)) return "The OTP is incorrect. Please check and try again.";
  delete db.otps[key];
  return null;
};

const userByToken = (db, token) => {
  if (!token || !token.startsWith("demo.")) return null;
  return db.users.find((u) => u.nvId === token.slice(5)) || null;
};

// ---------- registration ----------
function buildRegistration(role, b) {
  const email = (b.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address" };
  if (role === "general") {
    if (!b.name?.trim()) return { error: "Full name is required" };
    if (!PHONE_RE.test(b.phone || "")) return { error: "Phone number must be exactly 10 digits" };
    return { user: { role, name: b.name.trim(), email, phone: b.phone } };
  }
  if (role === "farmer") {
    if (!b.name?.trim() || !b.farmer_id?.trim() || !b.address?.trim()) return { error: "Please fill all required fields" };
    if (!PHONE_RE.test(b.phone || "")) return { error: "Phone number must be exactly 10 digits" };
    if (!PAN_RE.test((b.pan || "").toUpperCase())) return { error: "Invalid PAN format (e.g. ABCDE1234F)" };
    if (b.aadhaar && !AADHAAR_RE.test(b.aadhaar)) return { error: "Aadhaar number must be 12 digits" };
    return { user: { role, name: b.name.trim(), farmerId: b.farmer_id.trim(), email, phone: b.phone, location: b.address.trim(), pan: b.pan.toUpperCase(), aadhaar: b.aadhaar || "", avatarUrl: b.profile_photo || "" } };
  }
  if (role === "entrepreneur") {
    if (!b.entrepreneur_name?.trim() || !b.enterprise_name?.trim() || !b.enterprise_type || !b.district?.trim() || !b.state) return { error: "Please fill all required fields" };
    if (!["idea", "new", "established"].includes(b.stage)) return { error: "Please choose the stage of your enterprise" };
    if (!PHONE_RE.test(b.phone || "")) return { error: "Phone number must be exactly 10 digits" };
    if (!PAN_RE.test((b.pan_number || "").toUpperCase())) return { error: "Invalid PAN format (e.g. ABCDE1234F)" };
    if (b.aadhaar && !AADHAAR_RE.test(b.aadhaar)) return { error: "Aadhaar number must be 12 digits" };
    if (b.udyam && !/^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/.test(b.udyam.toUpperCase())) return { error: "Udyam number should look like UDYAM-TN-00-0000000" };
    if (b.gst_number && !GST_RE.test(b.gst_number.toUpperCase())) return { error: "GST Number must be 15 alphanumeric characters" };
    return { user: {
      role, name: b.entrepreneur_name.trim(), companyName: b.enterprise_name.trim(), service: b.enterprise_type, stage: b.stage, email, phone: b.phone,
      district: b.district.trim(), state: b.state, location: `${b.district.trim()}, ${b.state}`, pan: b.pan_number.toUpperCase(), aadhaar: b.aadhaar || "",
      udyam: (b.udyam || "").toUpperCase(), gst: (b.gst_number || "").toUpperCase(), website: b.website || "", description: b.company_description || "",
      logoUrl: b.company_logo || "", avatarUrl: b.profile_photo || "",
    } };
  }
  if (!b.manufacturer_name?.trim() || !b.company_name?.trim() || !b.company_location?.trim()) return { error: "Please fill all required fields" };
  if (!PHONE_RE.test(b.phone || "")) return { error: "Primary phone number must be exactly 10 digits" };
  if (b.phone2 && !PHONE_RE.test(b.phone2)) return { error: "Secondary phone number must be exactly 10 digits" };
  if (!GST_RE.test((b.gst_number || "").toUpperCase())) return { error: "GST Number must be 15 alphanumeric characters" };
  if (!PAN_RE.test((b.pan_number || "").toUpperCase())) return { error: "Invalid PAN format (e.g. ABCDE1234F)" };
  if (b.aadhaar && !AADHAAR_RE.test(b.aadhaar)) return { error: "Aadhaar number must be 12 digits" };
  if (!b.company_logo) return { error: "Company logo is required" };
  return {
    user: {
      role, name: b.manufacturer_name.trim(), companyName: b.company_name.trim(), location: b.company_location.trim(), email,
      phone: b.phone, phone2: b.phone2 || "", gst: b.gst_number.toUpperCase(), pan: b.pan_number.toUpperCase(), aadhaar: b.aadhaar || "",
      service: b.service || "", description: b.company_description || "", logoUrl: b.company_logo, avatarUrl: b.profile_photo || "",
    },
  };
}

// ---------- Vivasayam content (same tables and row shapes as the Postgres schema) ----------
const VIV_KEY = "nv_demo_viv_v2";
const seedTables = () => ({
  kurals: VIV_SEED.thirukkurals.map((k, i) => ({ kural_no: k.kuralNo, sort: i, ta: k.ta, en: k.en })),
  slides: VIV_SEED.gallerySlides.map((x, i) => ({ id: `slide-${i + 1}`, sort: i, image: x.image, tag: x.tag, ta: x.ta, en: x.en })),
  categories: VIV_SEED.categories.map((c, i) => ({ id: c.id, sort: i, image: c.image, ta: c.ta, en: c.en })),
  topics: VIV_SEED.topics.map((t, i) => ({ id: t.id, category_id: t.categoryId, sort: i, ta: t.ta, en: t.en })),
  services: VIV_SEED.bookingServices.map((x, i) => ({ id: x.id, sort: i, icon: x.icon, image: x.image, ta: x.ta, en: x.en })),
  listings: VIV_SEED.bookingServices.flatMap((x) => (x.listings || []).map((l, k) => ({ id: `${x.id}-${k + 1}`, service_id: x.id, sort: k, cities: l.cities || [], ta: l.ta, en: l.en }))),
});
const vivLoadRaw = () => { try { return JSON.parse(localStorage.getItem(VIV_KEY)) || seedTables(); } catch { return seedTables(); } };
// Book My Slot: all 14 categories with their services and products (added to older demo data on first load).
const vivLoad = () => { const v = vivLoadRaw(); if (ensureBms(v)) vivSave(v); return v; };
const vivSave = (v) => { try { localStorage.setItem(VIV_KEY, JSON.stringify(v)); } catch { /* storage full */ } };
const bySort = (a, b) => a.sort - b.sort || String(a.id ?? a.kural_no).localeCompare(String(b.id ?? b.kural_no));
const KEY = { kurals: "kural_no", slides: "id", categories: "id", topics: "id", services: "id", listings: "id" };
const REQUIRED = { kurals: "", slides: "title", categories: "title", topics: "title", services: "title", listings: "name" };

function vivAssemble(v) {
  return {
    thirukkurals: [...v.kurals].sort(bySort).map((k) => ({ kuralNo: k.kural_no, ta: k.ta, en: k.en })),
    gallerySlides: [...v.slides].sort(bySort).map((x) => ({ id: x.id, image: x.image, tag: x.tag, ta: x.ta, en: x.en })),
    categories: [...v.categories].sort(bySort).map((c) => ({ id: c.id, image: c.image, ta: c.ta, en: c.en })),
    topics: [...v.topics].sort(bySort).map((t) => ({ id: t.id, categoryId: t.category_id, ta: t.ta, en: t.en })),
    bookingServices: [...v.services].sort(bySort).map((x) => ({
      id: x.id, icon: x.icon, image: x.image, ta: x.ta, en: x.en,
      listings: v.listings.filter((l) => l.service_id === x.id).sort(bySort).map((l) => ({ id: l.id, cities: l.cities || [], ta: l.ta, en: l.en })),
      ...bmsForCategory(v, x.id),
    })),
  };
}

// ---------- administrators ----------
const DEMO_ADMIN = { id: "a-0001", email: "admin@nammavivasayee.in", name: "Site Administrator", role: "superadmin", active: true, password: "Admin@12345", createdAt: "2026-06-01T09:00:00Z" };
const adminPublic = ({ password, ...a }) => a;
const adminByToken = (db, token) => {
  if (!token || !token.startsWith("demoadmin.")) return null;
  return (db.admins || [DEMO_ADMIN]).find((a) => a.id === token.slice(10) && a.active) || null;
};
const audit = (db, a, action, entity, entityId) => {
  db.audit = [{ id: Date.now(), action, entity, entity_id: entityId, admin_email: a.email, created_at: new Date().toISOString() }, ...(db.audit || [])].slice(0, 300);
};

async function adminRoute(db, method, path, body, query, token) {
  db.admins = db.admins || [DEMO_ADMIN];
  let m;
  if (path === "/api/admin/login" && method === "POST") {
    const email = (body.email || "").trim().toLowerCase();
    db.adminFails = db.adminFails || {};
    const f = db.adminFails[email];
    if (f && f.n >= 5 && Date.now() - f.at < 15 * 60 * 1000) return fail(429, "Too many wrong attempts. Try again in 15 minutes.");
    const a = db.admins.find((x) => x.email === email && x.active);
    if (!a || a.password !== body.password) {
      db.adminFails[email] = { n: (f && Date.now() - f.at < 15 * 60 * 1000 ? f.n : 0) + 1, at: Date.now() };
      save(db);
      return fail(401, "Email or password is incorrect");
    }
    delete db.adminFails[email];
    a.lastLoginAt = new Date().toISOString();
    audit(db, a, "login", "admins", a.id);
    save(db);
    return ok({ token: `demoadmin.${a.id}`, admin: adminPublic(a) });
  }
  const admin = adminByToken(db, token);
  if (!admin) return fail(401, "Please sign in as an administrator");

  if (path === "/api/admin/me") return ok({ admin: adminPublic(admin) });

  if (path === "/api/admin/stats") {
    const v = vivLoad();
    const week = Date.now() - 7 * 86400000;
    const signups = Array.from({ length: 14 }, (_, k) => {
      const d = new Date(Date.now() - (13 - k) * 86400000).toISOString().slice(0, 10);
      return { day: d, count: db.users.filter((u) => (u.createdAt || "").slice(0, 10) === d).length };
    });
    return ok({ stats: {
      users: db.users.length, farmers: db.users.filter((u) => u.role === "farmer").length,
      manufacturers: db.users.filter((u) => u.role === "manufacturer").length, general: db.users.filter((u) => u.role === "general").length,
      entrepreneurs: db.users.filter((u) => u.role === "entrepreneur").length, ...uzhavanStats(),
      blocked: db.users.filter((u) => u.status === "blocked").length, pendingUsers: db.users.filter((u) => u.status === "pending").length, newThisWeek: db.users.filter((u) => Date.parse(u.createdAt || 0) > week).length,
      ...(await reviewStats(db)),
      posts: 9, promotions: PROMOTIONS.length + db.promotions.filter((p) => (p.status || "accepted") === "accepted").length, messages: db.tickets.length, subscribers: (db.subscribers || []).length,
      categories: v.categories.length, topics: v.topics.length, services: v.services.length, listings: v.listings.length, signups,
    } });
  }

  if (path === "/api/admin/users" && method === "GET") {
    const q = (query.q || "").toLowerCase();
    const all = db.users.map((u) => ({ ...u, status: u.status || "active" }));
    const counts = all.reduce((o, u) => ({ ...o, [u.status]: (o[u.status] || 0) + 1 }), {});
    const items = all
      .filter((u) => (!query.role || u.role === query.role) && (!query.status || u.status === query.status) && [u.name, u.email, u.nvId, u.phone, u.companyName, u.farmerId, u.location].some((x) => (x || "").toLowerCase().includes(q)))
      .map((u) => ({ nv_id: u.nvId, role: u.role, name: u.name, email: u.email, phone: u.phone, company_name: u.companyName || null, location: u.location || null, district: u.district || null, state: u.state || null, status: u.status, status_note: u.statusNote || null, reviewed_at: u.reviewedAt || null, reviewed_by: u.reviewedBy || null, created_at: u.createdAt,
        farmer_id: u.farmerId || null, gst: u.gst || null, pan: u.pan || null, aadhaar: u.aadhaar ? `XXXXXXXX${u.aadhaar.slice(-4)}` : null,
        verified: !!u.verified, verified_at: u.verifiedAt || null, verified_by: u.verifiedBy || null }))
      .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || String(b.created_at).localeCompare(String(a.created_at)));
    return ok({ items, total: items.length, page: 1, pageSize: 50, counts });
  }
  if ((m = path.match(/^\/api\/admin\/users\/([A-Z]{2}-\d{6})$/))) {
    const u = db.users.find((x) => x.nvId === m[1]);
    if (!u) return fail(404, "User not found");
    if (method === "GET") return ok({ user: { ...u, status: u.status || "active" }, reviewedBy: u.reviewedBy || null, reviewedAt: u.reviewedAt || null });
    if (method === "PATCH") {
      const note = String(body.note || "").trim();
      if (!["pending", "active", "rejected", "blocked"].includes(body.status)) return fail(400, "Status must be pending, active, rejected or blocked");
      if (["rejected", "blocked"].includes(body.status) && !note) return fail(400, "Please give a reason; the member will see it");
      const from = u.status || "active";
      u.status = body.status; u.statusNote = note || null; u.reviewedAt = new Date().toISOString(); u.reviewedBy = admin.email;
      audit(db, admin, { active: from === "blocked" ? "unblock-user" : "accept-user", rejected: "reject-user", blocked: "block-user", pending: "reset-user" }[body.status], "users", u.nvId);
      const mail = body.status === "active" && from === "pending" ? ["Your Namma Vivasayee account is approved", "Your account has been approved. You can now use every part of the app, including posting on Trending Vivasayee, promotions and buy & sell."]
        : body.status === "rejected" ? ["Your Namma Vivasayee account was not approved", `Your account was not approved. Reason: ${note}`]
        : body.status === "blocked" ? ["Your Namma Vivasayee account is blocked", `Your account has been blocked. Reason: ${note}`]
        : body.status === "active" && from !== "active" ? ["Your Namma Vivasayee account is active again", "Your account is active again. You can sign in as before."] : null;
      if (mail) demoInbox.add({ channel: "email", to: u.email, subject: mail[0], text: `Vanakkam ${u.name}, ${mail[1]}` });
      save(db);
      return ok({});
    }
    if (method === "PUT") {
      const ch = body.changes || {};
      if (["nvId", "role", "status"].some((k) => k in ch)) return fail(400, "Role and Namma Vivasayee ID cannot be changed; use Accept / Reject / Block for the status");
      const FIELDS = ["name", "email", "phone", "phone2", "farmerId", "location", "companyName", "gst", "pan", "aadhaar", "service", "description", "udyam", "website", "stage", "district", "state", "avatarUrl", "logoUrl"];
      const unknown = Object.keys(ch).find((k) => !FIELDS.includes(k));
      if (unknown) return fail(400, `Unknown field: ${unknown}`);
      const next = { ...u };
      const changed = [];
      for (const [k, v] of Object.entries(ch)) { const val = String(v ?? "").trim(); if (val !== (u[k] || "")) { next[k] = val; changed.push(k); } }
      next.email = (next.email || "").toLowerCase(); next.pan = (next.pan || "").toUpperCase(); next.gst = (next.gst || "").toUpperCase();
      if (!next.name) return fail(400, "Name cannot be empty");
      if (!EMAIL_RE.test(next.email)) return fail(400, "Please enter a valid email address");
      if (!PHONE_RE.test(next.phone || "")) return fail(400, "Phone number must be exactly 10 digits");
      if (next.phone2 && !PHONE_RE.test(next.phone2)) return fail(400, "Secondary phone number must be exactly 10 digits");
      if ((u.role !== "general" || next.pan) && !PAN_RE.test(next.pan)) return fail(400, "PAN must look like ABCDE1234F");
      if (next.aadhaar && !AADHAAR_RE.test(next.aadhaar)) return fail(400, "Aadhaar must be 12 digits");
      if (u.role === "manufacturer" && (!GST_RE.test(next.gst) || !next.companyName || !next.location)) return fail(400, "Please check company name, location and GST number");
      if (u.role === "farmer" && (!next.farmerId || !next.location)) return fail(400, "Farmer ID and location are required");
      if (db.users.some((x) => x !== u && x.email === next.email)) return fail(400, "This email is already used by another account");
      Object.assign(u, next);
      if (changed.length) audit(db, admin, "edit-user", "users", u.nvId);
      save(db);
      return ok({ user: u });
    }
  }

  if ((m = path.match(/^\/api\/admin\/content\/(kurals|slides|categories|topics|services|listings)(?:\/([^/]+))?$/))) {
    const [, entity, rawId] = m;
    const v = vivLoad();
    const key = KEY[entity];
    if (method === "GET" && !rawId) return ok({ items: [...v[entity]].sort(bySort) });
    const id = decodeURIComponent(rawId || "");
    if (method === "DELETE") {
      const before = v[entity].length;
      v[entity] = v[entity].filter((r) => String(r[key]) !== id);
      if (v[entity].length === before) return fail(404, "Not found");
      if (entity === "categories") v.topics = v.topics.filter((t) => t.category_id !== id);
      if (entity === "services") v.listings = v.listings.filter((l) => l.service_id !== id);
      vivSave(v); audit(db, admin, "delete", `viv_${entity}`, id); save(db);
      return ok({});
    }
    if (method === "PUT") {
      const keyVal = entity === "kurals" ? Number(id) : id;
      if (entity === "kurals" ? !(keyVal > 0) : !/^[a-z0-9_-]{1,60}$/.test(id)) return fail(400, entity === "kurals" ? "Kural number must be a positive number" : "ID may use lower-case letters, digits, - and _ only (max 60)");
      for (const lang of ["en", "ta"]) {
        if (!body[lang] || typeof body[lang] !== "object") return fail(400, `"${lang}" must be an object`);
        if (REQUIRED[entity] && !String(body[lang][REQUIRED[entity]] || "").trim()) return fail(400, `${lang}.${REQUIRED[entity]} is required`);
      }
      if (entity === "topics" && !v.categories.some((c) => c.id === body.category_id)) return fail(400, "The parent category / service does not exist");
      if (entity === "listings" && !v.services.some((x) => x.id === body.service_id)) return fail(400, "The parent category / service does not exist");
      const row = { [key]: keyVal, sort: Number(body.sort) || 0, en: body.en, ta: body.ta };
      for (const col of ["image", "tag", "icon", "category_id", "service_id"]) if (col in body) row[col] = String(body[col] ?? "").trim();
      if (entity === "listings") row.cities = (Array.isArray(body.cities) ? body.cities : []).map((c) => String(c).trim()).filter(Boolean).slice(0, 40);
      const i = v[entity].findIndex((r) => String(r[key]) === String(keyVal));
      if (i >= 0) v[entity][i] = { ...v[entity][i], ...row }; else v[entity].push(row);
      vivSave(v); audit(db, admin, "save", `viv_${entity}`, id); save(db);
      return ok({});
    }
  }

  if (path === "/api/admin/upload" && method === "POST") {
    const file = body instanceof FormData ? body.get("file") : null;
    if (!file) return fail(400, "Choose an image up to 8 MB");
    const url = await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(file); });
    return ok({ url });
  }

  const rv = await reviewAdminRoute(db, admin, method, path, body, query, { ok, fail, save, audit, inbox: demoInbox });
  if (rv) return rv;
  const uza = await uzhavanAdminRoute(method, path, body, query);
  if (uza) return uza;
  const sva = sevaiAdminRoute(method, path, body);
  if (sva) return sva;
  if (path.startsWith("/api/admin/bms-")) {
    const r = bmsAdminRoute(vivLoad(), admin, method, path, body, { ok, fail, vivSave, audit: (a, act, ent, id) => { audit(db, a, act, ent, id); save(db); } });
    if (r) return r;
  }
  if (path === "/api/admin/promotions" && method === "GET") {
    return ok({ items: [...db.promotions.filter((p) => (p.status || "accepted") === "accepted"), ...PROMOTIONS.filter((p) => !(db.hiddenPromos || []).includes(p.id))].map((p) => ({ id: p.id, mf_id: p.mfId || null, company: p.company, category: p.category, discount: p.discount, title: p.title.en, details: p.text.en, valid_till: p.validTill, code: p.code, is_official: !!p.official, video_url: p.videoUrl || null, status: "accepted" })) });
  }
  if ((m = path.match(/^\/api\/admin\/promotions\/(.+)$/)) && method === "DELETE") {
    const before = db.promotions.length;
    db.promotions = db.promotions.filter((p) => p.id !== m[1]);
    if (db.promotions.length === before) {
      // A built-in offer: hide it from the app (the public list already skips hidden offers).
      if (!PROMOTIONS.some((p) => p.id === m[1])) return fail(404, "Offer not found");
      db.hiddenPromos = [...new Set([...(db.hiddenPromos || []), m[1]])];
    }
    audit(db, admin, "delete", "promotions", m[1]); save(db);
    return ok({});
  }
  if (path === "/api/admin/posts") return ok({ items: [] });
  if (path === "/api/admin/messages") return ok({ items: db.tickets.map((x) => ({ id: x.id, name: x.name, email: x.email, phone: x.phone, topic: x.topic, message: x.message, nv_id: x.nvId, created_at: x.createdAt })).reverse() });
  if (path === "/api/admin/subscribers") return ok({ items: (db.subscribers || []).map((email) => ({ email, created_at: null })) });
  if (path === "/api/admin/audit") return ok({ items: db.audit || [] });

  if (path.startsWith("/api/admin/admins")) {
    if (admin.role !== "superadmin") return fail(403, "Only a super administrator can do this");
    if (method === "GET") return ok({ items: db.admins.map(adminPublic) });
    if (method === "POST") {
      const email = (body.email || "").trim().toLowerCase();
      if (!EMAIL_RE.test(email) || !(body.name || "").trim()) return fail(400, "Please give a name and a valid email");
      if (!(String(body.password || "").length >= 10 && /[a-z]/i.test(body.password) && /\d/.test(body.password))) return fail(400, "Password needs at least 10 characters, with letters and digits");
      if (db.admins.some((a) => a.email === email)) return fail(400, "An administrator with this email already exists");
      const a = { id: `a-${Date.now()}`, email, name: body.name.trim(), role: body.role === "superadmin" ? "superadmin" : "admin", active: true, password: body.password, createdAt: new Date().toISOString() };
      db.admins.push(a); audit(db, admin, "create", "admins", a.id); save(db);
      return ok({ admin: adminPublic(a) }, 201);
    }
    if ((m = path.match(/^\/api\/admin\/admins\/(.+)$/)) && method === "PATCH") {
      if (m[1] === admin.id) return fail(400, "You cannot deactivate your own account");
      const a = db.admins.find((x) => x.id === m[1]);
      if (!a) return fail(404, "Administrator not found");
      a.active = !!body.active; audit(db, admin, a.active ? "activate" : "deactivate", "admins", a.id); save(db);
      return ok({});
    }
  }
  return fail(404, `No route for ${method} ${path}`);
}

// "nv020010", " NV - 020010", "AE-484442" → "NV-020010", "E-484442" (same as normalizeID on the Go server).
export function normalizeId(v) {
  const s = String(v || "").replace(/\s+/g, "").toUpperCase();
  const m = s.match(/^(NV|MF|AE|E|GU)-?(\d{6})$/);
  return m ? `${m[1] === "AE" ? "E" : m[1]}-${m[2]}` : s;
}

// ---------- router ----------
async function route(method, path, body, query, token) {
  const db = load();
  const me = userByToken(db, token);
  let m;

  // Auth: /api/auth/:role/:action
  if ((m = path.match(/^\/api\/auth\/(general|farmer|manufacturer|entrepreneur)\/(register|login|send-otp|verify-otp|resend-otp)$/)) && method === "POST") {
    const [, role, action] = m;
    const email = (body.email || "").trim().toLowerCase();

    if (action === "register") {
      const capId = body.captcha_id || body.captchaId;
      const cap = (db.captchas || {})[capId];
      if (db.captchas && capId) delete db.captchas[capId];
      save(db);
      if (!cap || Date.now() - cap.at > 600000 || String(cap.code) !== String(body.captcha || "").trim()) {
        return fail(400, "The security code did not match. Please try the new code.");
      }
      const { user, error } = buildRegistration(role, body);
      if (error) return fail(400, error);
      if (db.users.some((u) => String(u.email).toLowerCase() === String(user.email).toLowerCase())) return fail(400, "Email already registered. Please login.");
      db.pending[user.email] = user;
      deliver(issueOtp(db, `auth:${user.email}`), { email: user.email, phone: user.phone });
      save(db);
      return ok({ message: "OTP sent to your email and mobile number.", sentTo: { email: maskEmail(user.email), phone: maskPhone(user.phone) } });
    }

    if (action === "login") {
      const capId = body.captcha_id || body.captchaId;
      const cap = (db.captchas || {})[capId];
      if (db.captchas && capId) delete db.captchas[capId];
      save(db);
      if (!cap || Date.now() - cap.at > 600000 || String(cap.code) !== String(body.captcha || "").trim()) {
        return fail(400, "The security code did not match. Please try the new code.");
      }
      // Same rules as the Go server: any letter case, ID with or without the dash, AE-… and E-… both accepted,
      // and a message that says exactly what does not match.
      const want = normalizeId(role === "manufacturer" ? body.mf_id : role === "entrepreneur" ? (body.ae_id || body.nv_id) : body.nv_id);
      const user = db.users.find((u) => String(u.email).toLowerCase() === email);
      if (user && signInBlocked(user)) return fail(403, signInBlocked(user));
      const ROLE = { farmer: "Farmer", manufacturer: "Manufacturer", entrepreneur: "Agri Entrepreneur", general: "General User" };
      const IDN = { farmer: "Namma Vivasayee ID (NV-…)", manufacturer: "Manufacturer ID (MF-…)", entrepreneur: "Agri Entrepreneur ID (E-…)" };
      if (!user) return fail(404, "No account was found with this email. Check the spelling of the email, or register as a new user.");
      if (user.role !== role) return fail(404, `This email is registered as a ${ROLE[user.role]}. Choose "${ROLE[user.role]}" and sign in again.`);
      if (role !== "general" && normalizeId(user.nvId) !== want) return fail(404, `This ${IDN[role]} does not match the email. Check the ID, or use "Forgot your ID?" to get it by email.`);
      deliver(issueOtp(db, `auth:${email}`), { email, phone: user.phone });
      save(db);
      return ok({ message: "OTP sent to your email and mobile number.", sentTo: { email: maskEmail(email), phone: maskPhone(user.phone) } });
    }

    if (action === "send-otp" || action === "resend-otp") {
      if (!email) return fail(400, "Email is required");
      const prev = db.otps[`auth:${email}`];
      if (action === "resend-otp" && prev && Date.now() - prev.created < RESEND_COOLDOWN_MS) {
        return fail(429, `Please wait ${Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - prev.created)) / 1000)} seconds before asking again`);
      }
      const who = db.users.find((u) => u.email === email) || db.pending[email];
      if (!who) return fail(404, "No account or registration found for this email");
      deliver(issueOtp(db, `auth:${email}`), { email, phone: who.phone });
      save(db);
      return ok({ message: "A new OTP has been sent.", sentTo: { email: maskEmail(email), phone: maskPhone(who.phone) } });
    }

    // verify-otp
    const err = checkOtp(db, `auth:${email}`, body.otp);
    if (err) { save(db); return fail(400, err); }
    let user;
    const pending = db.pending ? (db.pending[email] || Object.values(db.pending).find((p) => String(p?.email).toLowerCase() === email)) : null;
    if (body.context === "register" || (!user && pending)) {
      if (!pending && body.context === "register") {
        user = db.users.find((u) => String(u.email).toLowerCase() === email);
        if (!user) return fail(404, "Registration session expired. Please register again.");
      } else if (pending) {
        user = { ...pending, nvId: nextId(db, pending.role), status: pending.role === "general" ? "active" : "pending", createdAt: new Date().toISOString() };
        db.users.push(user);
        if (db.pending) {
          delete db.pending[email];
          if (pending.email) delete db.pending[pending.email];
        }
        const what = { farmer: "farmer", manufacturer: "manufacturer", entrepreneur: "Agri Entrepreneur", general: "general user" }[user.role];
        notice(db, "farmer", `New ${what} registration`, user.role === "general" ? `${user.name} registered as a general user.`
          : `${user.name} (${user.nvId}) registered as a ${what}.${user.status === "pending" ? " The account is waiting for approval." : ""}`,
          user.role === "farmer" ? "/admin/farmers" : `/admin/users?status=${user.status}`);
      }
    }
    if (!user) {
      user = db.users.find((u) => String(u.email).toLowerCase() === email);
      if (!user) return fail(404, "No account found with this email. Please register as a new user.");
    }
    save(db);
    return ok({ message: "OTP verified successfully", token: `demo.${user.nvId}`, user });
  }

  if (path === "/api/vivasayam" && method === "GET") return ok(vivAssemble(vivLoad()));

  // Captcha + "Forgot your Namma Vivasayee ID?"
  if (path === "/api/captcha" && method === "GET") {
    const { code, image } = makeDemoCaptcha();
    const id = `c${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
    db.captchas = { ...(db.captchas || {}), [id]: { code, at: Date.now() } };
    save(db);
    return ok({ id, image });
  }
  if (path === "/api/recover/id" && method === "POST") {
    const email = (body.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return fail(400, "Please enter a valid email address");
    const cap = (db.captchas || {})[body.captchaId];
    if (db.captchas) delete db.captchas[body.captchaId];
    save(db);
    if (!cap || Date.now() - cap.at > 600000 || String(cap.code) !== String(body.captcha || "").trim()) return fail(400, "The captcha did not match. Please try the new one.");
    const generic = { message: "If this email has a Namma Vivasayee account, a 6-digit code has been sent to it and to the registered mobile number." };
    const u = db.users.find((x) => x.email === email && !signInBlocked(x));
    if (!u) return ok(generic);
    deliver(issueOtp(db, `recover:${email}`), { email, phone: u.phone });
    save(db);
    return ok(generic);
  }
  if (path === "/api/recover/id/verify" && method === "POST") {
    const email = (body.email || "").trim().toLowerCase();
    const err = checkOtp(db, `recover:${email}`, body.otp);
    if (err) { save(db); return fail(400, err); }
    const u = db.users.find((x) => x.email === email);
    if (!u) return fail(404, "Account not found");
    save(db);
    if (u.role === "general") {
      demoInbox.add({ channel: "email", to: email, subject: "Signing in to Namma Vivasayee", text: `Vanakkam ${u.name}, your account is a general user account. It does not use a Namma Vivasayee ID: choose "General user" on the sign-in page and enter this email address.` });
      return ok({ nvId: null, role: u.role, name: u.name });
    }
    demoInbox.add({ channel: "email", to: email, subject: "Your Namma Vivasayee ID", text: `Vanakkam ${u.name}, your Namma Vivasayee ID is ${u.nvId}. Use it with this email address to sign in.` });
    return ok({ nvId: u.nvId, role: u.role, name: u.name });
  }

  const sv = sevaiRoute(db, me, method, path, body, query);
  if (sv) return sv;
  const uz = await uzhavanRoute(me, method, path, body, query);
  if (uz) return uz;
  if (path.startsWith("/api/admin/")) return adminRoute(db, method, path, body, query, token);

  // Uploads: /api/upload/:kind (logo | avatar | media)
  if ((m = path.match(/^\/api\/upload\/(logo|avatar|listing|question)$/)) && method === "POST") {
    const file = body instanceof FormData ? (body.get("file") || body.get("logo")) : null;
    if (!file) return fail(400, "No file received");
    if (file.size > 5 * 1024 * 1024) return fail(400, "File too large. Max size is 5MB");
    const url = await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(file); });
    return ok({ url });
  }

  // Everything below needs a signed-in user (except contact)
  if (path === "/api/contact" && method === "POST") {
    if (!body.name?.trim() || !EMAIL_RE.test(body.email || "") || !body.message?.trim()) return fail(400, "Please fill your name, a valid email and a message");
    const ticket = { id: rid("NVT"), ...body, createdAt: new Date().toISOString() };
    db.tickets.push(ticket);
    notice(db, "message", `New message: ${String(body.topic || "").trim()}`, `${body.name.trim()} (${body.email.trim().toLowerCase()}) wrote: ${body.message.trim().slice(0, 140)}`, "/admin/notifications");
    save(db);
    return ok({ ticketId: ticket.id });
  }

  if (path === "/api/newsletter" && method === "POST") {
    const email = (body.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return fail(400, "Please enter a valid email address");
    db.subscribers = Array.from(new Set([...(db.subscribers || []), email]));
    save(db);
    return ok({ message: "Subscribed" });
  }

  if (path === "/api/promotions" && method === "GET") {
    // Everyone sees accepted offers; a manufacturer also sees their own while they wait for review.
    const visible = (p) => (p.status || "accepted") === "accepted" || (me && p.mfId === me.nvId);
    const list = [...db.promotions.filter(visible), ...PROMOTIONS.filter((p) => !(db.hiddenPromos || []).includes(p.id))]
      .map((p) => ({ ...p, status: p.status || "accepted" }));
    return ok({ promotions: [...list.filter((p) => p.official), ...list.filter((p) => !p.official)] });
  }

  if (!me) return fail(401, "Please sign in to continue");
  if (signInBlocked(me)) return fail(403, signInBlocked(me));
  if (isPending(me) && method !== "GET" && (/^\/api\/promotions(\/|$)/.test(path) || /^\/api\/sevai\/listings(\/[^/]+)?$/.test(path)) && method !== "DELETE") return fail(403, NOT_APPROVED);

  if (path === "/api/me" && method === "GET") return ok({ user: me });

  const bk = bookingRoute(db, me, method, path, body, { ok, fail, save, vivLoad });
  if (bk) return bk;

  if (path === "/api/me/edit-otp" && method === "POST") {
    const channel = body.channel === "phone" ? "phone" : "email";
    deliver(issueOtp(db, `edit:${me.nvId}`), channel === "phone" ? { phone: me.phone } : { email: me.email });
    save(db);
    return ok({ channel, sentTo: channel === "phone" ? maskPhone(me.phone) : maskEmail(me.email) });
  }

  if (path === "/api/me/edit-verify" && method === "POST") {
    const err = checkOtp(db, `edit:${me.nvId}`, body.otp);
    if (err) { save(db); return fail(400, err); }
    const editToken = `edit.${me.nvId}.${Date.now()}`;
    db.edits[editToken] = { nvId: me.nvId, expires: Date.now() + EDIT_WINDOW_MS };
    save(db);
    return ok({ editToken, expiresIn: EDIT_WINDOW_MS / 1000 });
  }

  if (path === "/api/me" && method === "PUT") {
    const edit = db.edits[body.editToken];
    if (!edit || edit.nvId !== me.nvId || Date.now() > edit.expires) return fail(403, "Please verify with OTP again before saving changes.");
    const changes = body.changes || {};
    for (const locked of ["pan", "aadhaar", "nvId", "role"]) {
      if (locked in changes && changes[locked] !== me[locked]) return fail(403, "PAN, Aadhaar and Namma Vivasayee ID are permanent and cannot be changed.");
    }
    const allowed = {
      general: ["name", "email", "phone"],
      farmer: ["name", "farmerId", "email", "phone", "location", "avatarUrl"],
      manufacturer: ["name", "companyName", "phone", "phone2", "location", "email", "gst", "service", "description", "avatarUrl", "logoUrl"],
      entrepreneur: ["name", "companyName", "phone", "email", "service", "stage", "district", "state", "udyam", "gst", "website", "description", "avatarUrl", "logoUrl"],
    }[me.role];
    const next = { ...me };
    for (const k of allowed) if (k in changes) next[k] = typeof changes[k] === "string" ? changes[k].trim() : changes[k];
    if (!next.name) return fail(400, "Name cannot be empty");
    if (!EMAIL_RE.test(next.email)) return fail(400, "Please enter a valid email address");
    if (!PHONE_RE.test(next.phone)) return fail(400, "Phone number must be exactly 10 digits");
    if (me.role === "manufacturer" && next.phone2 && !PHONE_RE.test(next.phone2)) return fail(400, "Secondary phone number must be exactly 10 digits");
    if (me.role === "manufacturer" && !GST_RE.test((next.gst || "").toUpperCase())) return fail(400, "GST Number must be 15 alphanumeric characters");
    if (db.users.some((u) => u.email === next.email && u.nvId !== me.nvId)) return fail(400, "This email is already used by another account");
    if (me.role === "manufacturer") next.gst = next.gst.toUpperCase();
    if (me.role === "entrepreneur") {
      if (!next.companyName || !next.district) return fail(400, "Please check enterprise name, type, stage, district and state");
      if (next.gst && !GST_RE.test(next.gst.toUpperCase())) return fail(400, "Please check the GST and Udyam numbers");
      next.gst = (next.gst || "").toUpperCase(); next.udyam = (next.udyam || "").toUpperCase(); next.location = `${next.district}, ${next.state}`;
    }
    db.users = db.users.map((u) => (u.nvId === me.nvId ? next : u));
    delete db.edits[body.editToken];
    save(db);
    return ok({ user: next });
  }

  let pm;
  if ((pm = path.match(/^\/api\/promotions\/([^/]+)$/)) && (method === "PUT" || method === "DELETE")) {
    let i = db.promotions.findIndex((p) => p.id === pm[1] && p.mfId === me.nvId);
    const builtIn = PROMOTIONS.find((p) => p.id === pm[1] && p.mfId === me.nvId);
    if (i < 0 && builtIn && !(db.hiddenPromos || []).includes(builtIn.id)) {
      // Starting offers of the sample manufacturer can be edited / deleted too: keep a copy in this browser.
      db.hiddenPromos = [...(db.hiddenPromos || []), builtIn.id];
      db.promotions.unshift({ ...builtIn });
      i = 0;
    }
    if (i < 0) return fail(404, method === "PUT" ? "You can only change your own promotions" : "You can only delete your own promotions");
    if (method === "DELETE") { db.promotions.splice(i, 1); save(db); return ok({}); }
    if (!body.title?.trim() || !body.category || !(Number(body.discount) > 0 && Number(body.discount) <= 90) || !body.validTill) {
      return fail(400, "Please give a title, category, a discount between 1 and 90, and an end date");
    }
    db.promotions[i] = { ...db.promotions[i], category: body.category, discount: Number(body.discount), title: { en: body.title.trim(), ta: body.title.trim() },
      text: { en: body.text || "", ta: body.text || "" }, validTill: body.validTill, code: (body.code || "").toUpperCase(),
      status: "pending", reviewNote: null, reviewedAt: null, reviewedBy: null };
    notice(db, "promo", "Promotion changed", `${db.promotions[i].company} (${me.nvId}) changed the offer "${body.title.trim()}". It is waiting for review.`, "/admin/promotions");
    save(db);
    return ok({ promotion: db.promotions[i] });
  }
  if (path === "/api/promotions" && method === "POST") {
    if (me.role !== "manufacturer" && me.role !== "entrepreneur") return fail(403, "Only manufacturers and agri entrepreneurs can publish promotions");
    if (!body.title?.trim() || !body.category || !(Number(body.discount) > 0 && Number(body.discount) <= 90) || !body.validTill) {
      return fail(400, "Please give a title, category, a discount between 1 and 90, and an end date");
    }
    const promo = {
      id: rid("PR"), mfId: me.nvId, company: me.companyName, category: body.category, discount: Number(body.discount),
      title: { en: body.title.trim(), ta: body.title.trim() }, text: { en: body.text || "", ta: body.text || "" },
      validTill: body.validTill, code: (body.code || "").toUpperCase(), status: "pending", createdAt: new Date().toISOString(),
    };
    db.promotions.unshift(promo);
    notice(db, "promo", "New promotion request", `${promo.company} (${me.nvId}) sent the offer "${promo.title.en}" (${promo.discount}% off). It is waiting for review.`, "/admin/promotions");
    save(db);
    return ok({ promotion: promo }, 201);
  }

  return fail(404, `No route for ${method} ${path}`);
}

export async function demoAdapter(config) {
  const url = new URL(config.url, "http://demo.local");
  const method = (config.method || "get").toUpperCase();
  let body = config.data;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  const query = { ...Object.fromEntries(url.searchParams), ...(config.params || {}) };
  const auth = config.headers?.Authorization || config.headers?.get?.("Authorization") || "";
  const token = String(auth).replace(/^Bearer\s+/i, "");

  await new Promise((r) => setTimeout(r, 300 + Math.random() * 300));
  const { status, data } = await route(method, url.pathname, body, query, token);
  const response = { data, status, statusText: String(status), headers: {}, config, request: {} };
  if (status >= 400) throw new AxiosError(data.message, String(status), config, null, response);
  return response;
}
