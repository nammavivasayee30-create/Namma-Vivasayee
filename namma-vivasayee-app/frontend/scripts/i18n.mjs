// Translation tooling for the five app languages.
//
//   node scripts/i18n.mjs extract          → i18n-work/missing-<lang>.json: English strings that still need a translation
//   node scripts/i18n.mjs merge <lang> <file.json…>
//                                          → adds {"English": "translation"} pairs to src/i18n/dict/<lang>.json
//   node scripts/i18n.mjs check            → coverage per language (exit code 1 if anything is missing)
//   node scripts/i18n.mjs prune            → removes translations of English text the app no longer uses
//   node scripts/i18n.mjs forms            → writes backend/internal/app/forms_spec.json from src/data/forms.json
//
// Every string the app shows comes from an { en: … } entry somewhere in the sources below. Translations are keyed by
// the exact English text, so the same phrase is translated once. Placeholders like {name} and Markdown ** must be kept.
import { createServer } from "vite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DICT_DIR = path.join(ROOT, "src/i18n/dict");
const WORK = path.join(ROOT, "i18n-work");
const TARGETS = ["ta", "hi", "kn", "ml"];

const MODULES = [
  "/src/i18n/strings.js", "/src/i18n/strings2.js", "/src/i18n/strings3.js", "/src/pages/sevai/strings.js",
  "/src/assistant/strings.js", "/src/assistant/faq.js", "/src/pages/trending/strings.js", "/src/pages/trending/posts.js",
  "/src/data/content.js", "/src/pages/sevai/Calculator.jsx", "/src/pages/sevai/common.jsx",
];
const JSON_FILES = ["src/data/schemes-2026.json", "src/data/livestock.json", "src/data/forms.json", "src/data/commodities.json", "src/data/sevai-seed.json", "src/data/directory-seed.json", "src/data/foods.json"];
// Parts of sevai-seed.json written by members (listings, questions) are not app text.
const SKIP_KEYS = new Set(["listings", "questions", "stock"]);

function collect(node, out, seen = new Set()) {
  if (!node || typeof node !== "object" || seen.has(node)) return;
  seen.add(node);
  if (Array.isArray(node)) {
    // [en, ta] tuples (district names)
    if (node.length === 2 && typeof node[0] === "string" && typeof node[1] === "string" && /[஀-௿]/.test(node[1])) {
      add(out, node[0], node[1]);
      return;
    }
    node.forEach((x) => collect(x, out, seen));
    return;
  }
  if (typeof node.en === "string") add(out, node.en, typeof node.ta === "string" ? node.ta : undefined);
  if (node.en && typeof node.en === "object" && !Array.isArray(node.en)) {
    for (const [k, v] of Object.entries(node.en)) {
      if (typeof v === "string") add(out, v, typeof node.ta?.[k] === "string" ? node.ta[k] : undefined);
      else if (Array.isArray(v) && v.every((x) => Array.isArray(x) && typeof x[1] === "string")) {
        // [icon, text] pairs (the chatbot's suggested questions)
        v.forEach((x, i) => add(out, x[1], node.ta?.[k]?.[i]?.[1]));
      } else collect(v, out, seen);
    }
  }
  // Paired fields such as market_en / market_ta, and scheme department names.
  for (const [k, v] of Object.entries(node)) {
    if (typeof v !== "string") continue;
    if (k.endsWith("_en")) add(out, v, typeof node[k.slice(0, -3) + "_ta"] === "string" ? node[k.slice(0, -3) + "_ta"] : undefined);
    if (k === "department") add(out, v);
  }
  for (const [k, v] of Object.entries(node)) {
    if (k === "en" || k === "ta" || SKIP_KEYS.has(k)) continue;
    if (v && typeof v === "object") collect(v, out, seen);
  }
}

