import { useCallback, useEffect, useMemo, useState } from "react";
import { adminAPI } from "../api/admin.js";
import { PROMO_CATEGORIES, PROMO_ICONS } from "../data/content.js";
import { ICheck, IClose, ITag, IPlay, IFlame } from "../components/Icons.jsx";

const TABS = [
  { key: "requests", label: "External Promotion Requests" },
  { key: "active", label: "Published Promotions" },
  { key: "create", label: "+ Upload Admin Promotion" },
];

export default function AdminPromotions() {
  const [tab, setTab] = useState("requests");
  const [requests, setRequests] = useState([]);
  const [activePromos, setActivePromos] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [q, setQ] = useState("");

  // Form for admin uploading their own advertisement / video promo
  const [form, setForm] = useState({
    title: "",
    company: "Namma Vivasayee Official",
    category: "machinery",
    discount: 15,
    validTill: "",
    code: "NVPROMO",
    details: "",
    videoUrl: "",
    isOfficial: true,
  });

  const load = useCallback(async () => {
    try {
      if (adminAPI.getPromotionRequests) {
        const r = await adminAPI.getPromotionRequests();
        setRequests(r.items || []);
      }
      const active = await adminAPI.list("promotions");
      setActivePromos(active.items || []);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleReview = async (item, status) => {
    setBusy(true);
    try {
      if (adminAPI.reviewPromotionRequest) {
        await adminAPI.reviewPromotionRequest(item.id, status);
      }
      setToast(`Promotion request ${status === "accepted" ? "approved & published" : "rejected"}.`);
      load();
      setTimeout(() => setToast(""), 3500);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAdminCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.validTill) {
      return setError("Please provide a title and end date.");
    }
    setBusy(true);
    setError("");
    try {
      if (adminAPI.createOfficialPromotion) {
        await adminAPI.createOfficialPromotion(form);
      } else {
        await adminAPI.saveContent("promotions", `PR-${Date.now()}`, {
          company: form.company,
          category: form.category,
          discount: Number(form.discount),
          valid_till: form.validTill,
          code: form.code,
          en: { title: form.title, text: form.details },
          ta: { title: form.title, text: form.details },
        });
      }
      setToast("Admin promotional advertisement published successfully!");
      setForm({
        title: "",
        company: "Namma Vivasayee Official",
        category: "machinery",
        discount: 15,
        validTill: "",
        code: "NVPROMO",
        details: "",
        videoUrl: "",
        isOfficial: true,
      });
      setTab("active");
      load();
      setTimeout(() => setToast(""), 3500);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const filteredRequests = useMemo(() =>
    requests.filter((r) =>
      `${r.title} ${r.company} ${r.user_name} ${r.user_email}`.toLowerCase().includes(q.toLowerCase())
    ), [requests, q]);

  const filteredActive = useMemo(() =>
    activePromos.filter((p) =>
      `${p.title} ${p.company} ${p.code}`.toLowerCase().includes(q.toLowerCase())
    ), [activePromos, q]);

  return (
    <div className="adm-stack">
      <div className="appr-header">
        <div>
          <h2 className="appr-header__title">Promotions & Advertising Management</h2>
          <p className="appr-header__sub">
            Review incoming promotion requests from businesses and upload official promotional ads or video campaigns.
          </p>
        </div>
      </div>

      <div className="adm-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className="adm-tab"
            onClick={() => setTab(t.key)}
          >
            {t.label} {t.key === "requests" && requests.filter((r) => r.status === "pending").length > 0 && `(${requests.filter((r) => r.status === "pending").length})`}
          </button>
        ))}
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
      {error && <p className="error" role="alert">{error}</p>}

      {/* Tab 1: External Promotion Requests */}
      {tab === "requests" && (
        <div className="adm-stack">
          <div className="adm-toolbar">
            <label className="fld adm-search">
              <span className="sr-only">Search requests</span>
              <input
                type="search"
                placeholder="Search by company, title, or applicant"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <span className="adm-count">{filteredRequests.length} request(s)</span>
          </div>

          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Applicant / Company</th>
                  <th>Offer Title & Details</th>
                  <th>Category</th>
                  <th>Discount</th>
                  <th>Code</th>
                  <th>Valid Till</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="mono">{req.id}</td>
                    <td>
                      <strong>{req.company || req.user_name}</strong>
                      <div className="adm-sub">{req.user_email}</div>
                    </td>
                    <td>
                      <div><strong>{req.title}</strong></div>
                      {req.details && <div className="adm-sub" style={{ maxWidth: "240px" }}>{req.details}</div>}
                      {req.video_url && (
                        <a href={req.video_url} target="_blank" rel="noreferrer" className="adm-sub" style={{ color: "var(--brand)", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <IPlay size={12} /> Watch Video Pitch
                        </a>
                      )}
                    </td>
                    <td><span className="adm-pill">{req.category}</span></td>
                    <td><strong>{req.discount}%</strong></td>
                    <td className="mono">{req.code || "—"}</td>
                    <td>{req.valid_till ? new Date(req.valid_till).toLocaleDateString("en-IN") : "—"}</td>
                    <td>
                      <span className={`appr-status appr-status--${req.status || "pending"}`}>
                        {req.status === "accepted" ? "Approved" : req.status === "rejected" ? "Rejected" : "Pending"}
                      </span>
                    </td>
                    <td className="adm-actions">
                      {req.status === "pending" ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-green btn-sm"
                            disabled={busy}
                            onClick={() => handleReview(req, "accepted")}
                          >
                            <ICheck size={14} /> Accept
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={busy}
                            onClick={() => handleReview(req, "rejected")}
                          >
                            <IClose size={14} /> Reject
                          </button>
                        </>
                      ) : (
                        <span className="adm-sub">Decided</span>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredRequests.length === 0 && (
                  <tr><td colSpan={9} className="adm-empty">No incoming promotion requests.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Published Active Promotions */}
      {tab === "active" && (
        <div className="adm-stack">
          <div className="adm-toolbar">
            <label className="fld adm-search">
              <span className="sr-only">Search promotions</span>
              <input
                type="search"
                placeholder="Search offer title, code, or brand"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <span className="adm-count">{filteredActive.length} active offer(s)</span>
          </div>

          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Company / Brand</th>
                  <th>Offer Title</th>
                  <th>Category</th>
                  <th>Discount</th>
                  <th>Coupon Code</th>
                  <th>Valid Till</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredActive.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">{p.id}</td>
                    <td><strong>{p.company}</strong></td>
                    <td>{p.title}</td>
                    <td><span className="adm-pill">{p.category}</span></td>
                    <td><strong>{p.discount}% OFF</strong></td>
                    <td><code className="mono">{p.code}</code></td>
                    <td>{p.valid_till || p.validTill}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={async () => {
                          if (window.confirm("Remove this published promotion?")) {
                            try {
                              await adminAPI.remove("promotions", p.id);
                              setToast("Promotion removed.");
                              load();
                            } catch (e) {
                              setError(e.message);
                            }
                          }
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Admin Create / Upload Promotion */}
      {tab === "create" && (
        <form className="adm-card adm-form" onSubmit={handleAdminCreate} style={{ maxWidth: "780px" }}>
          <h2 className="adm-card__title">Publish Official Platform Promotion or Advertisement</h2>
          <p className="adm-muted">
            Uploaded advertisements will immediately appear in the consumer app's Promotions page and banner carousels.
          </p>

          <div className="adm-grid2">
            <label className="fld">
              <span>Promotion Title *</span>
              <input
                type="text"
                placeholder="e.g. Special Season Harvest Drip Kit Discount"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </label>

            <label className="fld">
              <span>Sponsor / Company Name</span>
              <input
                type="text"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="adm-grid2">
            <label className="fld">
              <span>Category</span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {PROMO_CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                  <option key={c.id} value={c.id}>{c.label.en || c.id}</option>
                ))}
              </select>
            </label>

            <label className="fld">
              <span>Discount Percentage (%)</span>
              <input
                type="number"
                min={1}
                max={99}
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="adm-grid2">
            <label className="fld">
              <span>Valid Till Date *</span>
              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={form.validTill}
                onChange={(e) => setForm({ ...form, validTill: e.target.value })}
                required
              />
            </label>

            <label className="fld">
              <span>Coupon Code (Optional)</span>
              <input
                type="text"
                className="uppercase-input"
                placeholder="e.g. HARVEST20"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              />
            </label>
          </div>

          <label className="fld">
            <span>Video Advertisement URL (Optional)</span>
            <input
              type="url"
              placeholder="https://example.com/promo-video.mp4"
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
            />
          </label>

          <label className="fld">
            <span>Offer Terms & Details</span>
            <textarea
              rows={3}
              placeholder="Special seasonal discount available for registered farmers across Tamil Nadu."
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
            />
          </label>

          <button type="submit" className="btn btn-green btn-lg" disabled={busy}>
            <ITag size={16} /> {busy ? "Publishing…" : "Publish Advertisement"}
          </button>
        </form>
      )}
    </div>
  );
}
