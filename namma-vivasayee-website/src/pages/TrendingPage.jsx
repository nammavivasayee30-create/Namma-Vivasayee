import { useCallback, useEffect, useMemo, useState } from "react";
import { Edit3, Flame, Heart, MessageCircle, Plus, Share2, Trash2, Upload, UserCheck, UserPlus, X } from "lucide-react";
import { profileAPI, trendingAPI } from "../services/api";
import SecurityCodeField, { useSecurityCode } from "../components/SecurityCodeField";
import { useAuth } from "../context/AuthContext";
import { resolveAssetUrl } from "../utils/assets";

const FILTERS = [
  { id: "all", label: "All Posts" },
  { id: "farmer", label: "Farmers" },
  { id: "manufacturer", label: "Manufacturers" },
  { id: "following", label: "Following" },
];

export default function TrendingPage() {
  const { user, signedIn, setUser } = useAuth();
  const isPoster = user?.role === "farmer" || user?.role === "manufacturer";
  // Uploads open only after an admin allows this member (posts are still reviewed before they show).
  const permission = user?.postPermission || "none";
  const canPost = isPoster && permission === "allowed";
  const [asking, setAsking] = useState(false);
  const sc = useSecurityCode();
  useEffect(() => {
    if (!signedIn || !isPoster) return;
    profileAPI.me().then((r) => r?.user && setUser(r.user)).catch(() => {});
  }, [signedIn, isPoster, setUser]);
  const askPermission = async () => {
    setAsking(true);
    try {
      const r = await trendingAPI.askPermission();
      setUser({ ...user, postPermission: r.postPermission || "requested" });
    } catch (e) { setErr(e?.message || "Could not send your request"); }
    setAsking(false);
  };
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({});
  const [commentsByPost, setCommentsByPost] = useState({});
  const [openComments, setOpenComments] = useState({});
  const [commentDraft, setCommentDraft] = useState({});
  const [liked, setLiked] = useState(new Set());
  const [following, setFollowing] = useState(new Set());
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ kind: "photo", title: "", desc: "", files: [] });
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    trendingAPI
      .list()
      .then((r) => {
        // Only posts the admin accepted, plus your own posts still waiting for review (never rejected ones).
        setPosts((r.posts || []).filter((p) => !p.status || p.status === "accepted" || (p.status === "pending" && p.id === user?.nvId)));
        setStats(r.stats || {});
        setCommentsByPost(r.comments || {});
        setLiked(new Set(r.mine?.likes || r.likes || []));
        setFollowing(new Set(r.mine?.follows || r.follows || []));
      })
      .catch((e) => setErr(e?.message || "Could not load Trending feed"))
      .finally(() => setLoading(false));
  }, [user?.nvId]);

  useEffect(() => {
    if (signedIn) load();
    else setLoading(false);
  }, [signedIn, load]);

  const shown = useMemo(() => {
    return posts.filter((p) => {
      if (filter === "farmer") return p.type === "farmer";
      if (filter === "manufacturer") return p.type === "manufacturer";
      if (filter === "following") return following.has(p.id);
      return true;
    });
  }, [posts, filter, following]);

  const toggleLike = async (key) => {
    const has = liked.has(key);
    try {
      await trendingAPI.event({ type: "like", key, delta: has ? -1 : 1 });
      setLiked((s) => {
        const next = new Set(s);
        if (has) next.delete(key);
        else next.add(key);
        return next;
      });
      load();
    } catch { /* ignore */ }
  };

  const toggleFollow = async (id) => {
    const has = following.has(id);
    try {
      await trendingAPI.event({ type: "follow", id, delta: has ? -1 : 1 });
      setFollowing((s) => {
        const next = new Set(s);
        if (has) next.delete(id);
        else next.add(id);
        return next;
      });
    } catch { /* ignore */ }
  };

  const publish = async (e) => {
    e.preventDefault();
    if (!form.files.length) return setErr("Please select at least one photo or video.");
    if (!sc.value.trim()) return setErr("Type the security code shown in the picture.");
    setBusy(true);
    setErr("");
    try {
      await trendingAPI.create({ ...form, ...sc.payload() });
      setShowForm(false);
      setForm({ kind: "photo", title: "", desc: "", files: [] });
      sc.reload();
      setMsg("Sent for review. Your post appears here once the Namma Vivasayee team approves it.");
      load();
    } catch (e2) {
      if (e2?.code === "post_permission") { setUser({ ...user, postPermission: e2.postPermission || "none" }); setShowForm(false); }
      if (e2?.code === "captcha") sc.reload();
      setErr(e2?.message || "Could not publish post");
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await trendingAPI.update(editing.key, { title: editing.title, desc: editing.desc });
      setEditing(null);
      setMsg("Post updated.");
      load();
    } catch (e2) {
      setErr(e2?.message || "Could not update post");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (key) => {
    try {
      await trendingAPI.remove(key);
      load();
    } catch (e) {
      setErr(e?.message || "Could not delete post");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-forest flex items-center gap-2">
            <Flame className="h-7 w-7 text-harvest" /> Trending Vivasayee
          </h1>
          <p className="text-sm text-slate-600 mt-1">Farm-work videos, harvest stories, and field innovations from the community.</p>
        </div>
        {signedIn && canPost && (
          <button type="button" onClick={() => setShowForm((v) => !v)} className="nv-btn-primary">
            <Plus className="h-4 w-4" /> Share Post
          </button>
        )}
      </div>

      {signedIn && (
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                filter === f.id ? "bg-forest text-white" : "bg-white border border-emerald-900/15 text-charcoal hover:bg-emerald-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {signedIn && isPoster && permission !== "allowed" && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4" role="status">
          <div className="max-w-2xl">
            <p className="font-display text-lg font-bold text-forest">
              {permission === "requested" ? "Your request has been sent" : "Ask to upload on Trending Vivasayee"}
            </p>
            <p className="text-sm text-amber-900">
              {permission === "requested"
                ? "An admin will look at it soon. The upload button appears here as soon as you are allowed."
                : "Uploads open once Namma Vivasayee allows your account. You only need to ask once."}
            </p>
          </div>
          {permission !== "requested" && (
            <button type="button" onClick={askPermission} disabled={asking} className="nv-btn-primary">
              {asking ? "Sending…" : "Ask for permission"}
            </button>
          )}
        </div>
      )}

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-forest">{msg}</div>}
      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {showForm && (
        <form onSubmit={publish} className="nv-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-forest">Create Trending Post</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="nv-label">Title *</label>
              <input type="text" required maxLength={120} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="nv-input" />
            </div>
            <div>
              <label className="nv-label">Media Type</label>
              <select value={form.kind} onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value, files: [] }))} className="nv-input">
                <option value="photo">Photos (up to 5)</option>
                <option value="video">Videos (up to 2, max 40s each)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="nv-label">Description</label>
            <textarea rows={2} value={form.desc} onChange={(e) => setForm((f) => ({ ...f, desc: e.target.value }))} className="nv-input" />
          </div>
          <div>
            <label className="nv-label">Upload Files *</label>
            <input
              type="file"
              multiple
              accept={form.kind === "video" ? "video/*" : "image/jpeg,image/png,image/webp"}
              onChange={(e) => setForm((f) => ({ ...f, files: Array.from(e.target.files || []) }))}
              className="nv-input !py-1.5"
            />
          </div>
          <SecurityCodeField sc={sc} id="post-code" />
          <div className="flex gap-3">
            <button type="submit" disabled={busy} className="nv-btn-primary">
              <Upload className="h-4 w-4" /> {busy ? "Uploading..." : "Send for review"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="nv-btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-emerald-50" />
      ) : shown.length === 0 ? (
        <div className="nv-card p-10 text-center text-sm text-slate-500">
          {signedIn ? "No posts available in this filter." : "Sign in to view and share Trending Vivasayee posts."}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {shown.map((p) => {
            const m = p.media?.[0];
            const own = user?.nvId === p.id;
            const isFollowing = following.has(p.id);
            return (
              <article key={p.key} className="nv-card overflow-hidden flex flex-col">
                {m && (
                  <div className="bg-black/90 h-64 flex items-center justify-center overflow-hidden relative">
                    {m.kind === "video" ? (
                      <video src={resolveAssetUrl(m.src)} controls className="h-full w-full object-contain" />
                    ) : (
                      <img src={resolveAssetUrl(m.src)} alt={p.title} className="h-full w-full object-cover" />
                    )}
                    {p.media?.length > 1 && (
                      <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        +{p.media.length - 1} more
                      </span>
                    )}
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-bold text-forest">{p.name} ({p.id})</span>
                      {!own && (
                        <button
                          type="button"
                          onClick={() => toggleFollow(p.id)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${isFollowing ? "bg-emerald-100 text-forest" : "bg-cream border border-emerald-900/15 text-charcoal"}`}
                        >
                          {isFollowing ? <><UserCheck className="h-3 w-3" /> Following</> : <><UserPlus className="h-3 w-3" /> Follow</>}
                        </button>
                      )}
                    </div>
                    {p.status === "pending" && (
                      <span className="mb-1 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                        Waiting for admin approval — only you can see this
                      </span>
                    )}
                    <h2 className="font-display text-lg font-bold text-forest">{p.title}</h2>
                    {p.desc && <p className="text-sm text-slate-600 mt-1">{p.desc}</p>}
                  </div>
                  <div className="flex items-center justify-between border-t border-emerald-900/10 pt-3 gap-2 flex-wrap">
                    <div className="flex items-center gap-4">
                      <button type="button" onClick={() => toggleLike(p.key)} className={`inline-flex items-center gap-1.5 text-sm font-bold ${liked.has(p.key) ? "text-red-600" : "text-slate-600 hover:text-forest"}`}>
                        <Heart className={`h-4 w-4 ${liked.has(p.key) ? "fill-current" : ""}`} /> {stats[p.key]?.likes ?? 0}
                      </button>
                      <button type="button" onClick={() => setOpenComments((c) => ({ ...c, [p.key]: !c[p.key] }))} className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-forest">
                        <MessageCircle className="h-4 w-4" /> {(commentsByPost[p.key] || []).length}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            if (navigator.share) await navigator.share({ title: p.title, url: window.location.href });
                            else if (navigator.clipboard) await navigator.clipboard.writeText(window.location.href);
                            setMsg("Post shared!");
                            await trendingAPI.event({ type: "share", key: p.key, delta: 1 });
                            load();
                          } catch { /* ignore */ }
                        }}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-forest"
                      >
                        <Share2 className="h-4 w-4" /> {stats[p.key]?.shares ?? 0}
                      </button>
                    </div>
                    {own && (
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => setEditing({ key: p.key, title: p.title, desc: p.desc || "" })} className="text-xs font-bold text-forest inline-flex items-center gap-1 hover:underline">
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button type="button" onClick={() => remove(p.key)} className="text-xs font-bold text-red-600 inline-flex items-center gap-1 hover:underline">
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                  {openComments[p.key] && (
                    <div className="mt-3 rounded-xl bg-emerald-50/50 border border-emerald-900/10 p-3 space-y-2.5">
                      <div className="max-h-40 overflow-y-auto space-y-1.5">
                        {(commentsByPost[p.key] || []).length === 0 ? (
                          <p className="text-xs text-slate-500">No comments yet. Be the first to comment!</p>
                        ) : (
                          commentsByPost[p.key].map((cm) => (
                            <div key={cm.id} className="rounded-lg bg-white px-2.5 py-1.5 text-xs border border-emerald-900/10 flex items-center justify-between gap-2">
                              <div>
                                <strong className="text-forest mr-1.5">{cm.name || cm.nvId}</strong>
                                <span className="text-slate-700">{cm.body}</span>
                              </div>
                              {user?.nvId && cm.nvId === user.nvId && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await trendingAPI.deleteComment(p.key, cm.id);
                                      setCommentsByPost((prev) => ({ ...prev, [p.key]: (prev[p.key] || []).filter((x) => x.id !== cm.id) }));
                                    } catch (err2) {
                                      setErr(err2?.message || "Could not delete comment");
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100 transition shrink-0"
                                >
                                  <Trash2 className="h-3 w-3" /> Delete
                                </button>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                      <form
                        className="flex gap-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const txt = (commentDraft[p.key] || "").trim();
                          if (!txt) return;
                          try {
                            const res = await trendingAPI.addComment(p.key, txt);
                            if (res?.comment) {
                              setCommentsByPost((prev) => ({ ...prev, [p.key]: [...(prev[p.key] || []), res.comment] }));
                              setCommentDraft((prev) => ({ ...prev, [p.key]: "" }));
                            }
                          } catch (err2) {
                            setErr(err2?.message || "Could not post comment");
                          }
                        }}
                      >
                        <input
                          type="text"
                          value={commentDraft[p.key] || ""}
                          maxLength={500}
                          onChange={(e) => setCommentDraft((prev) => ({ ...prev, [p.key]: e.target.value }))}
                          placeholder="Write a comment..."
                          className="nv-input !py-1.5 !text-xs flex-1"
                        />
                        <button type="submit" className="nv-btn-primary !py-1.5 !px-3 !text-xs">Post</button>
                      </form>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={saveEdit} className="nv-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-forest">Edit Post</h2>
              <button type="button" onClick={() => setEditing(null)}><X className="h-5 w-5" /></button>
            </div>
            <div>
              <label className="nv-label">Title *</label>
              <input type="text" required value={editing.title} onChange={(e) => setEditing((x) => ({ ...x, title: e.target.value }))} className="nv-input" />
            </div>
            <div>
              <label className="nv-label">Description</label>
              <textarea rows={3} value={editing.desc} onChange={(e) => setEditing((x) => ({ ...x, desc: e.target.value }))} className="nv-input" />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={busy} className="nv-btn-primary">Save</button>
              <button type="button" onClick={() => setEditing(null)} className="nv-btn-outline">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