function add(out, en, ta) {
  const s = en.trim();
  if (!s || /^https?:\/\//.test(s) || !/[A-Za-z]/.test(s)) return;
  const prev = out.get(s) || {};
  out.set(s, { ta: prev.ta || ta });
}

async function sources() {
  const out = new Map();
  const server = await createServer({ root: ROOT, logLevel: "error", server: { middlewareMode: true, hmr: false }, appType: "custom", optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    for (const m of MODULES) collect(await server.ssrLoadModule(m), out);
  } finally {
    await server.close();
  }
  for (const f of JSON_FILES) {
    const p = path.join(ROOT, f);
    if (fs.existsSync(p)) collect(JSON.parse(fs.readFileSync(p, "utf8")), out);
  }
  // Place and crop names in the demo mandi price file (shown on the price pages and the farm dashboard).
  const csvPath = path.join(ROOT, "../backend/internal/app/data/sample_mandi_prices.csv");
  if (fs.existsSync(csvPath)) {
    const [head, ...lines] = fs.readFileSync(csvPath, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
    const cols = head.split(",").map((h) => h.trim().toLowerCase());
    for (const l of lines) {
      const f = l.split(",");
      for (const c of ["state", "district", "market"]) if (cols.includes(c)) add(out, f[cols.indexOf(c)] || "");
    }
  }
  return out;
}

const readDict = (lang) => {
  try { return JSON.parse(fs.readFileSync(path.join(DICT_DIR, `${lang}.json`), "utf8")); } catch { return {}; }
};
const writeDict = (lang, d) => {
  const sorted = Object.fromEntries(Object.keys(d).sort((a, b) => a.localeCompare(b)).map((k) => [k, d[k]]));
  fs.writeFileSync(path.join(DICT_DIR, `${lang}.json`), JSON.stringify(sorted, null, 1) + "\n");
};

const tokens = (s) => (s.match(/\{[a-zA-Z0-9_]+\}/g) || []).sort().join(",");
const stars = (s) => (s.match(/\*\*/g) || []).length;

function missingFor(lang, src, dict) {
  const list = [];
  for (const [en, meta] of src) {
    if (dict[en] == null) list.push(en);
  }
  return list;
}

const cmd = process.argv[2];
if (cmd === "extract" || cmd === "check") {
  const src = await sources();
  // Hand-written Tamil anywhere in the app also goes into the Tamil dictionary, so the same English text
  // shows the same Tamil everywhere.
  const taDict = readDict("ta");
  let auto = 0;
  for (const [en, meta] of src) if (meta.ta && taDict[en] == null) { taDict[en] = meta.ta; auto++; }
  if (auto) { writeDict("ta", taDict); console.log(`ta: copied ${auto} hand-written Tamil strings into the dictionary`); }
  fs.mkdirSync(WORK, { recursive: true });
  let gaps = 0;
  for (const lang of TARGETS) {
    const miss = missingFor(lang, src, readDict(lang));
    gaps += miss.length;
    if (cmd === "extract") {
      // Tamil reference (when it exists) helps translators keep the meaning consistent.
      const items = miss.map((en) => ({ en, ...(src.get(en).ta && lang !== "ta" ? { ta: src.get(en).ta } : {}) }));
      fs.writeFileSync(path.join(WORK, `missing-${lang}.json`), JSON.stringify(items, null, 1));
    }
    console.log(`${lang}: ${src.size - miss.length}/${src.size} translated, ${miss.length} missing`);
  }
  if (cmd === "check" && gaps) process.exitCode = 1;
} else if (cmd === "prune") {
  // Removes dictionary entries whose English text no longer appears anywhere in the app.
  const src = await sources();
  for (const lang of TARGETS) {
    const dict = readDict(lang);
    const stale = Object.keys(dict).filter((en) => !src.has(en.trim()));
    stale.forEach((en) => delete dict[en]);
    writeDict(lang, dict);
    console.log(`${lang}: removed ${stale.length} unused strings`);
  }
} else if (cmd === "merge") {
  const [lang, ...files] = process.argv.slice(3);
  if (!TARGETS.includes(lang)) throw new Error("usage: merge <ta|hi|kn|ml> files…");
  const dict = readDict(lang);
  let added = 0;
  const problems = [];
  for (const f of files) {
    const data = JSON.parse(fs.readFileSync(f, "utf8"));
    for (const [en, tr] of Object.entries(data)) {
      if (typeof tr !== "string" || !tr.trim()) { problems.push(`empty: ${en.slice(0, 60)}`); continue; }
      if (tokens(en) !== tokens(tr)) { problems.push(`placeholders differ: ${en.slice(0, 60)}`); continue; }
      if (stars(en) !== stars(tr)) problems.push(`bold markers differ (kept): ${en.slice(0, 60)}`);
      if (dict[en] !== tr) { dict[en] = tr; added++; }
    }
  }
  writeDict(lang, dict);
  console.log(`${lang}: merged ${added} strings`);
  if (problems.length) console.log(problems.join("\n"));
} else if (cmd === "validate") {
  // validate <chunk.json> <translations.json>: every chunk string translated, placeholders intact. Writes nothing.
  const [chunkFile, outFile] = process.argv.slice(3);
  const chunk = JSON.parse(fs.readFileSync(chunkFile, "utf8")).map((x) => x.en);
  let out;
  try { out = JSON.parse(fs.readFileSync(outFile, "utf8")); } catch (e) { console.log(`NOT VALID JSON: ${e.message}`); process.exit(1); }
  const bad = [];
  for (const en of chunk) {
    const tr = out[en];
    if (typeof tr !== "string" || !tr.trim()) bad.push(`MISSING: ${en.slice(0, 80)}`);
    else if (tokens(en) !== tokens(tr)) bad.push(`PLACEHOLDERS DIFFER: ${en.slice(0, 80)}`);
    else if (stars(en) !== stars(tr)) bad.push(`BOLD ** COUNT DIFFERS: ${en.slice(0, 80)}`);
  }
  const extra = Object.keys(out).filter((k) => !chunk.includes(k));
  if (extra.length) bad.push(...extra.map((k) => `KEY NOT IN CHUNK (English must be copied exactly): ${k.slice(0, 80)}`));
  console.log(bad.length ? bad.join("\n") : `OK: ${chunk.length} strings`);
  if (bad.length) process.exitCode = 1;
} else if (cmd === "forms") {
  const forms = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/forms.json"), "utf8"));
  const spec = {};
  for (const f of forms.forms) {
    spec[f.id] = f.fields.map((x) => ({ name: x.name, type: x.type, required: !!x.required, pattern: x.pattern || "", min: x.min ?? null, options: (x.options || []).map((o) => o.v) }));
  }
  const out = path.join(ROOT, "../backend/internal/app/forms_spec.json");
  fs.writeFileSync(out, JSON.stringify(spec, null, 1) + "\n");
  console.log(`wrote ${path.relative(ROOT, out)} (${Object.keys(spec).length} forms)`);
} else {
  console.log("usage: node scripts/i18n.mjs extract | check | prune | merge <lang> <files…> | forms");
}
