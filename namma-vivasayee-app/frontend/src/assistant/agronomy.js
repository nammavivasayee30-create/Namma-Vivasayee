// Farm calculators in the browser — a line-by-line port of backend/internal/app/agronomy.go, reading the same
// data file (backend/internal/app/data/agronomy.json). Tests check that both give identical results.
// Every number comes from a cited source; a value a source does not state is null and is reported, never filled in.
import AG from "../../../backend/internal/app/data/agronomy.json";

export const agro = AG;
const C = AG.constants;

export const r1 = (v) => Math.floor(v * 10 + 0.5) / 10;
export const r0 = (v) => Math.floor(v + 0.5);
export const fmtNum = (v) => String(v);
const utf8len = (s) => new TextEncoder().encode(s).length;

function area(a, unit) {
  if (!(a > 0) || a > 100000) throw new Error("give the land area (more than 0)");
  const u = String(unit || "").trim().toLowerCase();
  if (u === "" || u.startsWith("acre")) return { ha: a * C.ha_per_acre, acres: a };
  if (u === "ha" || u.startsWith("hect")) return { ha: a, acres: a / C.ha_per_acre };
  if (u.startsWith("cent")) return { ha: (a / 100) * C.ha_per_acre, acres: a / 100 };
  throw new Error(`unknown area unit "${unit}" — use acres, hectares or cents`);
}

const ALIAS = {
  paddy: "rice", nel: "rice", "நெல்": "rice", cholam: "sorghum", jowar: "sorghum", "சோளம்": "sorghum",
  peanut: "groundnut", nilakadalai: "groundnut", "நிலக்கடலை": "groundnut", corn: "maize", makka: "maize", "மக்காச்சோளம்": "maize",
  "கரும்பு": "sugarcane", cane: "sugarcane", "பருத்தி": "cotton", "வாழை": "banana", "தக்காளி": "tomato", kezhvaragu: "ragi", "finger millet": "ragi",
  "கேழ்வரகு": "ragi", urad: "blackgram", "black gram": "blackgram", "உளுந்து": "blackgram", gingelly: "sesame", ellu: "sesame", "எள்": "sesame",
  "சூரியகாந்தி": "sunflower",
};
const ALIAS_KEYS = Object.keys(ALIAS).sort((a, b) => (utf8len(b) - utf8len(a)) || (a < b ? -1 : a > b ? 1 : 0));

export function cropID(s) {
  s = String(s || "").trim().toLowerCase();
  if (ALIAS[s]) return ALIAS[s];
  for (const k of ALIAS_KEYS) if (s.includes(k)) return ALIAS[k];
  for (const c of AG.crops) if (s.includes(c.id)) return c.id;
  for (const c of ["banana", "tomato", "grapes"]) if (s.includes(c)) return c;
  return s;
}
const cropByID = (id) => AG.crops.find((c) => c.id === id) || null;
const fertByID = (id) => AG.fertilizer.find((f) => f.id === id) || null;
const fertCrops = () => [...new Set(AG.fertilizer.map((f) => f.crop))];

