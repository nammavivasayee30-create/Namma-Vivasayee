import { useCallback, useEffect, useMemo, useState } from "react";
import { adminAPI } from "../api/admin.js";
import { ICheck, IClose, IFlame, ICamera } from "../components/Icons.jsx";
import { trendingRuleProblem } from "../pages/trending/uploadRules.js";

// The app's Trending Vivasayee upload rule (pages/trending/uploadRules.js, backend h_posts.go).
const MAX_VIDEOS = 2, MAX_PHOTOS = 5, MAX_SECS = 40;
const RULE = `at most ${MAX_VIDEOS} videos (up to ${MAX_SECS} seconds each) and at most ${MAX_PHOTOS} photos`;

const STATUS_TABS = [
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
];


// Upload permission: members ask once; an admin allows them before they can upload. Posts are still reviewed.
function UploadPermissions({ onCount }) {
  const [view, setView] = useState("requested");
  const [list, setList] = useState([]);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const load = useCallback(() => {
    adminAPI.postPermissions(view)
      .then((r) => { setList(r.members || []); onCount?.(r.waiting || 0); setError(""); })
      .catch((e) => setError(e.message));
  }, [view, onCount]);
  useEffect(() => { load(); }, [load]);

  const decide = async (m, allow) => {
    setBusyId(m.nvId); setError("");
    try {
      await adminAPI.setPostPermission(m.nvId, allow);
      setNote(allow ? `${m.name} can now upload. Their posts still come here for review.` : `Uploads removed for ${m.name}.`);
      setTimeout(() => setNote(""), 4000);
      load();
    } catch (e) { setError(e.message); } finally { setBusyId(""); }
  };
  const when = (d) => (d ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—");

  return (
    <div className="adm-stack">
      <p className="appr-header__sub" style={{ margin: 0 }}>
        Farmers and manufacturers can upload only after you allow them. Allowing does not publish anything: every post still waits in Pending until you approve it.
      </p>
      <div className="perm-switch" role="tablist" aria-label="Upload permission list">
        {[["requested", "Waiting"], ["allowed", "Allowed"]].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={view === k} className="perm-switch__btn" onClick={() => setView(k)}>{label}</button>
        ))}
      </div>
      {note && <div className="toast" role="status">{note}</div>}
      {error && <p className="error" role="alert">{error}</p>}
      {list.length === 0 ? (
        <div className="appr-empty"><p>{view === "requested" ? "Nobody is waiting for permission." : "No members are allowed yet."}</p></div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Member</th><th>ID</th><th>Contact</th><th>District</th><th>{view === "requested" ? "Asked on" : "Allowed on"}</th><th>Approved posts</th><th aria-label="Actions" /></tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.nvId}>
                  <td><strong>{m.name}</strong><br /><span className="muted" style={{ textTransform: "capitalize" }}>{m.role}</span></td>
                  <td className="notranslate" translate="no">{m.nvId}</td>
                  <td>{m.phone}<br /><span className="muted">{m.email}</span></td>
                  <td>{m.district || "—"}</td>
                  <td>{when(m.postPermissionAt)}</td>
                  <td>{m.acceptedPosts}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {view === "requested" ? (
                      <button type="button" className="btn btn-green btn-sm" disabled={busyId === m.nvId} onClick={() => decide(m, true)}><ICheck size={15} /> Allow uploads</button>
                    ) : (
                      <button type="button" className="btn btn-outline btn-sm" disabled={busyId === m.nvId} onClick={() => decide(m, false)}><IClose size={15} /> Remove</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SubmissionCard({ item, onAction, onEdit, onDelete, onToggleCommentHide, busy }) {
  const [preview, setPreview] = useState(false);
  const [activeMedia, setActiveMedia] = useState(0);
  const [showSocial, setShowSocial] = useState(false);

  const videos = item.videos || (item.video_url ? [{ url: item.video_url, duration: item.duration || 45 }] : []);
  const photos = item.photos || (item.thumbnail ? [{ url: item.thumbnail }] : []);

  const videoCount = videos.length;
  const photoCount = photos.length;

  // Acceptance rule (same as the server): at most 2 videos of up to 40 seconds each and at most 5 photos, at least
  // one item. A video whose length the server could not read (no ffprobe) shows "not measured".
  const measured = videos.filter((v) => v.duration !== null && v.duration !== undefined);
  const hasMinDuration = measured.every((v) => Number(v.duration) <= MAX_SECS);
  const hasExactCounts = videoCount + photoCount >= 1 && videoCount <= MAX_VIDEOS && photoCount <= MAX_PHOTOS;
  const ruleProblem = trendingRuleProblem(videos, photos);
  const meetsAllRequirements = !ruleProblem;
  const durText = videos.length ? videos.map((v) => (v.duration === null || v.duration === undefined ? "not measured" : `${Math.round(v.duration)}s`)).join(", ") : "None";

  const allMedia = [
    ...videos.map((v, i) => ({ type: "video", url: v.url, duration: v.duration, label: `Video #${i + 1}` })),
    ...photos.map((p, i) => ({ type: "photo", url: p.url, label: `Photo #${i + 1}` })),
  ];

  return (
    <div className={`appr-card ${!meetsAllRequirements && item.status === "pending" ? "appr-card--warn-border" : ""}`}>
      {/* Clickable Media Display - Tapping directly opens the media viewer */}
      <div
        className="appr-card__media appr-card__media--clickable"
        onClick={() => { setActiveMedia(0); setPreview(true); }}
        title="Tap / click to view and play media"
        role="button"
        tabIndex={0}
      >
        {allMedia[0]?.type === "video" ? (
          <div className="appr-card__placeholder">
            <IFlame size={40} />
            <span style={{ fontSize: "13px", marginTop: "6px", fontWeight: "600" }}>▶ Tap to Play Video #1</span>
          </div>
        ) : allMedia[0]?.url ? (
          <img src={allMedia[0].url} alt="" />
        ) : (
          <div className="appr-card__placeholder">
            <IFlame size={40} />
          </div>
        )}

        <div className="appr-card__tap-hint">
          <span>Tap to View</span>
        </div>
        <span className={`appr-badge appr-badge--${item.status}`}>{item.status}</span>
      </div>

      {/* Direct Media Gallery Strip - Click any of the 2 videos or 5 photos to view immediately */}
      {allMedia.length > 0 && (
        <div className="appr-thumb-strip">
          {allMedia.map((m, idx) => (
            <div
              key={idx}
              className={`appr-thumb-pill ${m.type === "video" ? "appr-thumb-pill--video" : "appr-thumb-pill--photo"}`}
              onClick={() => { setActiveMedia(idx); setPreview(true); }}
              title={`Click to view ${m.label}`}
              role="button"
              tabIndex={0}
            >
              {m.type === "video" ? <IFlame size={12} /> : <ICamera size={12} />}
              <span>{m.type === "video" ? `Vid ${idx + 1}` : `Photo ${idx - videos.length + 1}`}</span>
            </div>
          ))}
        </div>
      )}

      <div className="appr-card__body">
        <h3 className="appr-card__title">{item.title || "Untitled Submission"}</h3>

        <div className="appr-card__meta">
          <span><strong>Uploader:</strong> {item.user_name || item.nv_id}</span>
          <span className="mono"><strong>NV ID:</strong> {item.nv_id}</span>
        </div>
        <div className="appr-card__meta">
          <span><strong>Email:</strong> {item.user_email || "N/A"}</span>
          <span><strong>Role:</strong> {item.role || "farmer"}</span>
        </div>

        {/* Validation Checklist */}
        <div className="appr-check-box">
          <div className="appr-check-row">
            <span className={videoCount <= MAX_VIDEOS ? "text-success" : "text-danger"}>
              {videoCount <= MAX_VIDEOS ? "✓" : "✗"} <strong>Videos:</strong> {videoCount} / {MAX_VIDEOS} max
            </span>
            <span className={photoCount <= MAX_PHOTOS ? "text-success" : "text-danger"}>
              {photoCount <= MAX_PHOTOS ? "✓" : "✗"} <strong>Photos:</strong> {photoCount} / {MAX_PHOTOS} max
            </span>
          </div>

          <div className="appr-check-row" style={{ marginTop: "4px" }}>
            <span className={hasMinDuration ? "text-success" : "text-danger"}>
              {hasMinDuration ? "✓" : "✗"} <strong>Duration:</strong> {durText} (max {MAX_SECS}s each)
            </span>
          </div>

          {!meetsAllRequirements && (
            <div className="appr-check-badge appr-check-badge--fail">
              {ruleProblem}
            </div>
          )}
          {meetsAllRequirements && (
            <div className="appr-check-badge appr-check-badge--pass">
              ✓ All validation rules passed ({RULE})
            </div>
          )}
        </div>

        {item.description && <p className="appr-card__desc">{item.description}</p>}

        <div className="appr-card__meta" style={{ marginTop: "auto", fontSize: "12px", color: "var(--muted)" }}>
          <span>Uploaded: {item.created_at ? new Date(item.created_at).toLocaleDateString("en-IN") : "—"}</span>
        </div>

        {/* Engagement: Likes, Comments (with Hide/Unhide), Shares */}
        <div style={{ marginTop: "8px", padding: "8px 10px", background: "#f7faf8", border: "1px solid #dfece4", borderRadius: "8px", fontSize: "12.5px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
            <span>
              <strong>{item.likes_count || 0}</strong> Likes · <strong>{(item.comments_list || []).length}</strong> Comments · <strong>{item.shares_count || 0}</strong> Shares
            </span>
            <button type="button" className="btn btn-outline btn-sm" style={{ padding: "2px 8px", fontSize: "11.5px" }} onClick={() => setShowSocial((v) => !v)}>
              {showSocial ? "Hide Engagement" : "View Details"}
            </button>
          </div>
          {showSocial && (
            <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "8px", borderTop: "1px solid #e4efe8", paddingTop: "8px" }}>
              <div>
                <strong>Liked by:</strong>{" "}
                {(item.likes_list || []).length === 0 ? <span className="adm-muted">None</span> : item.likes_list.map((u) => `${u.name || u.nv_id} (${u.nv_id})`).join(", ")}
              </div>
              <div>
                <strong>Shared by:</strong>{" "}
                {(item.shares_list || []).length === 0 ? <span className="adm-muted">None</span> : item.shares_list.map((u) => `${u.name || u.nv_id} (${u.nv_id})`).join(", ")}
              </div>
              <div>
                <strong>Comments:</strong>
                {(item.comments_list || []).length === 0 ? (
                  <span className="adm-muted" style={{ marginLeft: "6px" }}>None</span>
                ) : (
                  <div style={{ marginTop: "4px", display: "flex", flexDirection: "column", gap: "4px", maxHeight: "180px", overflowY: "auto" }}>
                    {item.comments_list.map((cm) => (
                      <div key={cm.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", background: cm.hidden ? "#fff3f3" : "#fff", padding: "5px 8px", borderRadius: "6px", border: "1px solid #e2ece6" }}>
                        <div style={{ minWidth: 0 }}>
                          <strong>{cm.name || cm.nv_id}</strong> <span className="mono" style={{ fontSize: "11px", color: "#5f7066" }}>({cm.nv_id})</span>
                          {cm.hidden && <span style={{ marginLeft: "6px", color: "#c62828", fontWeight: 700, fontSize: "11px" }}>[Hidden]</span>}
                          <div style={{ color: "#1d2d23", wordBreak: "break-word" }}>{cm.body}</div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={busy}
                          style={{ padding: "2px 8px", fontSize: "11px", flexShrink: 0 }}
                          onClick={() => onToggleCommentHide && onToggleCommentHide(cm.id, !cm.hidden)}
                        >
                          {cm.hidden ? "Unhide" : "Hide"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Any post, in any status: correct its words or remove it. */}
        <div className="appr-card__manage">
          <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => onEdit(item)}>Edit title / description</button>
          <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => onDelete(item)}>Delete post</button>
        </div>

        {item.status === "pending" && (
          <div className="appr-card__actions">
            <button
              type="button"
              className="btn btn-green btn-sm"
              disabled={busy || !meetsAllRequirements}
              title={!meetsAllRequirements ? ruleProblem : "Accept and publish"}
              onClick={() => onAction(item, "accepted")}
            >
              <ICheck size={15} /> Accept
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={busy}
              onClick={() => onAction(item, "rejected")}
            >
              <IClose size={15} /> Reject
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setPreview(true)}
            >
              Review
            </button>
          </div>
        )}

        {item.status !== "pending" && item.reviewed_at && (
          <div className="appr-card__reviewed">
            Reviewed on {new Date(item.reviewed_at).toLocaleDateString("en-IN")}
            {item.reviewed_by && <> by {item.reviewed_by}</>}
          </div>
        )}
      </div>

      {/* Media Inspection Modal */}
      {preview && (
        <div className="modal">
          <div className="modal__box modal__box--lg" role="dialog" aria-modal="true">
            <div className="modal__top">
              <h2>Review Submission — {item.title}</h2>
              <button type="button" className="icon-btn" onClick={() => setPreview(false)} aria-label="Close"><IClose /></button>
            </div>

            {/* Media Selector Tabs */}
            {allMedia.length > 0 ? (
              <div>
                <div className="appr-media-tabs">
                  {allMedia.map((m, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`btn btn-sm ${activeMedia === idx ? "btn-green" : "btn-outline"}`}
                      onClick={() => setActiveMedia(idx)}
                    >
                      {m.type === "video" ? <IFlame size={14} /> : <ICamera size={14} />} {m.label} {m.duration ? `(${Math.round(m.duration)}s)` : ""}
                    </button>
                  ))}
                </div>

                <div className="appr-preview" style={{ marginTop: "12px" }}>
                  {allMedia[activeMedia]?.type === "video" ? (
                    <video controls className="appr-preview__video" src={allMedia[activeMedia].url} autoPlay muted>
                      Your browser does not support video playback.
                    </video>
                  ) : (
                    <img src={allMedia[activeMedia]?.url} alt="" style={{ maxWidth: "100%", maxHeight: "360px", objectFit: "contain", borderRadius: "8px", margin: "0 auto", display: "block" }} />
                  )}
                </div>
              </div>
            ) : (
              <div className="appr-preview__none">No media attachments available.</div>
            )}

            <div className="appr-preview__info" style={{ marginTop: "14px" }}>
              <div className="appr-check-box">
                <p style={{ margin: "0 0 6px" }}><strong>Validation Assessment:</strong></p>
                <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", fontSize: "13px" }}>
                  <span className={hasExactCounts ? "text-success" : "text-danger"}>
                    {hasExactCounts ? "✓" : "✗"} Max {MAX_VIDEOS} videos and max {MAX_PHOTOS} photos (Actual: {videoCount} videos, {photoCount} photos)
                  </span>
                  <span className={hasMinDuration ? "text-success" : "text-danger"}>
                    {hasMinDuration ? "✓" : "✗"} Videos ≤{MAX_SECS} seconds (Actual: {durText})
                  </span>
                </div>
              </div>
              <p><strong>Uploader:</strong> {item.user_name} ({item.user_email}) · NV ID: <code>{item.nv_id}</code></p>
              {item.description && <p><strong>Description:</strong> {item.description}</p>}
            </div>

            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setPreview(false)}>Close</button>
              {item.status === "pending" && (
                <>
                  <button
                    type="button"
                    className="btn btn-green"
                    disabled={busy || !meetsAllRequirements}
                    onClick={() => { setPreview(false); onAction(item, "accepted"); }}
                  >
                    <ICheck size={15} /> Accept & Notify
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={busy}
                    onClick={() => { setPreview(false); onAction(item, "rejected"); }}
                  >
                    <IClose size={15} /> Reject & Notify
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminVideoApproval() {
  // ?tab=permissions opens the upload permission list (used by the admin notification link).
  const [tab, setTab] = useState(() => (new URLSearchParams(window.location.search).get("tab") === "permissions" ? "permissions" : "pending"));
  const [waiting, setWaiting] = useState(0);
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => { adminAPI.postPermissions("requested").then((r) => setWaiting(r.waiting || 0)).catch(() => {}); }, []);

  const load = useCallback(() => {
    if (tab === "permissions") return;
    adminAPI.getVideoSubmissions(tab)
      .then((r) => { setItems(r.items || []); setError(""); })
      .catch((e) => setError(e.message));
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() =>
    items.filter((v) => {
      const hay = `${v.title} ${v.user_name} ${v.nv_id} ${v.user_email}`.toLowerCase();
      return hay.includes(q.toLowerCase());
    }), [items, q]);

  const [editing, setEditing] = useState(null);   // { key, title, description }
  const [deleting, setDeleting] = useState(null); // post waiting for delete confirmation
  const [uploading, setUploading] = useState(false);
  const [upForm, setUpForm] = useState({ title: "", description: "", kind: "video", files: [] });

  const submitUpload = async (e) => {
    e.preventDefault();
    if (!upForm.files.length) { setError("Please choose at least one video or photo."); return; }
    setBusy(true); setError("");
    try {
      const fd = new FormData();
      fd.append("title", upForm.title.trim());
      fd.append("description", upForm.description.trim());
      fd.append("kind", upForm.kind);
      for (const f of upForm.files) fd.append("files", f);
      await adminAPI.createPost(fd);
      setUploading(false);
      setUpForm({ title: "", description: "", kind: "video", files: [] });
      setTab("accepted");
      setToast("Post uploaded and published to Trending Vivasayee.");
      load();
      setTimeout(() => setToast(""), 3500);
    } catch (err) {
      setError(err.message || "Could not upload post");
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await adminAPI.updatePost(editing.key, { title: editing.title, description: editing.description });
      setEditing(null); setToast("Post updated."); load(); setTimeout(() => setToast(""), 3000);
    } catch (err) { setError(err.message || "Could not save the post"); } finally { setBusy(false); }
  };
  const confirmDelete = async () => {
    const it = deleting; setDeleting(null); setBusy(true); setError("");
    try {
      await adminAPI.deletePost(it.key || it.id);
      setToast("Post deleted."); load(); setTimeout(() => setToast(""), 3000);
    } catch (err) { setError(err.message || "Could not delete the post"); } finally { setBusy(false); }
  };

  const handleAction = (item, status) => {
    setConfirmAction({ item, status });
  };

  const confirmAndAct = async () => {
    if (!confirmAction) return;
    const { item, status } = confirmAction;
    setConfirmAction(null);
    setBusy(true);
    setError("");

    try {
      const result = await adminAPI.reviewVideo(item.id || item.key, status);
      const action = status === "accepted" ? "accepted & published" : "rejected";
      if (result.emailSent) {
        setToast(`Submission ${action}. Real email notification sent to ${item.user_email}.`);
      } else {
        setToast(`Submission ${action}. Email not sent (no mail server set up) — the notice is in the server log for ${item.user_email}.`);
      }
      load();
      setTimeout(() => setToast(""), 4000);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-stack">
      <div className="appr-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h2 className="appr-header__title">Trending Vivasayee — Content Approval</h2>
          <p className="appr-header__sub">
            Validate submissions: only posts with <strong>{RULE}</strong> can be approved.
          </p>
        </div>
        <button type="button" className="btn btn-green btn-sm" onClick={() => { setError(""); setUploading(true); }}>
          + Upload Video / Photo
        </button>
      </div>

      <div className="adm-tabs" role="tablist">
        {STATUS_TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className="adm-tab" onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
        <button type="button" role="tab" aria-selected={tab === "permissions"} className="adm-tab" onClick={() => setTab("permissions")}>
          Upload permissions{waiting > 0 && <span className="perm-count" aria-label={`${waiting} waiting`}>{waiting}</span>}
        </button>
      </div>

      {tab === "permissions" ? <UploadPermissions onCount={setWaiting} /> : (<>

      <div className="adm-toolbar">
        <label className="fld adm-search">
          <span className="sr-only">Search submissions</span>
          <input id="adm-vid-q" type="search" placeholder="Search by title, uploader, NV ID, email" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <span className="adm-count">{shown.length} submission{shown.length === 1 ? "" : "s"}</span>
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
      {error && <p className="error" role="alert">{error}</p>}

      {shown.length === 0 ? (
        <div className="appr-empty">
          <IFlame size={40} />
          <p>No {tab} submissions found.</p>
        </div>
      ) : (
        <div className="appr-grid">
          {shown.map((item) => (
            <SubmissionCard key={item.id || item.key} item={item} onAction={handleAction} busy={busy}
              onEdit={(it) => setEditing({ key: it.key || it.id, title: it.title || "", description: it.description || "" })}
              onDelete={(it) => setDeleting(it)}
              onToggleCommentHide={async (commentId, hidden) => {
                setBusy(true); setError("");
                try {
                  await adminAPI.toggleCommentHide(commentId, hidden);
                  setToast(hidden ? "Comment hidden from public feed." : "Comment restored to public feed.");
                  load();
                  setTimeout(() => setToast(""), 3000);
                } catch (err) {
                  setError(err.message || "Could not update comment visibility");
                } finally {
                  setBusy(false);
                }
              }} />
          ))}
        </div>
      )}
      </>)}

      {/* Upload Video / Photo Modal (Admin Direct Publish) */}
      {uploading && (
        <div className="modal">
          <form className="modal__box" role="dialog" aria-modal="true" aria-labelledby="adm-up-post" onSubmit={submitUpload}>
            <div className="modal__top">
              <h2 id="adm-up-post">Upload Video / Photo to Trending</h2>
              <button type="button" className="icon-btn" onClick={() => setUploading(false)} aria-label="Close"><IClose /></button>
            </div>
            <label className="fld"><span>Title (up to 120 characters)</span>
              <input type="text" value={upForm.title} maxLength={120} required onChange={(e) => setUpForm((x) => ({ ...x, title: e.target.value }))} placeholder="Enter post title" />
            </label>
            <label className="fld"><span>Description</span>
              <textarea rows={3} maxLength={1000} value={upForm.description} onChange={(e) => setUpForm((x) => ({ ...x, description: e.target.value }))} placeholder="Optional description..." />
            </label>
            <label className="fld"><span>Media Type</span>
              <select value={upForm.kind} onChange={(e) => setUpForm((x) => ({ ...x, kind: e.target.value, files: [] }))}>
                <option value="video">Videos (up to 2 videos, max 40s each)</option>
                <option value="photo">Photos (up to 5 photos: JPG, PNG, WEBP)</option>
              </select>
            </label>
            <label className="fld"><span>Select {upForm.kind === "video" ? "Videos" : "Photos"}</span>
              <input
                type="file"
                multiple
                accept={upForm.kind === "video" ? "video/*" : "image/jpeg,image/png,image/webp"}
                onChange={(e) => setUpForm((x) => ({ ...x, files: Array.from(e.target.files || []).slice(0, upForm.kind === "video" ? MAX_VIDEOS : MAX_PHOTOS) }))}
                required
              />
            </label>
            {upForm.files.length > 0 && (
              <p className="adm-muted">{upForm.files.length} file{upForm.files.length === 1 ? "" : "s"} selected: {upForm.files.map((f) => f.name).join(", ")}</p>
            )}
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setUploading(false)}>Cancel</button>
              <button type="submit" className="btn btn-green" disabled={busy || !upForm.title.trim() || upForm.files.length === 0}>
                {busy ? "Uploading…" : "Upload & Publish"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Dialog */}
      {editing && (
        <div className="modal">
          <form className="modal__box" role="dialog" aria-modal="true" aria-labelledby="post-edit" onSubmit={saveEdit}>
            <div className="modal__top">
              <h2 id="post-edit">Edit post</h2>
              <button type="button" className="icon-btn" onClick={() => setEditing(null)} aria-label="Close"><IClose /></button>
            </div>
            <label className="fld"><span>Title (up to 120 characters)</span>
              <input id="post-edit-title" value={editing.title} maxLength={120} required onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </label>
            <label className="fld"><span>Description</span>
              <textarea id="post-edit-desc" rows={4} maxLength={1000} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </label>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-green" disabled={busy || !editing.title.trim()}>Save</button>
            </div>
          </form>
        </div>
      )}

      {deleting && (
        <div className="modal">
          <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="post-del">
            <h2 id="post-del">Delete this post?</h2>
            <p className="modal__lead"><strong>{deleting.title || "Untitled"}</strong> by {deleting.user_name || deleting.nv_id}. Its photos and videos are removed too. This cannot be undone.</p>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setDeleting(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={confirmDelete}>Delete post</button>
            </div>
          </div>
        </div>
      )}

      {confirmAction && (
        <div className="modal">
          <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="vid-confirm">
            <h2 id="vid-confirm">
              {confirmAction.status === "accepted" ? "Approve & Publish" : "Reject"} Content?
            </h2>
            <p className="modal__lead">
              <strong>{confirmAction.item.title || "Untitled"}</strong> by {confirmAction.item.user_name || confirmAction.item.nv_id}
            </p>
            <p className="modal__lead">
              {confirmAction.status === "accepted"
                ? "This validated content will be published to the Trending Vivasayee feed."
                : "This content will be rejected and excluded from the user feed."}
            </p>
            <p className="appr-email-note">
              An official notification email will be dispatched to <strong>{confirmAction.item.user_email}</strong>.
            </p>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setConfirmAction(null)}>Cancel</button>
              <button
                type="button"
                className={`btn ${confirmAction.status === "accepted" ? "btn-green" : "btn-danger"}`}
                onClick={confirmAndAct}
              >
                {confirmAction.status === "accepted" ? "Confirm & Notify User" : "Reject & Notify User"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
