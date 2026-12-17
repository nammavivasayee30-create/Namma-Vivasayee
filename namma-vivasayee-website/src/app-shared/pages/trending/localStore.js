// Keeps Trending Vivasayee uploads when the app runs without the server (in-browser mode),
// so a post is still there after a refresh. Photos and videos are stored as files in this browser's
// IndexedDB; likes, reactions and follows in localStorage. In live mode the Go/Gin server stores posts
// in Supabase PostgreSQL (posts, post_media, post_likes, post_reactions, follows) and the files in
// Supabase Storage (bucket "trending-media") instead, and this file is not used.
const DB_NAME = "nv_trending";
const STORE = "posts";

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("IndexedDB unavailable")); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "key" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(mode, fn) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(out?.result ?? out); };
    t.onerror = () => { db.close(); reject(t.error); };
    t.onabort = () => { db.close(); reject(t.error || new Error("aborted")); };
  }));
}

/** Saves a new post with its original files. Resolves false if this browser blocks storage. */
export async function saveLocalPost(post, files) {
  const { media, files: _f, ...meta } = post;
  const record = { ...meta, kinds: media.map((m) => m.kind), blobs: files, createdAt: Date.now() };
  try { await tx("readwrite", (s) => s.put(record)); return true; } catch { return false; }
}

/** All posts saved in this browser, newest first, with playable addresses for their files. */
export async function loadLocalPosts() {
  try {
    const rows = await tx("readonly", (s) => s.getAll());
    return (rows || [])
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(({ blobs, kinds, createdAt, ...p }) => ({
        ...p,
        media: (blobs || []).map((b, i) => ({ kind: kinds[i], src: URL.createObjectURL(b) })),
      }))
      .filter((p) => p.media.length > 0);
  } catch {
    return [];
  }
}

/** The signed-in person's likes, reactions and follows. */
const mineKey = (nvId) => `nv_trending_mine_${nvId}`;
export function loadMine(nvId) {
  try { return JSON.parse(localStorage.getItem(mineKey(nvId))) || {}; } catch { return {}; }
}
export function saveMine(nvId, mine) {
  try { localStorage.setItem(mineKey(nvId), JSON.stringify(mine)); } catch { /* storage blocked */ }
}

/** Changes to posts in this browser: edits of title / description and deletions (also for the starting feed). */
const OVR = "nv_trending_overrides_v1";
const readOvr = () => { try { return JSON.parse(localStorage.getItem(OVR)) || {}; } catch { return {}; } };
export const applyOverrides = (posts) => {
  const o = readOvr();
  return posts.filter((p) => !o[p.key]?.deleted).map((p) => (o[p.key] ? { ...p, ...o[p.key] } : p));
};

export async function updateLocalPost(key, patch) {
  try {
    await tx("readwrite", (s) => {
      const r = s.get(key);
      r.onsuccess = () => { if (r.result) s.put({ ...r.result, ...patch }); };
      return r;
    });
  } catch { /* not stored in IndexedDB */ }
  const o = readOvr();
  o[key] = { ...(o[key] || {}), ...patch };
  try { localStorage.setItem(OVR, JSON.stringify(o)); } catch { /* storage blocked */ }
}

export async function deleteLocalPost(key) {
  try { await tx("readwrite", (s) => s.delete(key)); } catch { /* not stored in IndexedDB */ }
  const o = readOvr();
  o[key] = { deleted: true };
  try { localStorage.setItem(OVR, JSON.stringify(o)); } catch { /* storage blocked */ }
}