// ---------- 1. fertilizer ----------
export function calcFertilizer(inp) {
  const { ha, acres } = area(inp.area, inp.unit);
  let dose = null;
  const custom = inp.n != null || inp.p != null || inp.k != null;
  if (!custom) {
    if (inp.dose_id) {
      dose = fertByID(inp.dose_id);
      if (!dose) throw new Error(`unknown dose_id "${inp.dose_id}"`);
    } else {
      const crop = cropID(inp.crop);
      const options = AG.fertilizer.filter((f) => f.crop === crop).map((f) => ({ dose_id: f.id, label: f.label.en, n: f.n, p: f.p, k: f.k }));
      if (options.length === 0) {
        return { status: "insufficient_evidence", crop: inp.crop ?? "",
          message: "No verified fertilizer dose for this crop in the knowledge base. Use the soil-test card values (give n, p, k in kg per hectare) or ask the Agricultural Officer / KVK.",
          crops_with_doses: fertCrops() };
      }
      if (options.length > 1) {
        return { status: "choose", crop, message: "Several verified doses exist for this crop. Ask the farmer which one fits, then call again with dose_id.", options };
      }
      dose = fertByID(options[0].dose_id);
    }
  }
  let n = 0, p = 0, k = 0;
  let src = { title: "Your soil-test values", url: "", verification: "Values given by the farmer." };
  let label = "Your own dose (soil test)", note = "Doses you entered, per hectare.", splits = null;
  if (custom) {
    for (const v of [inp.n, inp.p, inp.k]) if (v != null && (v < 0 || v > 1000)) throw new Error("n, p and k must be between 0 and 1000 kg per hectare");
    n = inp.n ?? 0; p = inp.p ?? 0; k = inp.k ?? 0;
  } else {
    ({ n, p, k } = dose);
    src = { title: dose.source.title, url: dose.source.url, verification: dose.verification };
    label = dose.label.en; note = dose.note; splits = dose.splits;
  }
  const N = n * ha, P = p * ha, K = k * ha;
  const prod = Object.fromEntries(C.products.map((x) => [x.id, { name: x.name, n: x.n || 0, p: x.p || 0, k: x.k || 0, bg: x.bag_kg }]));
  const pID = String(inp.p_source || "").toLowerCase() === "ssp" ? "ssp" : "dap";
  let pKg = 0, nFromP = 0;
  if (P > 0) { pKg = P / prod[pID].p; nFromP = pKg * prod[pID].n; }
  const urea = Math.max(0, N - nFromP) / prod.urea.n;
  const mop = K / prod.mop.k;
  const row = (id, kg, supplies) => {
    const bag = prod[id].bg;
    return { product: prod[id].name, kg: r1(kg), bags: r1(kg / bag), bags_to_buy: Math.ceil(r1(kg / bag) - 1e-9), bag_kg: bag, supplies };
  };
  const products = [];
  if (urea > 0) products.push(row("urea", urea, `${fmtNum(r1(urea * prod.urea.n))} kg N`));
  if (pKg > 0) {
    let sup = `${fmtNum(r1(P))} kg P₂O₅`;
    if (nFromP > 0) sup += ` + ${fmtNum(r1(nFromP))} kg N`;
    products.push(row(pID, pKg, sup));
  }
  if (mop > 0) products.push(row("mop", mop, `${fmtNum(r1(K))} kg K₂O`));
  const warnings = [];
  if (nFromP > N + 1e-9) warnings.push(`The DAP for this P dose already gives ${fmtNum(r1(nFromP))} kg N, more than the ${fmtNum(r1(N))} kg N needed — no urea is needed; consider SSP for phosphorus instead.`);
  const outSplits = (splits || []).map((s) => {
    const m = { when: s.when };
    if (s.n != null) m.n_kg = r1(s.n * N);
    if (s.p != null) m.p2o5_kg = r1(s.p * P);
    if (s.k != null) m.k2o_kg = r1(s.k * K);
    return m;
  });
  const res = {
    status: "ok", dose_label: label, dose_per_ha: { n, p2o5: p, k2o: k },
    area: { acres: r1(acres * 100) / 100, hectares: Math.floor(ha * 1000 + 0.5) / 1000 },
    nutrients_kg: { n: r1(N), p2o5: r1(P), k2o: r1(K) },
    products, splits: outSplits, note, warnings, source: src, products_note: C.products_note,
    safety: "Blanket doses are for when no soil test is available; a soil-test (Soil Health Card) recommendation is better. Follow the bag label and wear gloves.",
  };
  if (!custom && dose.extra && dose.extra.gypsum_kg_ha > 0) res.gypsum = { kg: r1(dose.extra.gypsum_kg_ha * ha), when: dose.extra.gypsum_when };
  if (!custom) res.dose_id = dose.id;
  return res;
}

// ---------- 2. irrigation ----------
const litresFor = (mm, acres) => mm * acres * C.m2_per_acre;
function waterBlock(mm, days, acres, source, note) {
  const l = litresFor(mm, acres);
  return { total_mm: mm, duration_days: days, litres: r0(l), cubic_metres: r1(l / 1000), average_litres_per_day: r0(l / days), source, note: `${note} Field figures vary with soil, weather and rain.` };
}
const parseDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d;
};
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
const ymd = (d) => d.toISOString().slice(0, 10);

