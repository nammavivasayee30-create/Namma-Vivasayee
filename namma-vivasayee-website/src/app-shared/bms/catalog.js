// Book My Slot catalogue in the app: Category → Service → Product, read from GET /api/vivasayam
// (live: Postgres viv_services + bms_services + bms_products; preview: the same tables in demo storage).
import { BMS_PRODUCTS } from "../data/bookMySlotProducts.js";
import { apiAsset, vivImg } from "../data/content.js";
import { localize, tx } from "../i18n/dict.js";

const base = import.meta.env.BASE_URL;

// Product photos that clearly show the item itself (each of the 140 original photos was checked by eye; the rest are
// unrelated stock pictures such as a cake for rice milling or a bear for napier slips).
export const PHOTO_MATCHES = new Set([
  "drone-spraying", "soil-testing-appt", "harvest-crop-transport", "heritage-rice-seeds", "water-quality-testing", "cold-pressed-oils",
  "tractor-75hp-heavy", "farm-machinery-repair", "boom-sprayer-tractor", "solar-pump-5hp", "paddy-seeds-cr1009", "hybrid-maize-seeds",
  "soil-health-card-12", "water-quality-test", "heavy-metals-residue-test", "organic-carbon-biomass-test", "neem-oil-10000ppm",
  "consultant-polyhouse-dpr", "cold-storage-commercial", "ca-fruit-storage", "potato-onion-cold-room", "seed-cold-storage",
  "uzhavar-sandhai-stall", "enam-quality-assay-slot", "wholesale-auction-bay", "farm-dispatch-yard-slot",
]);
// Other photos already in the project that show a product exactly (used instead of its unrelated photo).
const PROJECT_PHOTO = {
  "paddy-seeds-tnau": "media/market/paddy-seed.jpg",
  "paddy-seeds-bpt5204": "media/market/traditional-rice.jpg",
  "tractor-50hp": "media/market/tractor-rotavator.jpg",
  "rotavator-7ft": "media/market/paddy-transplanter.jpg",
  "certified-pulse-seeds": "vivasayam/images/eatingseeds.jpg",
  "organic-millet-pack": "vivasayam/images/slider_eatingseeds.jpg",
  "vermicompost-50kg": "vivasayam/images/soildisease.jpg",
  "basic-soil-test": "media/photo-soil.jpg",
  "fpo-aggregation-stall": "vivasayam/images/market.jpg",
};
// A photo for each category card that shows what the category is about.
const CATEGORY_PHOTO = {
  "equipment-rental": "vivasayam/images/products/tractor-75hp-heavy.jpg",
  "seed-shops": "media/market/paddy-seed.jpg",
  "soil-testing": "vivasayam/images/products/soil-health-card-12.jpg",
  "organic-shops": "vivasayam/images/soildisease.jpg",
  "agri-consultants": "vivasayam/images/schemes.jpg",
  "cold-storage": "vivasayam/images/products/cold-storage-commercial.jpg",
  "market-yard": "vivasayam/images/market.jpg",
  "agri-tech": "media/market/agri-drone.jpg",
  "transport-logistics": "vivasayam/images/products/harvest-crop-transport.jpg",
  "expert-services": "media/gallery-farmer.jpg",
  "testing-maintenance": "vivasayam/images/products/farm-machinery-repair.jpg",
  "post-harvest": "media/market/traditional-rice.jpg",
};
const SEED_IMAGE = Object.fromEntries(BMS_PRODUCTS.map((p) => [p.id, p.image]));

