import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { adminAPI } from "../api/admin.js";
import { useAdmin } from "./AdminContext.jsx";

// Super administrators add administrators and switch accounts on or off.
export default function AdminAdmins() {
  const { admin } = useAdmin();
  const [items, setItems] = useState([]);
  const [f, setF] = useState({ name: "", email: "", password: "", role: "admin" });
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [pwData, setPwData] = useState({ oldPassword: "", newPassword: "" });
  const [pwError, setPwError] = useState("");
  const [pwToast, setPwToast] = useState("");
  const load = useCallback(() => adminAPI.list("admins").then((r) => setItems(r.items || [])).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  if (admin.role !== "superadmin") return <Navigate to="/admin" replace />;

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const create = async (e) => {
    e.preventDefault(); setError("");
    try { await adminAPI.createAdmin(f); setF({ name: "", email: "", password: "", role: "admin" }); setToast("Administrator added."); load(); setTimeout(() => setToast(""), 2500); }
    catch (err) { setError(err.message); }
  };
  const toggle = async (a) => { try { await adminAPI.setAdminActive(a.id, !a.active); load(); } catch (e) { setError(e.message); } };
  const changeOwnPw = async (e) => {
    e.preventDefault();
    setPwError("");
    try {
      await adminAPI.changePassword(pwData);
      setPwToast("Your password was updated successfully.");
      setPwData({ oldPassword: "", newPassword: "" });
      setTimeout(() => setPwToast(""), 4000);
    } catch (err) {
      setPwError(err.message || "Failed to update password");
    }
  };

  return (
    <div className="adm-stack">
      <section className="adm-card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
          <h2 className="adm-card__title" style={{ margin: 0 }}>Administrators</h2>
          <span className="adm-count">{items.length} account{items.length === 1 ? "" : "s"}</span>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Last sign-in</th><th>Status</th><th style={{ textAlign: "right" }}>Action</th></tr></thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td><strong>{a.name}</strong></td><td>{a.email}</td>
                  <td>{a.role === "superadmin" ? "Super administrator" : "Administrator"}</td>
                  <td>{a.last_login_at || a.lastLoginAt ? new Date(a.last_login_at || a.lastLoginAt).toLocaleString("en-IN") : "Never"}</td>
                  <td><span className={`adm-status adm-status--${a.active ? "active" : "blocked"}`}>{a.active ? "Active" : "Off"}</span></td>
                  <td style={{ textAlign: "right" }}>{a.id !== admin.id && <button type="button" className={`btn btn-sm ${a.active ? "btn-danger" : "btn-outline"}`} onClick={() => toggle(a)}>{a.active ? "Turn off" : "Turn on"}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "18px", alignItems: "start" }}>
        <form className="adm-card adm-form" onSubmit={create}>
          <h2 className="adm-card__title">Add an administrator</h2>
          <label className="fld"><span>Name</span><input id="na-name" type="text" value={f.name} onChange={set("name")} required /></label>
          <label className="fld"><span>Email</span><input id="na-email" type="email" value={f.email} onChange={set("email")} required /></label>
          <label className="fld"><span>Temporary password</span><input id="na-pw" type="password" autoComplete="new-password" value={f.password} onChange={set("password")} required /></label>
          <p className="adm-muted">At least 10 characters with letters and digits. Share it privately; they can be given a new one from the server with <code>go run ./cmd/admin password</code>.</p>
          <label className="fld"><span>Role</span>
            <select id="na-role" value={f.role} onChange={set("role")}><option value="admin">Administrator</option><option value="superadmin">Super administrator</option></select>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          {toast && <div className="toast" role="status">{toast}</div>}
          <button type="submit" className="btn btn-green">Add administrator</button>
        </form>

        <form className="adm-card adm-form" onSubmit={changeOwnPw}>
          <h2 className="adm-card__title">Change Your Password</h2>
          <label className="fld">
            <span>Current Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={pwData.oldPassword}
              onChange={(e) => setPwData((p) => ({ ...p, oldPassword: e.target.value }))}
              required
            />
          </label>
          <label className="fld">
            <span>New Password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={pwData.newPassword}
              onChange={(e) => setPwData((p) => ({ ...p, newPassword: e.target.value }))}
              required
            />
          </label>
          <p className="adm-muted">Minimum 6 characters. Store securely.</p>
          {pwError && <p className="error" role="alert">{pwError}</p>}
          {pwToast && <div className="toast" role="status">{pwToast}</div>}
          <button type="submit" className="btn btn-green">Update Password</button>
        </form>
      </div>
    </div>
  );
}
