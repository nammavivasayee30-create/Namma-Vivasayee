import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { canListen, googleVoiceAvailable, listen, speak, stopSpeaking } from "../assistant/voice.js";

// Voice assistant on every page: say where to go ("market prices", "என் பண்ணை", "मंडी भाव") and the app opens it;
// say "read this page" to hear it; anything else is passed to Uzhavar Mitra as a question.
// It listens in the app language and reads aloud with Google text-to-speech when the server is connected.

const Svg = ({ children, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const IMicWave = (p) => <Svg {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M2.5 9v3M21.5 9v3" /></Svg>;
const IClose = (p) => <Svg {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>;
const ISpeaker = (p) => <Svg {...p}><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></Svg>;
const IStop = (p) => <Svg {...p}><rect x="6.5" y="6.5" width="11" height="11" rx="2" /></Svg>;

// Spoken words for each destination, in all five languages (en, ta, hi, kn, ml) (lower-case; any one of them is enough).
export const COMMANDS = [
  { to: "/sevai/prices", key: "mdTitle", words: { en: ["price", "mandi", "market rate"], ta: ["விலை", "மண்டி"], hi: ["भाव", "मंडी", "दाम", "कीमत"], ml: ["വില", "മണ്ടി", "ചന്ത"], kn: ["ಬೆಲೆ", "ದರ", "ಮಂಡಿ"] } },
  { to: "/my-farm", key: "fdTitle", words: { en: ["my farm", "farm dashboard"], ta: ["என் பண்ணை", "எனது பண்ணை"], hi: ["मेरा खेत", "मेरा फार्म"], ml: ["എന്റെ കൃഷി", "എന്റെ ഫാം", "എന്റെ തോട്ടം"], kn: ["ನನ್ನ ಹೊಲ", "ನನ್ನ ತೋಟ", "ನನ್ನ ಫಾರ್ಮ್"] } },
  { to: "/news", key: "nwTitle", words: { en: ["news"], ta: ["செய்தி"], hi: ["समाचार", "खबर", "ख़बर"], ml: ["വാർത്ത"], kn: ["ಸುದ್ದಿ"] } },
  { to: "/sevai/livestock", key: "lvTitle", words: { en: ["livestock", "cattle", "vaccin", "goat", "poultry", "cow"], ta: ["கால்நடை", "தடுப்பூசி", "மாடு", "ஆடு", "கோழி"], hi: ["पशु", "टीका", "गाय", "बकरी", "मुर्गी"], ml: ["കന്നുകാലി", "വാക്സിൻ", "പ്രതിരോധ കുത്തിവെപ്പ്", "പശു", "ആട്", "കോഴി"], kn: ["ಜಾನುವಾರು", "ಲಸಿಕೆ", "ಹಸು", "ಮೇಕೆ", "ಕೋಳಿ"] } },
  { to: "/sevai/schemes", key: "mSchemes", words: { en: ["scheme", "subsid"], ta: ["திட்ட", "மானிய"], hi: ["योजना", "सब्सिडी", "अनुदान"], ml: ["പദ്ധതി", "സബ്സിഡി", "ധനസഹായം"], kn: ["ಯೋಜನೆ", "ಸಬ್ಸಿಡಿ", "ಸಹಾಯಧನ"] } },
  { to: "/sevai/services", key: "esTitle", words: { en: ["e-sevai", "e sevai", "apply", "booking", "book input", "service request", "form"], ta: ["இ-சேவை", "இ சேவை", "விண்ணப்ப", "முன்பதிவு"], hi: ["ई-सेवा", "आवेदन", "बुकिंग"], ml: ["ഇ-സേവ", "ഇ സേവ", "അപേക്ഷ", "ബുക്കിംഗ്"], kn: ["ಇ-ಸೇವೆ", "ಅರ್ಜಿ", "ಬುಕಿಂಗ್"] } },
  { to: "/sevai/requests", key: "esMine", words: { en: ["my request", "request status"], ta: ["என் கோரிக்கை"], hi: ["मेरे अनुरोध"], ml: ["എന്റെ അപേക്ഷ", "എന്റെ അഭ്യർത്ഥന"], kn: ["ನನ್ನ ವಿನಂತಿ"] } },
  { to: "/sevai/foods", key: "mFoods", words: { en: ["millet", "sprout", "nuts"], ta: ["சிறுதானிய", "முளைகட்டி", "முளை", "கொட்டை"], hi: ["मिलेट", "श्री अन्न", "अंकुर", "मेवा"], kn: ["ಸಿರಿಧಾನ್ಯ", "ಮೊಳಕೆ"], ml: ["ചെറുധാന്യ", "മുളപ്പിച്ച", "നട്സ്"] } },
  { to: "/sevai/stock", key: "mStock", words: { en: ["stock"], ta: ["இருப்பு"], hi: ["स्टॉक"], ml: ["സ്റ്റോക്ക്", "ലഭ്യത"], kn: ["ದಾಸ್ತಾನು", "ಸ್ಟಾಕ್"] } },
  { to: "/sevai/market", key: "mMarket", words: { en: ["buy", "sell"], ta: ["வாங்க", "விற்க", "விற்பனை"], hi: ["खरीद", "बेच"], ml: ["വാങ്ങ", "വിൽക്ക", "വിൽപ്പന"], kn: ["ಖರೀದಿ", "ಮಾರಾಟ"] } },
  { to: "/sevai/ask", key: "mAsk", words: { en: ["expert"], ta: ["நிபுணர்"], hi: ["विशेषज्ञ"], ml: ["വിദഗ്ധ"], kn: ["ತಜ್ಞ"] } },
  { to: "/sevai/calculator", key: "mCalc", words: { en: ["calculator", "fertilizer calc"], ta: ["கணக்கீ", "கால்குலேட்டர்"], hi: ["कैलकुलेटर"], ml: ["കാൽക്കുലേറ്റർ"], kn: ["ಕ್ಯಾಲ್ಕುಲೇಟರ್"] } },
  { to: "/sevai/directory", key: "drTitle", words: { en: ["officer", "veterinar", "contact", "reservoir", "dam level", "fpo"], ta: ["அலுவலர்", "மருத்துவர்", "அணை"], hi: ["अधिकारी", "डॉक्टर", "बांध"], ml: ["ഓഫീസർ", "ഉദ്യോഗസ്ഥ", "ഡോക്ടർ", "അണക്കെട്ട്"], kn: ["ಅಧಿಕಾರಿ", "ವೈದ್ಯ", "ಅಣೆಕಟ್ಟು"] } },
  { to: "/book-slot", key: "navBookSlot", words: { en: ["slot", "rental"], ta: ["ஸ்லாட்", "வாடகை"], hi: ["स्लॉट", "किराया"], ml: ["സ്ലോട്ട്", "വാടക"], kn: ["ಸ್ಲಾಟ್", "ಬಾಡಿಗೆ"] } },
  { to: "/farming", key: "navFarming", words: { en: ["farming guide", "guide", "vivasayam"], ta: ["வழிகாட்டி", "விவசாயம்"], hi: ["गाइड", "मार्गदर्शिका"], ml: ["വഴികാട്ടി", "ഗൈഡ്"], kn: ["ಮಾರ್ಗದರ್ಶಿ", "ಗೈಡ್"] } },
  { to: "/trending", key: "navTrending", words: { en: ["trending", "video"], ta: ["டிரெண்டிங்", "வீடியோ"], hi: ["वीडियो", "ट्रेंडिंग"], ml: ["വീഡിയോ", "ട്രെൻഡിംഗ്"], kn: ["ವಿಡಿಯೋ", "ಟ್ರೆಂಡಿಂಗ್"] } },
  { to: "/promotions", key: "navPromotions", words: { en: ["offer", "promotion"], ta: ["சலுகை"], hi: ["ऑफ़र", "ऑफर"], ml: ["ഓഫർ"], kn: ["ಆಫರ್"] } },
  { to: "/profile", key: "myProfile", words: { en: ["profile", "my account"], ta: ["சுயவிவர", "என் கணக்கு"], hi: ["प्रोफ़ाइल", "प्रोफाइल"], ml: ["പ്രൊഫൈൽ", "എന്റെ അക്കൗണ്ട്"], kn: ["ಪ್ರೊಫೈಲ್"] } },
  { to: "/contact", key: "navContact", words: { en: ["contact us"], ta: ["தொடர்பு"], hi: ["संपर्क"], ml: ["ബന്ധപ്പെടുക"], kn: ["ಸಂಪರ್ಕ"] } },
  { to: "/", key: "navDashboard", words: { en: ["home", "main page"], ta: ["முகப்பு"], hi: ["होम", "मुख्य पृष्ठ"], ml: ["ഹോം", "പ്രധാന പേജ്"], kn: ["ಮುಖಪುಟ", "ಹೋಮ್"] } },
  { action: "feedback", key: "fbTab", words: { en: ["feedback", "complain"], ta: ["கருத்து", "புகார்"], hi: ["प्रतिक्रिया", "शिकायत"], ml: ["അഭിപ്രായ", "പരാതി"], kn: ["ಪ್ರತಿಕ್ರಿಯೆ", "ದೂರು"] } },
  { action: "read", key: "vaReadPage", words: { en: ["read this page", "read the page", "read aloud", "read page"], ta: ["பக்கத்தைப் படி", "படித்துக் காட்டு", "வாசி"], hi: ["पेज पढ़", "पढ़कर सुना"], ml: ["പേജ് വായിക്ക", "വായിച്ചു കേൾപ്പിക്ക"], kn: ["ಪುಟ ಓದು", "ಓದಿ ಹೇಳು"] } },
];

const norm = (s) => String(s || "").toLowerCase().normalize("NFC").replace(/[.,!?।:;"'“”‘’()]/g, " ").replace(/\s+/g, " ").trim();

/** Best destination for what was said, or null. Long sentences that are really questions go to the chatbot. */
export function matchCommand(text, lang) {
  const said = norm(text);
  if (!said) return null;
  let best = null;
  let bestScore = 0;
  for (const c of COMMANDS) {
    const words = [...(c.words[lang] || []), ...c.words.en];
    const score = words.reduce((n, w) => n + (said.includes(norm(w)) ? norm(w).length : 0), 0);
    if (score > bestScore) { best = c; bestScore = score; }
  }
  if (!best) return null;
  const long = said.split(" ").length > 6 && !best.action;
  const asking = /\?|^(how|what|when|why|which|where|can|should|is|are|do)\b/.test(said);
  return long || asking ? null : best;
}

/** The visible text of the page's main area, for reading aloud. */
export function pageText() {
  const main = document.querySelector("main") || document.body;
  const parts = [];
  const walk = (el) => {
    if (el.nodeType !== 1) return;
    const tag = el.tagName;
    if (["SCRIPT", "STYLE", "NAV", "BUTTON", "SELECT", "INPUT", "TEXTAREA", "SVG", "FORM", "IFRAME"].includes(tag) || el.getAttribute("aria-hidden") === "true" || el.hidden) return;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return;
    if (/^(H[1-6]|P|LI|TD|TH|DT|DD|FIGCAPTION|BLOCKQUOTE|LABEL)$/.test(tag)) {
      const txt = el.innerText.replace(/\s+/g, " ").trim();
      if (txt) parts.push(/[.!?।:]$/.test(txt) ? txt : `${txt}.`);
      return;
    }
    for (const ch of el.children) walk(ch);
  };
  walk(main);
  return parts.join(" ").slice(0, 2800);
}

export default function VoiceAssistant({ onAsk }) {
  const { base, t } = useI18n();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [reply, setReply] = useState("");
  const [reading, setReading] = useState(false);
  const [micOk, setMicOk] = useState(true);
  const stopRef = useRef(null);
  const btnRef = useRef(null);

  useEffect(() => { canListen().then(setMicOk); }, []);
  useEffect(() => () => { stopRef.current?.(); }, []);
  useEffect(() => { if (!open) { stopRef.current?.(); setListening(false); } }, [open]);
  useEffect(() => {
    // Other parts of the app (the "Listen" buttons, Feedback) can open the voice panel.
    const show = () => setOpen(true);
    window.addEventListener("nv:voice", show);
    return () => window.removeEventListener("nv:voice", show);
  }, []);

  const say = useCallback((text) => { setReply(text); speak(text, base); }, [base]);

  const readPage = useCallback(async () => {
    if (reading) { await stopSpeaking(); setReading(false); return; }
    const text = pageText();
    if (!text) return;
    setReading(true);
    await speak(text, base);
    setReading(false);
  }, [reading, base]);

  const act = useCallback((text) => {
    const cmd = matchCommand(text, base);
    if (!cmd) {
      setReply(t("vaAskingBot"));
      setOpen(false);
      onAsk?.(text);
      return;
    }
    if (cmd.action === "read") { readPage(); return; }
    if (cmd.action === "feedback") { setOpen(false); window.dispatchEvent(new Event("nv:feedback")); return; }
    say(t("vaOpening", { page: t(cmd.key) }));
    if (pathname !== cmd.to) navigate(cmd.to);
    setTimeout(() => setOpen(false), 1400);
  }, [base, t, onAsk, readPage, say, navigate, pathname]);

  const toggleMic = async () => {
    if (listening) { stopRef.current?.(); return; }
    if (!micOk) { setReply(t("vaNoMic")); return; }
    await stopSpeaking(); setReading(false);
    setHeard(""); setReply("");
    try {
      setListening(true);
      stopRef.current = await listen(base, {
        onText: (txt) => setHeard(txt),
        onEnd: (finalText) => {
          setListening(false); stopRef.current = null;
          if (finalText && finalText.trim()) act(finalText);
          else setReply(t("vaNotUnderstood"));
        },
      });
    } catch (e) {
      setListening(false);
      setReply(e?.code === "denied" ? t("vaDenied") : t("vaNoMic"));
    }
  };

  const examples = useMemo(() => t("vaExamples"), [t]);

  return (
    <>
      <button ref={btnRef} type="button" className={`va-btn${listening ? " is-on" : ""}`} onClick={() => setOpen((v) => !v)}
        aria-expanded={open} aria-label={t("vaOpen")} title={t("vaTitle")}>
        <IMicWave size={21} />
      </button>
      {open && (
        <div className="va-panel" role="dialog" aria-modal="false" aria-labelledby="va-title" lang={base}>
          <div className="va-panel__head">
            <h2 id="va-title">{t("vaTitle")}</h2>
            <button type="button" className="icon-btn" onClick={() => { setOpen(false); btnRef.current?.focus(); }} aria-label={t("vaClose")}><IClose size={18} /></button>
          </div>
          <p className="va-panel__lead">{t("vaLead")}</p>
          <button type="button" className={`va-mic${listening ? " is-on" : ""}`} onClick={toggleMic} aria-pressed={listening}
            aria-label={listening ? t("vqStop") : t("vaMic")}>
            <IMicWave size={34} />
            {listening && <span className="va-mic__ring" aria-hidden="true" />}
          </button>
          <p className="va-status" aria-live="polite">
            {listening ? t("vaListening") : heard ? <><span>{t("vaHeard")}:</span> “{heard}”</> : null}
          </p>
          {reply && <p className="va-reply" role="status">{reply}</p>}
          <p className="va-try"><strong>{t("vaTry")}:</strong> {examples}</p>
          <button type="button" className="btn btn-outline btn-sm va-read" onClick={readPage} aria-pressed={reading}>
            {reading ? <IStop size={16} /> : <ISpeaker size={16} />} {reading ? t("vaStopReading") : t("vaReadPage")}
          </button>
          <p className="va-engine">{googleVoiceAvailable() ? t("vaGoogleVoice") : t("vaDeviceVoice")}</p>
        </div>
      )}
    </>
  );
}
