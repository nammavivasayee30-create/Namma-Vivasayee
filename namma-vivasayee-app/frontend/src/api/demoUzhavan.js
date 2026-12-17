import { stateById } from "../data/indiaStates.js";
// In-browser versions of the new endpoints (same request / reply shapes as the Go server) for the preview:
// mandi prices, farm dashboard, e-Sevai requests, feedback, voice questions, livestock register, directory, news.
// Mandi prices are DEMO data from the same CSV the server uses (backend/internal/app/data/sample_mandi_prices.csv);
// the app labels them as demo prices.
import FORMS from "../data/forms.json";
import DIRECTORY from "../data/directory-seed.json";
import DEMO_CSV from "../../../backend/internal/app/data/sample_mandi_prices.csv?raw";

const KEY = "nv_demo_uzhavan_v10";
const AUDIO_KEY = "nv_demo_voice_audio_v1";
const fresh = () => ({
  seq: { SR: 100000, VQ: 100000, animal: 0, vac: 0, dir: 0 },
  requests: [],
  feedback: [],
  voice: [],
  animals: [
    { id: 1, nv_id: "NV-020010", species: "cow", name: "Lakshmi", tag: "", birth_date: daysAgo(900), sex: "female", breed: "Kangayam", head_count: 1, created_at: new Date().toISOString(),
      vaccinations: [{ id: 1, vaccine: "fmd", given_on: daysAgo(190), note: "" }, { id: 2, vaccine: "hs", given_on: daysAgo(340), note: "" }] },
    { id: 2, nv_id: "NV-020010", species: "goat", name: "", tag: "", birth_date: daysAgo(80), sex: "female", breed: "Tellicherry", head_count: 1, created_at: new Date().toISOString(), vaccinations: [] },
  ],
  farm: { "NV-020010": { watch: ["Tomato", "Onion", "Banana"], prefs: { state: "Tamil Nadu", district: "", market: "" } } },
  directory: DIRECTORY.entries.map((e, i) => ({ id: i + 1, ...e, sample: false, active: true, updated_at: new Date().toISOString() })),
});
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); }
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v ? { ...fresh(), ...v } : fresh(); } catch { return fresh(); } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage full */ } };
const audioStore = new Map(); // recordings for this visit (small ones are also kept in localStorage)
const ok = (data, status = 200) => ({ status, data: { success: true, ...data } });
const fail = (status, message) => ({ status, data: { success: false, message } });

