import { useCallback, useEffect, useMemo, useState } from "react";
import { adminAPI } from "../api/admin.js";
import { IClose, IEdit } from "../components/Icons.jsx";

// Uzhavar Sevai for administrators: market prices, seed & fertilizer stock, schemes, announcements,
// scheme applications (status) and Ask-an-expert questions (answer as the agri desk).
const today = () => new Date().toISOString().slice(0, 10);
const F = {
  prices: {
    label: "Market prices", key: "id", show: [["en", "Commodity"], ["market_en", "Market"], ["district", "District"], ["modal_price", "Modal ₹"], ["unit", "Unit"], ["price_date", "Date"]],
    fields: [["commodity", "Key (e.g. tomato)"], ["en", "Name (English)"], ["ta", "Name (Tamil)"], ["category", "Category", ["vegetable", "fruit", "grain", "pulse", "oilseed", "spice", "fibre", "flower"]],
      ["unit", "Unit (kg / quintal / nut)"], ["market", "Market key"], ["market_en", "Market (English)"], ["market_ta", "Market (Tamil)"], ["district", "District"],
      ["min_price", "Min ₹", "num"], ["max_price", "Max ₹", "num"], ["modal_price", "Modal ₹", "num"], ["prev_price", "Previous modal ₹", "num"], ["price_date", "Price date", "date"]],
    blank: () => ({ category: "vegetable", unit: "kg", price_date: today() }),
  },
  stock: {
    label: "Seed & fertilizer stock", key: "id", show: [["outlet", "Outlet"], ["district", "District"], ["item_type", "Type"], ["item", "Item"], ["variety", "Variety"], ["quantity", "Qty"], ["unit", "Unit"]],
    fields: [["outlet", "Outlet name"], ["outlet_type", "Outlet type", ["government", "cooperative", "private"]], ["district", "District"], ["block", "Block"], ["phone", "Phone"],
      ["item_type", "Type", ["seed", "fertilizer"]], ["item", "Item"], ["variety", "Variety / pack"], ["quantity", "Quantity", "num"], ["unit", "Unit"]],
    blank: () => ({ outlet_type: "government", item_type: "fertilizer", unit: "bag", quantity: 0 }),
  },
  schemes: {
    label: "Schemes", key: "id", textKey: true, show: [["id", "ID"], ["level", "Level"], ["en.title", "Title"], ["department", "Department"], ["checked_on", "Checked"], ["verify", "Check flag"], ["active", "Active"]],
    fields: [["id", "ID (a-z, 0-9, -)"], ["level", "Level", ["central", "state"]], ["sort", "Order", "num"], ["category", "Category"], ["department", "Department"], ["link", "Official link"],
      ["checked_on", "Information checked on", "date"], ["verify", "Show “Check before applying”", "bool"], ["active", "Active", "bool"]],
    lang: ["title", "summary", "benefit", "eligibility", "documents", "how", "note"],
    blank: () => ({ active: true, level: "state", sort: 0, verify: false, checked_on: today(), en: {}, ta: {} }),
  },
  directory: {
    label: "Directory", key: "id", show: [["kind", "List"], ["data.name", "Name"], ["district", "District"], ["data.phone", "Phone"], ["sample", "Sample"], ["active", "Active"]],
    fields: [["kind", "List", ["officer", "vet", "fpo", "reservoir", "organic"]], ["district", "District (empty = all)"], ["sort", "Order", "num"], ["sample", "Sample entry", "bool"], ["active", "Active", "bool"]],
    dataFields: [["name", "Name"], ["role", "Role / type"], ["place", "Place / office"], ["phone", "Phone"], ["visit_days", "Visit days (officers)"], ["products", "Products (FPO / organic)"],
      ["level", "Water level (reservoirs)"], ["storage", "Storage"], ["inflow", "Inflow"], ["outflow", "Outflow"], ["as_on", "Level as on", "date"], ["note", "Note"]],
    blank: () => ({ kind: "officer", district: "", sort: 0, sample: false, active: true, data: {} }),
  },
  announcements: {
    label: "Announcements", key: "id", textKey: true, show: [["id", "ID"], ["en.title", "Title"], ["kind", "Kind"], ["active", "Active"]],
    fields: [["id", "ID (a-z, 0-9, -)"], ["kind", "Kind", ["weather", "scheme", "event", "market"]], ["link", "Link"], ["active", "Active", "bool"]],
    lang: ["title", "body"],
    blank: () => ({ kind: "event", active: true, en: {}, ta: {} }),
  },
};
const get = (r, path) => path.split(".").reduce((o, k) => (o ? o[k] : undefined), r);

