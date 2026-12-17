import { useEffect, useState } from "react";
import { useI18n } from "../i18n/I18nContext.jsx";
import { demoInbox } from "../api/demoInbox.js";
import { IClose, IMail, IPhone } from "./Icons.jsx";
import { localeOf } from "../i18n/langs.js";

// Preview build only: the email / SMS that the server would send (OTP codes, recovered IDs) arrive here.
export default function DemoInbox() {
  const { t, base } = useI18n();
  const [list, setList] = useState(demoInbox.list);
  const [open, setOpen] = useState(false);
  useEffect(() => demoInbox.subscribe(setList), []);
  useEffect(() => {
    if (!open) return undefined;
    demoInbox.markAllRead();
    const k = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, list.length]);
  const unread = list.filter((m) => !m.read).length;
  const time = (iso) => new Date(iso).toLocaleTimeString(localeOf(base), { hour: "numeric", minute: "2-digit" });

  return (
    <>
      <button type="button" className="inbox-btn" onClick={() => setOpen(true)} aria-label={`${t("demoInbox")}${unread ? ` (${unread})` : ""}`} title={t("demoInbox")}>
        <IMail size={20} />
        {unread > 0 && <span className="inbox-btn__badge">{unread}</span>}
      </button>
      {open && (
        <div className="inbox" role="dialog" aria-modal="true" aria-labelledby="inbox-title">
          <button type="button" className="inbox__scrim" onClick={() => setOpen(false)} aria-label={t("close")} />
          <section className="inbox__panel">
            <header className="inbox__head">
              <div>
                <h2 id="inbox-title">{t("demoInbox")}</h2>
                <p>{t("demoInboxLead")}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={t("close")}><IClose /></button>
            </header>
            {list.length === 0 ? <p className="inbox__empty">{t("demoInboxEmpty")}</p> : (
              <ul className="inbox__list">
                {list.map((m) => (
                  <li key={m.id} className={`inbox__msg inbox__msg--${m.channel}`}>
                    <span className="inbox__icon">{m.channel === "sms" ? <IPhone size={18} /> : <IMail size={18} />}</span>
                    <div>
                      <div className="inbox__meta"><strong>{m.subject}</strong><span>{time(m.at)}</span></div>
                      <span className="inbox__to notranslate" translate="no">{m.channel === "sms" ? "SMS" : "Email"} · {m.to}</span>
                      <p className="notranslate" translate="no">{m.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {list.length > 0 && <button type="button" className="btn btn-outline btn-sm inbox__clear" onClick={() => demoInbox.clear()}>{t("demoInboxClear")}</button>}
          </section>
        </div>
      )}
    </>
  );
}

// Inline version for the sign-in screens: the latest messages sit inside the form card (nothing floats on the page).
export function DemoInboxInline() {
  const { t, base } = useI18n();
  const [list, setList] = useState(demoInbox.list);
  useEffect(() => demoInbox.subscribe(setList), []);
  if (!list.length) return null;
  const time = (iso) => new Date(iso).toLocaleTimeString(localeOf(base), { hour: "numeric", minute: "2-digit" });
  return (
    <details className="inbox-inline" open>
      <summary><IMail size={16} /> {t("demoInbox")} <span>({list.length})</span></summary>
      <p className="inbox-inline__lead">{t("demoInboxLead")}</p>
      <ul>
        {list.slice(0, 3).map((m) => (
          <li key={m.id}>
            <span className="inbox-inline__meta">{m.channel === "sms" ? <IPhone size={14} /> : <IMail size={14} />} <span className="notranslate" translate="no">{m.to}</span> · {time(m.at)}</span>
            <p className="notranslate" translate="no">{m.text}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}
