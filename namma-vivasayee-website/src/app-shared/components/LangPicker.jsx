import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/I18nContext.jsx";
import { LANGS, langInfo } from "../i18n/langs.js";
import { GT_LANGUAGES } from "../lib/gtranslate.js";
import { IGlobe, ICheck } from "./Icons.jsx";

// One language control for the whole app, in three shapes:
//   variant="select" — compact <select> for the header bars
//   variant="dock"   — round button beside the chatbot that opens a language menu
//   variant="chips"  — a row of buttons (sign-in / sign-up / OTP screens)
export default function LangPicker({ variant = "select", id = "lang", tone = "light" }) {
  const { lang, base, t, changeLang } = useI18n();

  if (variant === "chips") {
    return (
      <div className="auth-lang" role="group" aria-label={t("language")}>
        <IGlobe size={16} aria-hidden="true" />
        {LANGS.map((l) => (
          <button key={l.code} type="button" lang={l.code} className="auth-lang__btn notranslate" translate="no"
            aria-pressed={base === l.code} onClick={() => changeLang(l.code)}>{l.label}</button>
        ))}
      </div>
    );
  }

  if (variant === "dock") return <DockPicker />;

  return (
    <label className={`lang lang--${tone}`} htmlFor={id}>
      <IGlobe size={16} />
      <span className="sr-only">{t("language")}</span>
      <select id={id} className="notranslate" translate="no" value={lang} onChange={(e) => changeLang(e.target.value)}>
        <optgroup label={t("appLanguages")}>
          {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </optgroup>
        <optgroup label={t("moreLanguages")}>
          {GT_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </optgroup>
      </select>
    </label>
  );
}

function DockPicker() {
  const { lang, base, t, changeLang } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); window.removeEventListener("keydown", key); };
  }, [open]);
  const cur = langInfo(base);
  const choose = (code) => { changeLang(code); setOpen(false); };
  return (
    <div className="lp-dock" ref={ref}>
      {open && (
        <div className="lp-dock__menu" role="menu" aria-label={t("chooseLanguage")}>
          <p className="lp-dock__head">{t("appLanguages")}</p>
          {LANGS.map((l) => (
            <button key={l.code} type="button" role="menuitemradio" aria-checked={lang === l.code} lang={l.code} className="notranslate" translate="no" onClick={() => choose(l.code)}>
              <span>{l.label}</span>{lang === l.code && <ICheck size={15} />}
            </button>
          ))}
          <p className="lp-dock__head">{t("moreLanguages")}</p>
          {GT_LANGUAGES.map((l) => (
            <button key={l.code} type="button" role="menuitemradio" aria-checked={lang === l.code} lang={l.code} className="notranslate" translate="no" onClick={() => choose(l.code)}>
              <span>{l.label}</span>{lang === l.code && <ICheck size={15} />}
            </button>
          ))}
        </div>
      )}
      <button type="button" className="ac-applang" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}
        aria-label={`${t("chooseLanguage")} — ${cur.label}`} title={t("chooseLanguage")}>
        <IGlobe size={16} /><span className="ac-applang__long notranslate" translate="no">{cur.label}</span>
        <span className="ac-applang__short notranslate" aria-hidden="true" translate="no">{cur.short}</span>
      </button>
    </div>
  );
}
