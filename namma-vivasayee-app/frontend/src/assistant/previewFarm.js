// Farm tools in the browser preview (no AI model): a small rule-based reader picks out the request — fertilizer,
// irrigation, crop plan or subsidy — and the area, crop, district, soil and months, then runs the same calculators
// as the server (agronomy.js). The installed app does this through the AI model with the same tools.
import { agro, calcFertilizer, cropID, planCycle, planIrrigation, zoneFor } from "./agronomy.js";
import { tokens } from "./knowledge.js";
import SCHEMES from "../data/schemes-2026.json";

const RX = {
  fert: /fertili[sz]|urea|\bdap\b|potash|\bmop\b|\bnpk\b|\bssp\b|உரம்|உரங்|யூரியா|खाद|उर्वरक|यूरिया|ರಸಗೊಬ್ಬರ|ಗೊಬ್ಬರ|വളം/i,
  irr: /irrigat|watering|\bwater\b|drip|how often|பாசன|தண்ணீர்|நீர் பாய்|सिंचाई|पानी|ನೀರಾವರಿ|ನೀರು|ജലസേചന|നന/i,
  plan: /\bplan\b|crop cycle|cycle|rotation|calendar|what (can|should) i (grow|plant|cultivate)|which crops?|plantation|பயிர்த் ?திட்ட|என்ன பயிர்|சாகுபடித் ?திட்ட|பயிர் சுழற்சி|फसल चक्र|कौन सी फसल|ಬೆಳೆ ಚಕ್ರ|ಯಾವ ಬೆಳೆ|വിള ചക്രം|ഏത് വിള/i,
  scheme: /subsid|scheme|yojana|grant|மானிய|திட்டம்|योजना|सब्सिडी|अनुदान|ಸಬ್ಸಿಡಿ|ಯೋಜನೆ|ಸಹಾಯಧನ|സബ്സിഡി|പദ്ധതി/i,
  apply: /\bapply\b|application|fill|register|விண்ணப்ப|आवेदन|ಅರ್ಜಿ|അപേക്ഷ/i,
};
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const TA_MONTHS = ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"];
const KNOWN = new Set([...agro.crops.map((c) => c.id), "banana", "tomato", "grapes"]);

export function parseFarm(text) {
  const t = String(text || "");
  const low = t.toLowerCase();
  const a = low.match(/(\d+(?:\.\d+)?)\s*(acres?|ac\b|ஏக்கர்|एकड़|ಎಕರೆ|ഏക്കർ|hectares?|ha\b|ஹெக்டேர்|हेक्टेयर|cents?|சென்ட்)/);
  const area = a ? Number(a[1]) : null;
  const unit = a ? (/^(hect|ha|ஹெக்|हेक्)/.test(a[2]) ? "hectares" : /^(cent|சென்)/.test(a[2]) ? "cents" : "acres") : "acres";
  // Crops in the order they are mentioned.
  const words = low.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  const crops = [];
  for (let i = 0; i < words.length; i++) {
    for (const w of [`${words[i]} ${words[i + 1] || ""}`.trim(), words[i]]) {
      const id = cropID(w);
      if (KNOWN.has(id) && crops[crops.length - 1] !== id) { crops.push(id); break; }
    }
  }
  let district = "";
  for (const z of agro.zones.rows) for (const d of z.districts) { const n = d.replace(/ \(part\)$/, ""); if (low.includes(n.toLowerCase())) district = n; }
  for (const [k, v] of Object.entries(agro.zones.aliases)) if (new RegExp(`\\b${k}\\b`).test(low)) district = v;
  const months = [];
  for (const w of words) { const i = MONTHS.findIndex((m) => w.startsWith(m) && w.length <= 9); if (i >= 0) months.push(i + 1); }
  TA_MONTHS.forEach((m, i) => { if (t.includes(m)) months.push(i + 1); });
  const soil = /sand|red|light|மணல்/.test(low) ? "sandy" : /clay|black|heavy|களி/.test(low) ? "clay" : "";
  const date = (low.match(/\b(20\d\d-\d\d-\d\d)\b/) || [])[1] || "";
  const rainfed = /rainfed|rain-fed|dry ?land|மானாவாரி|बारानी|ಮಳೆಯಾಶ್ರಿತ/.test(low);
  return { area, unit, crops, district, months, soil, date, rainfed, low };
}

// Pick the verified dose whose label best matches the question (e.g. "short", "hybrid", "delta", "rainfed", "MCU 7").
function pickDose(options, low) {
  const q = new Set(tokens(low));
  let best = null, bestN = 0;
  for (const o of options) {
    const n = tokens(o.label).filter((w) => q.has(w) && !["rice", "transplanted", "cotton", "sugarcane", "maize", "groundnut", "duration"].includes(w)).length;
    if (n > bestN) { best = o; bestN = n; }
  }
  return best;
}

const schemeHits = (q) => {
  const qt = new Set(tokens(q));
  return SCHEMES.schemes.map((s) => {
    const title = tokens(`${s.id} ${s.category} ${s.en.title}`);
    const body = tokens(`${s.en.summary} ${s.en.benefit} ${s.en.eligibility}`);
    const n = title.filter((w) => qt.has(w)).length * 3 + body.filter((w) => qt.has(w)).length;
    return { s, n };
  }).filter((h) => h.n > 0).sort((a, b) => b.n - a.n).slice(0, 3).map((h) => h.s);
};

