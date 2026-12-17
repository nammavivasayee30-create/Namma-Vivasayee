import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { localize, pick } from "../../i18n/dict.js";
import { localeOf } from "../../i18n/langs.js";
import FOODS from "../../data/foods.json";
import SpeakButton from "../../components/SpeakButton.jsx";
import { AMillet } from "../../components/AgriIcons.jsx";
import { SvPage } from "./common.jsx";

// Millets, nuts & sprouts: sourced facts (TNAU, ICAR-IIMR, NIN, FAO, US FDA) in the app's five languages.
const TABS = ["millets", "nuts", "sprouts"];
const UNITS = { protein: "g", fibre: "g", fat: "g", iron: "mg", calcium: "mg", energy: "kcal" };
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

export default function Foods() {
  const { t, base } = useI18n();
  const location = useLocation();
  const [tab, setTab] = useState(location.state?.tab || "millets");
  useEffect(() => { if (location.state?.tab) setTab(location.state.tab); }, [location.key, location.state]);
  const L = localize(FOODS.labels, base);
  const sec = FOODS[tab];
  const sx = localize(sec, base);
  const num = (v) => Number(v).toLocaleString(localeOf(base), { maximumFractionDigits: 2 });
  const Src = ({ url, label }) => (url ? <a className="fs-src" href={url} target="_blank" rel="noreferrer">{label || L.source}: {host(url)} ↗</a> : null);

  const readAloud = () => [sx.title, sx.lead, ...(sec.facts || []).map((f) => pick(f, base)),
    ...(sec.steps || []).map((x, i) => `${i + 1}. ${pick(x, base)}`), sec.safety ? pick(sec.safety, base) : ""].filter(Boolean).join(". ");

  return (
    <SvPage icon={AMillet} image="gallery-fields.jpg" title={t("fsTitle")} lead={t("fsLead")}>
      <div className="chips sv-chips" role="tablist">
        {TABS.map((id) => <button key={id} type="button" role="tab" aria-selected={tab === id} className="chip-btn" onClick={() => setTab(id)}>{localize(FOODS[id], base).title}</button>)}
      </div>

      <section className="fs-intro sv-card">
        <div className="fs-intro__head">
          <div><h2 className="sv-h3">{sx.title}</h2><p className="sv-muted">{sx.lead}</p></div>
          <SpeakButton text={readAloud} />
        </div>
        <h3 className="fs-h4">{L.didYouKnow}</h3>
        <ul className="fs-facts">
          {(sec.facts || []).map((f, i) => <li key={i}><span>{pick(f, base)}</span> <Src url={f.source} /></li>)}
        </ul>
      </section>

      {tab === "millets" && (
        <div className="fs-grid">
          {sec.items.map((it) => {
            const x = localize(it, base);
            return (
              <article key={it.id} className="sv-card fs-card">
                <h3>{x.name}</h3>
                <dl className="fs-nutri" aria-label={L.per100}>
                  {["protein", "fibre", "iron", "calcium", "energy"].map((k) => (
                    <div key={k}><dt>{L[k]}</dt><dd>{num(it.nutrients[k])} <small>{UNITS[k]}</small></dd></div>
                  ))}
                </dl>
                <p className="fs-per">{L.per100}</p>
                <dl className="fs-facts-dl">
                  <div><dt>{L.season}</dt><dd>{x.season}</dd></div>
                  <div><dt>{L.duration}</dt><dd>{x.duration}</dd></div>
                  <div><dt>{L.yield}</dt><dd>{x.yield}</dd></div>
                  {x.soil && <div><dt>{L.soil}</dt><dd>{x.soil}</dd></div>}
                </dl>
                <p className="fs-links"><Src url={it.source} /> <Src url={it.nutrientSource} label={L.nutrientSourceLabel} /> <a className="fs-src" href="https://www.tnauagricart.com" target="_blank" rel="noreferrer" style={{ color: "#d97706", fontWeight: "600" }}>TNAU AgriCart ↗</a></p>
              </article>
            );
          })}
        </div>
      )}

      {tab === "nuts" && (
        <div className="fs-grid">
          {sec.items.map((it) => {
            const x = localize(it, base);
            return (
              <article key={it.id} className="sv-card fs-card">
                <h3>{x.name}</h3>
                {it.nutrients && (
                  <>
                    <dl className="fs-nutri">
                      {["energy", "protein", "fat", "fibre"].map((k) => <div key={k}><dt>{L[k]}</dt><dd>{num(it.nutrients[k])} <small>{UNITS[k]}</small></dd></div>)}
                    </dl>
                    <p className="fs-per">{L.per100}</p>
                  </>
                )}
                <dl className="fs-facts-dl"><div><dt>{L.grow}</dt><dd>{x.grow}</dd></div></dl>
                <p className="fs-links"><Src url={it.source} />{it.nutrientSource && <> <Src url={it.nutrientSource} label={L.nutrientSourceLabel} /></>} <a className="fs-src" href="https://www.tnauagricart.com" target="_blank" rel="noreferrer" style={{ color: "#d97706", fontWeight: "600" }}>TNAU AgriCart ↗</a></p>
              </article>
            );
          })}
        </div>
      )}

      {tab === "sprouts" && (
        <div className="fs-sprouts">
          <section className="sv-card">
            <h3 className="sv-h3">{L.howTo}</h3>
            <ol className="fs-steps">
              {sec.steps.map((st, i) => <li key={i}><span>{pick(st, base)}</span> <Src url={st.source} /></li>)}
            </ol>
          </section>
          <section className="sv-card fs-safety" role="note">
            <h3 className="sv-h3">{L.safetyTitle}</h3>
            <p>{pick(sec.safety, base)}</p>
            <Src url={sec.safety.source} />
          </section>
        </div>
      )}

      {sec.note && <p className="sv-small sv-muted fs-note">{pick(sec.note, base)} {L.checked} {new Date(FOODS.checked).toLocaleDateString(localeOf(base), { day: "numeric", month: "short", year: "numeric" })}.</p>}
    </SvPage>
  );
}
