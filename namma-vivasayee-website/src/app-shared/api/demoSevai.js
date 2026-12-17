// In-browser versions of the Uzhavar Sevai, captcha and account-recovery endpoints (same request / reply shapes as the Go server).
import SEED from "../data/sevai-seed.json";
import SCHEMES26 from "../data/schemes-2026.json";

const KEY = "nv_demo_sevai_v14";
const fresh = () => ({
  prices: SEED.prices.map((p) => ({ ...p, price_date: new Date().toISOString().slice(0, 10) })),
  stock: SEED.stock,
  // 2026 central and Tamil Nadu schemes (text in English; the app translates it with its dictionaries).
  schemes: SCHEMES26.schemes.map((s) => ({ ...s, active: true, checked_on: SCHEMES26.checked })),
  announcements: SEED.announcements.map((a, i) => ({ ...a, active: true, created_at: new Date(Date.now() - i * 86400000).toISOString() })),
  listings: SEED.listings.map((l, i) => ({ ...l, created_at: new Date(Date.now() - (i + 1) * 3600000 * 7).toISOString(), updated_at: new Date(Date.now() - (i + 1) * 3600000 * 7).toISOString() })),
  questions: SEED.questions.map(({ answers, ...q }, i) => ({ ...q, created_at: new Date(Date.now() - (i + 1) * 86400000).toISOString() })),
  answers: SEED.questions.flatMap((q) => q.answers.map((a, i) => ({ id: Number(String(a.id).replace(/\D/g, "")) || i + 1, question_id: q.id, nv_id: null, name: a.name, body: a.body, body_ta: a.body_ta, is_expert: a.by === "expert", created_at: new Date().toISOString() }))),
  applications: [],
  seq: { listing: 100100, question: 100100, answer: 100, app: 100000 },
});
export const sevaiLoad = () => { try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return fresh(); } };
export const sevaiSave = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage full */ } };

const ok = (data, status = 200) => ({ status, data: { success: true, ...data } });
const fail = (status, message) => ({ status, data: { success: false, message } });
const low = (v) => String(v || "").toLowerCase().trim();
const PHONE_RE = /^\d{10}$/;
const KINDS = ["sell", "buy", "rent_machine", "lease_land", "cattle"];

const sellerOf = (db, nvId) => {
  const u = db.users.find((x) => x.nvId === nvId);
  return { seller: u ? (u.role === "manufacturer" && u.companyName ? u.companyName : u.name) : "Namma Vivasayee member", seller_role: u?.role || "general" };
};