/** URL for an image path stored in the catalogue ("vivasayam/images/…", "media/…", "images/…", an upload URL or data URI). */
export function catalogImg(path = "") {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  if (path.startsWith("/api/")) return apiAsset(path);
  if (/^\/?(vivasayam|media)\//.test(path)) return `${base}${path.replace(/^\//, "")}`;
  if (path.startsWith("/")) return path;
  return vivImg(path);
}

/** Category card picture: an image the administrator set, else a photo that matches the category, else an illustration. */
export function categoryImage(c) {
  const seeded = !c.image || /^(vivasayam\/)?images\/(machinery|seeds|soildisease|fertilizers|organic|education|market|farming|futuretech|slider_eatingseeds)\.(jpg|webp)$/.test(String(c.image).replace(/^\//, ""));
  if (!seeded) return catalogImg(c.image);
  if (CATEGORY_PHOTO[c.id]) return catalogImg(CATEGORY_PHOTO[c.id]);
  const kind = { "fertilizer-shops": "bag", "irrigation-services": "drop" }[c.id] || "box";
  return artImage({ title: c.en?.title || c.id, kind, categoryId: c.id });
}

const ICON = {
  tractor: '<path d="M14 40h20l4-12h14v12" /><path d="M22 28V18h12l2 10" /><circle cx="22" cy="46" r="10"/><circle cx="22" cy="46" r="3"/><circle cx="52" cy="48" r="7"/><circle cx="52" cy="48" r="2"/><path d="M38 40h8"/>',
  tiller: '<path d="M10 50h44"/><path d="M18 50l6-16h16l6 16"/><path d="M26 34V22h12v12"/><path d="M22 58l2-8M32 58v-8M42 58l-2-8"/><path d="M38 22l12-8"/>',
  harvester: '<path d="M6 42h10l6-14h22l8 14h8v8H6z"/><path d="M26 28V18h12v10"/><circle cx="18" cy="50" r="6"/><circle cx="46" cy="50" r="6"/><path d="M2 36h8M2 40h8M2 44h8"/>',
  seedling: '<path d="M32 58V30"/><path d="M32 30c0-10 8-16 18-16 0 10-8 16-18 16zM32 36c0-8-6-13-14-13 0 8 6 13 14 13z"/><path d="M18 58h28"/>',
  sprayer: '<rect x="14" y="20" width="20" height="34" rx="5"/><path d="M24 20v-8h10l14-6"/><path d="M34 32h12l8 8"/><path d="M54 46v.1M58 50v.1M50 50v.1M56 54v.1"/>',
  truck: '<path d="M4 16h30v28H4zM34 26h14l10 10v8H34"/><circle cx="14" cy="46" r="6"/><circle cx="46" cy="46" r="6"/>',
  pump: '<rect x="10" y="24" width="28" height="24" rx="5"/><path d="M38 34h12v-10h8M24 24V12M16 56h16"/><circle cx="24" cy="36" r="5"/>',
  lab: '<path d="M24 6h16M26 6v18L12 50a5 5 0 0 0 4 8h32a5 5 0 0 0 4-8L38 24V6"/><path d="M16 42h32"/><circle cx="28" cy="50" r="2"/><circle cx="36" cy="47" r="1.6"/>',
  drop: '<path d="M32 6s20 20 20 34a20 20 0 0 1-40 0C12 26 32 6 32 6z"/><path d="M24 42a8 8 0 0 0 8 8"/>',
  leaf: '<path d="M12 52c0-26 16-40 42-40 0 26-14 42-40 42"/><path d="M12 52l22-22"/>',
  video: '<rect x="6" y="16" width="36" height="32" rx="5"/><path d="M42 28l16-8v24l-16-8"/>',
  certificate: '<rect x="10" y="8" width="44" height="34" rx="3"/><path d="M18 18h28M18 26h18"/><circle cx="32" cy="48" r="8"/><path d="M28 54l-2 8 6-3 6 3-2-8"/>',
  bug: '<ellipse cx="32" cy="38" rx="13" ry="16"/><path d="M32 22v-8M24 14l-5-5M40 14l5-5M19 34H8M56 34H45M19 46l-9 6M45 46l9 6M32 24v30"/>',
  person: '<circle cx="32" cy="20" r="10"/><path d="M12 56c0-12 9-20 20-20s20 8 20 20"/>',
  drone: '<rect x="24" y="26" width="16" height="10" rx="3"/><path d="M24 28L12 18M40 28l12-10M24 34L12 44M40 34l12 10"/><path d="M4 18h16M44 18h16M4 44h16M44 44h16"/>',
  map: '<path d="M8 16l16-8 16 8 16-8v40l-16 8-16-8-16 8z"/><path d="M24 8v40M40 16v40"/>',
  chart: '<path d="M8 54h48"/><rect x="12" y="30" width="8" height="20"/><rect x="28" y="20" width="8" height="30"/><rect x="44" y="10" width="8" height="40"/>',
  chip: '<rect x="16" y="16" width="32" height="32" rx="5"/><rect x="24" y="24" width="16" height="16"/><path d="M24 6v10M40 6v10M24 48v10M40 48v10M6 24h10M6 40h10M48 24h10M48 40h10"/>',
  mill: '<path d="M10 58V24l22-14 22 14v34z"/><circle cx="32" cy="36" r="8"/><path d="M32 28v-4M32 44v4M24 36h-4M44 36h-4"/>',
  sun: '<circle cx="32" cy="32" r="10"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8M14 14l6 6M44 44l6 6M14 50l6-6M44 20l6-6"/>',
  snow: '<path d="M32 6v52M10 18l44 28M54 18L10 46"/><path d="M26 10l6 5 6-5M26 54l6-5 6 5"/>',
  wrench: '<path d="M38 14a12 12 0 0 0 14 14L28 52a6 6 0 0 1-8-8l24-24a12 12 0 0 0-6-6z"/>',
  box: '<path d="M8 20l24-10 24 10v26L32 56 8 46z"/><path d="M8 20l24 10 24-10M32 30v26"/>',
  pipe: '<path d="M6 24h32a8 8 0 0 1 8 8v26"/><path d="M6 38h20a6 6 0 0 1 6 6v14"/><path d="M6 24v14M32 58h20"/>',
  stall: '<path d="M8 24l6-14h36l6 14"/><path d="M8 24c0 5 8 5 8 0 0 5 8 5 8 0 0 5 8 5 8 0 0 5 8 5 8 0 0 5 8 5 8 0 0 5 8 5 8 0"/><path d="M12 30v26h40V30"/>',
  gavel: '<path d="M34 8l22 22M26 16l22 22M18 24l14-14M38 44l14-14M30 36L8 58"/>',
  grain: '<path d="M32 58V20"/><path d="M32 20c-5-3-7-8-7-13 5 0 7 5 7 13zM32 20c5-3 7-8 7-13-5 0-7 5-7 13zM32 32c-6-3-10-8-10-13 6 0 10 5 10 13zM32 32c6-3 10-8 10-13-6 0-10 5-10 13zM32 44c-6-3-10-8-10-13 6 0 10 5 10 13zM32 44c6-3 10-8 10-13-6 0-10 5-10 13z"/>',
};
// One colour pair per category, so a product's illustration shows where it belongs.
const TONE = {
  "equipment-rental": ["#0a6b3d", "#12955a"], "seed-shops": ["#6b4f12", "#a77b1d"], "soil-testing": ["#5b3a1e", "#8a5a33"],
  "fertilizer-shops": ["#1f4f8a", "#2f72c0"], "organic-shops": ["#2f6b1f", "#4d9a2f"], "agri-consultants": ["#4b2e83", "#6d47b5"],
  "expert-services": ["#7a2e5f", "#a94487"], "agri-tech": ["#0f5f6e", "#16899d"], "post-harvest": ["#8a4b0f", "#bd6a17"],
  "testing-maintenance": ["#3d4a57", "#5a6b7c"], "transport-logistics": ["#8a1f1f", "#b53030"], "irrigation-services": ["#0b5a8a", "#1580c2"],
  "cold-storage": ["#1d5f7a", "#2f8fb5"], "market-yard": ["#7a5a0b", "#b08412"],
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function wrap(text, max = 22, lines = 3) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const out = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max && cur) { out.push(cur); cur = w; if (out.length === lines) break; } else cur = (cur + " " + w).trim();
  }
  if (out.length < lines && cur) out.push(cur);
  const used = out.join(" ").length;
  if (used < words.join(" ").length - 1 && out.length) out[out.length - 1] = `${out[out.length - 1].replace(/[\s,–-]+$/, "").slice(0, max - 1)}…`;
  return out;
}
// "Neem Coated Urea (45 kg Subsidized Bag)" → { name: "Neem Coated Urea", size: "45 kg" }
function packLabel(title, packSize = "") {
  const t = String(title || "");
  const size = ((t.match(/\(([^)]*)\)/)?.[1] || "") + " " + packSize).match(/(\d+(?:\.\d+)?\s?(?:kg|g|L|Litre|litre|ml|ML|MT)\b)/)?.[1] || "";
  let name = t.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  if (name.includes(" – ")) { const [a, b] = name.split(" – "); name = b && b.length < a.length ? b : a; }
  return { name: name.replace(/\s{2,}/g, " "), size: size.replace(/\s?(Litre|litre)/, " L") };
}

