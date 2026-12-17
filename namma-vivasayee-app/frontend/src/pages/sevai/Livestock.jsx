import { useEffect, useMemo, useState } from "react";
import { ACow } from "../../components/AgriIcons.jsx";
import { Link, useLocation } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { localize, tx } from "../../i18n/dict.js";
import { localeOf } from "../../i18n/langs.js";
import { animalsAPI } from "../../api/uzhavan.js";
import LIVESTOCK from "../../data/livestock.json";
import SpeakButton from "../../components/SpeakButton.jsx";
import { IClose, IPhone } from "../../components/Icons.jsx";
import { SvPage } from "./common.jsx";
import { daysBetween, dueList, speciesGroup } from "./livestockDue.js";

const Svg = ({ children, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const ICow = (p) => <Svg {...p}><path d="M6 8c-2 0-3-1.5-3-3 2 0 3 .5 4 1.5M18 8c2 0 3-1.5 3-3-2 0-3 .5-4 1.5" /><rect x="7" y="6" width="10" height="12" rx="4" /><path d="M9.5 18.5c.8.7 1.6 1 2.5 1s1.7-.3 2.5-1" /><circle cx="10" cy="11" r=".6" /><circle cx="14" cy="11" r=".6" /></Svg>;

const SPECIES = [["cow", "lvCow"], ["buffalo", "lvBuffalo"], ["goat", "lvGoat"], ["sheep", "lvSheep"], ["poultry", "lvPoultry"], ["pig", "lvPig"]];
const TABS = [["schedule", "lvSchedule"], ["deworm", "lvDeworm"], ["care", "lvCare"], ["help", "lvHelp"], ["mine", "lvMine"]];
const fmtDate = (d, lang) => new Date(d).toLocaleDateString(localeOf(lang), { day: "numeric", month: "short", year: "numeric" });

export default function Livestock() {
  const { t, base } = useI18n();
  const location = useLocation();
  const [tab, setTab] = useState(location.state?.tab || "schedule");
  const [group, setGroup] = useState("cattle");
  useEffect(() => { if (location.state?.tab) setTab(location.state.tab); }, [location.key, location.state]);
  const g = LIVESTOCK.species.find((x) => x.id === group);
  const gx = localize(g, base);

  return (
    <SvPage icon={ACow} image="gallery-dairy.jpg" title={t("lvTitle")} lead={t("lvLead")}>
      <div className="chips sv-chips" role="tablist">
        {TABS.map(([id, key]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className="chip-btn" onClick={() => setTab(id)}>{t(key)}</button>)}
      </div>

      {(tab === "schedule" || tab === "deworm") && (
        <div className="chips lv-species" role="group" aria-label={t("lvType")}>
          {LIVESTOCK.species.map((s) => (
            <button key={s.id} type="button" className="chip-btn chip-btn--sm" aria-pressed={group === s.id} onClick={() => setGroup(s.id)}>{localize(s, base).name}</button>
          ))}
        </div>
      )}

      {tab === "schedule" && (
        <section className="stack">
          <div className="lv-head">
            <p className="lv-lead">{gx.lead}</p>
            <SpeakButton text={() => [gx.name, gx.lead, ...g.vaccines.map((v) => { const x = localize(v, base); return `${x.disease}. ${t("lvFirst")}: ${x.first}. ${t("lvRepeat")}: ${x.repeat}.`; })].join(" ")} />
          </div>
          <div className="table-wrap">
            <table className="sv-table lv-table">
              <thead><tr><th>{t("lvDisease")}</th><th>{t("lvFirst")}</th><th>{t("lvBooster")}</th><th>{t("lvRepeat")}</th><th>{t("lvWhen")}</th></tr></thead>
              <tbody>
                {g.vaccines.map((v) => {
                  const x = localize(v, base);
                  return (
                    <tr key={v.id}>
                      <td data-label={t("lvDisease")}><strong>{x.disease}</strong>{x.note && <small>{x.note}</small>}<a className="lv-src" href={v.source} target="_blank" rel="noreferrer">{t("lvSourceLink")} ↗</a></td>
                      <td data-label={t("lvFirst")}>{x.first}</td>
                      <td data-label={t("lvBooster")}>{x.booster}</td>
                      <td data-label={t("lvRepeat")}>{x.repeat}</td>
                      <td data-label={t("lvWhen")}>{x.season}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="sv-small sv-muted">{t("lvVetFirst")} {t("lvChecked", { date: fmtDate(LIVESTOCK.checked, base) })}</p>
        </section>
      )}

      {tab === "deworm" && (
        <ul className="lv-list">
          {g.deworming.map((d, i) => (
            <li key={i} className="sv-card"><p>{tx(d.en, base)}</p><a className="lv-src" href={d.source} target="_blank" rel="noreferrer">{t("lvSourceLink")} ↗</a></li>
          ))}
        </ul>
      )}

      {tab === "care" && (
        <div className="sv-grid lv-care">
          {LIVESTOCK.care.map((c) => {
            const x = localize(c, base);
            return (
              <article key={c.id} className="sv-card">
                <h3>{x.title}</h3>
                <p>{x.text}</p>
                <div className="sv-actions"><SpeakButton text={`${x.title}. ${x.text}`} /><a className="lv-src" href={c.source} target="_blank" rel="noreferrer">{t("lvSourceLink")} ↗</a></div>
              </article>
            );
          })}
        </div>
      )}

      {tab === "help" && (
        <div className="sv-grid lv-care">
          <a className="sv-card lv-helpline" href="tel:1962"><IPhone size={22} /><strong>{t("lvHelpline")}</strong></a>
          {LIVESTOCK.programmes.map((p) => {
            const x = localize(p, base);
            return (
              <article key={p.id} className="sv-card">
                <h3>{x.title}</h3>
                <p>{x.text}</p>
                <div className="sv-actions"><SpeakButton text={`${x.title}. ${x.text}`} /><a className="lv-src" href={p.link} target="_blank" rel="noreferrer">{t("lvSourceLink")} ↗</a></div>
              </article>
            );
          })}
        </div>
      )}

      {tab === "mine" && <MyAnimals />}
    </SvPage>
  );
}

const EMPTY = { species: "cow", name: "", tag: "", birth_date: "", sex: "female", breed: "", head_count: 1 };

function MyAnimals() {
  const { t, base } = useI18n();
  const { signedIn } = useAuth();
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null);
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");
  const load = () => animalsAPI.list().then((r) => setList(r.animals || [])).catch((e) => { setError(e.message); setList([]); });
  useEffect(() => { if (signedIn) load(); }, [signedIn]);

  if (!signedIn) {
    return <div className="sv-card"><p>{t("fdFarmerOnly")}</p><Link className="btn btn-green btn-sm" to="/auth" state={{ from: "/sevai/livestock", gated: true }}>{t("loginSignup")}</Link></div>;
  }
  const ageText = (a) => {
    if (!a.birth_date) return "";
    const d = daysBetween(new Date(`${String(a.birth_date).slice(0, 10)}T00:00:00`), new Date());
    if (d < 60) return t("lvAgeDays", { n: d });
    if (d < 730) return t("lvAgeMonths", { n: Math.floor(d / 30.4) });
    return t("lvAgeYears", { n: Math.floor(d / 365.25) });
  };
  const speciesName = (sp) => t(SPECIES.find(([k]) => k === sp)?.[1] || "lvCow");
  const state = (d) => (d.state === "overdue" ? t("lvOverdue", { n: -d.daysLeft }) : d.state === "soon" ? (d.daysLeft === 0 ? t("lvDueToday") : t("lvDueIn", { n: d.daysLeft }))
    : d.state === "later" ? `${t("lvNextDue")}: ${fmtDate(d.due, base)}` : d.state === "done" ? t("lvDone") : d.state === "advice" ? t("lvVetAdvice") : t("lvNotYet"));

  return (
    <section className="stack">
      <div className="lv-mine-head">
        <p className="sv-muted">{t("lvVetFirst")}</p>
        <button type="button" className="btn btn-green btn-sm" onClick={() => setForm({ ...EMPTY })}>+ {t("lvAdd")}</button>
      </div>
      {error && <p className="error">{error}</p>}
      {list && list.length === 0 && <div className="empty">{t("lvNoAnimals")}</div>}
      <div className="lv-animals">
        {(list || []).map((a) => {
          const due = dueList(a).filter((d) => d.state !== "closed");
          return (
            <article key={a.id} className="sv-card lv-animal">
              <header>
                <span className="lv-animal__icon"><ACow size={22} /></span>
                <span>
                  <strong>{a.name || speciesName(a.species)}</strong>
                  <small>{speciesName(a.species)}{a.species === "poultry" && a.head_count > 1 ? ` · ${a.head_count}` : ""}{a.breed ? ` · ${a.breed}` : ""}{ageText(a) ? ` · ${ageText(a)}` : ""}</small>
                  {a.tag && <small className="mono">{a.tag}</small>}
                </span>
                <button type="button" className="icon-btn" onClick={() => setForm({ ...a, birth_date: a.birth_date ? String(a.birth_date).slice(0, 10) : "" })} aria-label={t("edit")}>✎</button>
              </header>
              <ul className="lv-due">
                {due.map((d) => (
                  <li key={d.vaccine.id} className={`lv-due__item lv-due__item--${d.state}`}>
                    <span>{localize(d.vaccine, base).disease}</span>
                    <span className="lv-due__state">{state(d)}</span>
                  </li>
                ))}
              </ul>
              <div className="sv-actions">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setRecord(a)}>{t("lvRecord")}</button>
              </div>
            </article>
          );
        })}
      </div>
      {form && <AnimalForm initial={form} onClose={() => setForm(null)} onSaved={() => { setForm(null); load(); }} />}
      {record && <VaccineForm animal={record} onClose={() => setRecord(null)} onSaved={() => { setRecord(null); load(); }} />}
    </section>
  );
}

function AnimalForm({ initial, onClose, onSaved }) {
  const { t } = useI18n();
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (f.tag && !/^\d{12}$/.test(f.tag.replace(/\s/g, ""))) { setError(t("lvTag")); return; }
    setBusy(true); setError("");
    try {
      await animalsAPI.save(initial.id, { ...f, tag: f.tag.replace(/\s/g, ""), head_count: Number(f.head_count) || 1 });
      onSaved();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const remove = async () => { try { await animalsAPI.remove(initial.id); onSaved(); } catch (err) { setError(err.message); } };
  return (
    <div className="modal">
      <form className="modal__box" role="dialog" aria-modal="true" aria-labelledby="an-t" onSubmit={submit}>
        <div className="modal__top"><h2 id="an-t">{initial.id ? t("edit") : t("lvAdd")}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label={t("cancel")}><IClose /></button></div>
        <div className="field-row">
          <label className="field"><span>{t("lvType")}</span>
            <select id="an-species" value={f.species} onChange={set("species")}>{SPECIES.map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}</select>
          </label>
          <label className="field"><span>{t("lvSex")}</span>
            <select id="an-sex" value={f.sex} onChange={set("sex")}><option value="female">{t("lvFemale")}</option><option value="male">{t("lvMale")}</option></select>
          </label>
        </div>
        <label className="field"><span>{t("lvName")}</span><input id="an-name" value={f.name} onChange={set("name")} maxLength={60} /></label>
        <div className="field-row">
          <label className="field"><span>{t("lvBirth")}</span><input id="an-birth" type="date" value={f.birth_date} max={new Date().toISOString().slice(0, 10)} onChange={set("birth_date")} /></label>
          {f.species === "poultry"
            ? <label className="field"><span>{t("lvCount")}</span><input id="an-count" type="number" min="1" value={f.head_count} onChange={set("head_count")} /></label>
            : <label className="field"><span>{t("lvBreed")}</span><input id="an-breed" value={f.breed} onChange={set("breed")} maxLength={60} /></label>}
        </div>
        <label className="field"><span>{t("lvTag")} <small>({t("optional")})</small></span><input id="an-tag" inputMode="numeric" maxLength={14} value={f.tag || ""} onChange={set("tag")} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal__buttons">
          {initial.id && <button type="button" className="btn btn-danger" onClick={remove}>{t("lvDelete")}</button>}
          <button type="button" className="btn btn-outline" onClick={onClose}>{t("cancel")}</button>
          <button type="submit" className="btn btn-green" disabled={busy}>{t("save")}</button>
        </div>
      </form>
    </div>
  );
}

function VaccineForm({ animal, onClose, onSaved }) {
  const { t, base } = useI18n();
  const group = speciesGroup(animal.species);
  const options = useMemo(() => group.vaccines.filter((v) => !v.rule?.sex || v.rule.sex === animal.sex), [group, animal.sex]);
  const [vaccine, setVaccine] = useState(options[0]?.id || "");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { await animalsAPI.vaccinate(animal.id, { vaccine, given_on: date }); onSaved(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const remove = async (vid) => { try { await animalsAPI.unvaccinate(animal.id, vid); onSaved(); } catch (err) { setError(err.message); } };
  return (
    <div className="modal">
      <form className="modal__box" role="dialog" aria-modal="true" aria-labelledby="vc-t" onSubmit={submit}>
        <div className="modal__top"><h2 id="vc-t">{t("lvRecord")}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label={t("cancel")}><IClose /></button></div>
        <label className="field"><span>{t("lvVaccine")}</span>
          <select id="vc-vaccine" value={vaccine} onChange={(e) => setVaccine(e.target.value)}>
            {options.map((v) => <option key={v.id} value={v.id}>{localize(v, base).disease}</option>)}
          </select>
        </label>
        <label className="field"><span>{t("lvGiven")}</span><input id="vc-date" type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} required /></label>
        {(animal.vaccinations || []).length > 0 && (
          <div>
            <h3 className="sv-h3">{t("lvHistory")}</h3>
            <ul className="lv-history">
              {animal.vaccinations.map((v) => {
                const vac = group.vaccines.find((x) => x.id === v.vaccine);
                return (
                  <li key={v.id}><span>{vac ? localize(vac, base).disease : v.vaccine}</span><span>{fmtDate(v.given_on, base)}</span>
                    <button type="button" className="icon-btn" onClick={() => remove(v.id)} aria-label={t("del")}><IClose size={14} /></button></li>
                );
              })}
            </ul>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal__buttons">
          <button type="button" className="btn btn-outline" onClick={onClose}>{t("cancel")}</button>
          <button type="submit" className="btn btn-green" disabled={busy || !vaccine}>{t("save")}</button>
        </div>
      </form>
    </div>
  );
}
