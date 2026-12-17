// Uzhavar Mitra knowledge base in the browser — the same files and the same ranking as the server
// (backend/internal/app/rag.go), so the preview and the installed app find the same passages.
// Files: backend/internal/app/data/knowledge/*.csv (+ manifest.csv, synonyms.json).
const FILES = import.meta.glob("../../../backend/internal/app/data/knowledge/*.csv", { query: "?raw", import: "default", eager: true });
import SYN from "../../../backend/internal/app/data/knowledge/synonyms.json";
import { agronomyPassages } from "./agronomy.js";

const fileText = (name) => Object.entries(FILES).find(([p]) => p.endsWith(`/${name}`))?.[1] ?? null;

// RFC 4180 CSV: quoted fields, "" escapes, commas and new lines inside quotes.
export function parseCsv(text) {
  const rows = []; let row = []; let cur = ""; let q = false;
  const s = String(text).replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) {
      if (ch === '"' && s[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && s[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
    else cur += ch;
  }
  if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
  const nonEmpty = rows.filter((r) => r.some((v) => v.trim() !== ""));
  if (!nonEmpty.length) return { head: [], rows: [] };
  const head = nonEmpty[0].map((h) => h.trim());
  return { head, rows: nonEmpty.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()]))) };
}

const META = new Set(["source_url", "url", "source_title", "source_note", "verification", "retrieved", "data_status"]);
const COL_LABEL = {
  duration_days: "Duration (days)", average_yield_kg_ha: "Average yield (kg/ha)", grain_yield_kg_ha: "Grain yield (kg/ha)",
  fodder_yield_kg_ha: "Fodder yield (kg/ha)", water_requirement_cm: "Water requirement (cm)", water_saving_percent: "Water saving (%)",
  yield_kg_ha: "Yield (kg/ha)", yield_increase_percent: "Yield increase (%)", water_use_efficiency_kg_ha_mm: "Water-use efficiency (kg/ha per mm)",
  approx_cost_inr: "Approximate cost given in the guide (₹, may be outdated)", field_capacity: "Field capacity", what_it_contains: "Contains",
};
const label = (col) => COL_LABEL[col] || (() => { const s = col.replace(/_/g, " "); return s.charAt(0).toUpperCase() + s.slice(1); })();

// ---------- tokens (must match rag.go) ----------
const STOP = new Set(`a an the and or of to in on at for from by with is are was were be been it its this that these those
  what which who whom how when where why do does did can could should would will shall may might must i me my we our you your
  he she they them their tell give show about please much many any some per as than then there here into also not no yes
  best good get got have has had like want need know very more most use used using`.split(/\s+/).filter(Boolean));
const WORD = /[\p{L}\p{M}\p{N}]+/gu;
const isAscii = (w) => /^[\x00-\x7F]*$/.test(w);
const stem = (w) => {
  if (!isAscii(w) || w.length <= 4) return w;
  if (w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.endsWith("ss")) return w;
  if (w.endsWith("s")) return w.slice(0, -1);
  return w;
};

export function tokens(text) {
  const raw = String(text || "").toLowerCase().match(WORD) || [];
  const out = [];
  raw.forEach((w, i) => {
    const isNum = /^\p{Nd}+$/u.test(w);
    if (i > 0 && isNum && /^[a-z]{1,5}$/.test(raw[i - 1])) out.push(raw[i - 1] + w);
    if (STOP.has(w) || (!isNum && [...w].length < 2)) return;
    out.push(stem(w));
  });
  return out;
}

const SYNONYMS = SYN.synonyms;
const NON_ASCII_KEYS = Object.keys(SYNONYMS).filter((k) => !isAscii(k));

function queryTokens(q) {
  const seen = new Set(); const out = [];
  const add = (t) => { if (!seen.has(t)) { seen.add(t); out.push(t); } };
  for (const t of tokens(q)) {
    add(t);
    if (SYNONYMS[t]) { tokens(SYNONYMS[t]).forEach(add); continue; }
    if (!isAscii(t)) {
      let best = "";
      for (const k of NON_ASCII_KEYS) if (t.startsWith(k) && k.length > best.length) best = k;
      if (best) tokens(SYNONYMS[best]).forEach(add);
    }
  }
  return out;
}

// ---------- load ----------
function load() {
  const manifest = parseCsv(fileText("manifest.csv")).rows;
  const chunks = [];
  for (const m of manifest) {
    const text = fileText(m.file);
    if (text == null) continue;
    const { head, rows } = parseCsv(text);
    const titleCols = (m.title_columns || head[0] || "").split("|");
    rows.forEach((row, i) => {
      const url = row.source_url || row.url;
      if (!url) return;
      const title = titleCols.map((c) => row[c]).filter(Boolean).join(" — ");
      const body = row.content || head.filter((c) => row[c] && !META.has(c) && !titleCols.includes(c) && c !== "content").map((c) => `${label(c)}: ${row[c]}`).join("; ");
      let verification = row.verification || m.verification;
      if (row.source_note) verification = `${verification} Note in the source: ${row.source_note}`.trim();
      if (row.data_status) verification = `${verification} Status: ${row.data_status}`.trim();
      const c = { id: `${m.file.replace(/\.csv$/, "")}:${i + 2}`, title, text: body, source: row.source_title || row.source || m.source_label, url, verification, retrieved: row.retrieved || "" };
      const toks = tokens(`${title} ${title} ${body} ${c.source}`);
      c.tf = new Map(); toks.forEach((t) => c.tf.set(t, (c.tf.get(t) || 0) + 1));
      c.len = toks.length;
      chunks.push(c);
    });
  }
  // TNAU fertilizer doses and irrigation schedules (agronomy.json), as on the server.
  for (const c of agronomyPassages()) {
    const toks = tokens(`${c.title} ${c.title} ${c.text} ${c.source}`);
    c.tf = new Map(); toks.forEach((t) => c.tf.set(t, (c.tf.get(t) || 0) + 1));
    c.len = toks.length;
    chunks.push(c);
  }
  const df = new Map();
  let total = 0;
  for (const c of chunks) { total += c.len; for (const t of c.tf.keys()) df.set(t, (df.get(t) || 0) + 1); }
  return { chunks, df, avgLen: chunks.length ? total / chunks.length : 0 };
}

let KB = null;
const kb = () => (KB ||= load());

// ---------- BM25 (same constants as the server) ----------
const K1 = 1.2, B = 0.75, MIN_SCORE = 2.0, RELATIVE = 0.35;

export function searchKnowledge(q, limit = 5) {
  const { chunks, df, avgLen } = kb();
  const qt = queryTokens(q);
  if (!qt.length || !chunks.length) return [];
  const n = chunks.length;
  const hits = [];
  for (const c of chunks) {
    let sc = 0;
    for (const t of qt) {
      const f = c.tf.get(t) || 0;
      if (!f) continue;
      const d = df.get(t) || 0;
      const idf = Math.log(1 + (n - d + 0.5) / (d + 0.5));
      sc += idf * f * (K1 + 1) / (f + K1 * (1 - B + B * c.len / avgLen));
    }
    if (sc > 0) hits.push({ ...c, score: Math.round(sc * 100) / 100 });
  }
  hits.sort((a, b) => b.score - a.score);
  if (!hits.length || hits[0].score < MIN_SCORE) return [];
  const cut = hits[0].score * RELATIVE;
  const out = [];
  for (const h of hits) { if (h.score < cut || out.length >= limit) break; out.push(h); }
  return out.map(({ tf, len, ...h }) => h);
}

export const knowledgeStats = () => ({ passages: kb().chunks.length });
