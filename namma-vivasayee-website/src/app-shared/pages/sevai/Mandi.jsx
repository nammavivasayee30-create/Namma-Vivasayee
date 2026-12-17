import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { localeOf } from "../../i18n/langs.js";
import { mandiAPI } from "../../api/uzhavan.js";
import { commodityInfo, commodityName, perKg } from "../../lib/commodity.js";
import { ISearch } from "../../components/Icons.jsx";
import PriceChart, { SERIES_COLORS } from "../../components/PriceChart.jsx";
import { tx } from "../../i18n/dict.js";

// Agmarknet mandi prices: state → district → market, vegetables / fruits / other, ₹ per kg or per quintal,
// change from the previous arrival day, and a 7-day trend for any row.
export const fmtMoney = (v, lang, digits = 0) => (v == null ? "—" : `₹${Number(v).toLocaleString(localeOf(lang), { maximumFractionDigits: digits, minimumFractionDigits: 0 })}`);
export const fmtDay = (d, lang, short) => new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString(localeOf(lang), short ? { day: "numeric", month: "short" } : { weekday: "short", day: "numeric", month: "long", year: "numeric" });

export default function Mandi() {
  const { t, base } = useI18n();
  const [meta, setMeta] = useState(null);
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [market, setMarket] = useState("");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [unit, setUnit] = useState("kg");
  const [rows, setRows] = useState(null);
  const [live, setLive] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);

  useEffect(() => {
    mandiAPI.meta().then((r) => {
      setMeta(r.meta || {});
      setLive(!!r.live);
      const states = r.meta?.states || [];
      setState(states.includes("Tamil Nadu") ? "Tamil Nadu" : states[0] || "");
    }).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!meta) return undefined;
    let alive = true;
    const tm = setTimeout(() => {
      mandiAPI.prices({ state, district, market, q }).then((r) => { if (alive) { setRows(r.prices || []); setLive(!!r.live); } }).catch((e) => alive && setError(e.message));
    }, 200);
    return () => { alive = false; clearTimeout(tm); };
  }, [meta, state, district, market, q]);

  const districts = (meta?.districts || {})[state] || [];
  const markets = (meta?.markets || {})[`${state}|${district}`] || [];
  const shown = useMemo(() => (rows || []).filter((r) => !cat || commodityInfo(r.commodity).cat === cat), [rows, cat]);
  const conv = (v) => (unit === "kg" ? perKg(v) : v);
  const digits = unit === "kg" ? 1 : 0;
  const latest = shown[0]?.date || meta?.latest;

  return (
    <section className="stack md">
      <div className="sv-filters md-filters">
        <label className="field sv-select"><span>{t("mdState")}</span>
          <select id="md-state" value={state} onChange={(e) => { setState(e.target.value); setDistrict(""); setMarket(""); }}>
            {(meta?.states || []).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="field sv-select"><span>{t("mdDistrict")}</span>
          <select id="md-district" value={district} onChange={(e) => { setDistrict(e.target.value); setMarket(""); }}>
            <option value="">{t("mdAllDistricts")}</option>
            {districts.map((d) => <option key={d} value={d}>{tx(d, base)}</option>)}
          </select>
        </label>
        <label className="field sv-select"><span>{t("mdMarket")}</span>
          <select id="md-market" value={market} onChange={(e) => setMarket(e.target.value)} disabled={!district}>
            <option value="">{t("mdAllMarkets")}</option>
            {markets.map((mk) => <option key={mk} value={mk}>{tx(mk, base)}</option>)}
          </select>
        </label>
        <label className="sv-search md-search"><ISearch size={18} /><span className="sr-only">{t("mdSearch")}</span>
          <input id="md-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("mdSearch")} />
        </label>
      </div>
      <div className="md-bar">
        <div className="chips sv-chips" role="tablist">
          {[["", "mdAll"], ["veg", "mdVeg"], ["fruit", "mdFruit"], ["other", "mdOther"]].map(([c, k]) => (
            <button key={c} type="button" role="tab" aria-selected={cat === c} className="chip-btn" onClick={() => setCat(c)}>{t(k)}</button>
          ))}
        </div>
        <div className="sv-seg" role="radiogroup" aria-label={t("mdUnit")}>
          <span className="sv-seg__label">{t("mdUnit")}</span>
          {[["kg", "mdPerKg"], ["quintal", "mdPerQtl"]].map(([v, k]) => <button key={v} type="button" role="radio" aria-checked={unit === v} onClick={() => setUnit(v)}>{t(k)}</button>)}
        </div>
      </div>
      {latest && <p className="sv-meta">{t("mdArrival")}: {fmtDay(latest, base)} · {t("mdModalHelp")}</p>}
      {error && <p className="error">{error}</p>}
      {rows && shown.length === 0 && <div className="empty">{t("mdNone")}</div>}
      {shown.length > 0 && (
        <div className="sv-table-wrap">
          <table className="sv-table sv-prices md-table">
            <thead><tr><th>{t("mdCommodity")}</th><th>{t("mdMarket")}</th><th className="num">{t("mdMin")} – {t("mdMax")}</th><th className="num">{t("mdModal")}</th><th className="num">{t("mdChange")}</th><th><span className="sr-only">{t("mdTrend")}</span></th></tr></thead>
            <tbody>
              {shown.map((p) => {
                const id = `${p.market}|${p.commodity}|${p.variety}`;
                const ch = p.prev ? ((p.modal - p.prev) / p.prev) * 100 : null;
                const isOpen = open === id;
                return [
                  <tr key={id}>
                    <td data-label={t("mdCommodity")}><strong>{commodityName(p.commodity, base)}</strong><small>{[p.commodity !== commodityName(p.commodity, base) ? p.commodity : "", p.variety].filter(Boolean).join(" · ")}</small></td>
                    <td data-label={t("mdMarket")}>{tx(p.market, base)}<small>{tx(p.district, base)}{p.date !== latest ? ` · ${fmtDay(p.date, base, true)}` : ""}</small></td>
                    <td data-label={`${t("mdMin")} – ${t("mdMax")}`} className="num">{fmtMoney(conv(p.min), base, digits)} – {fmtMoney(conv(p.max), base, digits)}</td>
                    <td data-label={t("mdModal")} className="num"><strong>{fmtMoney(conv(p.modal), base, digits)}</strong><small>{unit === "kg" ? t("mdPerKg") : t("mdPerQtl")}</small></td>
                    <td data-label={t("mdChange")} className="num">{ch == null ? "—" : <span className={`sv-chg ${ch > 0 ? "is-up" : ch < 0 ? "is-down" : ""}`}>{ch > 0 ? "▲" : ch < 0 ? "▼" : "•"} {Math.abs(ch).toFixed(1)}%</span>}</td>
                    <td className="md-trend-cell"><button type="button" className="btn btn-outline btn-sm" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : id)}>{t("mdTrend")}</button></td>
                  </tr>,
                  isOpen && (
                    <tr key={`${id}-trend`} className="md-trend-row"><td colSpan={6}><Trend p={p} unit={unit} /></td></tr>
                  ),
                ];
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Trend({ p, unit }) {
  const { t, base } = useI18n();
  const [pts, setPts] = useState(null);
  useEffect(() => {
    mandiAPI.trend({ commodity: p.commodity, state: p.state, district: p.district, market: p.market, days: 7 }).then((r) => setPts(r.points || [])).catch(() => setPts([]));
  }, [p]);
  if (!pts) return <p className="sv-muted">…</p>;
  if (!pts.length) return <p className="sv-muted">{t("fdNoData")}</p>;
  const conv = (v) => (unit === "kg" ? perKg(v) : v);
  const name = commodityName(p.commodity, base);
  return (
    <PriceChart height={200} label={`${t("mdTrend")} — ${name}, ${p.market}`} dates={pts.map((x) => x.date)}
      series={[{ key: p.commodity, name, color: SERIES_COLORS[0], values: Object.fromEntries(pts.map((x) => [x.date, conv(x.avg)])) }]}
      fmt={(v) => fmtMoney(v, base, unit === "kg" ? 1 : 0)} fmtDate={(d, short) => fmtDay(d, base, short)} />
  );
}