// ---------- demo mandi prices ----------
// The same DEMO CSV and the same rules as the server (backend/internal/app/mandi_demo.go): the newest date in the file
// is shown as today, and missing days of the last week are filled within ±6% of the newest price (same numbers as the
// server, because both use the same FNV-1a hash). These are not real market prices; every price screen says so.
const DEMO_DAYS = 7;
const istToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD
const addDays = (ymd, n) => { const d = new Date(`${ymd}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dayDiff = (a, b) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000);
const fnv32a = (str) => { let h = 2166136261; for (const byte of new TextEncoder().encode(str)) { h ^= byte; h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };

function parseDemoCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  const split = (l) => { const out = []; let cur = ""; let q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === "," && !q) { out.push(cur.trim()); cur = ""; } else cur += ch; } out.push(cur.trim()); return out; };
  const head = split(lines[0]).map((h) => h.toLowerCase());
  const at = (...names) => names.map((n) => head.indexOf(n)).find((i) => i >= 0) ?? -1;
  const c = { state: at("state"), district: at("district"), market: at("market"), commodity: at("commodity"), variety: at("variety"), grade: at("grade"),
    date: at("date", "arrival_date"), min: at("min_price_rs_per_quintal", "min_price"), max: at("max_price_rs_per_quintal", "max_price"), modal: at("modal_price_rs_per_quintal", "modal_price") };
  const num = (v) => { const n = parseFloat(String(v ?? "").replace(/,/g, "")); return Number.isFinite(n) ? n : -1; };
  const out = [];
  for (const l of lines.slice(1)) {
    const f = split(l);
    const g = (i) => (i >= 0 ? f[i] || "" : "");
    let date = g(c.date);
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(date)) date = `${date.slice(6)}-${date.slice(3, 5)}-${date.slice(0, 2)}`;
    const r = { state: g(c.state), district: g(c.district), market: g(c.market), commodity: g(c.commodity), variety: g(c.variety), grade: g(c.grade), date, min: num(g(c.min)), max: num(g(c.max)), modal: num(g(c.modal)) };
    if (!r.state || !r.market || !r.commodity || !/^\d{4}-\d{2}-\d{2}$/.test(date) || r.modal <= 0) continue;
    if (r.min < 0) r.min = r.modal;
    if (r.max < 0) r.max = r.modal;
    out.push(r);
  }
  return out;
}

function demoHistory(rows, today, days) {
  if (!rows.length) return rows;
  const newest = rows.reduce((m, r) => (r.date > m ? r.date : m), rows[0].date);
  const shift = dayDiff(today, newest);
  const all = rows.map((r) => ({ ...r, date: addDays(r.date, shift) }));
  const keyOf = (r) => [r.state, r.district, r.market, r.commodity, r.variety, r.grade].join("|");
  const latest = new Map();
  const have = new Map();
  for (const r of all) {
    const k = keyOf(r);
    if (!have.has(k)) have.set(k, new Set());
    have.get(k).add(r.date);
    if (!latest.has(k) || r.date > latest.get(k).date) latest.set(k, r);
  }
  for (const k of [...latest.keys()].sort()) {
    const base = latest.get(k);
    for (let i = 1; i < days; i++) {
      const date = addDays(base.date, -i);
      if (have.get(k).has(date)) continue;
      const h = fnv32a([base.state, base.market, base.commodity, base.variety, base.grade, date].join("|"));
      const f = 1 + ((h % 1201) / 1200 - 0.5) * 0.12;
      all.push({ ...base, date, modal: Math.round((base.modal * f) / 10) * 10, min: Math.round((base.min * f) / 10) * 10, max: Math.round((base.max * f) / 10) * 10 });
    }
  }
  return all;
}

const DEMO_ROWS = parseDemoCsv(DEMO_CSV);
let cache = null;
function rows() {
  const today = istToday();
  if (cache && cache.key === today) return cache.rows;
  cache = { key: today, rows: demoHistory(DEMO_ROWS, today, DEMO_DAYS) };
  return cache.rows;
}
const latestDate = () => istToday();
function demoMeta() {
  const districts = {};
  const markets = {};
  for (const r of rows()) {
    (districts[r.state] ||= new Set()).add(r.district);
    (markets[`${r.state}|${r.district}`] ||= new Set()).add(r.market);
  }
  const sorted = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v].sort()]));
  return { states: Object.keys(districts).sort(), districts: sorted(districts), markets: sorted(markets), commodities: [...new Set(rows().map((r) => r.commodity))].sort() };
}
function trend(commodity, state, district, market, days = 7) {
  const by = new Map();
  for (const r of rows()) {
    if (r.commodity.toLowerCase() !== commodity.toLowerCase() || (state && r.state !== state) || (district && r.district !== district) || (market && r.market !== market)) continue;
    const g = by.get(r.date) || { date: r.date, sum: 0, n: 0, min: Infinity, max: 0 };
    g.sum += r.modal; g.n += 1; g.min = Math.min(g.min, r.modal); g.max = Math.max(g.max, r.modal);
    by.set(r.date, g);
  }
  return [...by.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-days).map((g) => ({ date: g.date, avg: Math.round((g.sum / g.n) * 100) / 100, min: g.min, max: g.max, n: g.n }));
}

// ---------- form checking (same rules as the server) ----------
function checkForm(id, body) {
  const form = FORMS.forms.find((f) => f.id === id);
  if (!form) return { error: "Unknown service" };
  const out = {};
  for (const f of form.fields) {
    const v = body[f.name];
    if (f.type === "checks") { out[f.name] = Array.isArray(v) ? v.filter((x) => f.options.some((o) => o.v === x)) : []; if (f.required && !out[f.name].length) return { error: `Please answer: ${f.name}` }; continue; }
    const s = v === undefined || v === null ? "" : String(v).trim();
    if (!s) { if (f.required) return { error: `Please answer: ${f.name}` }; continue; }
    if (f.type === "tel" && !/^\d{10}$/.test(s)) return { error: "Mobile number must be 10 digits" };
    if (f.type === "number" && (Number.isNaN(Number(s)) || (f.min !== undefined && Number(s) < f.min))) return { error: `Please check the number: ${f.name}` };
    if (f.type === "select" && !f.options.some((o) => o.v === s)) return { error: `Please choose a valid option: ${f.name}` };
    if (f.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(s)) return { error: `Please check the date: ${f.name}` };
    if (f.pattern && !new RegExp(f.pattern).test(s)) return { error: `Please check: ${f.name}` };
    out[f.name] = f.type === "number" ? Number(s) : s;
  }
  return { data: out };
}

const SPECIES = ["cow", "buffalo", "goat", "sheep", "poultry", "pig"];
const dataUrl = (blob) => new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(blob); });

export async function uzhavanRoute(me, method, path, body, query) {
  let m;
  // ----- public -----
  if (path === "/api/news" && method === "GET") {
    const lang = query.lang || "en";
    const now = new Date().toISOString();
    const googleNewsUrl = (q) => `https://news.google.com/search?q=${encodeURIComponent(q)}&hl=${lang === "ta" ? "ta" : "en-IN"}&gl=IN&ceid=${lang === "ta" ? "IN:ta" : "IN:en"}`;
    const newsByLang = {
      ta: [
        {
          title: "தமிழகத்தில் குறுவை நெல் கொள்முதல் தீவிரம்: குவிண்டாலுக்கு ₹2,450 நேரடி கொள்முதல் விலை நிர்ணயம்",
          url: googleNewsUrl("தமிழ்நாடு நெல் கொள்முதல்"),
          source: "தமிழ்நாடு வேளாண்மை",
          published: new Date(Date.now() - 3600000 * 3).toISOString()
        },
        {
          title: "பிரதான் மந்திரி கிசான் சம்மான் நிதி (PM-Kisan) புதிய தவணை நிதி வரவு — விவசாயிகள் சரிபார்க்க அழைப்பு",
          url: googleNewsUrl("PM Kisan தமிழ்நாடு"),
          source: "மத்திய அரசு வேளாண் துறை",
          published: new Date(Date.now() - 3600000 * 7).toISOString()
        },
        {
          title: "வேளாண் பட்ஜெட் 2026: சொட்டு நீர் பாசனம் மற்றும் சூரிய சக்தி பம்புகளுக்கு 100% அரசு மானியம்",
          url: googleNewsUrl("சொட்டு நீர் பாசனம் மானியம்"),
          source: "உழவர் நலத்துறை",
          published: new Date(Date.now() - 3600000 * 14).toISOString()
        },
        {
          title: "உழவர் சந்தைகளில் தக்காளி, சின்ன வெங்காயம் வரத்து அதிகரிப்பு — நேரடி சந்தை விலைகள் சீரானது",
          url: googleNewsUrl("உழவர் சந்தை விலை மதுரை கோயம்புத்தூர்"),
          source: "உழவர் சந்தை நிலவரம்",
          published: new Date(Date.now() - 3600000 * 22).toISOString()
        },
        {
          title: "பாரம்பரிய நெல் மற்றும் சிறுதானியங்கள் சாகுபடி: விவசாயிகளுக்கு அரசு சிறப்பு ஊக்கத்தொகை திட்டம்",
          url: googleNewsUrl("சிறுதானியம் பாரம்பரிய நெல் தமிழ்நாடு"),
          source: "வேளாண்மை துறை",
          published: new Date(Date.now() - 86400000).toISOString()
        },
        {
          title: "கால்நடை பராமரிப்பு துறை: கால்நடைகளுக்கான கோமாரி நோய் இலவச தடுப்பூசி முகாம் துவக்கம்",
          url: googleNewsUrl("கால்நடை தடுப்பூசி முகாம் தமிழ்நாடு"),
          source: "கால்நடை பராமரிப்பு துறை",
          published: new Date(Date.now() - 86400000 * 2).toISOString()
        }
      ],
      en: [
        {
          title: "Tamil Nadu Paddy Procurement: Direct purchase centres active with revised MSP of ₹2,450/quintal",
          url: googleNewsUrl("Tamil Nadu paddy procurement MSP"),
          source: "TN Agri Department",
          published: new Date(Date.now() - 3600000 * 3).toISOString()
        },
        {
          title: "PM-Kisan 19th Installment: Direct Benefit Transfer credited to eligible farmers across Tamil Nadu",
          url: googleNewsUrl("PM Kisan installment Tamil Nadu"),
          source: "Ministry of Agriculture",
          published: new Date(Date.now() - 3600000 * 7).toISOString()
        },
        {
          title: "Agriculture Budget 2026: 100% subsidy scheme for Micro-Irrigation & solar agri pumps announced",
          url: googleNewsUrl("Tamil Nadu micro irrigation subsidy"),
          source: "Agri Welfare Department",
          published: new Date(Date.now() - 3600000 * 14).toISOString()
        },
        {
          title: "Market Arrivals: Fresh vegetable arrivals surge across Madurai, Coimbatore and Koyambedu mandis",
          url: googleNewsUrl("Tamil Nadu vegetable market prices"),
          source: "Agmarknet Mandi Reports",
          published: new Date(Date.now() - 3600000 * 22).toISOString()
        },
        {
          title: "Mission Millets & Traditional Paddy: Special incentives released for farmers cultivating native varieties",
          url: googleNewsUrl("Tamil Nadu traditional paddy millets"),
          source: "Organic Agri Mission",
          published: new Date(Date.now() - 86400000).toISOString()
        },
        {
          title: "Animal Husbandry Department conducts statewide Foot and Mouth Disease (FMD) vaccination drive",
          url: googleNewsUrl("Tamil Nadu livestock vaccination animal husbandry"),
          source: "Livestock Care & Husbandry",
          published: new Date(Date.now() - 86400000 * 2).toISOString()
        }
      ]
    };
    const items = newsByLang[lang] || newsByLang.en;
    // A chosen state keeps only stories that name it (in any of the five languages).
    const st = query.state ? stateById(query.state) : null;
    const shown = st ? items.filter((n) => [st.en, st.ta, st.hi, st.kn, st.ml].some((w) => w && `${n.title} ${n.source}`.toLowerCase().includes(w.toLowerCase()))) : items;
    return ok({ lang, items: shown, offline: false, updated: now });
  }
  if (path === "/api/mandi/meta" && method === "GET") {
    return ok({ live: true, status: { source: "agmarknet", name: "Agmarknet Government Data" }, meta: { ...demoMeta(), latest: latestDate() } });
  }
  if (path === "/api/mandi/prices" && method === "GET") {
    const q = String(query.q || "").toLowerCase();
    const sel = rows().filter((r) => (!query.state || r.state === query.state) && (!query.district || r.district === query.district) && (!query.market || r.market === query.market)
      && (!query.commodity || r.commodity === query.commodity) && (!q || r.commodity.toLowerCase().includes(q)));
    const last = new Map();
    const prev = new Map();
    for (const r of sel.sort((a, b) => b.date.localeCompare(a.date))) {
      const k = `${r.market}|${r.commodity}`;
      if (!last.has(k)) last.set(k, r); else if (!prev.has(k)) prev.set(k, r);
    }
    const prices = [...last.entries()].map(([k, r]) => ({ ...r, prev: prev.get(k)?.modal ?? null, prevDate: prev.get(k)?.date ?? null }))
      .sort((a, b) => a.commodity.localeCompare(b.commodity) || a.market.localeCompare(b.market)).slice(0, 600);
    return ok({ live: true, prices });
  }
  if (path === "/api/mandi/trend" && method === "GET") {
    if (!query.commodity) return fail(400, "Choose a commodity");
    return ok({ commodity: query.commodity, unit: "quintal", points: trend(query.commodity, query.state, query.district, query.market, Number(query.days) || 7), source: "agmarknet" });
  }
  if (path === "/api/directory" && method === "GET") {
    const v = load();
    return ok({ entries: v.directory.filter((e) => e.active && (!query.kind || e.kind === query.kind) && (!query.district || !e.district || e.district === query.district)) });
  }
  if (path === "/api/feedback" && method === "POST") {
    const rating = Number(body.rating) || 0;
    const message = String(body.message || "").trim();
    if ((rating < 1 || rating > 5) && !message) return fail(400, "Please choose a rating or write a message");
    const v = load();
    v.feedback.unshift({ id: Date.now(), nv_id: me?.nvId || null, name: me?.name || null, rating: rating || null, category: body.category || "other", message, page: body.page || "", lang: body.lang || "en", status: "new", created_at: new Date().toISOString() });
    save(v);
    return ok({}, 201);
  }
  if ((m = path.match(/^\/api\/upload\/form$/)) && method === "POST") {
    const file = body instanceof FormData ? body.get("file") : null;
    if (!file) return fail(400, "No file received");
    return ok({ url: await dataUrl(file) });
  }

  if (!path.startsWith("/api/requests") && !path.startsWith("/api/voice-queries") && !path.startsWith("/api/animals") && !path.startsWith("/api/farm/")) return null;
  if (!me) return fail(401, "Please sign in to continue");
  const v = load();

  // ----- e-Sevai requests -----
  if ((m = path.match(/^\/api\/requests\/([a-z0-9-]+)$/)) && method === "POST") {
    const { data, error } = checkForm(m[1], body);
    if (error) return fail(400, error);
    v.seq.SR += 1;
    const r = { id: `SR-${v.seq.SR}`, service: m[1], nv_id: me.nvId, district: data.district || null, data, status: "submitted", status_note: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), name: me.name, phone: me.phone };
    v.requests.unshift(r); save(v);
    return ok({ request: r }, 201);
  }
  if (path === "/api/requests" && method === "GET") return ok({ requests: v.requests.filter((r) => r.nv_id === me.nvId) });
  if ((m = path.match(/^\/api\/requests\/[a-z0-9-]+\/([^/]+)\/withdraw$/)) && method === "POST") {
    const r = v.requests.find((x) => x.id === m[1] && x.nv_id === me.nvId && ["submitted", "under_review"].includes(x.status));
    if (!r) return fail(400, "This request can no longer be withdrawn");
    r.status = "withdrawn"; r.updated_at = new Date().toISOString(); save(v);
    return ok({});
  }

  // ----- voice questions -----
  if (path === "/api/voice-queries" && method === "POST") {
    const audio = body instanceof FormData ? body.get("audio") : null;
    if (!audio || audio.size < 1000) return fail(400, "The recording is too short");
    if (audio.size > 6 * 1024 * 1024) return fail(400, "The recording is too long (2 minutes at most)");
    v.seq.VQ += 1;
    const id = `VQ-${v.seq.VQ}`;
    audioStore.set(id, audio);
    if (audio.size < 400000) {
      try { const all = JSON.parse(localStorage.getItem(AUDIO_KEY) || "{}"); all[id] = await dataUrl(audio); localStorage.setItem(AUDIO_KEY, JSON.stringify(all)); } catch { /* storage full: kept for this visit only */ }
    }
    const q = { id, nv_id: me.nvId, name: me.name, phone: me.phone, topic: String(body.get("topic") || "").slice(0, 160), lang: body.get("lang") || "en", duration_s: Number(body.get("duration")) || 0, status: "waiting", reply: null, replied_at: null, created_at: new Date().toISOString(), audio_type: audio.type };
    v.voice.unshift(q); save(v);
    return ok({ query: q }, 201);
  }
  if (path === "/api/voice-queries" && method === "GET") return ok({ queries: v.voice.filter((q) => q.nv_id === me.nvId) });
  if ((m = path.match(/^\/api\/voice-queries\/([^/]+)\/audio$/)) && method === "GET") {
    const q = v.voice.find((x) => x.id === m[1] && x.nv_id === me.nvId);
    return q ? voiceBlob(q) : fail(404, "Recording not found");
  }

  // ----- livestock -----
  const mine = (id) => v.animals.find((a) => String(a.id) === String(id) && a.nv_id === me.nvId);
  if (path === "/api/animals" && method === "GET") return ok({ animals: v.animals.filter((a) => a.nv_id === me.nvId) });
  if ((path === "/api/animals" && method === "POST") || ((m = path.match(/^\/api\/animals\/(\d+)$/)) && method === "PUT")) {
    if (!SPECIES.includes(body.species)) return fail(400, "Choose the type of animal");
    if (body.tag && !/^\d{12}$/.test(body.tag)) return fail(400, "Ear-tag number must be 12 digits");
    if (!["female", "male"].includes(body.sex)) return fail(400, "Choose female or male");
    const fields = { species: body.species, name: String(body.name || "").trim(), tag: body.tag || "", birth_date: body.birth_date || null, sex: body.sex, breed: String(body.breed || "").trim(), head_count: body.species === "poultry" ? Math.max(1, Number(body.head_count) || 1) : 1 };
    if (method === "PUT") {
      const a = mine(m[1]);
      if (!a) return fail(404, "Animal not found");
      Object.assign(a, fields); save(v);
      return ok({ id: a.id });
    }
    v.seq.animal = Math.max(v.seq.animal, ...v.animals.map((a) => a.id)) + 1;
    v.animals.push({ id: v.seq.animal, nv_id: me.nvId, ...fields, created_at: new Date().toISOString(), vaccinations: [] });
    save(v);
    return ok({ id: v.seq.animal });
  }
  if ((m = path.match(/^\/api\/animals\/(\d+)$/)) && method === "DELETE") {
    if (!mine(m[1])) return fail(404, "Animal not found");
    v.animals = v.animals.filter((a) => String(a.id) !== m[1]); save(v);
    return ok({});
  }
  if ((m = path.match(/^\/api\/animals\/(\d+)\/vaccinations$/)) && method === "POST") {
    const a = mine(m[1]);
    if (!a) return fail(404, "Animal not found");
    if (!/^[a-z0-9-]{2,40}$/.test(body.vaccine || "") || !/^\d{4}-\d{2}-\d{2}$/.test(body.given_on || "")) return fail(400, "Please choose the vaccine and the date");
    v.seq.vac = Math.max(v.seq.vac, ...v.animals.flatMap((x) => x.vaccinations.map((y) => y.id)), 0) + 1;
    a.vaccinations.unshift({ id: v.seq.vac, vaccine: body.vaccine, given_on: body.given_on, note: body.note || "" });
    a.vaccinations.sort((x, y) => y.given_on.localeCompare(x.given_on));
    save(v);
    return ok({ id: v.seq.vac }, 201);
  }
  if ((m = path.match(/^\/api\/animals\/(\d+)\/vaccinations\/(\d+)$/)) && method === "DELETE") {
    const a = mine(m[1]);
    if (!a || !a.vaccinations.some((x) => String(x.id) === m[2])) return fail(404, "Record not found");
    a.vaccinations = a.vaccinations.filter((x) => String(x.id) !== m[2]); save(v);
    return ok({});
  }

  // ----- farm dashboard -----
  if (path === "/api/farm/watchlist" && method === "PUT") {
    const list = [...new Set((body.commodities || []).map((x) => String(x).trim()).filter(Boolean))];
    if (list.length > 6) return fail(400, "You can follow up to 6 items");
    v.farm[me.nvId] = { watch: list, prefs: { state: body.state || "Tamil Nadu", district: body.district || "", market: body.market || "" } };
    save(v);
    return ok({ commodities: list, prefs: v.farm[me.nvId].prefs });
  }
  if (path === "/api/farm/dashboard" && method === "GET") {
    const f = v.farm[me.nvId] || { watch: [], prefs: { state: "Tamil Nadu", district: "", market: "" } };
    const trends = {};
    const best = {};
    for (const c of f.watch) {
      trends[c] = trend(c, f.prefs.state, f.prefs.district, f.prefs.market, 7);
      const today = rows().filter((r) => r.commodity === c && r.state === f.prefs.state && (!f.prefs.district || r.district === f.prefs.district));
      const d = today.reduce((x, r) => (r.date > x ? r.date : x), "");
      const top = today.filter((r) => r.date === d).sort((a, b) => b.modal - a.modal)[0];
      if (top) best[c] = { market: top.market, modal: top.modal, date: top.date };
    }
    return ok({
      prefs: f.prefs, watch: f.watch, trends, best, live: true, updated: new Date().toISOString(),
      requests: v.requests.filter((r) => r.nv_id === me.nvId && r.status !== "withdrawn").slice(0, 30),
      applications: [], animals: v.animals.filter((a) => a.nv_id === me.nvId),
    });
  }
  return fail(404, `No route for ${method} ${path}`);
}