export function sevaiRoute(db, me, method, path, body, query) {
  const v = sevaiLoad();
  let m;
  // ---------- public ----------
  if (method === "GET" && path === "/api/sevai/prices") {
    const q = low(query.q);
    const out = v.prices.filter((p) => (!query.district || p.district === query.district) && (!query.category || p.category === query.category)
      && (!q || low(p.en).includes(q) || String(p.ta).includes(query.q.trim()) || low(p.market_en).includes(q)));
    return ok({ prices: out.sort((a, b) => a.category.localeCompare(b.category) || a.en.localeCompare(b.en)) });
  }
  if (method === "GET" && path === "/api/sevai/stock") {
    const q = low(query.q);
    return ok({
      stock: v.stock.filter((s) => {
        if (query.district && s.district !== query.district) return false;
        if (query.type) {
          if (query.type === "godown") {
            const isG = s.is_godown || low(s.outlet).includes("godown") || low(s.outlet).includes("warehous") || low(s.outlet).includes("tnwc") || low(s.outlet).includes("cwc") || low(s.outlet).includes("tanfed") || low(s.item_type) === "godown";
            if (!isG) return false;
          } else if (s.item_type !== query.type) {
            return false;
          }
        }
        if (q) {
          const match = low(s.item).includes(q) || low(s.outlet).includes(q) || low(s.block || "").includes(q) || low(s.variety || "").includes(q) || low(s.district || "").includes(q);
          if (!match) return false;
        }
        return true;
      })
    });
  }
  if (method === "GET" && path === "/api/sevai/schemes") return ok({ schemes: v.schemes.filter((s) => s.active) });
  if (method === "GET" && path === "/api/sevai/announcements") return ok({ announcements: v.announcements.filter((a) => a.active) });
  if (method === "GET" && path === "/api/sevai/listings") {
    const q = low(query.q);
    const mine = query.mine === "1" && me ? me.nvId : "";
    const out = v.listings.filter((l) => (!query.kind || l.kind === query.kind) && (!query.district || l.district === query.district)
      && (!q || low(l.title).includes(q) || low(l.description).includes(q) || low(l.title_ta).includes(q) || low(l.description_ta).includes(q)) && (mine ? l.nv_id === mine : l.status === "active"));
    return ok({ listings: out.sort((a, b) => b.created_at.localeCompare(a.created_at)).map((l) => ({ ...l, ...sellerOf(db, l.nv_id) })) });
  }
  if (method === "GET" && path === "/api/sevai/questions") {
    const q = low(query.q);
    return ok({ questions: v.questions.filter((x) => !q || low(x.title).includes(q) || low(x.body).includes(q) || low(x.crop).includes(q) || low(x.title_ta).includes(q) || low(x.body_ta).includes(q) || low(x.crop_ta).includes(q))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((x) => ({ ...x, asked_by: sellerOf(db, x.nv_id).seller, answers: v.answers.filter((a) => a.question_id === x.id).length, expert_answered: v.answers.some((a) => a.question_id === x.id && a.is_expert) })) });
  }
  if (method === "GET" && (m = path.match(/^\/api\/sevai\/questions\/([^/]+)$/))) {
    const qn = v.questions.find((x) => x.id === m[1]);
    if (!qn) return fail(404, "Question not found");
    return ok({ question: { ...qn, asked_by: sellerOf(db, qn.nv_id).seller }, answers: v.answers.filter((a) => a.question_id === qn.id).sort((a, b) => Number(b.is_expert) - Number(a.is_expert) || a.created_at.localeCompare(b.created_at)) });
  }
  if (!path.startsWith("/api/sevai/")) return null;
  if (!me) return fail(401, "Please sign in to continue");

  // ---------- signed in ----------
  if ((path === "/api/sevai/listings" && method === "POST") || ((m = path.match(/^\/api\/sevai\/listings\/([^/]+)$/)) && method === "PUT")) {
    const b = body;
    if (!KINDS.includes(b.kind)) return fail(400, "Choose what you want to do: sell, buy, rent out a machine, lease land or sell cattle");
    if (!String(b.title || "").trim() || b.title.length > 120) return fail(400, "Please add a title (up to 120 characters)");
    if (!String(b.district || "").trim()) return fail(400, "Please choose your district");
    if (!PHONE_RE.test(String(b.phone || "").trim())) return fail(400, "Phone number must be exactly 10 digits");
    if ((b.photos || []).length > 5) return fail(400, "Up to 5 photos");
    const row = {
      kind: b.kind, category: String(b.category || "").trim(), title: b.title.trim(), description: String(b.description || "").trim(),
      price: b.price === null || b.price === undefined || b.price === "" ? null : Number(b.price), price_unit: String(b.price_unit || "").trim(),
      quantity: String(b.quantity || "").trim(), district: b.district.trim(), village: String(b.village || "").trim(), phone: b.phone.trim(),
      photos: b.photos || [], status: ["active", "sold", "closed"].includes(b.status) ? b.status : "active", updated_at: new Date().toISOString(),
    };
    let listing;
    if (m) {
      const i = v.listings.findIndex((l) => l.id === m[1] && l.nv_id === me.nvId);
      if (i < 0) return fail(404, "You can only change your own listings");
      v.listings[i] = listing = { ...v.listings[i], ...row };
    } else {
      v.seq.listing += 1;
      listing = { id: `L-${v.seq.listing}`, nv_id: me.nvId, created_at: row.updated_at, ...row };
      v.listings.unshift(listing);
    }
    sevaiSave(v);
    return ok({ listing: { ...listing, ...sellerOf(db, listing.nv_id) } }, m ? 200 : 201);
  }
  if ((m = path.match(/^\/api\/sevai\/(listings|questions)\/([^/]+)$/)) && method === "DELETE") {
    const before = v[m[1]].length;
    v[m[1]] = v[m[1]].filter((x) => !(x.id === m[2] && x.nv_id === me.nvId));
    if (v[m[1]].length === before) return fail(404, "You can only delete your own posts");
    if (m[1] === "questions") v.answers = v.answers.filter((a) => a.question_id !== m[2]);
    sevaiSave(v);
    return ok({});
  }
  if ((path === "/api/sevai/questions" && method === "POST") || ((m = path.match(/^\/api\/sevai\/questions\/([^/]+)$/)) && method === "PUT")) {
    const title = String(body.title || "").trim();
    if (!title || title.length > 160) return fail(400, "Please write your question (title up to 160 characters)");
    const row = { crop: String(body.crop || "").trim(), title, body: String(body.body || "").trim(), photo: String(body.photo || ""), updated_at: new Date().toISOString() };
    let id;
    if (m) {
      const i = v.questions.findIndex((x) => x.id === m[1] && x.nv_id === me.nvId);
      if (i < 0) return fail(404, "You can only change your own questions");
      v.questions[i] = { ...v.questions[i], ...row };
      id = m[1];
    } else {
      v.seq.question += 1;
      id = `Q-${v.seq.question}`;
      v.questions.unshift({ id, nv_id: me.nvId, created_at: row.updated_at, ...row });
    }
    sevaiSave(v);
    return ok({ id });
  }
  if ((m = path.match(/^\/api\/sevai\/questions\/([^/]+)\/answers$/)) && method === "POST") {
    if (!v.questions.some((x) => x.id === m[1])) return fail(404, "Question not found");
    const text = String(body.body || "").trim();
    if (!text) return fail(400, "Please write an answer (up to 3,000 characters)");
    v.seq.answer += 1;
    v.answers.push({ id: v.seq.answer, question_id: m[1], nv_id: me.nvId, name: me.role === "manufacturer" && me.companyName ? me.companyName : me.name, body: text, is_expert: false, created_at: new Date().toISOString() });
    sevaiSave(v);
    return ok({}, 201);
  }
  if ((m = path.match(/^\/api\/sevai\/answers\/([^/]+)$/)) && method === "DELETE") {
    const before = v.answers.length;
    v.answers = v.answers.filter((a) => !(String(a.id) === m[1] && a.nv_id === me.nvId));
    if (v.answers.length === before) return fail(404, "You can only delete your own answers");
    sevaiSave(v);
    return ok({});
  }
  if ((m = path.match(/^\/api\/sevai\/schemes\/([^/]+)\/apply$/)) && method === "POST") {
    const s = v.schemes.find((x) => x.id === m[1] && x.active);
    if (!s) return fail(404, "Scheme not found");
    if (!String(body.name || "").trim() || !PHONE_RE.test(String(body.phone || "").trim()) || !String(body.district || "").trim()) return fail(400, "Please give your name, a 10-digit phone number and your district");
    v.seq.app += 1;
    const app = {
      id: `NVA-${v.seq.app}`, scheme_id: s.id, nv_id: me.nvId, name: body.name.trim(), phone: body.phone.trim(), district: body.district.trim(),
      land_acres: body.land_acres === "" || body.land_acres == null ? null : Number(body.land_acres), crop: String(body.crop || "").trim(), note: String(body.note || "").trim(),
      status: "submitted", status_note: "", created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    };
    v.applications.unshift(app);
    sevaiSave(v);
    return ok({ application: app }, 201);
  }
  if (path === "/api/sevai/applications" && method === "GET") {
    return ok({ applications: v.applications.filter((a) => a.nv_id === me.nvId).map((a) => {
      const s = v.schemes.find((x) => x.id === a.scheme_id);
      return { ...a, scheme_en: s?.en.title, scheme_ta: s?.ta?.title };
    }) });
  }
  return fail(404, `No route for ${method} ${path}`);
}

