import { useRef } from "react";
import { useI18n } from "../i18n/I18nContext.jsx";
import { IMail, IPhone } from "./Icons.jsx";

// Six auto-advancing digit boxes (your original OTP input behaviour: typing, backspace and paste).
// Browser / phone auto-fill is switched off: the code is typed from the email or SMS.
export function OtpBoxes({ value, onChange, autoFocus = true, invalid = false }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");

  const set = (i, d) => {
    const next = [...digits];
    next[i] = d;
    onChange(next.join(""));
  };

  const handleChange = (i, e) => {
    const val = e.target.value;
    if (!/^\d*$/.test(val)) return;
    set(i, val ? val.slice(-1) : "");
    if (val && i < 5) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData("text").trim();
    if (/^\d{6}$/.test(pasted)) {
      e.preventDefault();
      onChange(pasted);
      refs.current[5]?.focus();
    }
  };

  return (
    <div className="otp-boxes" onPaste={handlePaste}>
      {digits.map((d, i) => (
        <input
          key={i}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={1}
          value={d}
          aria-label={`Digit ${i + 1}`}
          aria-invalid={invalid || undefined}
          className="otp-box"
          ref={(el) => (refs.current[i] = el)}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          autoFocus={autoFocus && i === 0}
        />
      ))}
    </div>
  );
}

// Where the code was sent. The code itself is never shown or filled in by the app: the person reads it
// from the email / SMS and types it.
export function OtpSentTo({ sentTo }) {
  const { t } = useI18n();
  if (!sentTo) return null;
  const list = typeof sentTo === "string" ? [[sentTo.includes("@") ? "email" : "phone", sentTo]] : Object.entries(sentTo);
  if (!list.length) return null;
  return (
    <ul className="otp-sent" aria-label={t("otpSentHeading")}>
      {list.map(([ch, to]) => {
        const Icon = ch === "phone" ? IPhone : IMail;
        return (
          <li key={ch}><Icon size={18} /><span>{ch === "phone" ? t("viaMobile") : t("viaEmail")}</span><strong className="notranslate" translate="no">{to}</strong></li>
        );
      })}
    </ul>
  );
}

// In-browser preview only: points to the Demo inbox (the code itself is never shown here).
export function PreviewOtpNote() {
  const { t } = useI18n();
  if (import.meta.env.VITE_API_MODE === "live") return null;
  return <p className="otp-preview-note">{t("previewOtpNote")}</p>;
}
