import { useCallback, useEffect, useState } from "react";
import { adminAPI } from "../api/admin.js";
import FORMS from "../data/forms.json";
import { photoUrl } from "../pages/sevai/common.jsx";

// e-Sevai requests (Uzhavan-style forms): filter by service and status, read the answers, set the status with a note.
const STATUSES = ["submitted", "under_review", "approved", "scheduled", "completed", "rejected"];
const formOf = (id) => FORMS.forms.find((f) => f.id === id);

export default function AdminRequests() {
  const [rows, setRows] = useState([]);
  const [service, setService] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(() => adminAPI.requests({ service, status }).then((r) => setRows(r.requests || r.items || [])).catch((e) => setError(e.message)), [service, status]);
  useEffect(() => { load(); }, [load]);
  const update = async (r, st) => {
    try { await adminAPI.setRequest(r.id, st, open === r.id ? note : r.status_note || ""); load(); } catch (e) { setError(e.message); }
  };
  return (
    <div className="adm-stack">
      <div className="adm-toolbar">
        <label className="fld"><span>Service</span>
          <select id="rq-service" value={service} onChange={(e) => setService(e.target.value)}>
            <option value="">All services</option>
            {FORMS.forms.map((f) => <option key={f.id} value={f.id}>{f.en.title}</option>)}
          </select>
        </label>
        <label className="fld"><span>Status</span>
          <select id="rq-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            {[...STATUSES, "withdrawn"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
          </select>
        </label>
        <span className="adm-count">{rows.length} requests</span>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Ref</th><th>Service</th><th>Member</th><th>District</th><th>Submitted</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => {
              const form = formOf(r.service);
              return [
                <tr key={r.id}>
                  <td className="mono">{r.id}</td>
                  <td>{form?.en.title || r.service}</td>
                  <td>{r.name}<br /><small className="mono">{r.nv_id}</small>{r.phone && <><br /><a href={`tel:${r.phone}`}>{r.phone}</a></>}</td>
                  <td>{r.district || "—"}</td>
                  <td>{new Date(r.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</td>
                  <td>
                    <select id={`rq-${r.id}`} value={r.status} disabled={r.status === "withdrawn"} onChange={(e) => update(r, e.target.value)} aria-label={`Status of ${r.id}`}>
                      {(r.status === "withdrawn" ? ["withdrawn"] : STATUSES).map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                    </select>
                  </td>
                  <td className="adm-actions"><button type="button" className="btn btn-outline btn-sm" onClick={() => { setOpen(open === r.id ? null : r.id); setNote(r.status_note || ""); }}>{open === r.id ? "Close" : "Details"}</button></td>
                </tr>,
                open === r.id && (
                  <tr key={`${r.id}-d`}>
                    <td colSpan={7}>
                      <dl className="adm-dl">
                        {(form?.fields || []).filter((f) => r.data?.[f.name] !== undefined && r.data[f.name] !== "").map((f) => {
                          const v = r.data[f.name];
                          const shown = f.type === "select" ? f.options.find((o) => o.v === v)?.en || v
                            : f.type === "checks" ? (v || []).map((x) => f.options.find((o) => o.v === x)?.en || x).join(", ")
                              : f.type === "photo" ? <a href={photoUrl(v)} target="_blank" rel="noreferrer"><img src={photoUrl(v)} alt="" className="adm-thumb" /></a> : String(v);
                          return <div key={f.name}><dt>{f.en.label}</dt><dd>{shown}</dd></div>;
                        })}
                      </dl>
                      <label className="fld"><span>Note for the member (shown under “My requests”)</span>
                        <textarea id={`rq-note-${r.id}`} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
                      </label>
                      <button type="button" className="btn btn-green btn-sm" onClick={() => update(r, r.status)} disabled={r.status === "withdrawn"}>Save note</button>
                    </td>
                  </tr>
                ),
              ];
            })}
            {rows.length === 0 && <tr><td colSpan={7} className="adm-empty">No requests.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
