import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { contactAPI } from "../api/index.js";
import { CONTACT } from "../data/content.js";
import { SecurityCodeBox, useSecurityCode } from "./SecurityCode.jsx";
import { ICheck, IClose, IHome, IMail, IPhone, IWhatsapp, IChevronR } from "./Icons.jsx";

const TOPICS = ["topicBooking", "topicAccount", "topicPromotion", "topicOther"];

// "Enquire now" form, used in the floating rail and on the dashboard.
export function EnquiryForm({ compact = false, onDone }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [f, setF] = useState({ name: user?.name || "", phone: user?.phone || "", email: user?.email || "", city: "", topic: TOPICS[0], message: "", whatsapp: true });
  const sc = useSecurityCode();
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState("");
  const [serverError, setServerError] = useState("");
  const set = (k) => (e) => { const v = e.target.type === "checkbox" ? e.target.checked : e.target.value; setF((x) => ({ ...x, [k]: v })); setErrors((x) => ({ ...x, [k]: "" })); };
  const uid = compact ? "eq-m" : "eq";

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = t("errNameReq");
    if (!/^\d{10}$/.test(f.phone.trim())) er.phone = t("errPhone");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) er.email = t("errEmail");
    if (f.message.trim().length < 10) er.message = t("errMessage");
    if (!sc.ready()) { er.captcha = t("errCaptcha"); if (!sc.live) sc.reload(); }
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true); setServerError("");
    try {
      const r = await contactAPI.send({
        name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), topic: t(f.topic),
        message: `${f.message.trim()}${f.city.trim() ? `\n\nCity / district: ${f.city.trim()}` : ""}${f.whatsapp ? "\nPrefers WhatsApp updates" : ""}`,
        nvId: user?.nvId || null,
        ...sc.payload(),
      });
      setTicket(r.ticketId);
      setF((x) => ({ ...x, message: "" })); sc.reload();
      onDone?.(r.ticketId);
    } catch (err) {
      if (err?.code === "captcha") { setErrors((x) => ({ ...x, captcha: t("errCaptcha") })); sc.reload(); }
      else setServerError(err.message);
    } finally { setBusy(false); }
  };

  if (ticket) {
    return (
      <div className="enq-done" role="status">
        <span className="enq-done__icon"><ICheck size={26} /></span>
        <h3>{t("messageSent")}</h3>
        <p>{t("ticketNo")}: <strong className="notranslate" translate="no">{ticket}</strong></p>
        <p className="muted">{t("enqReply")}</p>
        <button type="button" className="btn btn-outline" onClick={() => setTicket("")}>{t("sendAnother")}</button>
      </div>
    );
  }

  return (
    <form className={`enq${compact ? " enq--compact" : ""}`} onSubmit={submit} noValidate>
      <div className="enq__grid">
        <label className="fld"><span>{t("fullName")} *</span><input id={`${uid}-name`} type="text" value={f.name} onChange={set("name")} aria-invalid={!!errors.name || undefined} />{errors.name && <em>{errors.name}</em>}</label>
        <label className="fld"><span>{t("phoneNumber")} *</span><input id={`${uid}-phone`} type="tel" inputMode="numeric" maxLength={10} value={f.phone} onChange={set("phone")} aria-invalid={!!errors.phone || undefined} />{errors.phone && <em>{errors.phone}</em>}</label>
        <label className="fld"><span>{t("emailId")} *</span><input id={`${uid}-email`} type="email" value={f.email} onChange={set("email")} aria-invalid={!!errors.email || undefined} />{errors.email && <em>{errors.email}</em>}</label>
        <label className="fld"><span>{t("cityDistrict")}</span><input id={`${uid}-city`} type="text" value={f.city} onChange={set("city")} placeholder={t("cityPh")} /></label>
      </div>
      <fieldset className="radios">
        <legend>{t("enquiryAbout")}</legend>
        {TOPICS.map((k) => (
          <label key={k} className="radio"><input type="radio" name={`${uid}-topic`} value={k} checked={f.topic === k} onChange={set("topic")} /> <span>{t(k)}</span></label>
        ))}
      </fieldset>
      <label className="fld"><span>{t("message")} *</span><textarea id={`${uid}-msg`} rows={compact ? 3 : 4} value={f.message} onChange={set("message")} placeholder={t("messagePh")} aria-invalid={!!errors.message || undefined} />{errors.message && <em>{errors.message}</em>}</label>
      <label className="check"><input id={`${uid}-wa`} type="checkbox" checked={f.whatsapp} onChange={set("whatsapp")} /> <span>{t("waUpdates")}</span></label>
      <SecurityCodeBox sc={sc} id={`${uid}-cap`} label={t("captcha")} newLabel={t("newCode")} placeholder={t("typeCode")} invalid={!!errors.captcha} />
      {errors.captcha && <em className="enq__err">{errors.captcha}</em>}
      {serverError && <p className="error" role="alert">{serverError}</p>}
      <button type="submit" className="btn btn-green btn-lg" disabled={busy}>{busy ? t("sending") : t("submitEnquiry")} <IChevronR size={16} /></button>
    </form>
  );
}

export default function FloatingActions() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <nav className="fab-rail" aria-label={t("quickActions")}>
        <Link to="/" className="fab-rail__btn" aria-label={t("navHome")}><IHome size={20} /><span>{t("navHome")}</span></Link>
        <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="fab-rail__btn" aria-label={t("callUs")}><IPhone size={20} /><span>{t("callUs")}</span></a>
        <a href={`https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="fab-rail__btn fab-rail__btn--wa" aria-label="WhatsApp"><IWhatsapp size={20} /><span>WhatsApp</span></a>
        <button type="button" className="fab-rail__btn fab-rail__btn--enq" onClick={() => setOpen(true)} aria-label={t("enquireNow")}><IMail size={20} /><span>{t("enquireNow")}</span></button>
      </nav>
      {open && (
        <div className="modal">
          <div className="modal__box modal__box--wide" role="dialog" aria-modal="true" aria-labelledby="enq-title">
            <div className="modal__top">
              <div>
                <p className="eyebrow">{t("enquireNow")}</p>
                <h2 id="enq-title">{t("enqTitle")}</h2>
              </div>
              <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={t("close")}><IClose /></button>
            </div>
            <EnquiryForm compact />
          </div>
        </div>
      )}
    </>
  );
}
