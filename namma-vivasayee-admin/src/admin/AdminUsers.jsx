import MemberDashboard from "./MemberDashboard.jsx";
import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { adminAPI } from "../api/admin.js";
import { STATES } from "../pages/auth/RegisterPage.jsx";

// Every member account: accept or reject new accounts, block / unblock, view all details and correct any field
// (PAN and Aadhaar included). Role and Namma Vivasayee ID never change. All actions go to the activity log.

const ROLE = { general: "General", farmer: "Farmer", manufacturer: "Manufacturer", entrepreneur: "Agri Entrepreneur" };
const STATUS = { pending: "Waiting for approval", active: "Approved", rejected: "Rejected", blocked: "Blocked" };
const TABS = [["", "All"], ["pending", "Waiting for approval"], ["active", "Active"], ["rejected", "Rejected"], ["blocked", "Blocked"]];
const ENT_TYPES = { input_dealer: "Agri-input dealer", startup: "Agri start-up / agritech", fpo: "FPO / producer company", processing: "Food processing",
  custom_hiring: "Custom hiring / machinery service", livestock: "Dairy / poultry / fishery unit", organic: "Organic produce", nursery: "Nursery / horticulture",
  export: "Export / trading", other: "Other" };
const STAGES = { idea: "Idea stage", new: "Started (under 3 years)", established: "Established (3+ years)" };

// Editable fields per account type: [key, label, kind, options?]
const COMMON = [["name", "Full name"], ["email", "Email", "email"], ["phone", "Mobile number", "tel"]];
const ID_FIELDS = [["pan", "PAN", "pan"], ["aadhaar", "Aadhaar (optional)", "aadhaar"]];
const FIELDS = {
  general: COMMON,
  farmer: [...COMMON, ["farmerId", "Farmer ID (official)"], ["location", "Farm location"], ...ID_FIELDS],
  manufacturer: [...COMMON, ["companyName", "Company name"], ["phone2", "Second mobile (optional)", "tel"], ["location", "Company location"],
    ["gst", "GST number"], ["service", "Service / products"], ["description", "About the company", "area"], ...ID_FIELDS],
  entrepreneur: [...COMMON, ["companyName", "Enterprise name"], ["phone2", "Second mobile (optional)", "tel"], ["service", "Enterprise type", "select", ENT_TYPES],
    ["stage", "Stage", "select", STAGES], ["district", "District"], ["state", "State", "select", Object.fromEntries(STATES.map((x) => [x, x]))],
    ["udyam", "Udyam number (optional)"], ["gst", "GST number (optional)"], ["website", "Website (optional)"], ["description", "About the enterprise", "area"], ...ID_FIELDS],
};
const showId = (u) => (u.role === "general" ? "—" : u.nv_id || u.nvId);
const when = (d) => (d ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—");

export default function AdminUsers() {
  const location = useLocation();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState(() => new URLSearchParams(location.search).get("status") || "");
  const [data, setData] = useState({ items: [], total: 0, counts: {} });
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [action, setAction] = useState(null); // { user, to } for accept / reject / block / unblock
  const [open, setOpen] = useState(null);     // nv_id whose details are shown
  const [dash, setDash] = useState(null);     // nv_id whose dashboard is open

  const load = useCallback(() => {
    adminAPI.users({ q, role, status }).then((r) => { setData({ counts: {}, ...r }); setError(""); }).catch((e) => setError(e.message));
  }, [q, role, status]);
  useEffect(() => { const id = setTimeout(load, 250); return () => clearTimeout(id); }, [load]);
  const flash = (m) => { setToast(m); setTimeout(() => setToast(""), 3500); };

  return (
    <div className="adm-stack">
      <div className="adm-tabs" role="tablist" aria-label="Account status">
        {TABS.map(([k, l]) => (
          <button key={k || "all"} type="button" role="tab" aria-selected={status === k} className="adm-tab" onClick={() => setStatus(k)}>
            {l}{k && data.counts?.[k] ? <span className="adm-tab__n">{data.counts[k]}</span> : null}
          </button>
        ))}
      </div>
      <div className="adm-toolbar">
        <label className="fld adm-search"><span className="sr-only">Search users</span><input id="adm-user-q" type="search" placeholder="Search name, email, phone, ID or company" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label className="fld"><span className="sr-only">Role</span>
          <select id="adm-user-role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All roles</option><option value="farmer">Farmers</option><option value="manufacturer">Manufacturers</option><option value="entrepreneur">Agri entrepreneurs</option><option value="general">General users</option>
          </select>
        </label>
        <span className="adm-count">{data.total} user{data.total === 1 ? "" : "s"}</span>
      </div>
      {error && <p className="error">{error}</p>}
      {toast && <p className="adm-toast" role="status">{toast}</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>ID</th><th>Name</th><th>Role</th><th>Email</th><th>Phone</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {data.items.map((u) => (
              <tr key={u.nv_id}>
                <td className="mono">{showId(u)}</td>
                <td><strong>{u.name}</strong>{u.company_name && <div className="adm-sub">{u.company_name}</div>}</td>
                <td><span className={`adm-pill adm-pill--${u.role}`}>{ROLE[u.role]}</span></td>
                <td>{u.email}</td>
                <td className="mono">{u.phone}</td>
                <td>{u.created_at ? new Date(u.created_at).toLocaleDateString("en-IN") : "—"}</td>
                <td>
                  <span className={`adm-status adm-status--${u.status}`}>{STATUS[u.status] || u.status}</span>
                  {u.status_note && <div className="adm-sub adm-wrap">{u.status_note}</div>}
                </td>
                <td className="adm-actions adm-actions--wrap">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(u.nv_id)}>View / edit</button>
                  <button type="button" className="btn btn-green btn-sm" onClick={() => setDash(u.nv_id)}>Dashboard</button>
                  {u.status === "pending" && <>
                    <button type="button" className="btn btn-green btn-sm" onClick={() => setAction({ user: u, to: "active" })}>Accept</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setAction({ user: u, to: "rejected" })}>Reject</button>
                  </>}
                  {u.status === "rejected" && <button type="button" className="btn btn-green btn-sm" onClick={() => setAction({ user: u, to: "active" })}>Accept</button>}
                  {u.status === "active" && <button type="button" className="btn btn-danger btn-sm" onClick={() => setAction({ user: u, to: "blocked" })}>Block</button>}
                  {u.status === "blocked" && <button type="button" className="btn btn-green btn-sm" onClick={() => setAction({ user: u, to: "active" })}>Unblock</button>}
                </td>
              </tr>
            ))}
            {data.items.length === 0 && <tr><td colSpan={8} className="adm-empty">No users match.</td></tr>}
          </tbody>
        </table>
      </div>
      {action && <StatusDialog {...action} onClose={() => setAction(null)} onDone={(msg) => { setAction(null); flash(msg); load(); }} />}
      {dash && <MemberDashboard nvId={dash} onClose={() => setDash(null)} />}
      {open && <UserDialog nvId={open} onClose={() => setOpen(null)} onChanged={(msg) => { flash(msg); load(); }} onAction={(user, to) => { setOpen(null); setAction({ user, to }); }} />}
    </div>
  );
}

