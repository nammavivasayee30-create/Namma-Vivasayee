// In-browser preview of the assistant (no Namma Vivasayee server connected).
// The preview never calls Claude: it does not use the viewer's claude.ai account or its usage limits.
// Ready answers (faq.js), the Book My Slot centre finder and the knowledge base (knowledge.js — the same verified
// passages and ranking as the server) run entirely in the browser. A knowledge-base answer quotes the best passages
// word for word with their sources; other questions get a note that they are answered in the installed app.
import { searchKnowledge } from "./knowledge.js";
import { farmAnswer } from "./previewFarm.js";
import { A_STRINGS } from "./strings.js";
import { tx } from "../i18n/dict.js";

const STOP = new Set(["the", "and", "for", "with", "near", "centre", "center", "centres", "where", "can", "book", "slot"]);
const words = (s) => (String(s || "").toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((w) => [...w].length >= 3 && !STOP.has(w));
const score = (hay, ws) => {
  const h = String(hay || "").toLowerCase();
  return ws.reduce((n, w) => n + (h.includes(w.length > 5 ? w.slice(0, -1) : w) ? 1 : 0), 0);
};

export function findCentres(data, service, city, lang) {
  const sw = words(service);
  const cityL = String(city || "").trim().toLowerCase();
  const centres = [];
  const matchedServices = [];
  for (const sv of data.bookingServices || []) {
    if (sw.length && !score(`${sv.id} ${sv.en?.title} ${sv.en?.description} ${sv.ta?.title}`, sw)) continue;
    matchedServices.push(sv.en?.title);
    for (const l of sv.listings || []) {
      const everywhere = !(l.cities || []).length;
      if (cityL && !everywhere) {
        const hit = (l.en?.address || "").toLowerCase().includes(cityL) || (l.cities || []).some((c) => c.toLowerCase().includes(cityL));
        if (!hit) continue;
      }
      const loc = lang === "ta" && l.ta?.name ? l.ta : l.en;
      centres.push({
        service: lang === "ta" && sv.ta?.title ? sv.ta.title : sv.en?.title, serviceId: sv.id, name: loc.name, address: loc.address,
        phone: l.en?.phone, timing: loc.timing, offers: loc.services, cities: l.cities || [], servesAllLocations: everywhere,
      });
    }
  }
  centres.sort((a, b) => Number(a.servesAllLocations) - Number(b.servesAllLocations));
  return {
    query: { service, city }, matchedServices, centres: centres.slice(0, 12),
    note: "Bookings are made by calling the centre; the app shows working hours, not live slot counts.",
  };
}

export function searchGuides(data, query, lang) {
  const ws = words(query);
  if (!ws.length) throw new Error("please give some keywords");
  const cat = Object.fromEntries((data.categories || []).map((c) => [c.id, c.en?.title]));
  const hits = (data.topics || []).map((t) => {
    const n = score(`${t.en?.title} ${t.ta?.title} ${cat[t.categoryId]}`, ws) * 3 + score(`${t.en?.content} ${t.ta?.content}`, ws);
    const txt = lang === "ta" && t.ta?.title ? t.ta : t.en;
    const plain = String(txt?.content || "").replace(/<\/li>/g, "\n").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return { n, category: cat[t.categoryId], title: txt?.title, text: plain.length > 1200 ? `${plain.slice(0, 1200)}…` : plain };
  }).filter((h) => h.n > 0).sort((a, b) => b.n - a.n).slice(0, 4);
  return { query, guides: hits.map(({ n, ...h }) => h), source: "Namma Vivasayee Vivasayam guides" };
}

/** Extractive answer from the knowledge base: the best passages, each with its [K#] label, plus the cited sources. */
export function knowledgeAnswer(question, lang = "en") {
  // Without a model to drop weak matches, quote only passages close to the best one.
  const all = searchKnowledge(question, 3);
  if (!all.length) return null;
  const hits = all.filter((h) => h.score >= all[0].score * 0.6);
  const S = (k) => (A_STRINGS[lang]?.[k] ?? tx(A_STRINGS.en[k], lang));
  const lines = hits.map((h, i) => `- **${h.title}**: ${h.text} [K${i + 1}]`);
  const reply = [lang === "en" ? S("kbIntro") : S("kbIntroEnglish"), ...lines, "", S("kbConfirm")].join("\n");
  const sources = hits.map((h, i) => ({ label: `K${i + 1}`, title: h.title, source: h.source, url: h.url, verification: h.verification }));
  return { reply, cards: [], sources };
}

/** Same contract as POST /api/assistant/chat. In the preview, free-form questions are not sent anywhere. */
export async function previewChat({ messages = [], lang = "en", user = null } = {}) {
  const q = [...messages].reverse().find((m) => m.role === "user")?.content || "";
  const S = (k) => (A_STRINGS[lang]?.[k] ?? tx(A_STRINGS.en[k], lang));
  let a = null;
  try { a = farmAnswer(q, S, user); } catch (e) { a = { reply: e.message, cards: [], sources: [] }; }
  if (!a) a = knowledgeAnswer(q, lang);
  if (a) { await new Promise((res) => setTimeout(res, 350)); return a; }
  throw { code: "preview_unavailable" };
}
