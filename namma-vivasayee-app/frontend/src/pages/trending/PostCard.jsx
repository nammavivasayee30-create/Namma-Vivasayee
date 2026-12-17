import { Check, CommentIcon, Eye, Heart, Play, Plus, ShareIcon } from "./Icons.jsx";
import { useState } from "react";
import EmojiPicker from "./EmojiPicker.jsx";

// One post in the feed grid. Tapping the media opens the reels viewer at this post.
export default function PostCard({ t, p, onOpen, onFollow, onLike, onToggleReact, reactOpen, onReact, onComment, onShare, owner, onEdit, onDelete }) {
  const first = p.media?.[0] || { kind: "photo", src: "" };
  const poster = first.poster || (first.src && typeof first.src === "string" && first.src.endsWith(".mp4") ? first.src.replace(".mp4", "-poster.jpg") : undefined);
  const [menu, setMenu] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [sending, setSending] = useState(false);

  const submitComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || sending || !onComment) return;
    setSending(true);
    try {
      await onComment(commentText);
      setCommentText("");
    } finally {
      setSending(false);
    }
  };
  return (
    <article className="card">
      <button type="button" className="card__media" onClick={onOpen} aria-label={`${t.openReels}: ${p.title}`}>
        {first.kind === "video" ? (
          <>
            <video src={first.src} poster={poster} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true" />
            <span className="play-dot"><Play /></span>
          </>
        ) : (
          <img src={first.src} alt="" />
        )}
        <span className="card__tl">
          {p.tag && <span className="chip chip--white">{p.tag}</span>}
          <span className="chip chip--green">{p.typeLabel}</span>
          {p.status && p.status !== "accepted" && (
            <span className={`chip ${p.status === "rejected" ? "chip--danger" : "chip--warn"}`}>{p.status === "rejected" ? t.reviewRejected : t.reviewPending}</span>
          )}
        </span>
        <span className="card__tr">
          <span className="chip chip--dark"><Eye /> {p.views}</span>
        </span>
        <span className="card__bottom">
          <span className="chip chip--dark">{p.kindLabel}</span>
          {p.media.length > 1 && <span className="chip chip--dark">1 / {p.media.length}</span>}
        </span>
      </button>

      <div className="card__body">
        <div className="card__row">
          <div style={{ minWidth: 0 }}>
            <h2 className="card__title">{p.title}</h2>
            {p.name && <div className="card__name">{p.name}</div>}
            <div className="card__sub notranslate" translate="no">{p.id}</div>
            <div className="card__sub card__sub--small">{p.followersText}</div>
          </div>
          {owner ? (
            <div className="owner">
              <button type="button" className="owner__btn" aria-expanded={menu} aria-haspopup="menu" aria-label={owner.manage} onClick={() => setMenu((v) => !v)}>⋯</button>
              {menu && (
                <div className="owner__menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => { setMenu(false); onEdit(); }}>{owner.edit}</button>
                  <button type="button" role="menuitem" className="owner__danger" onClick={() => { setMenu(false); onDelete(); }}>{owner.del}</button>
                </div>
              )}
            </div>
          ) : (
            <button type="button" className="follow" aria-pressed={p.following} onClick={onFollow}>
              {p.following ? <><Check /> {t.followingBtn}</> : <><Plus size={16} /> {t.follow}</>}
            </button>
          )}
        </div>

        {p.summary.length > 0 && (
          <div className="summary">
            {p.summary.map((s) => <span key={s}>{s}</span>)}
          </div>
        )}

        <div className="actions">
          <button type="button" className={`act${p.liked ? " act--liked" : ""}`} aria-pressed={p.liked} onClick={onLike}>
            <Heart filled={p.liked} /> {p.liked ? t.liked : t.like} · {p.likes}
          </button>
          <button type="button" className="act act--react" aria-expanded={reactOpen} onClick={onToggleReact}>
            <span className="act__emoji">{p.myEmoji || "😊"}</span>{t.react}
          </button>
          <button type="button" className="act" aria-expanded={commentsOpen} onClick={() => setCommentsOpen((v) => !v)}>
            <CommentIcon size={16} /> {t.comment || "Comment"} · {p.commentsCount || 0}
          </button>
          <button type="button" className="act" onClick={onShare}>
            <ShareIcon size={16} /> {t.share || "Share"} · {p.shares || 0}
          </button>
        </div>

        {reactOpen && <EmojiPicker t={t} selected={p.myEmoji} onPick={onReact} />}

        {commentsOpen && (
          <div className="comments-box">
            <div className="comments-list">
              {(p.commentsList || []).length === 0 ? (
                <p className="comments-empty">{t.noComments || "No comments yet. Be the first to comment!"}</p>
              ) : (
                p.commentsList.map((cm) => (
                  <div key={cm.id} className="comment-item">
                    <strong>{cm.name || cm.nvId}</strong>
                    <span>{cm.body}</span>
                  </div>
                ))
              )}
            </div>
            <form className="comment-form" onSubmit={submitComment}>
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
      </div>
    </article>
  );
}
