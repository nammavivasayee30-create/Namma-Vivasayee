import { useEffect, useState } from "react";
import { ACalc, ACow, ADirectory, AExpert, AFarmDash, AMarket, AMillet, ANews, APrices, ASack, ASchemes, AServices } from "../../components/AgriIcons.jsx";
import { Link } from "react-router-dom";
import { useI18n, pick } from "../../i18n/I18nContext.jsx";
import { sevaiAPI } from "../../api/sevai.js";
import SEED from "../../data/sevai-seed.json";
import { IBell } from "../../components/Icons.jsx";

import { SvPage, rupee } from "./common.jsx";
import { useSv } from "./strings.js";
import { localize, pair } from "../../i18n/dict.js";

export const MODULES = [
  { to: "/sevai/services", t: "mServices", d: "mServicesD", icon: AServices, color: "services" },
  { to: "/sevai/prices", t: "mPrices", d: "mPricesD", icon: APrices, color: "prices" },
  { to: "/my-farm", t: "mFarm", d: "mFarmD", icon: AFarmDash, color: "farm" },
  { to: "/sevai/livestock", t: "mLivestock", d: "mLivestockD", icon: ACow, color: "livestock" },
  { to: "/sevai/foods", t: "mFoods", d: "mFoodsD", icon: AMillet, color: "foods" },
  { to: "/sevai/market", t: "mMarket", d: "mMarketD", icon: AMarket, color: "market" },
  { to: "/sevai/stock", t: "mStock", d: "mStockD", icon: ASack, color: "stock" },
  { to: "/sevai/schemes", t: "mSchemes", d: "mSchemesD", icon: ASchemes, color: "schemes" },
  { to: "/sevai/ask", t: "mAsk", d: "mAskD", icon: AExpert, color: "ask" },
  { to: "/sevai/calculator", t: "mCalc", d: "mCalcD", icon: ACalc, color: "calc" },
  { to: "/news", t: "mNews", d: "mNewsD", icon: ANews, color: "news" },
  { to: "/sevai/directory", t: "mDirectory", d: "mDirectoryD", icon: ADirectory, color: "directory" },
];
// Module labels live in the Sevai strings (older modules) or the app strings (newer ones).
export const moduleLabel = (s, t, key) => s[key] ?? t(key);

// Uzhavar Sevai — farmer services hub.
export default function SevaiHub() {
  const { base, t: T } = useI18n();
  const s = useSv(base);
  const [notes, setNotes] = useState([]);
  const [prices, setPrices] = useState([]);
  useEffect(() => {
    sevaiAPI.announcements().then((r) => setNotes(r.announcements || [])).catch(() => {});
    sevaiAPI.prices().then((r) => setPrices(r.prices || [])).catch(() => {});
  }, []);
  const day = Math.floor(Date.now() / 86400000);
  const tip = SEED.tips[day % SEED.tips.length];
  const movers = [...prices].filter((p) => p.prev_price).sort((a, b) => Math.abs(b.modal_price / b.prev_price - 1) - Math.abs(a.modal_price / a.prev_price - 1)).slice(0, 6);

  return (
    <SvPage hub icon={AServices} image="photo-paddy.jpg" title={s.hubTitle} lead={s.hubLead}>
      <div className="sv-hub">
        <section className="sv-tiles" aria-label={s.hubTitle}>
          {MODULES.map(({ to, t, d, icon: Icon, color }) => (
            <Link key={to} to={to} className="sv-tile">
              <span className={`sv-tile__icon sv-tile__icon--${color || 'services'}`}><Icon size={28} /></span>
              <span className="sv-tile__t">{moduleLabel(s, T, t)}</span>
              <span className="sv-tile__d">{moduleLabel(s, T, d)}</span>
            </Link>
          ))}
        </section>

        <aside className="sv-side">
          <section className="sv-card sv-tip">
            <span className="sv-eyebrow">{s.tipOfDay}</span>
            <p>{pick(tip, base)}</p>
          </section>

          {movers.length > 0 && (
            <section className="sv-card">
              <div className="sv-card__head"><span className="sv-eyebrow">{s.mPrices}</span><Link to="/sevai/prices">{s.seeAll} →</Link></div>
              <ul className="sv-movers">
                {movers.map((p) => {
                  const ch = ((p.modal_price - p.prev_price) / p.prev_price) * 100;
                  return (
                    <li key={p.id}>
                      <span><strong>{pair(p.en, p.ta, base)}</strong><small>{pair(p.market_en, p.market_ta, base)}</small></span>
                      <span className="sv-movers__p">{rupee(p.modal_price, base)}<small>/{p.unit}</small></span>
                      <span className={`sv-chg ${ch > 0 ? "is-up" : ch < 0 ? "is-down" : ""}`}>{ch > 0 ? "▲" : ch < 0 ? "▼" : "•"} {Math.abs(ch).toFixed(1)}%</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {notes.length > 0 && (
            <section className="sv-card">
              <span className="sv-eyebrow"><IBell size={14} /> {s.alerts}</span>
              <ul className="sv-notes">
                {notes.map((n) => (
                  <li key={n.id} className={`sv-note sv-note--${n.kind}`}>
                    <strong>{localize(n, base).title || n.en.title}</strong>
                    <p>{localize(n, base).body}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </SvPage>
  );
}
