import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { profileAPI, trendingAPI } from "../../api/index.js";
import { isLive, subscribeLive } from "../../lib/realtime.js";
import { STRINGS } from "./strings.js";
import { makeStrings, pick } from "../../i18n/dict.js";

const stringsFor = makeStrings(STRINGS);
import { EMOJIS, FEED_POSTS, seedCounts } from "./posts.js";
import { applyEvent, emptyStats, startSimulatedActivity } from "./liveCounts.js";
import { demoPostStatus } from "../../api/demoReviews.js";
import { applyOverrides, deleteLocalPost, loadLocalPosts, loadMine, saveLocalPost, saveMine, updateLocalPost } from "./localStore.js";
import PostCard from "./PostCard.jsx";
import ReelsViewer from "./ReelsViewer.jsx";
import UploadDialog from "./UploadDialog.jsx";
import { Plus } from "./Icons.jsx";
import { IFlame } from "../../components/Icons.jsx";
import PageHead from "../../components/PageHead.jsx";
import WidgetSlideshow from "../../components/WidgetSlideshow.jsx";
import "./trending.css";

// Your Trending Vivasayee page, now inside the Namma Vivasayee app:
// the site header replaces the page's own header, and uploads use the signed-in account's ID.
export default function TrendingPage() {
  const { base } = useI18n();
  const { user, setUser } = useAuth();
  const t = stringsFor(base);
  const isPoster = user?.role === "farmer" || user?.role === "manufacturer";
  // Uploads need an admin's permission (live). The in-browser demo has no admin, so it is always allowed there.
  const permission = isLive ? (user?.postPermission || "none") : "allowed";
  const canPost = isPoster && permission === "allowed";
  const [asking, setAsking] = useState(false);
  // Fresh permission from the server each time the page opens (an admin may have allowed it meanwhile).
  useEffect(() => {
    if (!isLive || !isPoster) return;
    profileAPI.me().then((r) => r?.user && setUser(r.user)).catch(() => {});
  }, [isPoster, setUser]);
  const askPermission = async () => {
    setAsking(true);
    try {
      const r = await trendingAPI.askPermission();
      setUser({ ...user, postPermission: r.postPermission || "requested" });
    } catch (e) { setToast(e.message); }
    setAsking(false);
  };

  const location = useLocation();
  const [view, setView] = useState(location.state?.view || "all");
  useEffect(() => { if (location.state?.view) setView(location.state.view); }, [location.key, location.state]);
  const [reels, setReels] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feed, setFeed] = useState(() => (isLive ? [] : applyOverrides(FEED_POSTS)));
  const [myPosts, setMyPosts] = useState([]);
  // The signed-in person's own likes, reactions and follows survive a refresh:
  // live mode reads them from the database, in-browser mode from this browser.
  const saved = useMemo(() => (isLive ? {} : loadMine(user?.nvId)), [user?.nvId]);
  const [myFollow, setMyFollow] = useState(saved.follow || {});
  const [myLike, setMyLike] = useState(saved.like || {});
  const [myReact, setMyReact] = useState(saved.react || {});
  useEffect(() => { if (!isLive && user?.nvId) saveMine(user.nvId, { follow: myFollow, like: myLike, react: myReact }); }, [user?.nvId, myFollow, myLike, myReact]);
  const [reactOpen, setReactOpen] = useState(null);
  const [commentsByPost, setCommentsByPost] = useState({});
  const [live, setLive] = useState(() => (isLive ? { stats: {}, followers: {} } : seedCounts(FEED_POSTS)));
  const viewed = useRef(new Set());

  const allPosts = useMemo(() => [...myPosts, ...feed], [myPosts, feed]);
  const postsRef = useRef(allPosts);
  postsRef.current = allPosts;

  const apply = useCallback((ev) => setLive((s) => applyEvent(s, ev)), []);

  // Every local action is applied at once and, in live mode, sent to the server (which shares it through Redis).
  const dispatch = useCallback((ev) => {
    apply(ev);
    if (isLive) trendingAPI.event(ev).catch(() => {});
  }, [apply]);

  // Load the feed. Live: every post from Supabase (yours included). In-browser: posts uploaded in this browser.
  const loadFeed = useCallback(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    if (!isLive) {
      loadLocalPosts().then((list) => {
        if (alive) {
          setMyPosts(applyOverrides(list).map((p) => ({ ...p, mine: p.id === user?.nvId, status: demoPostStatus(p.key) })));
          setLoading(false);
        }
      }).catch((e) => {
        if (alive) {
          setError(e?.message || "Failed to load posts");
          setLoading(false);
        }
      });
      return () => { alive = false; };
    }
    trendingAPI.list().then((r) => {
      if (!alive) return;
      setFeed((r.posts || []).map((p) => ({ ...p, mine: p.id === user?.nvId })));
      if (r.stats || r.followers) setLive({ stats: r.stats || {}, followers: r.followers || {} });
      if (r.comments) setCommentsByPost(r.comments);
      if (r.mine) {
        setMyLike(Object.fromEntries((r.mine.likes || []).map((k) => [k, true])));
        setMyReact(r.mine.reacts || {});
        setMyFollow(Object.fromEntries((r.mine.follows || []).map((id) => [id, true])));
      }
      setLoading(false);
    }).catch((err) => {
      if (!alive) return;
      setError(err?.message || "Failed to load trending data from server");
      setLoading(false);
    });
    return () => { alive = false; };
  }, [user?.nvId]);

  useEffect(() => {
    const cancel = loadFeed();
    return () => { if (typeof cancel === "function") cancel(); };
  }, [loadFeed]);

  // Other people's views, likes, reactions, comments, shares and follows.
  useEffect(() => subscribeLive(
    (ev) => {
      if (ev.type !== "slot" && ev.by !== user?.nvId) {
        apply(ev);
        if (ev.type === "comment" && ev.comment) {
          setCommentsByPost((prev) => ({ ...prev, [ev.key]: [...(prev[ev.key] || []), ev.comment] }));
        }
      }
    },
    (emit) => startSimulatedActivity(() => postsRef.current, emit),
  ), [apply, user?.nvId]);

  const markSeen = useCallback((key) => {
    if (viewed.current.has(key)) return;
    viewed.current.add(key);
    const p = postsRef.current.find((x) => x.key === key);
    if (p) dispatch({ type: "view", key, id: p.id });
  }, [dispatch]);

  const actions = {
    follow: (p) => {
      const now = !myFollow[p.id];
      setMyFollow((m) => ({ ...m, [p.id]: now }));
      dispatch({ type: "follow", key: p.key, id: p.id, delta: now ? 1 : -1 });
    },
    like: (p) => {
      const now = !myLike[p.key];
      setMyLike((m) => ({ ...m, [p.key]: now }));
      dispatch({ type: "like", key: p.key, id: p.id, delta: now ? 1 : -1 });
    },
    react: (p, emoji) => {
      const prev = myReact[p.key] || "";
      if (prev) dispatch({ type: "react", key: p.key, id: p.id, emoji: prev, delta: -1 });
      if (prev === emoji) setMyReact((m) => ({ ...m, [p.key]: "" }));
      else {
        setMyReact((m) => ({ ...m, [p.key]: emoji }));
        dispatch({ type: "react", key: p.key, id: p.id, emoji, delta: 1 });
      }
      setReactOpen(null);
    },
    share: async (p) => {
      const shareUrl = `${window.location.origin}/trending`;
      try {
        if (navigator.share) {
          await navigator.share({ title: p.title, text: `${p.title} - Namma Vivasayee`, url: shareUrl });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(shareUrl);
        }
        setToast("Post shared!");
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
      dispatch({ type: "share", key: p.key, id: p.id, delta: 1 });
    },
    comment: async (p, text) => {
      const cleanText = (text || "").trim();
      if (!cleanText) return;
      if (!isLive) {
        const fake = { id: Date.now(), postKey: p.key, nvId: user?.nvId || "NV-DEMO", name: user?.name || "Member", body: cleanText, createdAt: new Date().toISOString() };
        setCommentsByPost((prev) => ({ ...prev, [p.key]: [...(prev[p.key] || []), fake] }));
        apply({ type: "comment", key: p.key, id: p.id, delta: 1 });
        return;
      }
      try {
        const res = await trendingAPI.addComment(p.key, cleanText);
        if (res?.comment) {
          setCommentsByPost((prev) => ({ ...prev, [p.key]: [...(prev[p.key] || []), res.comment] }));
          apply({ type: "comment", key: p.key, id: p.id, delta: 1 });
        }
      } catch (err) {
        setToast(err?.message || "Could not post comment");
      }
    },
  };

  const decorate = (p) => {
    const s = live.stats?.[p.key] || emptyStats();
    const nf = live.followers?.[p.id] || 0;
    const n = p.media?.length || 0;
    const first = p.media?.[0] || { kind: "photo", src: "" };
    const isPhoto = first.kind === "photo";
    const reactCount = Object.values(s.reacts || {}).reduce((sum, count) => sum + count, 0);
    return {
      ...p,
      title: typeof p.title === "string" ? p.title : pick(p.title, base),
      desc: p.desc || "",
      typeLabel: p.type === "manufacturer" ? t.typeManu : t.typeFarmer,
      kindLabel: isPhoto ? (n > 1 ? `${n} ${t.kindPhotos}` : t.kindPhoto) : (n > 1 ? `${n} ${t.kindVideos}` : t.kindVideo),
      tag: p.mine ? t.yours : "",
      views: s.views ?? 0,
      likes: s.likes ?? 0,
      shares: s.shares ?? 0,
      commentsCount: commentsByPost[p.key]?.length ?? s.comments ?? 0,
      commentsList: commentsByPost[p.key] || [],
      reactCount,
      summary: EMOJIS.filter((e) => (s.reacts?.[e] || 0) > 0).map((e) => `${e} ${s.reacts[e]}`),
      followersText: `${nf} ${nf === 1 ? t.follower : t.followers}`,
      following: !!myFollow[p.id],
      liked: !!myLike[p.key],
      myEmoji: myReact[p.key] || "",
    };
  };

  const filtered = allPosts.filter((p) => {
    if (view === "farmer") return p.type === "farmer";
    if (view === "manufacturer") return p.type === "manufacturer";
    if (view === "following") return !!myFollow[p.id];
    if (view === "mine") return p.id === user?.nvId;
    return true;
  });
  const shown = filtered.map(decorate);

  const tabs = [
    { value: "all", label: t.navAll, count: allPosts.length },
    { value: "farmer", label: t.navFarmers, count: allPosts.filter((p) => p.type === "farmer").length },
    { value: "manufacturer", label: t.navManu, count: allPosts.filter((p) => p.type === "manufacturer").length },
    { value: "following", label: t.navFollowing, count: Object.values(myFollow).filter(Boolean).length },
    ...(canPost ? [{ value: "mine", label: t.navMine, count: allPosts.filter((p) => p.id === user?.nvId).length }] : []),
  ];
  const headings = { all: t.hAll, farmer: t.hFarmers, manufacturer: t.hManu, following: t.hFollowing, mine: t.hMine };
  const emptyText = { following: t.emptyFollowing, mine: t.emptyMine }[view] || t.emptyAll;

  const openUpload = () => { if (user.status === "pending") { setToast(tApp("accPendingNote")); return; } setToast(""); setUploading(true); };

  // Owner tools: edit the title / description, or delete the post (files included).
  const { t: tApp } = useI18n();
  const [editing, setEditing] = useState(null); // { key, title, desc }
  const [confirmDel, setConfirmDel] = useState(null);
  // "Post" from the home feed or the bottom tab bar opens the upload form straight away.
  useEffect(() => {
    if (location.state?.upload && canPost) openUpload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);
  const patchPost = (key, patch) => {
    const fix = (list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p));
    setMyPosts(fix); setFeed(fix);
  };
  const saveEdit = async (e) => {
    e.preventDefault();
    const title = editing.title.trim();
    if (!title) return setToast(t.errTitle);
    try {
      if (isLive) await trendingAPI.update(editing.key, { title, desc: editing.desc.trim() });
      else await updateLocalPost(editing.key, { title, desc: editing.desc.trim() });
      patchPost(editing.key, { title, desc: editing.desc.trim() });
      setEditing(null); setToast(tApp("postUpdated"));
    } catch (err) { setToast(err.message); }
  };
  const doDelete = async () => {
    const key = confirmDel.key;
    try {
      if (isLive) await trendingAPI.remove(key);
      else await deleteLocalPost(key);
      setMyPosts((l) => l.filter((p) => p.key !== key)); setFeed((l) => l.filter((p) => p.key !== key));
      setToast(tApp("postDeleted"));
    } catch (err) { setToast(err.message); }
    setConfirmDel(null);
  };
  const ownerLabels = { manage: tApp("editPost"), edit: tApp("editPost"), del: tApp("deletePost") };
  const onPost = async (draft) => {
    let post = { ...draft, key: `u${Date.now()}`, mine: true, status: "pending" };
    if (isLive) {
      // Files → Supabase Storage, post → Postgres (posts + post_media), so it is there after a refresh.
      try {
        const r = await trendingAPI.create({ kind: draft.media[0]?.kind, title: draft.title, desc: draft.desc, files: draft.files, captchaId: draft.captchaId, captcha: draft.captcha });
        post = { ...r.post, mine: true };
      } catch (e) {
        if (e?.code === "captcha") return { captcha: true };
        if (e?.code === "post_permission") { setUser({ ...user, postPermission: e.postPermission || "none" }); setUploading(false); }
        setToast(e.message);
        return { error: true };
      }
    } else {
      const { mine: _m, ...toStore } = post;
      await saveLocalPost(toStore, draft.files);
    }
    delete post.files;
    setMyPosts((list) => [post, ...list]);
    setUploading(false);
    setView("all");
    setToast(`${t.posted} ${post.title}`);
  };

  const trendingSlides = [
    {
      image: "hd/gallery-farmer-hd.jpg",
      tag: base === "ta" ? "டிரெண்டிங் வீடியோ" : "Trending Video",
      title: base === "ta" ? "இயற்கை விவசாய சாதனைப் பதிவுகள்" : "Farmer Success Stories & Innovations",
      sub: base === "ta" ? "விவசாயிகளின் அனுபவப் பகிர்வு, கள வீடியோக்கள் & புதுமை முறைகள்." : "Real farm reels, harvesting techniques and modern implements in action."
    },
    {
      image: "hd/farming-harvester-hd.jpg",
      tag: base === "ta" ? "உழவர் களம்" : "Community Reels",
      title: base === "ta" ? "பாரம்பரிய நெல் சாகுபடி அனுபவங்கள்" : "Heritage Rice & Seed Preservation",
      sub: base === "ta" ? "கருப்பு கவுனி & மாப்பிள்ளை சம்பா அறுவடை நேரடி காட்சிகள்." : "Watch daily farm stories shared directly by verified farmers."
    },
    {
      image: "hd/gallery-terrace-hd.jpg",
      tag: base === "ta" ? "மாடித்தோட்டம்" : "Terrace Garden",
      title: base === "ta" ? "மாடித்தோட்டம் & வீட்டு விவசாய வழிகாட்டி" : "Terrace Gardening & Home Farm Guides",
      sub: base === "ta" ? "இயற்கை காய்கறி மற்றும் பழங்கள் வளர்ப்பு வீடியோக்கள்." : "Community reviews and tips on modern home farming."
    },
    {
      image: "hd/gallery-dairy-hd.jpg",
      tag: base === "ta" ? "பண்ணை வாழ்க்கை" : "Farm Life",
      title: base === "ta" ? "கால்நடை பராமரிப்பு & பால் பண்ணை" : "Dairy Farming & Cattle Care",
      sub: base === "ta" ? "நாட்டு மாடுகள், ஆடு வளர்ப்பு & பால்வள மேம்பாட்டு வீடியோக்கள்." : "Learn practical farming insights from fellow community members."
    }
  ];

  return (
    <div className="page">
      <PageHead image="gallery-farmer.jpg" icon={IFlame} title={t.pageName} lead={t.tagline}>
        {canPost && <button type="button" className="btn btn-yellow" onClick={openUpload}><Plus /> {t.addNew}</button>}
      </PageHead>
      <div className="container trending stack page-body">
        {/* Slideshow at top of Trending page */}
        <WidgetSlideshow slides={trendingSlides} ariaLabel="Trending Slideshow" />

      <div className="tabs" role="tablist" aria-label={t.menu}>
        {tabs.map((n) => (
          <button key={n.value} type="button" role="tab" aria-selected={view === n.value} className="chip-btn" onClick={() => setView(n.value)}>
            {n.label} <span className="chip-btn__count">{n.count}</span>
          </button>
        ))}
      </div>

      <div className="feed-head">
        <h2>{headings[view]}</h2>
        <span className="feed-meta">
          <span className="live"><span className="live__dot" />{t.live}</span>
          {shown.length} {shown.length === 1 ? t.post1 : t.postN}
        </span>
      </div>
      {isPoster && permission !== "allowed" && (
        <div className="perm-card" role="status">
          <div>
            <strong>{permission === "requested" ? t.permRequestedTitle : t.permNoneTitle}</strong>
            <p>{permission === "requested" ? t.permRequestedText : t.permNoneText}</p>
          </div>
          {permission !== "requested" && (
            <button type="button" className="btn btn-yellow" onClick={askPermission} disabled={asking}>{t.permAsk}</button>
          )}
        </div>
      )}
      <p className="hint">{t.tapHint}{canPost ? ` ${t.uploadRules}` : ""}</p>
      {toast && <div className="toast" role="status">{toast}</div>}

      {loading ? (
        <div className="bms-loading-state" style={{ textAlign: "center", padding: "48px 16px" }}>
          <p className="bms-muted bms-loading">{t.loading || "Loading Trending feed..."}</p>
        </div>
      ) : error ? (
        <div className="bms-missing" style={{ textAlign: "center", padding: "40px 16px" }}>
          <p style={{ color: "#c62828", marginBottom: "16px", fontWeight: "600" }}>{error}</p>
          <button type="button" className="btn btn-green" onClick={loadFeed}>
            {t.retry || "Retry"}
          </button>
        </div>
      ) : shown.length === 0 ? (
        <div className="empty">{emptyText}</div>
      ) : (
        <div className="grid">
          {shown.map((p) => (
            <PostCard
              key={p.key}
              t={t}
              p={p}
              onOpen={() => { setReactOpen(null); setReels(p.key); }}
              onFollow={() => actions.follow(p)}
              onLike={() => actions.like(p)}
              reactOpen={reactOpen === p.key}
              onToggleReact={() => setReactOpen((k) => (k === p.key ? null : p.key))}
              onReact={(e) => actions.react(p, e)}
              onComment={(text) => actions.comment(p, text)}
              onShare={() => actions.share(p)}
              owner={p.id === user?.nvId ? ownerLabels : null}
              onEdit={() => setEditing({ key: p.key, title: p.title, desc: p.desc || "" })}
              onDelete={() => setConfirmDel(p)}
            />
          ))}
        </div>
      )}

      {canPost && !reels && !uploading && (
        <button type="button" className="fab hide-desktop" onClick={openUpload}><Plus size={20} /> {t.addNew}</button>
      )}
      {reels && <ReelsViewer t={t} posts={shown} startKey={reels} onClose={() => setReels(null)} onSeen={markSeen} actions={actions} />}
      {uploading && <UploadDialog t={t} account={user} onClose={() => setUploading(false)} onPost={onPost} />}
      {editing && (
        <div className="modal">
          <form className="modal__box" role="dialog" aria-modal="true" aria-labelledby="edit-post-title" onSubmit={saveEdit}>
            <h2 id="edit-post-title">{tApp("editPost")}</h2>
            <label className="fld"><span>{t.vtitle || "Title"}</span><input id="edit-post-t" value={editing.title} maxLength={120} onChange={(e) => setEditing((x) => ({ ...x, title: e.target.value }))} /></label>
            <label className="fld"><span>{t.desc || "Description"}</span><textarea id="edit-post-d" rows={4} value={editing.desc} maxLength={1000} onChange={(e) => setEditing((x) => ({ ...x, desc: e.target.value }))} /></label>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>{t.cancel}</button>
              <button type="submit" className="btn btn-green">{tApp("save")}</button>
            </div>
          </form>
        </div>
      )}
      {confirmDel && (
        <div className="modal">
          <div className="modal__box" role="alertdialog" aria-modal="true" aria-labelledby="del-post-title">
            <h2 id="del-post-title">{tApp("deletePost")}</h2>
            <p className="modal__lead">“{confirmDel.title}” — {tApp("confirmDeletePost")}</p>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setConfirmDel(null)}>{t.cancel}</button>
              <button type="button" className="btn btn-danger" onClick={doDelete}>{tApp("deletePost")}</button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
