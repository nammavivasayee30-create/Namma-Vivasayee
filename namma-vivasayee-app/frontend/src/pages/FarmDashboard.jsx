import { useCallback, useEffect, useMemo, useState } from "react";
import { ACow, AFarmDash } from "../components/AgriIcons.jsx";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { localize, tx } from "../i18n/dict.js";
import { localeOf } from "../i18n/langs.js";
import { API_MODE } from "../api/http.js";
import { farmAPI, mandiAPI } from "../api/uzhavan.js";
import { COMMODITIES, commodityInfo, commodityName, perKg } from "../lib/commodity.js";
import PageHead from "../components/PageHead.jsx";
import PriceChart, { SERIES_COLORS } from "../components/PriceChart.jsx";
import SpeakButton from "../components/SpeakButton.jsx";
import { ICalendar, IGrid, ITrend } from "../components/Icons.jsx";
import { upcoming } from "./sevai/livestockDue.js";
import { formById, statusLabel } from "./sevai/Services.jsx";
import { fmtDay, fmtMoney } from "./sevai/Mandi.jsx";
import { useSv } from "./sevai/strings.js";
import "./sevai/sevai.css";

// My Farm Dashboard — a separate dashboard for each member:
//   • prices they follow (up to 6 vegetables / fruits) in their market area, with a 7-day comparison chart
//   • vaccinations due for their animals, their e-Sevai requests, registered crops and scheme applications
// The server builds it from Redis (followed list, market area, per-day price averages) and caches it for 15 minutes.
export default function FarmDashboard() {
  const { t, base } = useI18n();
  const sv = useSv(base);
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [view, setView] = useState("chart");

  const load = useCallback(() => farmAPI.dashboard().then((d) => { setData(d); if (!(d.watch || []).length) setEditing(true); }).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const watch = data?.watch || [];
  const dates = useMemo(() => {
    const set = new Set();
    for (const c of watch) for (const p of data?.trends?.[c] || []) set.add(p.date);
    return [...set].sort().slice(-7);
  }, [data, watch]);
  const series = useMemo(() => watch.map((c, i) => ({
    key: c, name: commodityName(c, base), color: SERIES_COLORS[i % SERIES_COLORS.length],
    values: Object.fromEntries((data?.trends?.[c] || []).map((p) => [p.date, perKg(p.avg)])),
  })), [data, watch, base]);
  const stats = useMemo(() => watch.map((c, i) => {
    const pts = (data?.trends?.[c] || []).filter((p) => dates.includes(p.date));
    const first = pts[0];
    const last = pts[pts.length - 1];
    const vals = pts.map((p) => perKg(p.avg));
    return {
      c, color: SERIES_COLORS[i % SERIES_COLORS.length], today: last ? perKg(last.avg) : null, todayDate: last?.date,
      change: first && last && first !== last ? ((last.avg - first.avg) / first.avg) * 100 : null,
      high: vals.length ? Math.max(...vals) : null, low: vals.length ? Math.min(...vals) : null, best: data?.best?.[c],
    };
  }), [data, watch, dates]);
  const due = useMemo(() => upcoming(data?.animals || []), [data]);
  const crops = (data?.requests || []).filter((r) => r.service === "crop-registration");
  const requests = (data?.requests || []).filter((r) => r.service !== "crop-registration").slice(0, 5);
  const area = data?.prefs ? [data.prefs.market, data.prefs.district, data.prefs.state].filter(Boolean).map((x) => tx(x, base)).join(", ") : "";
  const money = (v) => fmtMoney(v, base, 1);
  const summary = () => stats.map((s) => `${commodityName(s.c, base)}: ${s.today != null ? money(s.today) : "—"} ${t("mdPerKg")}${s.change != null ? `, ${t("fdChange")} ${s.change.toFixed(1)}%` : ""}.`).join(" ");

  return (
    <div className="page sv fd">
      <PageHead image="gallery-farmer.jpg" icon={AFarmDash} title={t("fdTitle")} lead={t("fdLead")}>
        {data && <SpeakButton text={summary} small={false} className="btn btn-yellow" />}
      </PageHead>
      <div className="container page-body stack-lg">
        {error && <p className="error">{error}</p>}
        <section className="sv-card fd-watch">
          <div className="fd-watch__head">
            <div>
              <h2 className="sv-h3"><ITrend size={20} /> {t("fdWatch")}</h2>
              {area && <p className="sv-muted">{t("fdWhere")}: {area}</p>}
            </div>
            <div className="sv-actions">
              {!editing && <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>{t("fdEdit")}</button>}
              {watch.length > 0 && !editing && (
                <div className="sv-seg" role="radiogroup" aria-label={t("fdCompare")}>
                  {[["chart", "fdChart"], ["table", "fdTable"]].map(([v, k]) => <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => setView(v)}>{t(k)}</button>)}
                </div>
              )}
            </div>
          </div>
          {editing && data && <WatchEditor data={data} onSaved={() => { setEditing(false); load(); }} onCancel={watch.length ? () => setEditing(false) : null} />}
          {!editing && watch.length === 0 && <p className="empty">{t("fdNoWatch")}</p>}
          {!editing && watch.length > 0 && (
            <>
              <div className="fd-tiles">
                {stats.map((s) => (
                  <article key={s.c} className="fd-tile">
                    <span className="fd-tile__name"><span className="pc-key" style={{ background: s.color }} aria-hidden="true" />{commodityName(s.c, base)}</span>
                    <span className="fd-tile__value">{s.today != null ? money(s.today) : "—"}<small> {t("mdPerKg")}</small></span>
                    {s.change != null && <span className={`sv-chg ${s.change > 0 ? "is-up" : s.change < 0 ? "is-down" : ""}`}>{s.change > 0 ? "▲" : s.change < 0 ? "▼" : "•"} {Math.abs(s.change).toFixed(1)}% <small>{t("fdChange")}</small></span>}
                    {s.high != null && <span className="fd-tile__hl">{t("fdHigh")} {money(s.high)} · {t("fdLow")} {money(s.low)}</span>}
                    {s.best && <span className="fd-tile__best">{t("fdBestMarket")}: <strong>{tx(s.best.market, base)}</strong> {money(perKg(s.best.modal))}</span>}
                  </article>
                ))}
              </div>
              <h3 className="sv-h3 fd-chart-title">{t("fdCompare")} <small className="sv-muted">· {t("fdAxis")}</small></h3>
              {dates.length === 0 && <p className="sv-muted">{t("fdNoData")}</p>}
              {dates.length > 0 && view === "chart" && (
                <PriceChart label={`${t("fdCompare")} — ${t("fdAxis")}`} dates={dates} series={series} fmt={(v) => fmtMoney(v, base, v < 10 ? 1 : 0)} fmtDate={(d, short) => fmtDay(d, base, short)} />
              )}
              {dates.length > 0 && view === "table" && (
                <div className="sv-table-wrap">
                  <table className="sv-table fd-table">
                    <thead><tr><th>{t("fdDate")}</th>{series.map((s) => <th key={s.key} className="num">{s.name}</th>)}</tr></thead>
                    <tbody>
                      {dates.map((d) => (
                        <tr key={d}><td data-label={t("fdDate")}>{fmtDay(d, base, true)}</td>{series.map((s) => <td key={s.key} data-label={s.name} className="num">{s.values[d] != null ? money(s.values[d]) : "—"}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="sv-small sv-muted">
                {data?.live ? t("mdSource") : t("mdSample")} {data?.updated && t("fdUpdated", { time: new Date(data.updated).toLocaleTimeString(localeOf(base), { hour: "numeric", minute: "2-digit" }) })}
                {API_MODE === "live" && <> · {t("fdCached")}</>}
              </p>
            </>
          )}
        </section>

        <div className="fd-grid">
          <section className="sv-card fd-panel">
            <h2 className="sv-h3"><ACow size={20} /> {t("fdAnimals")}</h2>
            {(data?.animals || []).length === 0 ? (
              <p className="sv-muted">{t("fdNoAnimals")} <Link to="/sevai/livestock" state={{ tab: "mine" }}>{t("lvAdd")} →</Link></p>
            ) : due.length === 0 ? (
              <p className="sv-muted">{t("lvNotYet")}</p>
            ) : (
              <ul className="fd-list">
                {due.slice(0, 6).map((d) => (
                  <li key={`${d.animal.id}-${d.vaccine.id}`} className={`lv-due__item lv-due__item--${d.state}`}>
                    <span><strong>{d.animal.name || d.animal.species}</strong> · {localize(d.vaccine, base).disease}</span>
                    <span className="lv-due__state">{d.state === "overdue" ? t("lvOverdue", { n: -d.daysLeft }) : d.daysLeft === 0 ? t("lvDueToday") : t("lvDueIn", { n: d.daysLeft })}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link className="fd-more" to="/sevai/livestock" state={{ tab: "mine" }}>{t("lvMine")} →</Link>
          </section>

          <section className="sv-card fd-panel">
            <h2 className="sv-h3"><IGrid size={20} /> {t("fdRequests")}</h2>
            {requests.length === 0 ? <p className="sv-muted">{t("esNoRequests")}</p> : (
              <ul className="fd-list">
                {requests.map((r) => (
                  <li key={r.id}>
                    <span><span className="mono">{r.id}</span> {formById(r.service) ? localize(formById(r.service), base).title : r.service}</span>
                    <span className={`sv-status sv-status--${r.status}`}>{statusLabel(t, r.status)}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link className="fd-more" to="/sevai/requests">{t("esMine")} →</Link>
          </section>

          <section className="sv-card fd-panel">
            <h2 className="sv-h3"><ICalendar size={20} /> {t("fdCrops")}</h2>
            {crops.length === 0 ? <p className="sv-muted">{t("fdNoCrops")} <Link to="/sevai/services/crop-registration">{t("esStart")} →</Link></p> : (
              <ul className="fd-list">
                {crops.map((r) => {
                  const days = r.data?.sowing_date ? Math.max(0, Math.floor((Date.now() - new Date(`${r.data.sowing_date}T00:00:00`)) / 86400000)) : null;
                  return (
                    <li key={r.id}>
                      <span><strong>{r.data?.crop}</strong>{r.data?.variety ? ` · ${r.data.variety}` : ""}<small className="sv-muted"> · {r.data?.acres} ac</small></span>
                      {days != null && <span className="fd-day">{t("fdDaySince", { n: days })} <small>{t("fdSince")}</small></span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="sv-card fd-panel">
            <h2 className="sv-h3"><IGrid size={20} /> {t("fdApplications")}</h2>
            {(data?.applications || []).length === 0 ? <p className="sv-muted">{sv.noApplications}</p> : (
              <ul className="fd-list">
                {data.applications.map((a) => (
                  <li key={a.id}><span><span className="mono">{a.id}</span> {base === "ta" && a.scheme_ta ? a.scheme_ta : tx(a.scheme_en, base)}</span><span className={`sv-status sv-status--${a.status}`}>{sv[`st${a.status[0].toUpperCase()}${a.status.slice(1)}`] || a.status}</span></li>
                ))}
              </ul>
            )}
            <Link className="fd-more" to="/sevai/schemes" state={{ mine: true }}>{t("myApplications")} →</Link>
          </section>
        </div>
        {user && user.role !== "general" && <p className="sv-small sv-muted notranslate" translate="no">{user.nvId}</p>}
      </div>
    </div>
  );
}

function WatchEditor({ data, onSaved, onCancel }) {
  const { t, base } = useI18n();
  const [meta, setMeta] = useState(null);
  const [state, setState] = useState(data.prefs?.state || "Tamil Nadu");
  const [district, setDistrict] = useState(data.prefs?.district || "");
  const [market, setMarket] = useState(data.prefs?.market || "");
  const [chosen, setChosen] = useState(data.watch || []);
  const [cat, setCat] = useState("veg");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { mandiAPI.meta().then((r) => setMeta(r.meta || {})).catch(() => setMeta({})); }, []);
  // Names as the price feed writes them (so the server can match), falling back to our list.
  const options = useMemo(() => {
    const feed = (meta?.commodities || []).filter((c) => commodityInfo(c).cat === cat);
    const ours = COMMODITIES.filter((c) => c.cat === cat).map((c) => c.en).filter((n) => !feed.some((f) => commodityInfo(f).item?.en === n));
    return [...feed, ...(feed.length ? [] : ours)].sort((a, b) => commodityName(a, base).localeCompare(commodityName(b, base), localeOf(base)));
  }, [meta, cat, base]);
  const toggle = (c) => {
    setError("");
    setChosen((x) => (x.includes(c) ? x.filter((v) => v !== c) : x.length >= 6 ? (setError(t("fdMax6")), x) : [...x, c]));
  };
  const save = async () => {
    setBusy(true); setError("");
    try { await farmAPI.saveWatch({ commodities: chosen, state, district, market }); onSaved(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const districts = (meta?.districts || {})[state] || [];
  const markets = (meta?.markets || {})[`${state}|${district}`] || [];
  return (
    <div className="fd-editor stack">
      <p className="sv-muted">{t("fdChooseHelp")}</p>
      <div className="sv-filters md-filters">
        <label className="field sv-select"><span>{t("mdState")}</span>
          <select id="fd-state" value={state} onChange={(e) => { setState(e.target.value); setDistrict(""); setMarket(""); }}>
            {(meta?.states?.length ? meta.states : [state]).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="field sv-select"><span>{t("mdDistrict")}</span>
          <select id="fd-district" value={district} onChange={(e) => { setDistrict(e.target.value); setMarket(""); }}>
            <option value="">{t("mdAllDistricts")}</option>
            {districts.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="field sv-select"><span>{t("mdMarket")}</span>
          <select id="fd-market" value={market} onChange={(e) => setMarket(e.target.value)} disabled={!district}>
            <option value="">{t("mdAllMarkets")}</option>
            {markets.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
      </div>
      <div className="chips sv-chips" role="tablist">
        {[["veg", "mdVeg"], ["fruit", "mdFruit"]].map(([c, k]) => <button key={c} type="button" role="tab" aria-selected={cat === c} className="chip-btn" onClick={() => setCat(c)}>{t(k)}</button>)}
        <span className="fd-count" aria-live="polite">{chosen.length}/6</span>
      </div>
      <div className="fd-options" role="group" aria-label={t("fdChoose")}>
        {options.map((c) => (
          <button key={c} type="button" className="fd-option" aria-pressed={chosen.includes(c)} onClick={() => toggle(c)}>{commodityName(c, base)}</button>
        ))}
      </div>
      {chosen.length > 0 && (
        <p className="fd-chosen">{chosen.map((c, i) => <span key={c} className="fd-chosen__item"><span className="pc-key" style={{ background: SERIES_COLORS[i] }} aria-hidden="true" />{commodityName(c, base)}</span>)}</p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="sv-actions">
        {onCancel && <button type="button" className="btn btn-outline btn-sm" onClick={onCancel}>{t("cancel")}</button>}
        <button type="button" className="btn btn-green btn-sm" disabled={busy} onClick={save}>{t("fdDone")}</button>
      </div>
    </div>
  );
}
