import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { adminAPI } from "../api/admin.js";
import { vivasayamAPI } from "../api/vivasayam.js";
import { vivImg } from "../data/content.js";
import { IClose, IEdit } from "../components/Icons.jsx";
import INDIA from "../data/india-cities.json";

const CITY_NAMES = INDIA.cities.map((c) => c.name);

// Editor for the content shown on the Vivasayam (Farming) and Book My Slot pages.
// Every field maps 1:1 to the objects in public/vivasayam/js/data.js.
const LANG_FIELDS = {
  kurals: { ta: [["line1", "Line 1"], ["line2", "Line 2"], ["porul", "Meaning (பொருள்)", true]], en: [["verse", "Verse", true], ["meaning", "Meaning", true]] },
  slides: { both: [["title", "Title"], ["sub", "Subtitle"]] },
  categories: { both: [["title", "Title"], ["description", "Description", true]] },
  topics: { both: [["title", "Title"], ["content", "Content (HTML: <ul><li><b>…</b> …</li></ul>)", "html"]] },
  services: { both: [["title", "Title"], ["description", "Description", true]] },
  listings: { both: [["name", "Name"], ["phone", "Phone"], ["address", "Address", true], ["timing", "Timing"], ["services", "Services / items", true]] },
};
const EXTRA = { slides: ["image", "tag"], categories: ["image"], services: ["icon", "image"], topics: ["category_id"], listings: ["service_id", "cities"] };
const TABS = [
  ["categories", "Categories"], ["topics", "Guide topics"], ["services", "Book My Slot services"], ["listings", "Service centres"],
  ["slides", "Slider"], ["kurals", "Thirukkural"],
];
const SINGULAR = { categories: "category", topics: "guide topic", services: "service", listings: "service centre", slides: "slide", kurals: "kural" };
const keyOf = (entity) => (entity === "kurals" ? "kural_no" : "id");
const titleOf = (entity, r, lang = "en") => {
  const o = r[lang] || {};
  return entity === "kurals" ? (lang === "ta" ? o.line1 : o.verse) : entity === "listings" ? o.name : o.title;
};

function Editor({ entity, row, isNew, parents, onClose, onSaved }) {
  const [f, setF] = useState(() => JSON.parse(JSON.stringify(row)));
  const [id, setId] = useState(row[keyOf(entity)] ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const spec = LANG_FIELDS[entity];
  const fieldsFor = (lang) => spec.both || spec[lang];
  const setLang = (lang, k) => (e) => setF((x) => ({ ...x, [lang]: { ...(x[lang] || {}), [k]: e.target.value } }));
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setError("");
    try { const r = await adminAPI.upload(file); setF((x) => ({ ...x, image: r.url })); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const { [keyOf(entity)]: _omit, updated_at: _u, citiesText, ...body } = f;
      if (entity === "listings") body.cities = (citiesText ?? (f.cities || []).join(",")).split(",").map((c) => c.trim()).filter(Boolean);
      await adminAPI.saveContent(entity, String(id).trim(), { ...body, sort: Number(f.sort) || 0 });
      onSaved();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="modal">
      <form className="modal__box adm-editor" role="dialog" aria-modal="true" aria-labelledby="adm-ed-title" onSubmit={save}>
        <div className="modal__top">
          <h2 id="adm-ed-title">{isNew ? "Add" : "Edit"} {SINGULAR[entity]}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><IClose /></button>
        </div>
        <div className="adm-grid2">
          <label className="fld"><span>{entity === "kurals" ? "Kural number" : "ID (a-z, 0-9, - _)"}</span>
            <input id="ed-id" type={entity === "kurals" ? "number" : "text"} value={id} disabled={!isNew} onChange={(e) => setId(e.target.value)} required />
          </label>
          <label className="fld"><span>Order</span><input id="ed-sort" type="number" value={f.sort ?? 0} onChange={set("sort")} /></label>
          {(EXTRA[entity] || []).map((k) => (
            k === "cities" ? (
              <label key={k} className="fld adm-span2"><span>Cities for the Book My Slot filter (comma-separated; leave empty if it serves every location)</span>
                <input id="ed-cities" type="text" list="adm-city-list" value={f.citiesText ?? (f.cities || []).join(", ")}
                  onChange={(e) => setF((x) => ({ ...x, citiesText: e.target.value }))} placeholder="e.g. Kumbakonam, Thanjavur" />
                <datalist id="adm-city-list">{CITY_NAMES.map((c) => <option key={c} value={c} />)}</datalist>
              </label>
            ) : k === "category_id" || k === "service_id" ? (
              <label key={k} className="fld"><span>{k === "category_id" ? "Category" : "Service"}</span>
                <select id={`ed-${k}`} value={f[k] || ""} onChange={set(k)} required>
                  <option value="" disabled>Choose…</option>
                  {parents.map((p) => <option key={p.id} value={p.id}>{p.en?.title} — {p.ta?.title}</option>)}
                </select>
              </label>
            ) : (
              <label key={k} className="fld"><span>{k === "image" ? "Image path or URL" : k === "icon" ? "Icon (emoji)" : "Tag"}</span>
                <input id={`ed-${k}`} type="text" value={f[k] || ""} onChange={set(k)} />
              </label>
            )
          ))}
        </div>
        {"image" in (f || {}) || (EXTRA[entity] || []).includes("image") ? (
          <div className="adm-img">
            {f.image && <img src={vivImg(f.image)} alt="" />}
            <label className="btn btn-outline btn-sm">Upload new image<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} /></label>
          </div>
        ) : null}
        <div className="adm-langs">
          {["ta", "en"].map((lang) => (
            <fieldset key={lang} className="adm-lang">
              <legend>{lang === "ta" ? "தமிழ் (Tamil)" : "English"}</legend>
              {fieldsFor(lang).map(([k, label, multi]) => (
                <label key={k} className="fld"><span>{label}</span>
                  {multi ? <textarea id={`ed-${lang}-${k}`} rows={multi === "html" ? 8 : 3} className={multi === "html" ? "mono" : ""} value={f[lang]?.[k] || ""} onChange={setLang(lang, k)} />
                    : <input id={`ed-${lang}-${k}`} type="text" value={f[lang]?.[k] || ""} onChange={setLang(lang, k)} />}
                </label>
              ))}
            </fieldset>
          ))}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal__buttons">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-green" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </div>
  );
}