/** Returns { reply, cards, sources } for a farm request, or null when the question is not one. */
export function farmAnswer(question, S, user) {
  const p = parseFarm(question);
  const crop = p.crops[0];
  const needArea = (what) => ({ reply: S("farmNeedArea").replace("{what}", what), cards: [], sources: [] });

  if (RX.scheme.test(question) || (RX.apply.test(question) && /subsid|scheme|மானிய|योजना/.test(p.low))) {
    const q = `${question} ${(crop && crop !== "rice") ? crop : ""}`;
    const hits = schemeHits(q);
    if (!hits.length) return { reply: S("farmNoScheme"), cards: [], sources: [] };
    const lines = hits.map((s) => `- **${s.en.title}** — ${s.en.benefit}\n  ${S("farmEligibility")}: ${s.en.eligibility}`);
    const cards = [];
    if (RX.apply.test(question)) {
      const s = hits[0];
      cards.push({ type: "application", data: {
        status: "draft", scheme_id: s.id, scheme_title: s.en.title, official_link: s.link, benefit: s.en.benefit, documents: s.en.documents, how: s.en.how,
        fields: { name: user?.name || "", phone: user?.phone || "", district: user?.district || user?.location || p.district || "", land_acres: p.area ?? null, crop: crop || "", note: "" },
        missing: [], signed_in: !!user,
      } });
    }
    return { reply: [S("farmSchemesLead").replace("{date}", SCHEMES.checked), ...lines, "", RX.apply.test(question) ? S("farmAppLead") : S("farmApplyHint")].join("\n"), cards, sources: [] };
  }

  if (RX.plan.test(question)) {
    if (!p.area) return needArea(S("farmWhatPlan"));
    const crops = p.crops.map((c, i) => ({ crop: c, sow_month: p.months[i] }));
    if (crops.length && crops.every((c) => c.sow_month)) {
      const r = planCycle({ area: p.area, unit: p.unit, district: p.district, water: p.rainfed ? "rainfed" : "irrigated", crops }, new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z"));
      return { reply: S("farmPlanLead"), cards: [{ type: "cropplan", data: r }], sources: [] };
    }
    const r = planCycle({ area: p.area, unit: p.unit, district: p.district, water: p.rainfed ? "rainfed" : "irrigated" }, new Date());
    const zone = (r.zones || []).map((z) => `${z.zone} — ${z.rainfall}`).join("; ");
    const lines = r.options.map((o) => {
      const win = Array.isArray(o.sowing_windows) ? o.sowing_windows.map((w) => `${w.season} (${w.sowing_months.map((m) => MONTHS[m - 1]).join("–")})`).join(", ") : S("farmNoWindow");
      return `- **${o.name}**: ${o.duration_days[0] === o.duration_days[1] ? o.duration_days[0] : o.duration_days.join("–")} ${S("days")} · ${win}`;
    });
    return { reply: [zone ? `${S("farmZone")}: ${zone}` : S("farmNoDistrict"), S("farmPlanOptions"), ...lines, "", S("farmPlanHow")].join("\n"), cards: [], sources: [] };
  }

  if (RX.fert.test(question)) {
    if (!crop) return needArea(S("farmWhatFert"));
    if (!p.area) return needArea(S("farmWhatFert"));
    let r = calcFertilizer({ crop, area: p.area, unit: p.unit });
    if (r.status === "choose") {
      const pick = pickDose(r.options, p.rainfed ? `${p.low} rainfed` : p.low);
      if (!pick) {
        return { reply: [S("farmChooseDose"), ...r.options.map((o) => `- ${o.label} — ${o.n}:${o.p}:${o.k} kg/ha`), "", S("farmChooseHow")].join("\n"), cards: [], sources: [] };
      }
      r = calcFertilizer({ dose_id: pick.dose_id, area: p.area, unit: p.unit });
    }
    if (r.status === "insufficient_evidence") return { reply: `${r.message}\n\n${S("farmHaveDoses")}: ${r.crops_with_doses.join(", ")}.`, cards: [], sources: [] };
    return { reply: S("farmFertLead"), cards: [{ type: "fertilizer", data: r }], sources: [] };
  }

  if (RX.irr.test(question) && crop) {
    if (!p.area) return needArea(S("farmWhatIrr"));
    const r = planIrrigation({ crop, area: p.area, unit: p.unit, soil: p.soil, sowing_date: p.date });
    if (r.status !== "ok") return { reply: `${r.message}${r.season_water ? `\n\n${S("seasonWater")}: ${Math.round(r.season_water.litres / 1000) / 100} ${S("lakhLitres")} (${r.season_water.total_mm} mm, ${r.season_water.source.title}).` : ""}`, cards: [], sources: [] };
    return { reply: S("farmIrrLead"), cards: [{ type: "irrigation", data: r }], sources: [] };
  }
  return null;
}

export const farmZone = zoneFor;

/** True for requests the farm tools answer better than a ready-made FAQ answer. */
export function isFarmRequest(text) {
  const p = parseFarm(text);
  return RX.scheme.test(text) || RX.plan.test(text) || ((RX.fert.test(text) || RX.irr.test(text)) && p.area != null);
}
