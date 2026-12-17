// Live counts (views, likes, reactions, followers).
//
// PROTOTYPE: startSimulatedActivity() fakes other people's activity so the counters move.
// PRODUCTION: replace it with a subscription to your Go/Gin server, which relays count changes
// published to Redis, over Server-Sent Events or a WebSocket. For example (endpoint name is a placeholder):
//
//   const source = new EventSource("/api/live");
//   source.onmessage = (e) => onEvent(JSON.parse(e.data));
//   return () => source.close();
//
// Each event should carry what the reducer below expects: { type: "view" | "like" | "react" | "follow", key, id, emoji? }.

import { EMOJIS } from "./posts.js";

export const emptyStats = () => ({ views: 0, likes: 0, shares: 0, comments: 0, reacts: {} });

export function applyEvent(state, ev) {
  const stats = { ...state.stats };
  const followers = { ...state.followers };
  const cur = { ...emptyStats(), ...(stats[ev.key] || {}) };
  const delta = ev.delta ?? 1;
  if (ev.type === "view") cur.views = Math.max(0, cur.views + delta);
  if (ev.type === "like") cur.likes = Math.max(0, cur.likes + delta);
  if (ev.type === "share") cur.shares = Math.max(0, cur.shares + delta);
  if (ev.type === "comment") cur.comments = Math.max(0, cur.comments + delta);
  if (ev.type === "react") cur.reacts = { ...cur.reacts, [ev.emoji]: Math.max(0, (cur.reacts[ev.emoji] || 0) + delta) };
  if (ev.type === "follow") followers[ev.id] = Math.max(0, (followers[ev.id] || 0) + delta);
  else stats[ev.key] = cur;
  return { stats, followers };
}

export function startSimulatedActivity(getPosts, onEvent, everyMs = 2200) {
  const timer = setInterval(() => {
    const posts = getPosts();
    if (!posts.length) return;
    const p = posts[Math.floor(Math.random() * posts.length)];
    const r = Math.random();
    if (r < 0.4) onEvent({ type: "view", key: p.key, id: p.id });
    else if (r < 0.65) onEvent({ type: "like", key: p.key, id: p.id });
    else if (r < 0.9) onEvent({ type: "react", key: p.key, id: p.id, emoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)] });
    else onEvent({ type: "follow", key: p.key, id: p.id });
  }, everyMs);
  return () => clearInterval(timer);
}
