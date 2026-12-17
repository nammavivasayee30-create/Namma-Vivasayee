import { useCallback, useEffect, useMemo, useState } from "react";
import { adminAPI } from "../api/admin.js";
import { IClose, IEdit } from "../components/Icons.jsx";

const fmt = (k, v) => {
  if (v === null || v === undefined || v === "") return "—";
  if (/(_at|_till)$/.test(k)) { const d = new Date(v); return Number.isNaN(+d) ? String(v) : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: /_till$/.test(k) ? undefined : "short" }); }
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
};

// Read-only lists (messages, subscribers, activity) and moderated lists (promotions, posts, listings).
export default function AdminList({ what, def }) {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => { adminAPI.list(what).then((r) => { setItems(r.items || []); setError(""); }).catch((e) => setError(e.message)); }, [what]);
  useEffect(() => { setQ(""); load(); }, [load]);
  const shown = useMemo(() => items.filter((r) => JSON.stringify(r).toLowerCase().includes(q.toLowerCase())), [items, q]);

  const remove = async () => {
    const r = confirm; setConfirm(null);
    try { await adminAPI.remove(what, r[def.key]); load(); } catch (e) { setError(e.message); }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const body = {
        ...editing,
        price: editing.price === "" || editing.price === null || editing.price === undefined ? null : Number(editing.price),
        photos: Array.isArray(editing.photos) ? editing.photos : [],
      };
      if (editing.id) {
        await adminAPI.updateListing(editing.id, body);
        setToast("Listing updated.");
      } else {
        await adminAPI.createListing(body);
        setToast("New listing added.");
      }
      setEditing(null);
      load();
      setTimeout(() => setToast(""), 2500);
    } catch (err) {
      setError(err.message || "Could not save listing");
    } finally {
      setBusy(false);
    }
  };

  const uploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true); setError("");
    try {
      const r = await adminAPI.upload(file);
      setEditing((x) => ({ ...x, photos: [...(Array.isArray(x.photos) ? x.photos : []), r.url].slice(0, 5) }));
    } catch (err) {
      setError(err.message || "Photo upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-stack">
      <div className="adm-toolbar">
        <label className="fld adm-search"><span className="sr-only">Search</span><input id={`adm-${what}-q`} type="search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <span className="adm-count">{shown.length} of {items.length}</span>
        {def.creatable && (
          <button
            type="button"
            className="btn btn-green btn-sm"
            onClick={() => {
              setError("");
              setEditing({ kind: "sell", category: "", title: "", description: "", price: "", price_unit: "kg", quantity: "", district: "", village: "", phone: "", photos: [], status: "active" });
            }}
          >
            + Add listing
          </button>
        )}
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
      {error && <p className="error">{error}</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr>{def.cols.map(([, label]) => <th key={label}>{label}</th>)}{(def.deletable || def.editable) && <th />}</tr></thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={r[def.key] ?? i}>
                {def.cols.map(([k]) => <td key={k} className={k === "message" ? "adm-wrap" : ""}>{fmt(k, r[k])}</td>)}
                {(def.deletable || def.editable) && (
                  <td className="adm-actions">
                    {def.editable && <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing({ ...r, price: r.price ?? "" })}><IEdit size={15} /> Edit</button>}
                    {def.deletable && <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirm(r)}>Remove</button>}
                  </td>
                )}
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={def.cols.length + 1} className="adm-empty">Nothing here yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {editing && (
        <div className="modal">
          <form className="modal__box adm-editor" role="dialog" aria-modal="true" aria-labelledby="adm-edit-lst" onSubmit={saveEdit}>
            <div className="modal__top">
              <h2 id="adm-edit-lst">{editing.id ? `Edit listing (${editing.id})` : "Add new Buy & Sell listing"}</h2>
              <button type="button" className="icon-btn" onClick={() => setEditing(null)} aria-label="Close"><IClose /></button>
            </div>
            <div className="adm-grid2">
              <label className="fld adm-span2"><span>Title</span>
                <input type="text" value={editing.title || ""} onChange={(e) => setEditing((x) => ({ ...x, title: e.target.value }))} maxLength={120} required />
              </label>
              <label className="fld"><span>Type</span>
                <select value={editing.kind || "sell"} onChange={(e) => setEditing((x) => ({ ...x, kind: e.target.value }))}>
                  <option value="sell">Sell</option>
                  <option value="buy">Buy / Wanted</option>
                  <option value="rent_machine">Machines for rent</option>
                  <option value="lease_land">Land for lease</option>
                  <option value="cattle">Cattle &amp; Livestock</option>
                </select>
              </label>
              <label className="fld"><span>Status</span>
                <select value={editing.status || "active"} onChange={(e) => setEditing((x) => ({ ...x, status: e.target.value }))}>
                  <option value="active">Active</option>
                  <option value="sold">Sold</option>
                  <option value="closed">Closed</option>
                </select>
              </label>
              <label className="fld"><span>Category</span>
                <input type="text" value={editing.category || ""} onChange={(e) => setEditing((x) => ({ ...x, category: e.target.value }))} />
              </label>
              <label className="fld"><span>Quantity</span>
                <input type="text" value={editing.quantity || ""} onChange={(e) => setEditing((x) => ({ ...x, quantity: e.target.value }))} />
              </label>
              <label className="fld"><span>Price (₹)</span>
                <input type="number" min="0" step="0.01" value={editing.price ?? ""} onChange={(e) => setEditing((x) => ({ ...x, price: e.target.value }))} />
              </label>
              <label className="fld"><span>Price Unit</span>
                <input type="text" value={editing.price_unit || ""} onChange={(e) => setEditing((x) => ({ ...x, price_unit: e.target.value }))} />
              </label>
              <label className="fld"><span>District</span>
                <input type="text" value={editing.district || ""} onChange={(e) => setEditing((x) => ({ ...x, district: e.target.value }))} required />
              </label>
              <label className="fld"><span>Village</span>
                <input type="text" value={editing.village || ""} onChange={(e) => setEditing((x) => ({ ...x, village: e.target.value }))} />
              </label>
              <label className="fld"><span>Phone (10 digits)</span>
                <input type="text" inputMode="numeric" maxLength={10} value={editing.phone || ""} onChange={(e) => setEditing((x) => ({ ...x, phone: e.target.value }))} required />
              </label>
              <div className="fld adm-span2">
                <span>Photos ({(editing.photos || []).length}/5)</span>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginTop: "4px" }}>
                  {(editing.photos || []).map((p, idx) => (
                    <div key={p + idx} style={{ position: "relative" }}>
                      <img src={p} alt="" className="adm-thumb" style={{ width: "64px", height: "48px" }} />
                      <button
                        type="button"
                        onClick={() => setEditing((x) => ({ ...x, photos: x.photos.filter((_, j) => j !== idx) }))}
                        style={{ position: "absolute", top: "-6px", right: "-6px", width: "20px", height: "20px", borderRadius: "50%", border: 0, background: "#b42318", color: "#fff", cursor: "pointer", fontSize: "12px", lineHeight: "20px", padding: 0 }}
                        aria-label="Remove photo"
                      >×</button>
                    </div>
                  ))}
                  {(editing.photos || []).length < 5 && (
                    <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                      + Upload photo
                      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={uploadPhoto} />
                    </label>
                  )}
                </div>
              </div>
              <label className="fld adm-span2"><span>Description</span>
                <textarea rows={3} value={editing.description || ""} onChange={(e) => setEditing((x) => ({ ...x, description: e.target.value }))} maxLength={2000} />
              </label>
            </div>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-green" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
            </div>
          </form>
        </div>
      )}
      {confirm && (
        <div className="modal">
          <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="adm-rm">
            <h2 id="adm-rm">Remove this {what === "posts" ? "post" : what === "listings" ? "listing" : "promotion"}?</h2>
            <p className="modal__lead">It disappears from the app for everyone. This cannot be undone.</p>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setConfirm(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={remove}>Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
