import { useEffect, useMemo, useState } from "react";
import { APrices } from "../../components/AgriIcons.jsx";
import { useLocation } from "react-router-dom";
import Mandi from "./Mandi.jsx";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { sevaiAPI } from "../../api/sevai.js";
import { ISearch } from "../../components/Icons.jsx";
import { DistrictSelect, SvPage, districtName, rupee } from "./common.jsx";
import { useSv } from "./strings.js";
import WidgetSlideshow from "../../components/WidgetSlideshow.jsx";
import { pair } from "../../i18n/dict.js";
import { localeOf } from "../../i18n/langs.js";

const CATS = ["vegetable", "fruit", "grain", "pulse", "oilseed", "spice", "fibre", "flower"];
const cap = (c) => `cat${c[0].toUpperCase()}${c.slice(1)}`;

// Market prices page: Agmarknet mandi prices for any state / district / market (default), and the
// Uzhavar Sandhai & local market prices the admin team enters.
export default function Prices() {
  const { base, t } = useI18n();
  const s = useSv(base);
  const location = useLocation();
  const [tab, setTab] = useState(location.state?.tab || "mandi");
  const pricesSlides = [
    {
      image: "photo-paddy.jpg",
      tag: base === "ta" ? "மண்டி விலை" : "Mandi Rates",
      title: base === "ta" ? "தினசரி தமிழக ஒழுங்குமுறை விற்பனைக்கூட விலை விபரம்" : "Daily Regulated Mandi Commodity Prices",
      sub: base === "ta" ? "நெல், உளுந்து, பருத்தி, நிலக்கடலை மற்றும் தானியங்களின் நேரடி வர்த்தக விலை." : "Live commodity arrivals, minimum, maximum and modal trading prices."
    },
    {
      image: "market/turmeric.jpg",
      tag: base === "ta" ? "உழவர் சந்தை" : "Farmers Market",
      title: base === "ta" ? "உழவர் சந்தை காய்கறி & பழங்கள் தினசரி விலை நிலவரம்" : "Uzhavar Sandhai Daily Fruit & Vegetable Rates",
      sub: base === "ta" ? "தக்காளி, வெங்காயம், உருளை மற்றும் பசுங்காய்கறிகளின் நேரடி விற்பனை விலை." : "Direct consumer pricing fixed daily across all district Uzhavar Sandhais."
    }
  ];

  return (
    <SvPage icon={APrices} image="gallery-fields.jpg" title={s.mPrices} lead={t("mdLead")}>
      {/* Slideshow at top of Mandi Prices */}
      <WidgetSlideshow slides={pricesSlides} ariaLabel="Mandi Prices Slideshow" />

      <div className="chips sv-chips" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "mandi"} className="chip-btn" onClick={() => setTab("mandi")}>{t("mdMandiTab")}</button>
        <button type="button" role="tab" aria-selected={tab === "local"} className="chip-btn" onClick={() => setTab("local")}>{t("mdLocalTab")}</button>
      </div>
      {tab === "mandi" ? <Mandi /> : <LocalPrices />}
    </SvPage>
  );
}

// Daily local market prices (min / max / modal) with the change from the previous day.
function LocalPrices() {
  const { base } = useI18n();
  const s = useSv(base);
  const [district, setDistrict] = useState("");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      sevaiAPI.prices({ district, category: cat, q }).then((r) => alive && setRows(r.prices || [])).catch((e) => alive && setError(e.message));
    }, 200);
    return () => { alive = false; clearTimeout(t); };
  }, [district, cat, q]);

  const date = useMemo(() => rows?.[0]?.price_date, [rows]);
  const fmtDate = (d) => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString(localeOf(base), { day: "numeric", month: "long", year: "numeric" }) : "");

  return (
    <section className="stack">
      <div className="sv-filters">
        <label className="sv-search"><ISearch size={18} /><span className="sr-only">{s.search}</span>
          <input id="pr-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${s.search} — ${s.commodity}, ${s.market}`} />
        </label>
        <label className="field sv-select"><span className="sr-only">{s.district}</span>
          <DistrictSelect id="pr-d" value={district} onChange={setDistrict} allLabel={s.allDistricts} />
        </label>
      </div>
      <div className="chips sv-chips" role="tablist" aria-label={s.category}>
        <button type="button" role="tab" aria-selected={cat === ""} className="chip-btn" onClick={() => setCat("")}>{s.all}</button>
        {CATS.map((c) => <button key={c} type="button" role="tab" aria-selected={cat === c} className="chip-btn" onClick={() => setCat(c)}>{s[cap(c)]}</button>)}
      </div>
      {date && <p className="sv-meta">{s.updatedOn}: {fmtDate(date)} · {s.pricesNote}</p>}
      {error && <p className="error">{error}</p>}
      {rows && rows.length === 0 && <div className="empty">{s.noPrices}</div>}
      {rows && rows.length > 0 && (
        <div className="sv-table-wrap">
          <table className="sv-table sv-prices">
            <thead><tr><th>{s.commodity}</th><th>{s.market}</th><th className="num">{s.minMax}</th><th className="num">{s.modal}</th><th className="num">{s.change}</th></tr></thead>
            <tbody>
              {rows.map((p) => {
                const ch = p.prev_price ? ((p.modal_price - p.prev_price) / p.prev_price) * 100 : 0;
                return (
                  <tr key={p.id}>
                    <td data-label={s.commodity}><strong>{pair(p.en, p.ta, base)}</strong><small>{base === "en" ? p.ta : p.en}</small></td>
                    <td data-label={s.market}>{pair(p.market_en, p.market_ta, base)}<small>{districtName(p.district, base)}</small></td>
                    <td data-label={s.minMax} className="num">{rupee(p.min_price, base)} – {rupee(p.max_price, base)}</td>
                    <td data-label={s.modal} className="num"><strong>{rupee(p.modal_price, base)}</strong><small>{s.per} {p.unit}</small></td>
                    <td data-label={s.change} className="num"><span className={`sv-chg ${ch > 0 ? "is-up" : ch < 0 ? "is-down" : ""}`}>{ch > 0 ? "▲" : ch < 0 ? "▼" : "•"} {Math.abs(ch).toFixed(1)}%</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