export function planIrrigation(inp) {
  const { acres } = area(inp.area, inp.unit);
  const crop = cropID(inp.crop);
  let ir = null;
  for (const x of AG.irrigation) if (x.crop === crop) ir = x;
  if (!ir) {
    const res = { status: "insufficient_evidence", crop: inp.crop ?? "",
      message: "No verified irrigation schedule for this crop in the knowledge base. Ask the Agricultural Officer / KVK.", crops_with_schedules: AG.irrigation.map((x) => x.crop) };
    for (const w of AG.water_requirement.rows) if (w.crop === crop) res.season_water = waterBlock(w.water_mm, w.duration_days, acres, AG.water_requirement.source, AG.water_requirement.note);
    return res;
  }
  const soil = String(inp.soil || "").toLowerCase();
  const heavy = ["clay", "heavy", "black", "களி"].some((w) => soil.includes(w));
  const light = ["sand", "light", "red", "மணல்"].some((w) => soil.includes(w));
  const res = {
    status: "ok", crop, label: ir.label.en, method: ir.method, stages: ir.stages,
    area: { acres: r1(acres * 100) / 100 },
    source: { title: ir.source.title, url: ir.source.url, verification: ir.verification },
    note: "The source schedules are guidelines — skip or delay an irrigation after good rain, and adjust to the soil and weather.",
  };
  if (ir.critical != null) res.critical_stages = ir.critical;
  if (ir.drip) res.drip = ir.drip;
  if (ir.also) res.also = { text: ir.also.text, source: ir.also.source };
  if (ir.water_mm != null && ir.duration_days != null) res.season_water = waterBlock(ir.water_mm, ir.duration_days, acres, ir.water_source, AG.water_requirement.note);
  for (const d of AG.drip_vs_surface.rows) {
    if (d.crop !== crop) continue;
    const m = { drip_cm: d.drip_cm, drip_litres: r0(litresFor(d.drip_cm * 10, acres)), water_saving_pct: d.saving_pct, yield_increase_pct: d.yield_increase_pct,
      source: AG.drip_vs_surface.source, verification: AG.drip_vs_surface.verification };
    if (d.surface_cm != null) Object.assign(m, { surface_method: d.surface_name, surface_cm: d.surface_cm, surface_litres: r0(litresFor(d.surface_cm * 10, acres)) });
    res.drip_vs_surface = m;
  }
  if (inp.sowing_date) {
    const start = parseDate(inp.sowing_date);
    if (!start) throw new Error("sowing_date must be YYYY-MM-DD");
    let days = [], basis = "";
    if (crop === "cotton") {
      if (!light && !heavy) res.dates_note = "Cotton dates depend on the soil — say light (sandy/red) or heavy (clay/black) soil.";
      else if (heavy) { days = [0, 5, 20, 40, 55, 70, 85, 100, 115, 130]; basis = "Cotton schedule for heavy soil (varieties other than Suvin and TCHB 213; the source says day 20 or 21); stop after day 150."; }
      else { days = [0, 5, 20, 35, 48, 60, 72, 84, 108, 120, 130, 144]; basis = "Cotton schedule for light soil (varieties other than Suvin and TCHB 213; the source says day 20 or 21 and 35 or 36); stop after day 150."; }
    } else if (crop === "sugarcane") {
      if (!light && !heavy) res.dates_note = "Sugarcane intervals depend on the soil — say sandy or clay soil.";
      else {
        const iv = light ? [8, 8, 10] : [10, 10, 14];
        basis = `Sugarcane after germination: every ${iv[0]} days in tillering (day 36–100), every ${iv[1]} days in grand growth (101–270), every ${iv[2]} days in maturity (271 to harvest, about day 360). Germination phase (0–35): shallow 2–3 cm at short intervals — no fixed interval stated.`;
        for (let d = 36; d <= 360;) { days.push(d); d += d < 101 ? iv[0] : d < 271 ? iv[1] : iv[2]; }
      }
    } else if (crop === "maize") {
      basis = "Maize: every 10 days (TNAU).";
      for (let d = 0; d <= 100; d += 10) days.push(d);
    } else {
      res.dates_note = "The source gives stages, not fixed days, for this crop — follow the stage advice and the soil moisture.";
    }
    if (days.length) res.dates = { sowing: inp.sowing_date, days_after_sowing: days, dates: days.map((d) => ymd(addDays(start, d))), basis };
  }
  return res;
}

// ---------- 3. crop calendar ----------
export function zoneFor(district) {
  let d = String(district || "").trim().toLowerCase();
  if (!d) return [];
  if (AG.zones.aliases[d]) d = AG.zones.aliases[d].toLowerCase();
  const out = [];
  for (const z of AG.zones.rows) {
    for (const x of z.districts) {
      const name = x.replace(/ \(part\)$/, "").trim().toLowerCase();
      if (name === d || d.startsWith(name) || (name.startsWith(d) && utf8len(d) >= 4) || (utf8len(name) >= 5 && d.includes(name))) { out.push(z); break; }
    }
  }
  return out;
}
const nextMonthStart = (month, from) => {
  let t = new Date(Date.UTC(from.getUTCFullYear(), month - 1, 1));
  if (t < new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1))) t = new Date(Date.UTC(from.getUTCFullYear() + 1, month - 1, 1));
  return t;
};
const addDaysCal = (d, n) => { const x = new Date(d.getTime()); x.setUTCDate(x.getUTCDate() + n); return x; };