function Editor({ entity, row, isNew, onClose, onSaved }) {
  const spec = F[entity];
  const [f, setF] = useState(() => JSON.parse(JSON.stringify(row)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    const body = {};
    for (const [k, , type] of spec.fields) {
      if (k === "id" && !isNew) continue;
      let v = f[k];
      if (type === "num") v = v === "" || v === undefined || v === null ? null : Number(v);
      if (type === "bool") v = !!v;
      body[k] = v ?? (type === "num" ? null : "");
    }
    if (spec.lang) {
      body.en = f.en || {}; body.ta = f.ta || {};
      // Hindi, Kannada, Malayalam: optional — when left empty the app translates the English text.
      for (const lg of ["hi", "kn", "ml"]) body[lg] = f[lg] && Object.values(f[lg]).some((x) => String(x || "").trim()) ? f[lg] : null;
    }
    if (spec.dataFields) body.data = f.data || {};
    try {
      await adminAPI.saveSevai(entity, isNew ? (spec.textKey ? f.id : "") : row[spec.key], body);
      onSaved();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="modal">
      <form className="modal__box adm-editor" role="dialog" aria-modal="true" aria-labelledby="sv-ed" onSubmit={save}>
        <div className="modal__top">
          <h2 id="sv-ed">{isNew ? "Add" : "Edit"} — {spec.label}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><IClose /></button>
        </div>
        <div className="adm-grid2">
          {spec.fields.map(([k, label, type]) => (
            <label key={k} className="fld"><span>{label}</span>
              {Array.isArray(type) ? (
                <select id={`sv-${k}`} value={f[k] ?? ""} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))}>{type.map((o) => <option key={o} value={o}>{o}</option>)}</select>
              ) : type === "bool" ? (
                <select id={`sv-${k}`} value={f[k] ? "1" : "0"} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value === "1" }))}><option value="1">Yes</option><option value="0">No</option></select>
              ) : (
                <input id={`sv-${k}`} type={type === "num" ? "number" : type === "date" ? "date" : "text"} step="any" value={f[k] ?? ""} disabled={k === "id" && !isNew}
                  onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))} />
              )}
            </label>
          ))}
        </div>
        {spec.dataFields && (
          <div className="adm-grid2">
            {spec.dataFields.map(([k, label, type]) => (
              <label key={k} className="fld"><span>{label}</span>
                <input id={`sv-data-${k}`} type={type === "date" ? "date" : "text"} value={f.data?.[k] ?? ""} onChange={(e) => setF((x) => ({ ...x, data: { ...(x.data || {}), [k]: e.target.value } }))} />
              </label>
            ))}
          </div>
        )}
        {spec.lang && (
          <div className="adm-langs">
            {["ta", "en", "hi", "kn", "ml"].map((lg) => (
              <fieldset key={lg} className={`adm-lang${["hi", "kn", "ml"].includes(lg) ? " adm-lang--extra" : ""}`}>
                <legend>{{ ta: "தமிழ் (Tamil)", en: "English", hi: "हिन्दी (Hindi) — optional", kn: "ಕನ್ನಡ (Kannada) — optional", ml: "മലയാളം (Malayalam) — optional" }[lg]}</legend>
                {spec.lang.map((k) => (
                  <label key={k} className="fld"><span>{k[0].toUpperCase() + k.slice(1)}</span>
                    {k === "title" ? <input id={`sv-${lg}-${k}`} value={f[lg]?.[k] || ""} onChange={(e) => setF((x) => ({ ...x, [lg]: { ...(x[lg] || {}), [k]: e.target.value } }))} />
                      : <textarea id={`sv-${lg}-${k}`} rows={2} value={f[lg]?.[k] || ""} onChange={(e) => setF((x) => ({ ...x, [lg]: { ...(x[lg] || {}), [k]: e.target.value } }))} />}
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal__buttons">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-green" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </div>
  );
}

function DataTab({ entity }) {
  const spec = F[entity];
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [del, setDel] = useState(null);
  const load = useCallback(() => adminAPI.sevai(entity).then((r) => { setRows(r.items || []); setError(""); }).catch((e) => setError(e.message)), [entity]);
  useEffect(() => { setQ(""); load(); }, [load]);
  const shown = useMemo(() => rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q.toLowerCase())), [rows, q]);
  const fmt = (v) => (v === true ? "Yes" : v === false ? "No" : v === null || v === undefined || v === "" ? "—" : String(v).slice(0, 10) === String(v) ? String(v) : String(v));
  return (
    <>
      <div className="adm-toolbar">
        <label className="fld adm-search"><span className="sr-only">Search</span><input id={`sv-q-${entity}`} type="search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <span className="adm-count">{shown.length} of {rows.length}</span>
        <button type="button" className="btn btn-green btn-sm" onClick={() => setEditing({ row: spec.blank(), isNew: true })}>+ Add</button>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr>{spec.show.map(([, l]) => <th key={l}>{l}</th>)}<th /></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r[spec.key]}>
                {spec.show.map(([k]) => <td key={k}>{fmt(get(r, k))}</td>)}
                <td className="adm-actions">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing({ row: r, isNew: false })}><IEdit size={15} /> Edit</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => setDel(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={spec.show.length + 1} className="adm-empty">Nothing here yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {editing && <Editor entity={entity} row={editing.row} isNew={editing.isNew} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
      {del && (
        <div className="modal">
          <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="sv-del">
            <h2 id="sv-del">Delete this entry?</h2>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setDel(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={async () => { try { await adminAPI.deleteSevai(entity, del[spec.key]); } catch (e) { setError(e.message); } setDel(null); load(); }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ApplicationsTab() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const load = useCallback(() => adminAPI.list("applications").then((r) => setRows(r.items || [])).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const setStatus = async (a, status) => {
    const note = status === "rejected" || status === "approved" ? window.prompt("Note for the farmer (optional)", a.status_note || "") ?? a.status_note : a.status_note;
    try { await adminAPI.setApplication(a.id, status, note || ""); load(); } catch (e) { setError(e.message); }
  };
  return (
    <>
      {error && <p className="error">{error}</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Ref</th><th>Scheme</th><th>Farmer</th><th>Phone</th><th>District</th><th>Land</th><th>Crop</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td className="mono">{a.id}</td><td>{a.scheme}</td><td>{a.name}<br /><small className="mono">{a.nv_id}</small></td><td>{a.phone}</td><td>{a.district}</td>
                <td>{a.land_acres ?? "—"}</td><td>{a.crop || "—"}</td>
                <td>
                  <select id={`app-${a.id}`} value={a.status} onChange={(e) => setStatus(a, e.target.value)} aria-label={`Status of ${a.id}`}>
                    {["submitted", "under_review", "approved", "rejected"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} className="adm-empty">No applications yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function QuestionsTab() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [answering, setAnswering] = useState(null);
  const [text, setText] = useState("");
  const load = useCallback(() => adminAPI.list("questions").then((r) => setRows(r.items || [])).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  return (
    <>
      {error && <p className="error">{error}</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>ID</th><th>Question</th><th>Crop</th><th>By</th><th>Answers</th><th /></tr></thead>
          <tbody>
            {rows.map((q) => (
              <tr key={q.id}>
                <td className="mono">{q.id}</td><td className="adm-wrap"><strong>{q.title}</strong><br /><small>{q.body}</small></td><td>{q.crop || "—"}</td>
                <td className="mono">{q.nv_id}</td><td>{q.answers}{q.expert_answered ? " ✓ desk" : ""}</td>
                <td className="adm-actions">
                  <button type="button" className="btn btn-green btn-sm" onClick={() => { setAnswering(q); setText(""); }}>Answer</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={async () => { if (window.confirm("Delete this question and its answers?")) { try { await adminAPI.remove("questions", q.id); load(); } catch (e) { setError(e.message); } } }}>Delete</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="adm-empty">No questions yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {answering && (
        <div className="modal">
          <form className="modal__box" role="dialog" aria-modal="true" aria-labelledby="ans-t" onSubmit={async (e) => { e.preventDefault(); try { await adminAPI.answerQuestion(answering.id, text); setAnswering(null); load(); } catch (err) { setError(err.message); } }}>
            <h2 id="ans-t">Answer as the Namma Vivasayee Agri Desk</h2>
            <p className="modal__lead"><strong>{answering.title}</strong></p>
            <label className="fld"><span>Answer</span><textarea id="ans-body" rows={6} value={text} onChange={(e) => setText(e.target.value)} /></label>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setAnswering(null)}>Cancel</button>
              <button type="submit" className="btn btn-green" disabled={!text.trim()}>Post answer</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

const TABS = [["prices", "Local market prices"], ["mandi", "Mandi prices source"], ["stock", "Seed & fertilizer stock"], ["schemes", "Schemes"], ["applications", "Applications"],
  ["questions", "Ask an expert"], ["announcements", "Announcements"], ["directory", "Directory"]];

function MandiTab() {
  const [st, setSt] = useState(null);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => adminAPI.mandiStatus().then(setSt).catch((e) => setMsg(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const run = async () => { setMsg(""); try { await adminAPI.mandiImport(); setMsg("Import started. It runs in the background; refresh in a few minutes."); } catch (e) { setMsg(e.message); } };
  const last = st?.status;
  return (
    <div className="adm-stack">
      {st?.demo !== false ? (
        <p className="adm-note"><strong>Demo prices.</strong> Mandi prices come from a sample CSV file (<code>MANDI_DEMO_CSV</code>, or the built-in
          sample), not from Agmarknet — they are not real market prices, and every price screen says so. The newest date in the file is shown
          as today and missing days of the last week are filled in for the charts. To use real prices later set <code>MANDI_SOURCE=agmarknet</code>
          and <code>DATA_GOV_IN_API_KEY</code> in backend/.env.</p>
      ) : (
        <p className="adm-note">Prices come from Agmarknet (data.gov.in) automatically every few hours
          {st?.states?.length ? <> (states: {st.states.join(", ")})</> : <> (all India)</>}. The last {7} days are kept in Redis for the farmer dashboards.</p>
      )}
      <div className="adm-toolbar">
        <span className="adm-count">{st ? (st.demo !== false ? `Demo data${st.status?.file ? ` — ${st.status.file}` : ""}` : "Agmarknet (live)") : "…"}</span>
        <button type="button" className="btn btn-green btn-sm" onClick={run} disabled={!st?.configured}>{st?.demo !== false ? "Reload demo file" : "Import now"}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={load}>Refresh</button>
      </div>
      {last && <p className="adm-note">Last run: {last.started} · {last.rows} rows · {last.dates} dates · {last.seconds}s{last.error ? ` · error: ${last.error}` : ""}</p>}
      {msg && <p className="error">{msg}</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Arrival date</th><th>Rows</th><th>States</th><th>Markets</th></tr></thead>
          <tbody>
            {(st?.days || []).map((d) => <tr key={d.d}><td>{String(d.d).slice(0, 10)}</td><td>{d.n}</td><td>{d.states}</td><td>{d.markets}</td></tr>)}
            {st && !(st.days || []).length && <tr><td colSpan={4} className="adm-empty">No prices imported yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminSevai() {
  const [tab, setTab] = useState("prices");
  return (
    <div className="adm-stack">
      <div className="adm-tabs" role="tablist">
        {TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className="adm-tab" onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === "applications" ? <ApplicationsTab /> : tab === "questions" ? <QuestionsTab /> : tab === "mandi" ? <MandiTab /> : <DataTab key={tab} entity={tab} />}
    </div>
  );
}