export default function AdminContent() {
  const [entity, setEntity] = useState("categories");
  const [rows, setRows] = useState([]);
  const [parents, setParents] = useState([]);
  const [q, setQ] = useState("");
  const [parentFilter, setParentFilter] = useState("");
  const [editing, setEditing] = useState(null); // { row, isNew }
  const [confirmDel, setConfirmDel] = useState(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await adminAPI.content(entity);
      setRows(r.items || []);
      if (entity === "topics" || entity === "listings") {
        const p = await adminAPI.content(entity === "topics" ? "categories" : "services");
        setParents(p.items || []);
      } else setParents([]);
      setError("");
    } catch (e) { setError(e.message); }
  }, [entity]);
  useEffect(() => { setQ(""); setParentFilter(""); load(); }, [load]);

  const parentKey = entity === "topics" ? "category_id" : entity === "listings" ? "service_id" : null;
  const shown = useMemo(() => rows.filter((r) => {
    const hay = `${r[keyOf(entity)]} ${titleOf(entity, r, "en")} ${titleOf(entity, r, "ta")}`.toLowerCase();
    return hay.includes(q.toLowerCase()) && (!parentFilter || r[parentKey] === parentFilter);
  }), [rows, q, parentFilter, entity, parentKey]);

  const blank = () => ({ sort: rows.length, en: {}, ta: {}, ...(parentKey ? { [parentKey]: parentFilter || "" } : {}), ...(["slides", "categories", "services"].includes(entity) ? { image: "" } : {}) });
  const afterChange = (msg) => { vivasayamAPI.clear(); setEditing(null); setConfirmDel(null); setToast(msg); load(); setTimeout(() => setToast(""), 2500); };

  const del = async () => {
    try { await adminAPI.deleteContent(entity, confirmDel[keyOf(entity)]); afterChange("Deleted."); } catch (e) { setError(e.message); setConfirmDel(null); }
  };

  return (
    <div className="adm-stack">
      <div className="adm-tabs" role="tablist">
        {TABS.map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={entity === k} className="adm-tab" onClick={() => setEntity(k)}>{label}</button>)}
      </div>
      <div className="adm-toolbar">
        <label className="fld adm-search"><span className="sr-only">Search</span><input id="adm-c-q" type="search" placeholder="Search by ID or title" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        {parentKey && (
          <label className="fld"><span className="sr-only">Filter</span>
            <select id="adm-c-parent" value={parentFilter} onChange={(e) => setParentFilter(e.target.value)}>
              <option value="">All {entity === "topics" ? "categories" : "services"}</option>
              {parents.map((p) => <option key={p.id} value={p.id}>{p.en?.title}</option>)}
            </select>
          </label>
        )}
        <span className="adm-count">{shown.length} of {rows.length}</span>
        <Link to={entity === "services" || entity === "listings" ? "/book-slot" : "/farming"} className="btn btn-outline btn-sm">Preview page</Link>
        <button type="button" className="btn btn-green btn-sm" onClick={() => setEditing({ row: blank(), isNew: true })}>+ Add</button>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
      {error && <p className="error">{error}</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>#</th>{["slides", "categories", "services"].includes(entity) && <th>Image</th>}<th>ID</th><th>English</th><th>தமிழ்</th>{parentKey && <th>{entity === "topics" ? "Category" : "Service"}</th>}<th /></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r[keyOf(entity)]}>
                <td className="mono">{r.sort}</td>
                {["slides", "categories", "services"].includes(entity) && <td><img className="adm-thumb" src={vivImg(r.image)} alt="" />{r.icon && <span className="adm-icon">{r.icon}</span>}</td>}
                <td className="mono">{r[keyOf(entity)]}</td>
                <td>{titleOf(entity, r, "en")}</td>
                <td>{titleOf(entity, r, "ta")}</td>
                {parentKey && <td className="mono">{r[parentKey]}</td>}
                <td className="adm-actions">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing({ row: r, isNew: false })}><IEdit size={15} /> Edit</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmDel(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={7} className="adm-empty">Nothing here yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {editing && <Editor entity={entity} row={editing.row} isNew={editing.isNew} parents={parents} onClose={() => setEditing(null)} onSaved={() => afterChange("Saved. The app shows the change straight away.")} />}
      {confirmDel && (
        <div className="modal">
          <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="adm-del">
            <h2 id="adm-del">Delete “{titleOf(entity, confirmDel)}”?</h2>
            <p className="modal__lead">{entity === "categories" ? "Its guide topics are deleted too. " : entity === "services" ? "Its service centres are deleted too. " : ""}This cannot be undone.</p>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setConfirmDel(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={del}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