export function planCycle(inp, today) {
  const { ha, acres } = area(inp.area, inp.unit);
  const irrigated = !String(inp.water || "").toLowerCase().includes("rain");
  const res = { status: "ok", area: { acres: r1(acres * 100) / 100, hectares: Math.floor(ha * 1000 + 0.5) / 1000 }, water: irrigated ? "irrigated" : "rainfed" };
  const zones = zoneFor(inp.district);
  const zl = zones.map((z) => ({ zone: `${z.name} zone`, crops_grown: z.crops, rainfall: z.rain }));
  if (inp.district) {
    res.district = inp.district;
    res.zones = zl;
    if (!zones.length) res.zone_note = "This district is not in the TNAU agro-climatic zone list in the knowledge base (the High Rainfall zone's districts are not listed on the page).";
    res.zone_source = AG.zones.source;
  }
  const cropInfo = (c) => {
    const m = { crop: c.id, name: c.name.en, duration_days: c.duration_days };
    if (c.duration_note) m.duration_note = c.duration_note;
    if ((c.seasons || []).length) {
      m.sowing_windows = c.seasons.map((s) => (s.zone ? { season: s.name, sowing_months: s.months, zone: s.zone } : { season: s.name, sowing_months: s.months }));
      m.sowing_windows_source = c.seasons_source ?? null;
      m.sowing_windows_check = c.seasons_verification ?? "";
    } else m.sowing_windows = "not stated in the knowledge base — ask the Agricultural Officer for your zone";
    return m;
  };
  const crops = inp.crops || [];
  if (!crops.length) {
    const grown = new Set();
    for (const z of zones) for (const c of z.crops) grown.add(cropID(c));
    res.options = AG.crops.filter((c) => !(zones.length && !grown.has(c.id))).map(cropInfo);
    res.message = "No crops were chosen. Suggest a sequence only from these options (crops grown in the zone with verified durations), then call again with crops and sowing months to get the calendar and inputs.";
    return res;
  }
  const plan = [];
  const spans = [];
  let prevSow = null;
  for (const cc of crops) {
    const c = cropByID(cropID(cc.crop));
    if (!c) { plan.push({ crop: cc.crop, status: "insufficient_evidence", message: "No verified duration for this crop in the knowledge base." }); continue; }
    const part = cc.acres > 0 ? cc.acres : acres;
    const partHa = part * C.ha_per_acre;
    let days = c.duration_days, variety = null;
    if (cc.variety) {
      const want = cc.variety.toLowerCase().replace(/ /g, "");
      for (const v of c.varieties || []) {
        const nm = v.name.toLowerCase().replace(/ /g, "");
        if (nm === want || nm.startsWith(want)) { variety = v; days = v.days; break; }
      }
    }
    let sow;
    if (cc.sowing_date) { sow = parseDate(cc.sowing_date); if (!sow) throw new Error("sowing_date must be YYYY-MM-DD"); }
    else if (cc.sow_month >= 1 && cc.sow_month <= 12) { let from = today; if (prevSow && prevSow > from) from = prevSow; sow = nextMonthStart(cc.sow_month, from); }
    else throw new Error(`give a sowing month (1–12) or date for ${cc.crop}`);
    prevSow = sow;
    const from = addDaysCal(sow, days[0]), to = addDaysCal(sow, days[1]);
    const item = { crop: c.id, name: c.name.en, acres: r1(part * 100) / 100, sowing: ymd(sow), duration_days: days, harvest_from: ymd(from), harvest_to: ymd(to) };
    if (c.duration_note && !variety) item.duration_note = c.duration_note;
    if (c.duration_source && !variety) item.duration_source = c.duration_source;
    if (cc.variety && !variety) item.variety_note = `Variety "${cc.variety}" is not in the knowledge base; the crop's general duration is used.`;
    if (variety) {
      item.variety = variety.name;
      item.duration_source = variety.source;
      if (variety.yield > 0) {
        const y = { kg_per_ha: variety.yield, total_kg_for_area: r0(variety.yield * partHa), basis: "Guide-reported average yield — not a guarantee", source: variety.source };
        if (variety.yield_note) y.note = variety.yield_note;
        if (variety.note) y.caution = variety.note;
        item.expected_yield = y;
      }
    }
    if ((c.seasons || []).length) {
      const names = [];
      for (const s of c.seasons) for (const m of s.months) if (m === sow.getUTCMonth() + 1) names.push(s.name);
      if (names.length) item.season = names.join(" / ");
      else item.season_warning = "This sowing month is outside the sowing windows listed in the knowledge base for this crop — check with the Agricultural Officer.";
      item.sowing_windows_source = c.seasons_source ?? null;
    }
    if (c.seed_rate != null) {
      const v = c.seed_rate[irrigated ? "irrigated" : "rainfed"];
      if (typeof v === "number") item.seed = { kg: r1(v * partHa), rate: `${fmtNum(v)} ${c.seed_rate.unit}`, note: c.seed_rate.note, source: c.seed_rate.source };
    } else item.seed = "Seed rate not stated in the knowledge base.";
    if ((c.fert || []).length) {
      let doseID = c.fert[0];
      for (const id of c.fert) if (!irrigated && id.includes("rainfed")) doseID = id;
      try {
        const f = calcFertilizer({ dose_id: doseID, area: part, unit: "acres" });
        item.fertilizer = { dose_id: doseID, dose_label: f.dose_label, nutrients_kg: f.nutrients_kg, products: f.products, source: f.source, other_doses: c.fert };
      } catch { /* same as the server: left out */ }
    } else item.fertilizer = "No verified fertilizer dose in the knowledge base for this crop.";
    for (const w of AG.water_requirement.rows) if (w.crop === c.id && irrigated) item.season_water = waterBlock(w.water_mm, w.duration_days, part, AG.water_requirement.source, AG.water_requirement.note);
    plan.push(item);
    spans.push({ name: c.name.en, from: sow, to });
  }
  spans.sort((a, b) => a.from - b.from);
  const checks = [];
  for (let i = 1; i < spans.length; i++) {
    const gap = Math.trunc((spans[i].from - spans[i - 1].to) / 86400000);
    checks.push(gap < 0
      ? `${spans[i].name} is sown ${-gap} days before ${spans[i - 1].name} can be harvested (latest harvest) — on the same land this overlaps, unless they are on different parts of the land.`
      : `${gap} days between the latest ${spans[i - 1].name} harvest and ${spans[i].name} sowing.`);
  }
  res.plan = plan;
  res.sequence_checks = checks;
  res.note = "Durations, windows, seed, fertilizer and water are from the cited sources; yields are guide averages, not promises. Confirm the crop choice and timing with the local Agricultural Officer or KVK.";
  return res;
}

