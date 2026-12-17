import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { useI18n, pick } from "../i18n/I18nContext.jsx";
import { promotionsAPI } from "../api/index.js";
import { PROMO_CATEGORIES, PROMO_ICONS } from "../data/content.js";
import { ICheck, IClock, ICopy, IClose, ITag } from "../components/Icons.jsx";
import PageHead from "../components/PageHead.jsx";
import { localeOf } from "../i18n/langs.js";

function NewPromotion({ onClose, onCreated, initial }) {
  const { t, base } = useI18n();
  const [f, setF] = useState(() => (initial
    ? { title: pick(initial.title, "en") || "", text: pick(initial.text, "en") || "", category: initial.category, discount: initial.discount, validTill: initial.validTill, code: initial.code || "" }
    : { title: "", text: "", category: "seeds", discount: 10, validTill: "", code: "" }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const today = new Date().toISOString().slice(0, 10);

  const submit = async (e) => {
    e.preventDefault();
    if (!f.title.trim() || !f.validTill) return setError(t("errPromo"));
    setBusy(true); setError("");
    try {
      const r = initial ? await promotionsAPI.update(initial.id, f) : await promotionsAPI.create(f);
      onCreated(r.promotion);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="modal">
      <form className="modal__box" role="dialog" aria-modal="true" aria-labelledby="np-title" onSubmit={submit}>
        <div className="modal__top">
          <h2 id="np-title">{initial ? t("editOffer") : t("newPromotion")}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t("close")}><IClose /></button>
        </div>
        <label className="field"><span>{t("promoTitle")}</span><input type="text" value={f.title} onChange={set("title")} maxLength={80} /></label>
        <label className="field"><span>{t("promoDetails")} <small className="muted">({t("optional")})</small></span><textarea rows={2} value={f.text} onChange={set("text")} maxLength={200} /></label>
        <div className="field-row">
          <label className="field"><span>{t("category")}</span>
            <select value={f.category} onChange={set("category")}>
              {PROMO_CATEGORIES.filter((c) => c.id !== "all").map((c) => <option key={c.id} value={c.id}>{pick(c.label, base)}</option>)}
            </select>
          </label>
          <label className="field"><span>{t("discountPct")}</span><input type="number" min={1} max={90} value={f.discount} onChange={set("discount")} /></label>
        </div>
        <div className="field-row">
          <label className="field"><span>{t("validTill")}</span><input type="date" min={today} value={f.validTill} onChange={set("validTill")} /></label>
          <label className="field"><span>{t("offerCode")} <small className="muted">({t("optional")})</small></span><input type="text" className="uppercase-input" value={f.code} onChange={set("code")} maxLength={12} /></label>
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        <div className="modal__buttons">
          <button type="button" className="btn btn-outline" onClick={onClose}>{t("cancel")}</button>
          <button type="submit" className="btn btn-green" disabled={busy}>{busy ? t("publishing") : initial ? t("save") : t("publish")}</button>
        </div>
      </form>
    </div>
  );
}

export default function Promotions() {
  const { t, base, lang } = useI18n();
  const { user } = useAuth();
  const [all, setAll] = useState([]);
  const location = useLocation();
  const [cat, setCat] = useState(location.state?.cat || "all");
  useEffect(() => { if (location.state?.cat) setCat(location.state.cat); }, [location.key, location.state]);
  const [copied, setCopied] = useState("");
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const removeOffer = async () => {
    try { await promotionsAPI.remove(confirmDel.id); setAll((a) => a.filter((x) => x.id !== confirmDel.id)); setToast(t("offerDeleted")); } catch (err) { setToast(err.message); }
    setConfirmDel(null);
  };
  const locale = localeOf(lang);

  useEffect(() => { promotionsAPI.list().then((r) => setAll(r.promotions)).catch(() => {}); }, []);

  const isManu = user.role === "manufacturer" || user.role === "entrepreneur";
  const shown = all.filter((p) => (cat === "all" || p.category === cat) && (!onlyMine || p.mfId === user.nvId));
  const daysLeft = (d) => Math.ceil((new Date(`${d}T23:59:59`) - new Date()) / 86400000);

  const copy = async (code) => {
    try { await navigator.clipboard.writeText(code); } catch { /* clipboard blocked */ }
    setCopied(code); setTimeout(() => setCopied(""), 1800);
  };

  return (
    <div className="page">
      <PageHead image="gallery-dairy.jpg" icon={ITag} title={t("navPromotions")} lead={isManu ? t("promoLeadManu") : t("promoLead")}>
        {isManu && <button type="button" className="btn btn-yellow" onClick={() => setCreating(true)}>+ {t("newPromotion")}</button>}
      </PageHead>
      <div className="container stack-xl page-body">

      {toast && <div className="toast" role="status">{toast}</div>}

      <div className="filters">
        <div className="chips" role="tablist" aria-label={t("category")}>
          {PROMO_CATEGORIES.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} className="chip-btn" onClick={() => setCat(c.id)}>
              {c.id !== "all" && <span aria-hidden="true">{PROMO_ICONS[c.id]}</span>} {pick(c.label, base)}
            </button>
          ))}
        </div>
        {isManu && (
          <label className="switch"><input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> {t("onlyMyOffers")}</label>
        )}
      </div>

      {shown.length === 0 ? <div className="empty">{t("noPromotions")}</div> : (
        <div className="promos">
          {shown.map((p) => {
            const left = daysLeft(p.validTill);
            return (
              <article key={p.id} className="promo">
                <div className="promo__top">
                  <span className="promo__badge"><strong>{p.discount}%</strong><span>{t("off")}</span></span>
                  <span className="promo__cat"><span aria-hidden="true">{PROMO_ICONS[p.category]}</span> {pick(PROMO_CATEGORIES.find((c) => c.id === p.category)?.label, base)}</span>
                </div>
                <h3>{pick(p.title, base)}</h3>
                {pick(p.text, base) && <p className="promo__text">{pick(p.text, base)}</p>}
                <p className="promo__co"><span className="notranslate" translate="no">{p.company}</span>{p.mfId && <> · <span className="notranslate mono" translate="no">{p.mfId}</span></>}</p>
                {p.official && <p className="promo__official"><ICheck size={14} /> {t("promoOfficial")}</p>}
                {p.videoUrl && <a className="promo__video" href={p.videoUrl} target="_blank" rel="noreferrer">▶ {t("promoWatchVideo")}</a>}
                <div className="promo__foot">
                  <span className={`promo__valid${left <= 7 ? " is-soon" : ""}`}>
                    <IClock size={15} /> {left < 0 ? t("expired") : left <= 7 ? t("endsInDays", { n: left }) : `${t("validTill")} ${new Date(`${p.validTill}T00:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}`}
                  </span>
                  {p.code && (
                    <button type="button" className="code-btn" onClick={() => copy(p.code)} aria-label={`${t("copy")} ${p.code}`}>
                      <span className="notranslate mono" translate="no">{p.code}</span>
                      {copied === p.code ? <ICheck size={15} /> : <ICopy size={15} />}
                    </button>
                  )}
                </div>
                {p.mfId === user.nvId && (
                  <div className="promo__owner">
                    <span className="promo__mine">{t("yourOffer")}</span>
                    {p.status && p.status !== "accepted" && (
                      <span className={`promo__review promo__review--${p.status}`}>{p.status === "rejected" ? t("promoNotApproved") : t("promoInReview")}</span>
                    )}
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(p)}>{t("editOffer")}</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmDel(p)}>{t("deleteOffer")}</button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {editing && (
        <NewPromotion initial={editing} onClose={() => setEditing(null)}
          onCreated={(np) => { setAll((a) => a.map((x) => (x.id === editing.id ? { ...x, ...np } : x))); setEditing(null); setToast(t("promoSentForReview")); }} />
      )}
      {confirmDel && (
        <div className="modal">
          <div className="modal__box" role="alertdialog" aria-modal="true" aria-labelledby="del-offer">
            <h2 id="del-offer">{t("deleteOffer")}</h2>
            <p className="modal__lead">“{pick(confirmDel.title, base)}”</p>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setConfirmDel(null)}>{t("cancel")}</button>
              <button type="button" className="btn btn-danger" onClick={removeOffer}>{t("deleteOffer")}</button>
            </div>
          </div>
        </div>
      )}
      {creating && (
        <NewPromotion
          onClose={() => setCreating(false)}
          onCreated={(p) => { setAll((a) => [p, ...a]); setCreating(false); setToast(t("promoSentForReview")); setCat("all"); }}
        />
      )}
      </div>
    </div>
  );
}
