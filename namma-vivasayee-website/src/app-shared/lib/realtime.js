import { API_BASE, API_MODE, tokenStore } from "../api/http.js";

// Realtime updates.
// Live mode: the Go/Gin server relays Redis pub/sub messages to the browser over Server-Sent Events at /api/live.
// Every message is JSON: { "type": "view" | "like" | "react" | "follow" | "slot", ... }.
// Demo mode: `simulate(onEvent)` is called instead, so the page still shows changing numbers.
export function subscribeLive(onEvent, simulate) {
  if (API_MODE !== "live") return simulate ? simulate(onEvent) : () => {};
  if (typeof EventSource === "undefined") return () => {};
  const token = encodeURIComponent(tokenStore.get());
  const source = new EventSource(`${API_BASE}/api/live?token=${token}`);
  source.onmessage = (e) => {
    try { onEvent(JSON.parse(e.data)); } catch { /* ignore malformed message */ }
  };
  return () => source.close();
}

export const isLive = API_MODE === "live";
