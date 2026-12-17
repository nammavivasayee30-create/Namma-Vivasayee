import { useEffect, useRef, useState } from "react";
import { LOGO_SRC } from "./posts.js";
import { Chevron, Close, CommentIcon, Eye, Heart, Pause, Person, Play, ShareIcon } from "./Icons.jsx";
import EmojiPicker from "./EmojiPicker.jsx";

// Full-screen reels: scroll up/down between posts; swipe sideways between the items of one post.
// Videos start muted when they scroll into view and pause when they leave.
export default function ReelsViewer({ t, posts, startKey, onClose, onSeen, actions }) {
  const scroller = useRef(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const root = scroller.current;
    if (!root) return undefined;
    const start = root.querySelector(`[data-key="${startKey}"]`);
    const startTop = start ? start.offsetTop : 0;
    root.scrollTop = startTop;
    const onScroll = () => { if (Math.abs(root.scrollTop - startTop) > 40) setScrolled(true); };
    root.addEventListener("scroll", onScroll, { passive: true });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          const el = en.target;
          const visible = en.isIntersecting && en.intersectionRatio >= 0.6;
          if (el.tagName === "SECTION") {
            if (visible) onSeen(el.dataset.key);
          } else if (visible) {
            el.muted = true;
            el.play().catch(() => {});
          } else if (!el.paused) {
            el.pause();
          }
        });
      },
      { root, threshold: [0, 0.6, 1] }
    );
    root.querySelectorAll(".reel, .reel video").forEach((el) => io.observe(el));

    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      io.disconnect();
      root.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
    // Set up once when the viewer opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const page = (dir) => {
    const root = scroller.current;
    if (root) root.scrollBy({ top: dir * root.clientHeight, behavior: "smooth" });
    if (dir > 0) setScrolled(true);
  };

  return (
    <div className="reels" role="dialog" aria-modal="true" aria-label={t.pageName}>
      <div className="reels__scroller" ref={scroller}>
        {posts.map((p) => <Reel key={p.key} t={t} p={p} actions={actions} />)}
      </div>

      <div className="reels__top">
        <button type="button" className="round-btn" onClick={onClose} aria-label={t.close}><Close size={20} /></button>
        <span className="reels__title">
          <img src={LOGO_SRC} alt="" />
          <span className="notranslate" translate="no">{t.pageName}</span>
        </span>
        <span className="reels__nav">
          <button type="button" className="round-btn" onClick={() => page(-1)} aria-label={t.prev}><Chevron dir="up" /></button>
          <button type="button" className="round-btn round-btn--yellow" onClick={() => page(1)} aria-label={t.next}><Chevron dir="down" /></button>
        </span>
      </div>
      {!scrolled && posts.length > 1 && <div className="scroll-hint">{t.scrollHint} ↓</div>}
    </div>
  );
}

