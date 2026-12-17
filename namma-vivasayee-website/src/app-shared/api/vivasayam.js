import { useCallback, useEffect, useState } from "react";
import { http, unwrap } from "./http.js";

// Vivasayam (Farming) + Book My Slot directory content, in the same shape as defaultData in
// public/vivasayam/js/data.js. Live mode: GET /api/vivasayam (Postgres, cached in Redis by the Go server).
// Content the administrator adds or edits reaches pages that are already open: the data is fetched again
// when the tab regains focus, when the admin app (same browser) changes it, and every minute while visible.
let cache = null;
let inflight = null;
let lastFetch = 0;
const listeners = new Set();
const DEMO_KEY = "nv_demo_viv_v2";

export const vivasayamAPI = {
  get: (force = false) => {
    if (cache && !force) return Promise.resolve(cache);
    if (!inflight || force) {
      lastFetch = Date.now();
      inflight = unwrap(http.get("/api/vivasayam"), "Could not load farming content")
        .then((d) => {
          const changed = !cache || JSON.stringify(d) !== JSON.stringify(cache);
          if (changed) { cache = d; listeners.forEach((fn) => fn(d)); }
          return cache;
        })
        .finally(() => { inflight = null; });
    }
    return inflight;
  },
  clear: () => { cache = null; },
  /** Fetch again now (used after an edit and by the refresh triggers below). */
  refresh: () => vivasayamAPI.get(true).catch(() => cache),
};

let wired = false;
function wireRefresh() {
  if (wired || typeof window === "undefined") return;
  wired = true;
  const soon = () => { if (Date.now() - lastFetch > 3000) vivasayamAPI.refresh(); };
  window.addEventListener("focus", soon);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") soon(); });
  window.addEventListener("storage", (e) => { if (e.key === DEMO_KEY) vivasayamAPI.refresh(); });
  setInterval(() => { if (document.visibilityState === "visible" && listeners.size) vivasayamAPI.refresh(); }, 60000);
}

export function useVivasayam() {
  const [data, setData] = useState(cache);
  useEffect(() => {
    let alive = true;
    wireRefresh();
    const on = (d) => alive && setData(d);
    listeners.add(on);
    vivasayamAPI.get().then((d) => alive && setData(d)).catch(() => {});
    return () => { alive = false; listeners.delete(on); };
  }, []);
  return data;
}

export function useVivasayamState() {
  const [data, setData] = useState(cache);
  const [loading, setLoading] = useState(!cache);
  const [error, setError] = useState(null);

  const fetchVivasayam = useCallback((force = false) => {
    setLoading(true);
    setError(null);
    return vivasayamAPI.get(force)
      .then((d) => {
        setData(d);
        setLoading(false);
        return d;
      })
      .catch((err) => {
        setError(err?.message || "Could not load Book My Slot data");
        setLoading(false);
        return null;
      });
  }, []);

  useEffect(() => {
    let alive = true;
    wireRefresh();
    const on = (d) => {
      if (alive) {
        setData(d);
        setLoading(false);
      }
    };
    listeners.add(on);
    if (!cache) {
      fetchVivasayam();
    } else {
      setLoading(false);
    }
    return () => { alive = false; listeners.delete(on); };
  }, [fetchVivasayam]);

  return { data, loading, error, retry: () => fetchVivasayam(true) };
}