// ---------- admin (same paths as the Go server) ----------
const SPEC = { prices: "prices", stock: "stock", schemes: "schemes", announcements: "announcements" };
export function sevaiAdminRoute(method, path, body) {
  const v = sevaiLoad();
  let m;
  if ((m = path.match(/^\/api\/admin\/sevai\/(prices|stock|schemes|announcements)(?:\/([^/]+))?$/))) {
    const list = SPEC[m[1]];
    const textKey = list === "schemes" || list === "announcements";
    if (method === "GET") return ok({ items: v[list] });
    if (method === "DELETE") {
      const before = v[list].length;
      v[list] = v[list].filter((x) => String(x.id) !== m[2]);
      if (v[list].length === before) return fail(404, "Not found");
      sevaiSave(v);
      return ok({});
    }
    const row = { ...body, updated_at: new Date().toISOString() };
    if (m[2]) {
      const i = v[list].findIndex((x) => String(x.id) === m[2]);
      if (i >= 0) v[list][i] = { ...v[list][i], ...row };
      else if (textKey) v[list].push({ id: m[2], active: true, created_at: row.updated_at, ...row });
      else return fail(404, "Not found");
    } else {
      const id = textKey ? String(body.id || "").trim() : Math.max(0, ...v[list].map((x) => Number(x.id) || 0)) + 1;
      if (textKey && !/^[a-z0-9_-]{1,60}$/.test(id)) return fail(400, "ID may use lower-case letters, digits, - and _ only");
      v[list].push({ active: true, created_at: row.updated_at, ...row, id });
    }
    sevaiSave(v);
    return ok({});
  }
  if (path === "/api/admin/applications" && method === "GET") return ok({ items: v.applications.map((a) => ({ ...a, scheme: v.schemes.find((s) => s.id === a.scheme_id)?.en.title })) });
  if ((m = path.match(/^\/api\/admin\/applications\/([^/]+)$/)) && method === "PATCH") {
    const a = v.applications.find((x) => x.id === m[1]);
    if (!a) return fail(404, "Application not found");
    if (!["submitted", "under_review", "approved", "rejected"].includes(body.status)) return fail(400, "Invalid status");
    a.status = body.status; a.status_note = String(body.status_note || ""); a.updated_at = new Date().toISOString();
    sevaiSave(v);
    return ok({});
  }
  if (path === "/api/admin/listings" && method === "GET") return ok({ items: v.listings });
  if (path === "/api/admin/questions" && method === "GET") return ok({ items: v.questions.map((q) => ({ ...q, answers: v.answers.filter((a) => a.question_id === q.id).length, expert_answered: v.answers.some((a) => a.question_id === q.id && a.is_expert) })) });
  if ((m = path.match(/^\/api\/admin\/(listings|questions)\/([^/]+)$/)) && method === "DELETE") {
    const before = v[m[1]].length;
    v[m[1]] = v[m[1]].filter((x) => x.id !== m[2]);
    if (v[m[1]].length === before) return fail(404, "Not found");
    sevaiSave(v);
    return ok({});
  }
  if ((m = path.match(/^\/api\/admin\/questions\/([^/]+)\/answers$/)) && method === "POST") {
    if (!v.questions.some((q) => q.id === m[1])) return fail(404, "Question not found");
    if (!String(body.body || "").trim()) return fail(400, "Please write an answer");
    v.seq.answer += 1;
    v.answers.push({ id: v.seq.answer, question_id: m[1], nv_id: null, name: "Namma Vivasayee Agri Desk", body: body.body.trim(), is_expert: true, created_at: new Date().toISOString() });
    sevaiSave(v);
    return ok({}, 201);
  }
  return null;
}

