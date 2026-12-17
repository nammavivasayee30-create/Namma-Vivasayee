import MemberDashboard from "./MemberDashboard.jsx";
import { useCallback, useEffect, useMemo, useState } from "react";
import { adminAPI } from "../api/admin.js";
import { IClose, IFileSpreadsheet, IShieldCheck, IShieldAlert } from "../components/Icons.jsx";

const ROLE = { general: "General", farmer: "Farmer", manufacturer: "Manufacturer", entrepreneur: "Agri Entrepreneur" };
const STATUS = { active: "Approved", pending: "Pending approval", rejected: "Rejected", blocked: "Blocked" };

// Utility to export farmer records to an actual Excel (.xlsx compatible XML spreadsheet / CSV) file
function downloadFarmersExcel(farmers) {
  const headers = [
    "NV ID",
    "Farmer Name",
    "Farmer ID / Uzhavar Card",
    "Phone Number",
    "Email Address",
    "District / Location",
    "PAN Number",
    "Aadhaar Number",
    "Verification Status",
    "Registration Date",
    "Account Status"
  ];

  const rows = farmers.map((f) => [
    f.nv_id || "",
    `"${(f.name || "").replace(/"/g, '""')}"`,
    `"${(f.farmer_id || f.farmerId || "N/A").replace(/"/g, '""')}"`,
    `"${(f.phone || "").replace(/"/g, '""')}"`,
    `"${(f.email || "").replace(/"/g, '""')}"`,
    `"${(f.location || "").replace(/"/g, '""')}"`,
    `"${(f.pan || "N/A").replace(/"/g, '""')}"`,
    `"${(f.aadhaar ? `•••• •••• ${f.aadhaar.slice(-4)}` : "—").replace(/"/g, '""')}"`,
    `"${f.verified ? "Verified Genuine Farmer" : "Pending Verification"}"`,
    `"${f.created_at ? new Date(f.created_at).toLocaleDateString("en-IN") : ""}"`,
    `"${f.status || "active"}"`
  ]);

  const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Namma_Vivasayee_Farmers_Directory_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function AdminFarmers({ defaultRoleFilter = "" }) {
  const [q, setQ] = useState("");
  const [role, setRole] = useState(defaultRoleFilter);
  const [data, setData] = useState({ items: [], total: 0 });
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [confirm, setConfirm] = useState(null); // user awaiting block / unblock confirmation
  const [verifyTarget, setVerifyTarget] = useState(null); // farmer to verify
  const [detailModal, setDetailModal] = useState(null);
  const [dash, setDash] = useState(null);
  const [reason, setReason] = useState(""); // required by the server when blocking; emailed to the member
  const [exporting, setExporting] = useState(false);

  const load = useCallback(() => {
    adminAPI.users({ q, role }).then((r) => { setData(r); setError(""); }).catch((e) => setError(e.message));
  }, [q, role]);
  
  useEffect(() => { const id = setTimeout(load, 250); return () => clearTimeout(id); }, [load]);

  const applyStatusChange = async () => {
    const u = confirm;
    setConfirm(null);
    try {
      await adminAPI.setUserStatus(u.nv_id, u.status === "blocked" ? "active" : "blocked", reason.trim());
      setReason("");
      setToast(`User ${u.name} status updated.`);
      load();
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setError(e.message);
    }
  };

  const approveUser = async (u) => {
    try {
      await adminAPI.setUserStatus(u.nv_id, "active", "Approved by administrator");
      setToast(`User ${u.name} approved successfully.`);
      load();
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setError(e.message);
    }
  };

  const rejectUser = async (u) => {
    const note = prompt(`Enter reason for rejecting ${u.name}:`) || "Rejected by administrator";
    try {
      await adminAPI.setUserStatus(u.nv_id, "rejected", note);
      setToast(`User ${u.name} rejected.`);
      load();
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setError(e.message);
    }
  };

  const toggleVerification = async (farmer, newStatus) => {
    setVerifyTarget(null);
    try {
      if (adminAPI.verifyFarmer) {
        await adminAPI.verifyFarmer(farmer.nv_id, newStatus);
      }
      if (newStatus && farmer.status === "pending") {
        await adminAPI.setUserStatus(farmer.nv_id, "active", "Verified and approved by administrator");
      }
      setToast(`Farmer ${farmer.name} marked as ${newStatus ? "Verified & Approved" : "Unverified"}.`);
      load();
      setTimeout(() => setToast(""), 3000);
    } catch (e) {
      setError(e.message);
    }
  };

  const farmersOnly = useMemo(() => data.items.filter((u) => u.role === "farmer"), [data.items]);

  // The list shows 50 people per page; the export fetches every page so the file has the whole directory.
  const exportAll = async () => {
    setExporting(true);
    try {
      const all = [];
      for (let page = 1; page <= 200; page++) {
        const r = await adminAPI.users({ q, role, page });
        all.push(...(r.items || []));
        if (all.length >= r.total || !(r.items || []).length) break;
      }
      const farmers = all.filter((u) => u.role === "farmer");
      downloadFarmersExcel(farmers.length ? farmers : all);
    } catch (e) {
      setError(e.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="adm-stack">
      <div className="adm-toolbar">
        <label className="fld adm-search">
          <span className="sr-only">Search users</span>
          <input
            id="adm-user-q"
            type="search"
            placeholder="Search name, email, phone, NV ID, Farmer ID or location"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>

        <label className="fld">
          <span className="sr-only">Role</span>
          <select id="adm-user-role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All user roles</option>
            <option value="farmer">Farmers Only</option>
            <option value="manufacturer">Manufacturers</option>
            <option value="entrepreneur">Agri Entrepreneurs</option>
            <option value="general">General users</option>
          </select>
        </label>

        <span className="adm-count">{data.total} user{data.total === 1 ? "" : "s"}</span>

        {/* Excel Export Button */}
        <button
          type="button"
          className="btn btn-green btn-sm"
          onClick={exportAll}
          disabled={exporting || farmersOnly.length === 0 && data.items.length === 0}
          title="Download farmer records as Excel / CSV file"
        >
          <IFileSpreadsheet size={16} /> {exporting ? "Preparing…" : "Export Farmers (Excel)"}
        </button>
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
      {error && <p className="error">{error}</p>}

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>NV ID</th>
              <th>Name & Verification</th>
              <th>Role</th>
              <th>Farmer ID / License</th>
              <th>Contact Info</th>
              <th>Location</th>
              <th>Joined</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((u) => (
              <tr key={u.nv_id}>
                <td className="mono">{u.nv_id}</td>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <strong>{u.name}</strong>
                    {u.role === "farmer" && (
                      u.verified ? (
                        <span className="badge-verified" title="Verified Genuine Farmer">
                          <IShieldCheck size={14} /> Genuine
                        </span>
                      ) : (
                        <span className="badge-unverified" title="Pending role verification">
                          <IShieldAlert size={14} /> Unverified
                        </span>
                      )
                    )}
                  </div>
                  {u.company_name && <div className="adm-sub">{u.company_name}</div>}
                </td>
                <td><span className={`adm-pill adm-pill--${u.role}`}>{ROLE[u.role] || u.role}</span></td>
                <td>
                  <span className="mono">{u.farmer_id || u.farmerId || u.gst || "—"}</span>
                </td>
                <td>
                  <div>{u.email}</div>
                  <div className="mono adm-sub">{u.phone}</div>
                </td>
                <td>{u.location || "—"}</td>
                <td>{u.created_at ? new Date(u.created_at).toLocaleDateString("en-IN") : "—"}</td>
                <td><span className={`adm-status adm-status--${u.status}`}>{STATUS[u.status] || u.status}</span></td>
                <td className="adm-actions">
                  {u.status === "pending" && (
                    <button
                      type="button"
                      className="btn btn-sm btn-green"
                      onClick={() => approveUser(u)}
                      title="Approve this account"
                    >
                      Approve
                    </button>
                  )}
                  {u.status === "pending" && (
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => rejectUser(u)}
                      title="Reject this account"
                    >
                      Reject
                    </button>
                  )}
                  {u.role === "farmer" && (
                    <button
                      type="button"
                      className={`btn btn-sm ${u.verified ? "btn-outline" : "btn-green"}`}
                      onClick={() => setVerifyTarget(u)}
                      title="Verify or toggle farmer genuineness"
                    >
                      {u.verified ? "Revoke" : "Verify Farmer"}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setDetailModal(u)}
                  >
                    Details
                  </button>
                  <button type="button" className="btn btn-green btn-sm" onClick={() => setDash(u.nv_id)}>
                    Dashboard
                  </button>
                  {u.status !== "pending" && (
                    <button
                      type="button"
                      className={`btn btn-sm ${u.status === "blocked" ? "btn-outline" : "btn-danger"}`}
                      onClick={() => setConfirm(u)}
                    >
                      {u.status === "blocked" ? "Unblock" : "Block"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {data.items.length === 0 && <tr><td colSpan={9} className="adm-empty">No users match your filters.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Farmer Verification Confirmation Modal */}
      {verifyTarget && (
        <div className="modal">
          <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="verify-modal-title">
            <h2 id="verify-modal-title">
              {verifyTarget.verified ? "Revoke Verification" : "Verify Genuine Farmer"}
            </h2>
            <p className="modal__lead">
              Farmer: <strong>{verifyTarget.name}</strong> ({verifyTarget.nv_id})
            </p>
            <div className="appr-check-box" style={{ margin: "12px 0" }}>
              <p style={{ margin: "0 0 4px" }}><strong>Farmer Credentials on Record:</strong></p>
              <div>Farmer Card ID: <code>{verifyTarget.farmer_id || verifyTarget.farmerId || "—"}</code></div>
              <div>Location: {verifyTarget.location || "—"}</div>
              <div>PAN: <code>{verifyTarget.pan || "—"}</code></div>
              <div>Aadhaar: {verifyTarget.aadhaar ? <code>•••• •••• {verifyTarget.aadhaar.slice(-4)}</code> : "—"}</div>
            </div>
            <p style={{ fontSize: "14px", color: "var(--muted)" }}>
              {verifyTarget.verified
                ? "Revoking verification will remove genuine farmer privileges from this user."
                : "Marking this farmer as Genuine confirms their credentials for video publishing and agricultural booking permissions."}
            </p>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setVerifyTarget(null)}>Cancel</button>
              <button
                type="button"
                className={`btn ${verifyTarget.verified ? "btn-danger" : "btn-green"}`}
                onClick={() => toggleVerification(verifyTarget, !verifyTarget.verified)}
              >
                {verifyTarget.verified ? "Revoke Verification" : "Confirm & Mark Verified"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Farmer / User Detail Modal */}
      {dash && <MemberDashboard nvId={dash} onClose={() => setDash(null)} />}
      {detailModal && (
        <div className="modal">
          <div className="modal__box" role="dialog" aria-modal="true">
            <div className="modal__top">
              <h2>User Details — {detailModal.name}</h2>
              <button type="button" className="icon-btn" onClick={() => setDetailModal(null)}><IClose /></button>
            </div>
            <dl className="adm-dl">
              <div><dt>NV ID</dt><dd className="mono">{detailModal.nv_id}</dd></div>
              <div><dt>Full Name</dt><dd>{detailModal.name}</dd></div>
              <div><dt>Role</dt><dd><span className={`adm-pill adm-pill--${detailModal.role}`}>{ROLE[detailModal.role] || detailModal.role}</span></dd></div>
              <div><dt>Farmer Card / ID</dt><dd className="mono">{detailModal.farmer_id || detailModal.farmerId || "N/A"}</dd></div>
              <div><dt>Verification Status</dt><dd>{detailModal.verified ? "✓ Genuine Verified Farmer" : "Pending Verification"}</dd></div>
              <div><dt>Email</dt><dd>{detailModal.email}</dd></div>
              <div><dt>Phone</dt><dd className="mono">{detailModal.phone}</dd></div>
              <div><dt>Location</dt><dd>{detailModal.location || "—"}</dd></div>
              <div><dt>PAN</dt><dd className="mono">{detailModal.pan || "—"}</dd></div>
              <div><dt>Aadhaar</dt><dd className="mono">{detailModal.aadhaar ? `•••• •••• ${detailModal.aadhaar.slice(-4)}` : "—"}</dd></div>
              <div><dt>Registered Date</dt><dd>{detailModal.created_at ? new Date(detailModal.created_at).toLocaleString("en-IN") : "—"}</dd></div>
              <div><dt>Account Status</dt><dd><span className={`adm-status adm-status--${detailModal.status}`}>{STATUS[detailModal.status] || detailModal.status}</span></dd></div>
            </dl>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setDetailModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Block / Unblock Confirmation Modal */}
      {confirm && (
        <div className="modal">
          <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="adm-confirm">
            <h2 id="adm-confirm">{confirm.status === "blocked" ? "Unblock" : "Block"} {confirm.name}?</h2>
            <p className="modal__lead">
              {confirm.status === "blocked"
                ? "They will be able to sign in and use the app again."
                : "They will be signed out and cannot sign in until unblocked."} ({confirm.nv_id})
            </p>
            {confirm.status !== "blocked" && (
              <label className="fld">
                <span>Reason (emailed to the member)</span>
                <textarea id="adm-block-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
              </label>
            )}
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => { setConfirm(null); setReason(""); }}>Cancel</button>
              <button
                type="button"
                className={`btn ${confirm.status === "blocked" ? "btn-green" : "btn-danger"}`}
                disabled={confirm.status !== "blocked" && !reason.trim()}
                onClick={applyStatusChange}
              >
                {confirm.status === "blocked" ? "Unblock" : "Block"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