// ---------- knowledge-base passages (same text as agronomyPassages in agronomy.go) ----------
export function agronomyPassages() {
  const out = [];
  const nut = (s, base) => [["n", "N", 0], ["p", "P₂O₅", 1], ["k", "K₂O", 2]].filter(([key]) => s[key] != null).map(([key, l, i]) => `${l} ${fmtNum(r1(s[key] * base[i]))} kg`).join(", ");
  for (const f of AG.fertilizer) {
    let text = `Recommended dose per hectare: N ${fmtNum(f.n)} kg, P₂O₅ ${fmtNum(f.p)} kg, K₂O ${fmtNum(f.k)} kg.`;
    if ((f.splits || []).length) text += ` Timing (per hectare): ${f.splits.map((s) => `${s.when}: ${nut(s, [f.n, f.p, f.k])}`).join("; ")}.`;
    if (f.note) text += ` ${f.note}`;
    out.push({ id: `Agronomy:fert/${f.id}`, title: `Fertilizer dose — ${f.label.en}`, text, source: f.source.title, url: f.source.url, verification: f.verification, retrieved: "" });
  }
  for (const ir of AG.irrigation) {
    let text = `Method: ${ir.method}.`;
    for (const s of ir.stages) text += s.days ? ` ${s.stage} (${s.days}): ${s.advice}` : ` ${s.stage}: ${s.advice}`;
    if (ir.critical != null) text += ` Critical stages: ${ir.critical}`;
    if (ir.drip) text += ` ${ir.drip}`;
    if (ir.water_mm != null && ir.duration_days != null) text += ` Season water need about ${fmtNum(ir.water_mm)} mm over ${ir.duration_days} days (surface irrigation).`;
    out.push({ id: `Agronomy:irr/${ir.crop}`, title: `Irrigation — ${ir.label.en}`, text, source: ir.source.title, url: ir.source.url, verification: ir.verification, retrieved: "" });
  }
  return out;
}