const FONT = "Poppins,Segoe UI,Arial,sans-serif";
function svgText(lines, x, y, size, fill, weight = 700, anchor = "start", gap = 1.22) {
  return lines.map((l, i) => `<text x="${x}" y="${y + i * size * gap}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" font-family="${FONT}">${esc(l)}</text>`).join("");
}

// Product-shaped drawings: a printed sack, a labelled bottle, a seed packet, or the machine itself.
function objectArt(kind, c1, c2, name, size) {
  const label = wrap(name, 13, 3);
  if (kind === "bag") {
    return `<g transform="translate(232 18)"><path d="M18 28 Q14 14 30 10 L120 10 Q136 14 132 28 L140 214 Q140 226 126 226 L24 226 Q10 226 10 214 Z" fill="#f4ecd8" stroke="${c1}" stroke-width="3"/>
<path d="M22 26 Q75 40 128 26" fill="none" stroke="${c1}" stroke-width="3" stroke-dasharray="6 5"/><rect x="18" y="62" width="114" height="${34 + label.length * 18}" rx="6" fill="${c1}"/>
${svgText(label, 75, 86, 15, "#fff", 800, "middle")}${size ? `<rect x="40" y="${118 + label.length * 18}" width="70" height="28" rx="14" fill="${c2}"/>${svgText([size], 75, 138 + label.length * 18, 15, "#fff", 800, "middle")}` : ""}</g>`;
  }
  if (kind === "bottle") {
    return `<g transform="translate(258 14)"><rect x="40" y="0" width="34" height="22" rx="4" fill="${c1}"/><path d="M42 22 L42 40 Q8 56 8 92 L8 214 Q8 230 24 230 L90 230 Q106 230 106 214 L106 92 Q106 56 72 40 L72 22 Z" fill="#fff" stroke="${c1}" stroke-width="3"/>
<rect x="14" y="104" width="86" height="${30 + label.length * 16}" rx="6" fill="${c1}"/>${svgText(wrap(name, 11, 3), 57, 126, 13, "#fff", 800, "middle")}${size ? svgText([size], 57, 210, 15, c1, 800, "middle") : ""}</g>`;
  }
  if (kind === "seed") {
    return `<g transform="translate(236 16)"><path d="M10 14 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 V222 H10 Z" fill="#fff8e6" stroke="${c1}" stroke-width="3"/>
<rect x="22" y="36" width="114" height="${30 + label.length * 18}" rx="6" fill="${c1}"/>${svgText(label, 79, 60, 15, "#fff", 800, "middle")}
<g fill="${c2}">${[0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="${40 + (i % 3) * 38}" cy="${160 + Math.floor(i / 3) * 30}" rx="9" ry="5" transform="rotate(${i * 25} ${40 + (i % 3) * 38} ${160 + Math.floor(i / 3) * 30})"/>`).join("")}</g>${size ? svgText([size], 79, 214, 14, c1, 800, "middle") : ""}</g>`;
  }
  const icon = ICON[kind] || ICON.box;
  return `<circle cx="306" cy="118" r="92" fill="#fff" opacity=".96"/><g transform="translate(250 62) scale(1.75)" fill="none" stroke="${c1}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${icon}</g>`;
}