// ---------- captcha (drawn as shapes, not text) ----------
const UPPER_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER_CHARS = "abcdefghjkmnpqrstuvwxyz";
const DIGIT_CHARS = "23456789";
const ALL_CHARS = UPPER_CHARS + LOWER_CHARS + DIGIT_CHARS;

const G = {
  0: [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  1: ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  2: [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  3: ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  4: ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  5: ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  6: [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  7: ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  8: [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  9: [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  a: [".....", ".....", ".###.", "....#", ".####", "#...#", ".####"],
  b: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "####."],
  c: [".....", ".....", ".###.", "#....", "#....", "#...#", ".###."],
  d: ["....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"],
  e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".###."],
  f: ["..##.", ".#..#", ".#...", "###..", ".#...", ".#...", ".#..."],
  g: [".....", ".....", ".####", "#...#", ".####", "....#", ".###."],
  h: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "#...#"],
  j: ["...#.", ".....", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  k: ["#....", "#....", "#..#.", "###..", "#.#..", "#..#.", "#...#"],
  m: [".....", ".....", "##.##", "#.#.#", "#.#.#", "#...#", "#...#"],
  n: [".....", ".....", "####.", "#...#", "#...#", "#...#", "#...#"],
  p: [".....", ".....", "####.", "#...#", "####.", "#....", "#...."],
  q: [".....", ".....", ".####", "#...#", ".####", "....#", "....#"],
  r: [".....", ".....", "#.##.", "##..#", "#....", "#....", "#...."],
  s: [".....", ".....", ".####", "#....", ".###.", "....#", "####."],
  t: [".#...", ".#...", "###..", ".#...", ".#...", ".#..#", "..##."],
  u: [".....", ".....", "#...#", "#...#", "#...#", "#...#", ".####"],
  v: [".....", ".....", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  w: [".....", ".....", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  x: [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  y: [".....", ".....", "#...#", "#...#", ".####", "....#", ".###."],
  z: [".....", ".....", "#####", "...#.", "..#..", ".#...", "#####"],
};

export function makeDemoCaptcha() {
  // Guarantee at least one uppercase letter, one lowercase letter, and one number
  const u = UPPER_CHARS[Math.floor(Math.random() * UPPER_CHARS.length)];
  const l = LOWER_CHARS[Math.floor(Math.random() * LOWER_CHARS.length)];
  const d = DIGIT_CHARS[Math.floor(Math.random() * DIGIT_CHARS.length)];
  const chars = [u, l, d];
  while (chars.length < 6) {
    chars.push(ALL_CHARS[Math.floor(Math.random() * ALL_CHARS.length)]);
  }
  // Fisher-Yates shuffle to randomize the character order
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  const code = chars.join("");
  const inks = ["#0c2a1c", "#0a6b3d", "#785000", "#283c78"];
  let shapes = "";
  [...code].forEach((ch, i) => {
    const s = 4 + Math.floor(Math.random() * 2);
    const ox = 8 + i * 27 + Math.random() * 4;
    const oy = 8 + Math.random() * 10;
    const rot = (Math.random() - 0.5) * 20;
    const ink = inks[Math.floor(Math.random() * inks.length)];
    let cells = "";
    const glyph = G[ch] || G["A"];
    glyph.forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") cells += `<rect x="${x * s}" y="${y * s}" width="${s}" height="${s}"/>`; }));
    shapes += `<g fill="${ink}" transform="translate(${ox.toFixed(1)} ${oy.toFixed(1)}) rotate(${rot.toFixed(1)} 10 14)">${cells}</g>`;
  });
  let noise = "";
  for (let k = 0; k < 3; k++) {
    const y = 10 + Math.random() * 40;
    noise += `<path d="M0 ${y.toFixed(1)} Q 45 ${(y + (Math.random() - 0.5) * 30).toFixed(1)} 90 ${y.toFixed(1)} T 180 ${(y + (Math.random() - 0.5) * 20).toFixed(1)}" stroke="${inks[k]}" stroke-width="1.2" fill="none"/>`;
  }
  for (let k = 0; k < 90; k++) noise += `<circle cx="${(Math.random() * 180).toFixed(1)}" cy="${(Math.random() * 60).toFixed(1)}" r="0.9" fill="#7a9a88"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="60" viewBox="0 0 180 60"><rect width="180" height="60" fill="#f0f8f3"/>${shapes}${noise}</svg>`;
  return { code, image: `data:image/svg+xml;base64,${btoa(svg)}` };
}
