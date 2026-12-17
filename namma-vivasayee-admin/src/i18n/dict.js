// Translation dictionaries: English source text → translation, one JSON file per language.
// They cover every app string and the built-in content (FAQ, schemes, livestock guide, e-Sevai forms…).
// Regenerate the source list with `npm run i18n:extract`; merge new translations with `npm run i18n:merge`.
import ta from "./dict/ta.json";
import hi from "./dict/hi.json";
import kn from "./dict/kn.json";
import ml from "./dict/ml.json";

export const DICT = { ta, hi, kn, ml };

/** Translate one English string into `lang` (falls back to English when no translation exists). */
export function tx(en, lang) {
  if (!en || lang === "en" || typeof en !== "string") return en;
  return DICT[lang]?.[en] ?? en;
}

/** { en: "…", ta: "…" } → the text in `lang`. Hand-written values win; otherwise the dictionary; otherwise English. */
export function pick(v, lang) {
  if (!v || typeof v !== "object") return v;
  return v[lang] ?? tx(v.en, lang);
}

/** { en: { title, … }, ta: { … } } → that object's fields in `lang`. */
export function localize(o, lang) {
  if (!o || typeof o !== "object") return {};
  if (o[lang] && typeof o[lang] === "object") return { ...trObj(o.en, lang), ...o[lang] };
  return trObj(o.en, lang);
}

function trObj(src, lang) {
  if (!src || typeof src !== "object") return {};
  const out = {};
  for (const [k, v] of Object.entries(src)) out[k] = typeof v === "string" ? tx(v, lang) : v;
  return out;
}

/**
 * Builds a strings table for a component namespace: English keys, overlaid by the dictionary,
 * overlaid by any hand-written table for that language. Cached per language.
 */
export function makeStrings(tables) {
  const cache = {};
  return (lang) => {
    if (cache[lang]) return cache[lang];
    const en = tables.en;
    const own = tables[lang] || {};
    const out = {};
    for (const k of Object.keys(en)) out[k] = own[k] ?? tx(en[k], lang);
    cache[lang] = out;
    return out;
  };
}

/** Two hand-written names (English, Tamil) → the name in `lang` (other languages from the dictionary). */
export const pair = (en, ta, lang) => (lang === "ta" && ta ? ta : tx(en, lang));