function StatusDialog({ user, to, onClose, onDone }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const needsReason = to === "rejected" || to === "blocked";
  const verb = { active: user.status === "blocked" ? "Unblock" : "Accept", rejected: "Reject", blocked: "Block" }[to];
  const lead = {
    active: user.status === "blocked" ? "They can sign in and use the app again." : "The account becomes active: the member can post on Trending, promotions and buy & sell. They get an email.",
    rejected: "The member cannot sign in. They see the reason and get it by email.",
    blocked: "The member is signed out and cannot sign in until unblocked. They see the reason.",
  }[to];
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { await adminAPI.setUserStatus(user.nv_id || user.nvId, to, note.trim()); onDone(`${user.name}: ${STATUS[to]}`); } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <div className="modal">
      <form className="modal__box" role="dialog" aria-modal="true" aria-labelledby="adm-st-t" onSubmit={submit}>
        <h2 id="adm-st-t">{verb} {user.name}?</h2>
        <p className="modal__lead">{lead} <span className="mono">({showId(user)})</span></p>
        <label className="fld"><span>{needsReason ? "Reason (the member sees this)" : "Note (optional)"}</span>
          <textarea id="adm-st-note" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} required={needsReason} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal__buttons">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className={`btn ${to === "active" ? "btn-green" : "btn-danger"}`} disabled={busy || (needsReason && !note.trim())}>{verb}</button>
        </div>
      </form>
    </div>
  );
}