/** A drawn picture (SVG data URI) shaped like the product: category colours, the item, its name and pack size. */
export function artImage({ title, kind, categoryId, label, centred = false, packSize = "" }) {
  const [c1, c2] = TONE[categoryId] || TONE["equipment-rental"];
  const { name, size } = packLabel(title, packSize);
  if (centred) {
    const icon = ICON[kind] || ICON.box;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
<rect width="400" height="260" fill="url(#g)"/><circle cx="200" cy="130" r="96" fill="#fff" opacity=".95"/><g transform="translate(144 74) scale(1.75)" fill="none" stroke="${c1}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${icon}</g></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
  const lines = wrap(name, 16, 3);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
<rect width="400" height="260" fill="url(#g)"/><circle cx="60" cy="230" r="120" fill="#fff" opacity=".06"/>
${label ? svgText([String(label).toUpperCase().slice(0, 22)], 22, 36, 12.5, "#fff", 700) : ""}
${svgText(lines, 22, label ? 82 : 64, 21, "#fff", 800)}${size ? `<rect x="22" y="${(label ? 82 : 64) + lines.length * 26}" width="${24 + size.length * 10}" height="28" rx="14" fill="#fff" opacity=".95"/>${svgText([size], 34, (label ? 101 : 83) + lines.length * 26, 15, c1, 800)}` : ""}
${objectArt(kind, c1, c2, name, size)}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const ownPhoto = (p) => p.image && (p.image !== SEED_IMAGE[p.id] || PHOTO_MATCHES.has(p.id));
/** The picture for a product: its own photo when it shows the item, a matching project photo, or its illustration. */
export function productImage(p, service, lang = "en") {
  if (ownPhoto(p)) return catalogImg(p.image);
  if (PROJECT_PHOTO[p.id]) return catalogImg(PROJECT_PHOTO[p.id]);
  return artImage({ title: (lang === "ta" && p.titleTa) || tx(p.title, lang), kind: service?.art, categoryId: p.categoryId, label: pickT(service, lang), packSize: p.packSize });
}
export const productHasPhoto = (p) => !!(ownPhoto(p) || PROJECT_PHOTO[p.id]);

const pickT = (o, lang) => (o ? (localize(o, lang).title || o.en?.title || "") : "");

/** Service picture: an uploaded service image, else the first product photo that shows the item, else an illustration. */
export function serviceImage(s, products, lang = "en") {
  if (s.image) return catalogImg(s.image);
  const withPhoto = products.find(productHasPhoto);
  if (withPhoto) return productImage(withPhoto, s, lang);
  return artImage({ title: "", kind: s.art, categoryId: s.categoryId, centred: true });
}

/** Builds the 14 categories → services → products tree from GET /api/vivasayam. */
export function buildCatalog(viv) {
  return (viv?.bookingServices || []).map((c) => {
    const products = c.products || [];
    const services = (c.services || []).map((s) => ({ ...s, products: products.filter((p) => p.serviceId === s.id) }));
    return { ...c, services, productCount: products.length };
  });
}

/** Price lines for a product, only the fields it actually has (nothing is filled in). */
export function priceLines(p, t, lang = "en") {
  const rows = [];
  // "₹3,200 / day" → amount kept, wording after it translated ("/ day", "Contact for bulk rates" …).
  const word = (v) => { const m = String(v).trim().match(/^(₹?[\d,.]*\s*)(.*)$/); return m && m[2] ? `${m[1]}${tx(m[2], lang)}` : String(v).trim(); };
  const add = (label, value, unit) => { if (String(value || "").trim()) rows.push({ label, value: word(value), unit: tx(String(unit || "").trim(), lang) }); };
  const kind = String(p.optionType || "").toLowerCase();
  const main = kind.includes("rent") ? t("bmsRentalPrice") : /buy|purchase|retail/.test(kind) ? t("bmsSalePrice") : t("bmsServiceFee");
  add(main, p.price, p.priceUnit);
  add(t("bmsPerDay"), p.pricePerDay);
  add(t("bmsPerAcre"), p.pricePerAcre);
  add(t("bmsPurchasePrice"), p.purchasePrice);
  add(t("bmsWholesale"), p.wholesalePrice);
  return rows;
}
