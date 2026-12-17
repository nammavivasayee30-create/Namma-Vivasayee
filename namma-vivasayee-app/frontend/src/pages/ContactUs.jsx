import { useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { useI18n, pick } from "../i18n/I18nContext.jsx";
import { contactAPI } from "../api/index.js";
import { SecurityCodeBox, useSecurityCode } from "../components/SecurityCode.jsx";
import { CONTACT } from "../data/content.js";
import { ICheck, IClock, IMail, IPhone, IPin, ISend, IWhatsapp } from "../components/Icons.jsx";
import PageHead from "../components/PageHead.jsx";

const TOPICS = ["topicAccount", "topicBooking", "topicPromotion", "topicTrending", "topicOther"];
const FAQS = [["faq1q", "faq1a"], ["faq2q", "faq2a"], ["faq3q", "faq3a"], ["faq4q", "faq4a"]];

export default function ContactUs() {
  const { t, base } = useI18n();
  const { user } = useAuth();
  const [f, setF] = useState({ name: user?.name || "", email: user?.email || "", phone: user?.phone || "", topic: TOPICS[0], message: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState("");
  const [serverError, setServerError] = useState("");
  const sc = useSecurityCode();
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: "" })); };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = t("errNameReq");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) er.email = t("errEmail");
    if (f.phone.trim() && !/^\d{10}$/.test(f.phone.trim())) er.phone = t("errPhone");
    if (f.message.trim().length < 10) er.message = t("errMessage");
    if (!sc.ready()) { er.captcha = t("errCaptcha"); if (!sc.live) sc.reload(); }
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true); setServerError("");
    try {
      const r = await contactAPI.send({ ...f, topic: t(f.topic), nvId: user?.nvId || null, ...sc.payload() });
      setTicket(r.ticketId);
      setF((x) => ({ ...x, message: "" })); sc.reload();
    } catch (err) {
      if (err?.code === "captcha") { setErrors((x) => ({ ...x, captcha: t("errCaptcha") })); sc.reload(); }
      else setServerError(err.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="page">
      <PageHead image="gallery-tribal.jpg" icon={IPhone} title={t("navContact")} lead={t("contactLead")} />
      <div className="container stack-xl page-body">

      <div className="contact">
        <aside className="contact__info">
          <a className="cinfo" href={`tel:${CONTACT.phone.replace(/\s/g, "")}`}><IPhone /><span><strong>{t("callUs")}</strong><span className="notranslate" translate="no">{CONTACT.phone}</span></span></a>
          <a className="cinfo" href={`https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer"><IWhatsapp /><span><strong>WhatsApp</strong><span className="notranslate" translate="no">{CONTACT.whatsapp}</span></span></a>
          <a className="cinfo" href={`mailto:${CONTACT.email}`}><IMail /><span><strong>{t("emailUs")}</strong><span className="notranslate" translate="no">{CONTACT.email}</span></span></a>
          <div className="cinfo"><IPin /><span><strong>{t("visitUs")}</strong><span>{pick(CONTACT.address, base)}</span></span></div>
          <div className="cinfo"><IClock /><span><strong>{t("hours")}</strong><span>{pick(CONTACT.hours, base)}</span></span></div>
        </aside>

        <form className="contact__form" onSubmit={submit} noValidate>
          <h2 className="h3">{t("sendMessage")}</h2>
          {ticket && (
            <div className="booked-ok" role="status">
              <ICheck size={22} />
              <div><strong>{t("messageSent")}</strong><p>{t("ticketNo")}: <span className="notranslate mono" translate="no">{ticket}</span></p></div>
            </div>
          )}
          <div className="field-row">
            <label className="field"><span>{t("fullName")} *</span><input type="text" value={f.name} onChange={set("name")} aria-invalid={!!errors.name || undefined} />{errors.name && <span className="error-text">{errors.name}</span>}</label>
            <label className="field"><span>{t("emailId")} *</span><input type="email" value={f.email} onChange={set("email")} aria-invalid={!!errors.email || undefined} />{errors.email && <span className="error-text">{errors.email}</span>}</label>
          </div>
          <div className="field-row">
            <label className="field"><span>{t("phoneNumber")} <small className="muted">({t("optional")})</small></span><input type="tel" maxLength={10} value={f.phone} onChange={set("phone")} />{errors.phone && <span className="error-text">{errors.phone}</span>}</label>
            <label className="field"><span>{t("topic")}</span>
              <select value={f.topic} onChange={set("topic")}>{TOPICS.map((k) => <option key={k} value={k}>{t(k)}</option>)}</select>
            </label>
          </div>
          <label className="field"><span>{t("message")} *</span><textarea rows={5} value={f.message} onChange={set("message")} placeholder={t("messagePh")} aria-invalid={!!errors.message || undefined} />{errors.message && <span className="error-text">{errors.message}</span>}</label>
          {serverError && <div className="error" role="alert">{serverError}</div>}
          <SecurityCodeBox sc={sc} id="contact-cap" label={t("captcha")} newLabel={t("newCode")} placeholder={t("typeCode")} invalid={!!errors.captcha} />
          {errors.captcha && <em className="enq__err">{errors.captcha}</em>}
          <button type="submit" className="btn btn-green" disabled={busy}><ISend size={18} /> {busy ? t("sending") : t("send")}</button>
        </form>
      </div>

      <section className="stack">
        <h2 className="h2">{t("faqTitle")}</h2>
        <div className="faqs">
          {FAQS.map(([q, a]) => (
            <details key={q} className="faq"><summary>{t(q)}</summary><p>{t(a)}</p></details>
          ))}
        </div>
      </section>
      </div>
    </div>
  );
}