function UserDialog({ nvId, onClose, onChanged, onAction }) {
  const [rec, setRec] = useState(null);
  const [form, setForm] = useState({});
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(() => adminAPI.user(nvId).then((r) => { setRec(r); setForm(r.user); }).catch((e) => setError(e.message)), [nvId]);
  useEffect(() => { load(); }, [load]);
  const u = rec?.user;
  const fields = u ? FIELDS[u.role] || COMMON : [];
  const label = (f, v) => (f[2] === "select" ? f[3][v] || v : v);

  const save = async (e) => {
    e.preventDefault();
    const changes = {};
    for (const [k] of fields) if ((form[k] || "") !== (u[k] || "")) changes[k] = form[k] || "";
    if (!Object.keys(changes).length) { setEditing(false); return; }
    setBusy(true); setError("");
    try { await adminAPI.updateUser(u.nvId, changes); await load(); setEditing(false); onChanged(`${u.name}: changes saved`); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="modal">
      <form className="modal__box modal__box--wide" role="dialog" aria-modal="true" aria-labelledby="adm-u-t" onSubmit={save}>
        <div className="modal__top">
          <h2 id="adm-u-t">{u ? u.name : "Account"}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">×</button>
        </div>
        {!u && !error && <p className="adm-empty">Loading…</p>}
        {u && (
          <>
            <div className="adm-user-head">
              <span className={`adm-pill adm-pill--${u.role}`}>{ROLE[u.role]}</span>
              <span className={`adm-status adm-status--${u.status}`}>{STATUS[u.status]}</span>
              <span className="mono">{u.role === "general" ? "No Namma Vivasayee ID (general user)" : u.nvId}</span>
              <span className="adm-sub">Joined {when(u.createdAt)}{rec.reviewedAt ? ` · Reviewed ${when(rec.reviewedAt)} by ${rec.reviewedBy}` : ""}</span>
            </div>
            {u.statusNote && <p className="adm-note"><strong>Note:</strong> {u.statusNote}</p>}
            {!editing ? (
              <dl className="adm-dl">
                {fields.map((f) => <div key={f[0]}><dt>{f[1]}</dt><dd className={["pan", "aadhaar", "gst", "udyam"].includes(f[0]) ? "mono" : ""}>{u[f[0]] ? label(f, u[f[0]]) : "—"}</dd></div>)}
              </dl>
            ) : (
              <div className="adm-grid2">
                {fields.map(([k, l, kind, opts]) => (
                  <label key={k} className={`fld${kind === "area" ? " adm-span2" : ""}`}><span>{l}</span>
                    {kind === "select" ? (
                      <select id={`adm-u-${k}`} value={form[k] || ""} onChange={(e) => setForm((x) => ({ ...x, [k]: e.target.value }))}>
                        <option value="">—</option>{Object.entries(opts).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                      </select>
                    ) : kind === "area" ? (
                      <textarea id={`adm-u-${k}`} rows={3} value={form[k] || ""} onChange={(e) => setForm((x) => ({ ...x, [k]: e.target.value }))} />
                    ) : (
                      <input id={`adm-u-${k}`} type={kind === "email" ? "email" : "text"} inputMode={["tel", "aadhaar"].includes(kind) ? "numeric" : undefined}
                        className={["pan", "gst"].includes(kind) || ["gst", "udyam"].includes(k) ? "uppercase-input" : ""}
                        value={form[k] || ""} onChange={(e) => setForm((x) => ({ ...x, [k]: e.target.value }))} />
                    )}
                  </label>
                ))}
                {u.role !== "general" && <p className="adm-sub adm-span2">PAN and Aadhaar are locked for members; corrections made here are recorded in the activity log (without the numbers).</p>}
              </div>
            )}
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal__buttons adm-user-buttons">
          {u && !editing && <>
            {u.status === "pending" && <><button type="button" className="btn btn-green" onClick={() => onAction(u, "active")}>Accept</button><button type="button" className="btn btn-danger" onClick={() => onAction(u, "rejected")}>Reject</button></>}
            {u.status === "rejected" && <button type="button" className="btn btn-green" onClick={() => onAction(u, "active")}>Accept</button>}
            {u.status === "active" && <button type="button" className="btn btn-danger" onClick={() => onAction(u, "blocked")}>Block</button>}
            {u.status === "blocked" && <button type="button" className="btn btn-green" onClick={() => onAction(u, "active")}>Unblock</button>}
            <button type="button" className="btn btn-outline" onClick={() => setEditing(true)}>Edit details</button>
          </>}
          {editing && <>
            <button type="button" className="btn btn-outline" onClick={() => { setForm(u); setEditing(false); setError(""); }}>Cancel</button>
            <button type="submit" className="btn btn-green" disabled={busy}>Save changes</button>
          </>}
        </div>
      </form>
    </div>
  );
}
