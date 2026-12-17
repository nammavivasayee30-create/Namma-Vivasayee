import { stateById } from "../data/indiaStates.js";
import { http, unwrap, API_MODE, API_BASE, tokenStore } from "./http.js";

// Clients for: Google voice, farm news, Agmarknet mandi prices, the farmer dashboard, e-Sevai requests,
// feedback and voice questions, the livestock register and the directory.

// Built-in working key for NewsData.io (agriculture news India)
const DEFAULT_NEWSDATA_KEY = "pub_dd9c2ce9bb9b42ae851be4220d4ca288";

export const newsAPI = {
  /** Get current active API key */
  getApiKey() {
    try {
      return localStorage.getItem("nv_newsdata_api_key") || import.meta.env.VITE_NEWSDATA_API_KEY || DEFAULT_NEWSDATA_KEY;
    } catch {
      return DEFAULT_NEWSDATA_KEY;
    }
  },

  /** Save custom API key */
  setApiKey(key) {
    try {
      if (key && key.trim()) {
        localStorage.setItem("nv_newsdata_api_key", key.trim());
      } else {
        localStorage.removeItem("nv_newsdata_api_key");
      }
    } catch { /* ignore */ }
  },

  /**
   * Fetch farm-related news using NewsData.io API with daily auto-update logic.
   * Auto-refreshes every 24 hours or on a new day.
   */
  async list(lang = "en", force = false, stateId = "all") {
    const st = stateId && stateId !== "all" ? stateById(stateId) : null;
    const cacheKey = `nv_farm_news_daily_${lang}${st ? `_${st.id}` : ""}`;
    const todayStr = new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"

    // Check localStorage cache (persists across sessions)
    if (!force) {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached);
          const isSameDay = parsed.dateStr === todayStr;
          // Valid if fetched today and less than 12 hours ago
          if (isSameDay && Date.now() - (parsed.timestamp || 0) < 12 * 60 * 60 * 1000 && parsed.items?.length) {
            return { items: parsed.items, updated: parsed.updated, autoUpdated: true, isDailyFresh: true };
          }
        }
      } catch { /* ignore cache read error */ }
    }

    const apiKey = this.getApiKey();

    // Map app language codes to NewsData.io language codes
    const langMap = { en: "en", ta: "ta", hi: "hi", kn: "kn", ml: "ml" };
    const ndLang = langMap[lang] || "en";

    const queryByLang = {
      ta: "விவசாயம் OR வேளாண்மை OR பயிர் OR உழவன் OR நெல்",
      hi: "कृषि OR किसान OR खेती OR फसल",
      kn: "ಕೃಷಿ OR ರೈತ OR ಬೆಳೆ",
      ml: "കൃഷി OR കർഷകൻ OR വിള",
      en: "agriculture OR farming OR farmers OR crops OR mandi",
    };

    // A chosen state is added to the search, by its name in the news language and in English.
    const words = queryByLang[ndLang] || queryByLang.en;
    const stateWords = st ? [...new Set([st[ndLang], st.en].filter(Boolean))].map((n) => `"${n}"`).join(" OR ") : "";
    const params = new URLSearchParams({
      apikey: apiKey,
      q: st ? `(${words}) AND (${stateWords})` : words,
      language: ndLang,
      country: "in",
    });

    const url = `https://newsdata.io/api/1/latest?${params}`;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`NewsData.io error: ${res.status}`);
      const data = await res.json();

      const items = (data?.results ?? []).map((item) => ({
        title: item.title || "",
        url: item.link || "#",
        source: item.source_name || item.source_id || "",
        published: item.pubDate || null,
        description: item.description || "",
        image: item.image_url || "",
      }));

      if (items.length > 0) {
        try {
          const now = new Date().toISOString();
          localStorage.setItem(cacheKey, JSON.stringify({
            items,
            updated: now,
            dateStr: todayStr,
            timestamp: Date.now()
          }));
        } catch { /* ignore storage error */ }
        return { items, updated: new Date().toISOString(), autoUpdated: true, isDailyFresh: true };
      }
      throw new Error("No items returned from news API");
    } catch (err) {
      console.warn("NewsData.io live fetch failed, checking fallback cache:", err);
      // If live fetch fails, try to return any previous cache first
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.items?.length) {
            return { items: parsed.items, updated: parsed.updated, offline: false };
          }
        }
      } catch { /* ignore */ }

      // Otherwise fall back to server demo news
      return unwrap(http.get(`/api/news?lang=${encodeURIComponent(lang)}${st ? `&state=${encodeURIComponent(st.id)}` : ""}`), "Could not load news");
    }
  },
};