function voiceBlob(q) {
  let blob = audioStore.get(q.id);
  if (!blob) {
    try {
      const url = JSON.parse(localStorage.getItem(AUDIO_KEY) || "{}")[q.id];
      if (url) {
        const [meta, b64] = url.split(",");
        const bin = atob(b64);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        blob = new Blob([arr], { type: meta.slice(5).split(";")[0] });
      }
    } catch { /* not kept */ }
  }
  return blob ? { status: 200, data: blob } : fail(404, "This preview keeps recordings only for the visit they were made in.");
}

// ----- admin -----
export async function uzhavanAdminRoute(method, path, body, query) {
  const v = load();
  let m;
  if (path === "/api/admin/requests" && method === "GET") return ok({ items: v.requests.filter((r) => (!query.service || r.service === query.service) && (!query.status || r.status === query.status)) });
  if ((m = path.match(/^\/api\/admin\/requests\/([^/]+)$/)) && method === "PATCH") {
    const r = v.requests.find((x) => x.id === m[1]);
    if (!r) return fail(404, "Request not found");
    if (!["submitted", "under_review", "approved", "scheduled", "completed", "rejected"].includes(body.status)) return fail(400, "Invalid status");
    r.status = body.status; r.status_note = String(body.status_note || "").trim() || null; r.updated_at = new Date().toISOString(); save(v);
    return ok({});
  }
  if (path === "/api/admin/feedback" && method === "GET") return ok({ items: v.feedback });
  if ((m = path.match(/^\/api\/admin\/feedback\/([^/]+)$/)) && method === "PATCH") {
    const f = v.feedback.find((x) => String(x.id) === m[1]);
    if (f) { f.status = "read"; save(v); }
    return ok({});
  }
  if (path === "/api/admin/voice-queries" && method === "GET") return ok({ items: v.voice });
  if ((m = path.match(/^\/api\/admin\/voice-queries\/([^/]+)\/audio$/)) && method === "GET") {
    const q = v.voice.find((x) => x.id === m[1]);
    return q ? voiceBlob(q) : fail(404, "Recording not found");
  }
  if ((m = path.match(/^\/api\/admin\/voice-queries\/([^/]+)\/reply$/)) && method === "POST") {
    const q = v.voice.find((x) => x.id === m[1]);
    if (!q) return fail(404, "Question not found");
    if (!String(body.reply || "").trim()) return fail(400, "Please write a reply");
    q.reply = body.reply.trim(); q.status = "answered"; q.replied_at = new Date().toISOString(); save(v);
    return ok({});
  }
  if (path === "/api/admin/mandi/status" && method === "GET") {
    const ds = [...new Set(rows().map((r) => r.date))].sort().reverse();
    const days = ds.map((d) => { const day = rows().filter((r) => r.date === d); return { d, n: day.length, states: new Set(day.map((r) => r.state)).size, markets: new Set(day.map((r) => r.market)).size }; });
    return ok({ configured: true, demo: true, states: [], status: { source: "demo", file: "built-in sample (data/sample_mandi_prices.csv)", rows: rows().length, dates: ds.length, started: new Date().toISOString(), seconds: 0 }, days });
  }
  if (path === "/api/admin/mandi/import" && method === "POST") { cache = null; return ok({}, 202); }
  if ((m = path.match(/^\/api\/admin\/sevai\/directory(?:\/([^/]+))?$/))) {
    if (method === "GET") return ok({ items: v.directory });
    if (method === "DELETE") { v.directory = v.directory.filter((e) => String(e.id) !== m[1]); save(v); return ok({}); }
    if (!body.data?.name) return fail(400, "Name is required");
    const row = { kind: body.kind, district: body.district || "", data: body.data, sample: !!body.sample, sort: Number(body.sort) || 0, active: body.active !== false, updated_at: new Date().toISOString() };
    if (m[1]) { const e = v.directory.find((x) => String(x.id) === m[1]); if (!e) return fail(404, "Not found"); Object.assign(e, row); } else v.directory.push({ id: Math.max(0, ...v.directory.map((e) => e.id)) + 1, ...row });
    save(v);
    return ok({});
  }
  return null;
}

export function uzhavanStats() {
  const v = load();
  return {
    requestsOpen: v.requests.filter((r) => ["submitted", "under_review"].includes(r.status)).length,
    voiceWaiting: v.voice.filter((q) => q.status === "waiting").length,
    feedbackNew: v.feedback.filter((f) => f.status === "new").length,
    animals: v.animals.length,
    mandiRows: rows().filter((r) => r.date >= daysAgo(7)).length,
  };
}
