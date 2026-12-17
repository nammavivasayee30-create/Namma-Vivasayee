import { useEffect, useState } from "react";
import { useI18n } from "../i18n/I18nContext.jsx";
import { speak, stopSpeaking } from "../assistant/voice.js";

const ISpeaker = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
  </svg>
);
const IStop = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2" /></svg>
);

// "Listen" button: reads the given text aloud in the app language (Google voice when connected).
let playingId = 0;
export default function SpeakButton({ text, label, className = "", small = true }) {
  const { base, t } = useI18n();
  const [on, setOn] = useState(false);
  const [me] = useState(() => ++playingId);
  useEffect(() => () => { if (on) stopSpeaking(); }, [on]);
  const click = async (e) => {
    e.stopPropagation();
    if (on) { await stopSpeaking(); setOn(false); return; }
    window.dispatchEvent(new CustomEvent("nv:speak", { detail: me }));
    setOn(true);
    await speak(typeof text === "function" ? text() : text, base);
    setOn(false);
  };
  useEffect(() => {
    const other = (e) => { if (e.detail !== me) setOn(false); };
    window.addEventListener("nv:speak", other);
    return () => window.removeEventListener("nv:speak", other);
  }, [me]);
  return (
    <button type="button" className={`speak-btn${small ? " speak-btn--sm" : ""}${on ? " is-on" : ""} ${className}`} onClick={click} aria-pressed={on}
      aria-label={on ? t("stopListen") : (label || t("listen"))} title={on ? t("stopListen") : (label || t("listen"))}>
      {on ? <IStop /> : <ISpeaker />}<span>{on ? t("stopListen") : (label || t("listen"))}</span>
    </button>
  );
}