export const mandiAPI = {
  meta: () => unwrap(http.get("/api/mandi/meta"), "Could not load markets"),
  prices: (f = {}) => unwrap(http.get(`/api/mandi/prices?${new URLSearchParams(clean(f))}`), "Could not load prices"),
  trend: (f = {}) => unwrap(http.get(`/api/mandi/trend?${new URLSearchParams(clean(f))}`), "Could not load the trend"),
};

export const farmAPI = {
  dashboard: () => unwrap(http.get("/api/farm/dashboard"), "Could not load your dashboard"),
  saveWatch: (body) => unwrap(http.put("/api/farm/watchlist", body), "Could not save"),
};

export const requestsAPI = {
  create: (service, data) => unwrap(http.post(`/api/requests/${service}`, data), "Could not submit the request"),
  mine: () => unwrap(http.get("/api/requests"), "Could not load your requests"),
  withdraw: (service, id) => unwrap(http.post(`/api/requests/${service}/${id}/withdraw`), "Could not withdraw the request"),
  uploadPhoto: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return unwrap(http.post("/api/upload/form", fd), "Upload failed");
  },
};

export const feedbackAPI = {
  send: (body) => unwrap(http.post("/api/feedback", body), "Could not send feedback"),
};

export const voiceAPI = {
  send: ({ blob, topic, lang, duration }) => {
    const fd = new FormData();
    const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    fd.append("audio", blob, `question.${ext}`);
    fd.append("topic", topic || "");
    fd.append("lang", lang);
    fd.append("duration", String(Math.round(duration || 0)));
    return unwrap(http.post("/api/voice-queries", fd, { timeout: 60000 }), "Could not send the recording");
  },
  mine: () => unwrap(http.get("/api/voice-queries"), "Could not load your questions"),
  // Returns an object URL for <audio>; the recording is private, so it is fetched with the session token.
  audioUrl: async (id) => {
    const res = await http.get(`/api/voice-queries/${id}/audio`, { responseType: "blob" });
    return URL.createObjectURL(res.data);
  },
};

export const animalsAPI = {
  list: () => unwrap(http.get("/api/animals"), "Could not load your animals"),
  save: (id, body) => unwrap(id ? http.put(`/api/animals/${id}`, body) : http.post("/api/animals", body), "Could not save"),
  remove: (id) => unwrap(http.delete(`/api/animals/${id}`), "Could not remove"),
  vaccinate: (id, body) => unwrap(http.post(`/api/animals/${id}/vaccinations`, body), "Could not save the vaccination"),
  unvaccinate: (id, vid) => unwrap(http.delete(`/api/animals/${id}/vaccinations/${vid}`), "Could not remove"),
};

export const directoryAPI = {
  list: (f = {}) => unwrap(http.get(`/api/directory?${new URLSearchParams(clean(f))}`), "Could not load the list"),
};

/** Google text-to-speech MP3 for `text` (live server only). Resolves to an object URL, or null if unavailable. */
export async function googleSpeech(text, lang) {
  if (API_MODE !== "live") return null;
  try {
    const res = await fetch(`${API_BASE}/api/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(tokenStore.get() ? { Authorization: `Bearer ${tokenStore.get()}` } : {}) },
      body: JSON.stringify({ text, lang }),
    });
    if (!res.ok) return null;
    return URL.createObjectURL(await res.blob());
  } catch {
    return null;
  }
}

function clean(f) {
  const out = {};
  for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== null && v !== "") out[k] = v;
  return out;
}
