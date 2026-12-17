import { useEffect, useState } from "react";
import { ASack } from "../../components/AgriIcons.jsx";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { sevaiAPI } from "../../api/sevai.js";
import { IPhone, IPin, ISearch } from "../../components/Icons.jsx";
import { DistrictSelect, SvPage, districtName } from "./common.jsx";
import { useSv } from "./strings.js";

// Seed & fertilizer stock at government, co-operative and private outlets (Uzhavan-style input availability).
export default function Stock() {
  const { base } = useI18n();
  const s = useSv(base);
  const [district, setDistrict] = useState("");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState(null);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => sevaiAPI.stock({ district, type, q }).then((r) => alive && setRows(r.stock || [])).catch(() => alive && setRows([])), 200);
    return () => { alive = false; clearTimeout(t); };
  }, [district, type, q]);

  // Group by outlet.
  const outlets = [];
  for (const r of rows || []) {
    let o = outlets.find((x) => x.outlet === r.outlet);
    if (!o) outlets.push((o = {
      outlet: r.outlet,
      outlet_type: r.outlet_type,
      district: r.district,
      block: r.block,
      phone: r.phone,
      maps_url: r.maps_url,
      is_godown: r.is_godown || /godown|warehouse|tnwc|cwc|tanfed/i.test(r.outlet),
      items: []
    }));
    o.items.push(r);
  }
  const ot = { government: s.otGovernment, cooperative: s.otCooperative, private: s.otPrivate };

  return (
    <SvPage icon={ASack} image="photo-soil.jpg" title={s.mStock} lead={s.mStockD}>
      <div className="sv-card tnau-banner" style={{ background: "linear-gradient(135deg, #064e3b 0%, #047857 100%)", color: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", padding: "16px 20px" }}>
        <div>
          <strong style={{ fontSize: "16px", display: "block" }}>{base === "ta" ? "தமிழ்நாடு வேளாண்மைப் பல்கலைக்கழகம் — TNAU AgriCart" : "Tamil Nadu Agricultural University — TNAU AgriCart"}</strong>
          <span style={{ fontSize: "13.5px", opacity: 0.9 }}>{base === "ta" ? "அரசு சான்றளிக்கப்பட்ட விதைகள், தென்னை டானிக், பயறு ஒண்டர் மற்றும் உயிர் உரங்களை இணையதளம் மூலம் நேரடியாகப் பெறுங்கள்." : "Order certified TNAU seeds, coconut tonic, pulse wonder & bio-fertilizers directly from the official portal."}</span>
        </div>
        <a className="btn btn-sm" href="https://www.tnauagricart.com" target="_blank" rel="noreferrer" style={{ background: "#facc15", color: "#78350f", fontWeight: "700", border: 0, textDecoration: "none" }}>
          {base === "ta" ? "TNAU அக்ரி கார்ட் (tnauagricart.com) ↗" : "TNAU AgriCart (tnauagricart.com) ↗"}
        </a>
      </div>
      <div className="sv-filters">
        <label className="sv-search"><ISearch size={18} /><span className="sr-only">{s.search}</span>
          <input id="st-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${s.search} — Urea, DAP, ADT 53, Godown…`} />
        </label>
        <label className="field sv-select"><span className="sr-only">{s.district}</span>
          <DistrictSelect id="st-d" value={district} onChange={setDistrict} allLabel={s.allDistricts} />
        </label>
      </div>
      <div className="chips sv-chips" role="tablist">
        {[
          ["", s.all],
          ["seed", s.seeds],
          ["fertilizer", s.fertilizers],
          ["godown", base === "ta" ? "சேமிப்புக் கிடங்குகள்" : "Warehouses & Godowns"]
        ].map(([v, l]) => (
          <button key={v} type="button" role="tab" aria-selected={type === v} className="chip-btn" onClick={() => setType(v)}>{l}</button>
        ))}
      </div>
      <p className="sv-meta">{s.stockNote}</p>
      {rows && outlets.length === 0 && <div className="empty">{s.noStock}</div>}
      <div className="sv-grid">
        {outlets.map((o) => (
          <article key={o.outlet} className="sv-card sv-outlet">
            <header>
              <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                <span className={`sv-badge sv-badge--${o.outlet_type}`}>{ot[o.outlet_type] || o.outlet_type}</span>
                {o.is_godown && (
                  <span className="sv-badge" style={{ background: "#ede9fe", color: "#6b21a8", border: "1px solid #ddd6fe" }}>
                    {base === "ta" ? "சேமிப்புக் கிடங்கு" : "Warehouse / Godown"}
                  </span>
                )}
              </div>
              <h3>{o.outlet}</h3>
              <p className="sv-muted"><IPin size={14} /> {o.block ? `${o.block}, ` : ""}{districtName(o.district, base)}</p>
            </header>
            <ul className="sv-items">
              {o.items.map((it) => (
                <li key={it.id}>
                  <span><strong>{it.item}</strong>{it.variety && <small>{it.variety}</small>}</span>
                  {Number(it.quantity) > 0
                    ? <span className="sv-qty is-in">{s.inStock}: {Number(it.quantity).toLocaleString("en-IN")} {it.unit}</span>
                    : <span className="sv-qty is-out">{s.outOfStock}</span>}
                </li>
              ))}
            </ul>
            <div className="sv-actions" style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" }}>
              {o.phone && <a className="btn btn-outline btn-sm" href={`tel:${o.phone.replace(/[^\d+]/g, "")}`}><IPhone size={15} /> {s.call} <span className="notranslate" translate="no">{o.phone}</span></a>}
              <a
                className="btn btn-outline btn-sm"
                href={o.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.outlet}, ${o.block ? o.block + ", " : ""}${o.district}, Tamil Nadu`)}`}
                target="_blank"
                rel="noreferrer"
                style={{ borderColor: "#0284c7", color: "#0369a1", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "4px" }}
              >
                <IPin size={14} /> {base === "ta" ? "வரைபடம் (Maps) ↗" : "Maps Location ↗"}
              </a>
            </div>
          </article>
        ))}
      </div>
    </SvPage>
  );
}
