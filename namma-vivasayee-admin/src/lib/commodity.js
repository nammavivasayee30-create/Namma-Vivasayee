import LIST from "../data/commodities.json";
import { tx } from "../i18n/dict.js";

// Agmarknet commodity names → category (vegetable / fruit / other) and a name in the app language.
// The longest matching word wins, so "Small Onion" beats "Onion" and "Sweet Potato" beats "Potato".
const cache = new Map();
export function commodityInfo(name) {
  const key = String(name || "").toLowerCase();
  if (cache.has(key)) return cache.get(key);
  let best = null;
  let len = 0;
  for (const it of LIST.items) {
    for (const w of it.match) if (key.includes(w) && w.length > len) { best = it; len = w.length; }
  }
  const info = { cat: best?.cat || "other", item: best };
  cache.set(key, info);
  return info;
}

/** Display name: our translated name when the feed's name is a known vegetable / fruit, else the feed's own text. */
export function commodityName(name, lang) {
  const { item } = commodityInfo(name);
  if (!item) return name;
  const exact = item.en.toLowerCase() === String(name).toLowerCase() || item.match.includes(String(name).toLowerCase());
  return exact || lang !== "en" ? tx(item.en, lang) : name;
}

export const COMMODITIES = LIST.items;
export const perKg = (quintal) => (quintal == null ? null : quintal / 100);