function Reel({ t, p, actions }) {
  const strip = useRef(null);
  const [slide, setSlide] = useState(0);
  const [reactOpen, setReactOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [sending, setSending] = useState(false);

  const submitComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || sending || !actions.comment) return;
    setSending(true);
    try {
      await actions.comment(p, commentText);
      setCommentText("");
    } finally {
      setSending(false);
    }
  };

  const onStrip = () => {
    const el = strip.current;
    if (el && el.clientWidth) setSlide(Math.round(el.scrollLeft / el.clientWidth));
  };
  const move = (dir) => {
    const el = strip.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  };

  return (
    <section className="reel" data-key={p.key}>
      <div className="reel__strip" ref={strip} onScroll={onStrip}>
        {p.media.map((m, i) => (
          <div className="reel__slide" key={i}>
            {m.kind === "video"
              ? <ReelVideo t={t} src={m.src} poster={m.poster || (m.src && typeof m.src === "string" && m.src.endsWith(".mp4") ? m.src.replace(".mp4", "-poster.jpg") : undefined)} title={p.title} />
              : <img src={m.src} alt={`${t.photoAlt} ${i + 1}: ${p.title}`} />}
          </div>
        ))}
      </div>

      <div className="reel__badges">
        <span className="role-badge">
          <span className="role-badge__icon"><Person /></span>
          {p.typeLabel}
        </span>
        {p.media.length > 1 && <span className="reel__count">{slide + 1} / {p.media.length} · {t.swipe}</span>}
      </div>

      {p.media.length > 1 && (
        <>
          <button type="button" className="reel__side-arrow reel__side-arrow--left" onClick={() => move(-1)} aria-label={t.prevItem}><Chevron dir="left" size={18} /></button>
          <button type="button" className="reel__side-arrow reel__side-arrow--right" onClick={() => move(1)} aria-label={t.nextItem}><Chevron dir="right" size={18} /></button>
        </>
      )}

      <div className="reel__rail">
        <div className="rail-item">
          <button type="button" className={`rail-btn${p.liked ? " rail-btn--liked" : ""}`} aria-pressed={p.liked}
            aria-label={p.liked ? t.liked : t.like} onClick={() => actions.like(p)}>
            <Heart filled={p.liked} size={26} />
          </button>
          {p.likes}
        </div>
        <div className="rail-item">
          <button type="button" className="rail-btn" aria-expanded={reactOpen} aria-label={t.react} onClick={() => setReactOpen((o) => !o)}>
            {p.myEmoji || "😊"}
          </button>
          {p.reactCount}
        </div>
        <div className="rail-item">
          <button type="button" className="rail-btn" aria-expanded={commentsOpen} aria-label={t.comment || "Comment"} onClick={() => setCommentsOpen((o) => !o)}>
            <CommentIcon size={24} />
          </button>
          {p.commentsCount || 0}
        </div>
        <div className="rail-item">
          <button type="button" className="rail-btn" aria-label={t.share || "Share"} onClick={() => actions.share && actions.share(p)}>
            <ShareIcon size={24} />
          </button>
          {p.shares || 0}
        </div>
        <div className="rail-item">
          <span className="rail-btn" aria-hidden="true"><Eye size={24} /></span>
          {p.views}
        </div>
      </div>
      {reactOpen && (
        <EmojiPicker t={t} selected={p.myEmoji} className="reel__emoji-pop"
          onPick={(e) => { actions.react(p, e); setReactOpen(false); }} />
      )}
      {commentsOpen && (
        <div className="reel__comments-pop">
          <div className="reel__comments-head">
            <span>{t.comment || "Comments"} ({p.commentsCount || 0})</span>
            <button type="button" className="reel__comments-close" onClick={() => setCommentsOpen(false)}>✕</button>
          </div>
          <div className="comments-list">
            {(p.commentsList || []).length === 0 ? (
              <p className="comments-empty">{t.noComments || "No comments yet."}</p>
            ) : (
              p.commentsList.map((cm) => (
                <div key={cm.id} className="comment-item">
                  <strong>{cm.name || cm.nvId}</strong>
                  <span>{cm.body}</span>
                </div>
              ))
            )}
          </div>
          <form className="comment-form" style={{ marginTop: 8 }} onSubmit={submitComment}>
            <input
              type="text"
              value={commentText}
              maxLength={500}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={t.commentPlaceholder || "Write a comment..."}
            />
            <button type="submit" disabled={!commentText.trim() || sending}>
              {sending ? "..." : (t.send || "Post")}
            </button>
          </form>
        </div>
      )}

      <div className="reel__info">
        <div className="reel__meta">
          {p.name && <strong>{p.name}</strong>}
          <span className="notranslate" translate="no">{p.id}</span>
          <span>· {p.followersText}</span>
          <span>· {p.kindLabel}</span>
        </div>
        <h2 className="reel__title">{p.title}</h2>
        {p.desc && <p className="reel__desc">{p.desc}</p>}
        <div className="reel__row">
          <button type="button" className="reel__follow" aria-pressed={p.following} onClick={() => actions.follow(p)}>
            {p.following ? t.followingBtn : `+ ${t.follow}`}
          </button>
          {p.summary.length > 0 && (
            <span className="summary reel__summary">{p.summary.map((s) => <span key={s}>{s}</span>)}</span>
          )}
        </div>
      </div>
    </section>
  );
}

function ReelVideo({ t, src, poster, title }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) { v.muted = true; v.play().catch(() => {}); } else v.pause();
  };
  const onPlay = () => {
    document.querySelectorAll("video").forEach((v) => { if (v !== ref.current && !v.paused) v.pause(); });
    setPlaying(true);
  };
  return (
    <>
      <video ref={ref} src={src} poster={poster} preload="metadata" playsInline loop muted onClick={toggle} onPlay={onPlay} onPause={() => setPlaying(false)} />
      {playing ? (
        <button type="button" className="reel__pause" onClick={toggle} aria-label={`${t.pause}: ${title}`}><Pause /></button>
      ) : (
        <button type="button" className="reel__play" onClick={toggle} aria-label={`${t.play}: ${title}`}><Play size={30} /></button>
      )}
    </>
  );
}
