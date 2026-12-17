import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { assistantAPI } from "../api/assistant.js";
import { API_MODE } from "../api/http.js";
import { vivasayamAPI } from "../api/vivasayam.js";
import { FAQ, matchFaq } from "./faq.js";
import { greetingReply, isFarmingRelated, isGreeting, offTopicReply } from "./smalltalk.js";
import { findCentres } from "./previewChat.js";
import { A_STRINGS } from "./strings.js";
import { makeStrings, pick, tx } from "../i18n/dict.js";
import { LANGS } from "../i18n/langs.js";
import Markdown from "./Markdown.jsx";
import { ApplicationCard, CropPlanCard, FertilizerCard, IrrigationCard } from "./FarmCards.jsx";
import { isFarmRequest } from "./previewFarm.js";
import { canListen, canSpeak, hasVoice, listen, speak, stopSpeaking } from "./voice.js";
import "./assistant.css";
import { localeOf } from "../i18n/langs.js";

// Uzhavar Mitra (உழவர் மித்ரா) — floating farming chatbot with typing, voice input, read-aloud and English / Tamil.
const aStrings = makeStrings(A_STRINGS);
const chipsFor = (lang) => A_STRINGS[lang]?.chips || A_STRINGS.en.chips.map(([icon, q]) => [icon, tx(q, lang)]);
const STORE = "nv_assistant_chat_v1";
const VOICE_KEY = "nv_assistant_voice";
const TEASER_KEY = "nv_assistant_teaser_seen";

const Svg = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
// Uzhavar Mitra's face: a friendly bot with a sprouting leaf antenna.
const IBot = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className="ac-bot">
    <path d="M16 9V6.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M16 6.4c0-2.6 1.8-4.2 4.6-4.2 0 2.6-1.8 4.2-4.6 4.2z" fill="currentColor" className="ac-bot__leaf" />
    <rect x="5.5" y="9" width="21" height="17" rx="6.5" stroke="currentColor" strokeWidth="1.9" />
    <rect x="9" y="13" width="14" height="8.5" rx="4.25" fill="currentColor" className="ac-bot__visor" />
    <circle cx="13" cy="17.2" r="1.6" className="ac-bot__eye" />
    <circle cx="19" cy="17.2" r="1.6" className="ac-bot__eye" />
    <path d="M3 15.5v4M29 15.5v4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M13 29h6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);
const IMic = (p) => <Svg {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></Svg>;
const ISend = (p) => <Svg {...p}><path d="M4 12l16-8-6 17-3-7-7-2z" /></Svg>;
const ISpeaker = (p) => <Svg {...p}><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></Svg>;
const IMute = (p) => <Svg {...p}><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M17 9l5 6M22 9l-5 6" /></Svg>;
const IStop = (p) => <Svg {...p}><rect x="6.5" y="6.5" width="11" height="11" rx="2" /></Svg>;
const IClose = (p) => <Svg {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>;
const IPin = (p) => <Svg {...p}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></Svg>;
const IGlobe = (p) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18" /></Svg>;
const IRefresh = (p) => <Svg {...p}><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></Svg>;
const ICopy = (p) => <Svg {...p}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></Svg>;
const IPhone = (p) => <Svg {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></Svg>;
const CHIP_ICONS = {
  weather: <Svg size={16}><path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 11a3.5 3.5 0 0 0 1 7z" /></Svg>,
  soil: <Svg size={16}><path d="M3 17h18M5 21h14M12 3v10M8 7l4-4 4 4" /></Svg>,
  pest: <Svg size={16}><ellipse cx="12" cy="13" rx="4" ry="6" /><path d="M12 7V4M8 9 5 7M16 9l3-2M8 14H4M16 14h4M8.5 18 6 20M15.5 18l2.5 2" /></Svg>,
  water: <Svg size={16}><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" /></Svg>,
  cow: <Svg size={16}><path d="M6 8c-2 0-3-1.5-3-3 2 0 3 .5 4 1.5M18 8c2 0 3-1.5 3-3-2 0-3 .5-4 1.5" /><rect x="7" y="6" width="10" height="12" rx="4" /><circle cx="10" cy="15" r=".5" /><circle cx="14" cy="15" r=".5" /></Svg>,
  slot: <Svg size={16}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Svg>,
  app: <Svg size={16}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M6 16c.6-1.4 1.7-2 3-2s2.4.6 3 2M15 10h3M15 13h3" /></Svg>,
};

const loadChat = () => { try { return JSON.parse(sessionStorage.getItem(STORE)) || []; } catch { return []; } };
const saveChat = (m) => { try { sessionStorage.setItem(STORE, JSON.stringify(m.slice(-40))); } catch { /* storage blocked */ } };

function WeatherCard({ d, s, lang }) {
  const c = d.current || {};
  const num = (v, unit = "") => (v === null || v === undefined ? "—" : `${Math.round(v)}${unit}`);
  const day = (iso) => {
    if (!iso) return "";
    const dt = new Date(`${iso}T12:00:00+05:30`);
    return dt.toLocaleDateString(localeOf(lang), { weekday: "short", day: "numeric" });
  };
  const at = d.fetchedAt ? new Date(d.fetchedAt).toLocaleTimeString(localeOf(lang), { hour: "numeric", minute: "2-digit" }) : "";
  return (
    <section className="ac-card ac-wx" aria-label={`${s.weatherTitle}: ${d.place}`}>
      <header className="ac-wx__head">
        <span className="ac-card__eyebrow">{s.weatherTitle}</span>
        <strong className="ac-wx__place">{d.place}</strong>
      </header>
      <div className="ac-wx__now">
        <span className="ac-wx__temp">{num(c.tempC, "°")}</span>
        <div>
          <p className="ac-wx__cond">{c.condition || "—"}</p>
          <p className="ac-wx__feels">{s.feelsLike} {num(c.feelsLikeC, "°C")}</p>
        </div>
      </div>
      <dl className="ac-wx__facts">
        <div><dt>{s.humidity}</dt><dd>{num(c.humidity, "%")}</dd></div>
        <div><dt>{s.rain}</dt><dd>{num(c.rainChance, "%")}</dd></div>
        <div><dt>{s.wind}</dt><dd>{num(c.windKmh, " km/h")}</dd></div>
        <div><dt>{s.uv}</dt><dd>{num(c.uvIndex)}</dd></div>
      </dl>
      {d.days?.length > 0 && (
        <ol className="ac-wx__days">
          {d.days.slice(0, 5).map((x) => (
            <li key={x.date}>
              <span className="ac-wx__day">{day(x.date)}</span>
              <span className="ac-wx__range">{num(x.maxC, "°")}<em>{num(x.minC, "°")}</em></span>
              <span className="ac-wx__rain" title={s.rain}>{num(x.rainChance, "%")}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="ac-card__source">{s.source}: {d.source}{at ? ` · ${s.updated} ${at}` : ""}</p>
    </section>
  );
}

function CentresCard({ d, s, onOpen }) {
  const list = (d.centres || []).slice(0, 5);
  return (
    <section className="ac-card ac-centres" aria-label={s.centresTitle}>
      <span className="ac-card__eyebrow">{s.centresTitle}</span>
      <ul>
        {list.map((c, i) => (
          <li key={`${c.serviceId}-${i}`}>
            <div className="ac-centres__main">
              <strong>{c.name}</strong>
              <span className="ac-centres__svc">{c.service}{c.servesAllLocations ? ` · ${s.allLocations}` : ""}</span>
              {c.timing && <span className="ac-centres__meta">{s.hours}: {c.timing}</span>}
              {c.address && <span className="ac-centres__meta">{c.address}</span>}
            </div>
            {c.phone && /\d/.test(c.phone) && (
              <a className="ac-centres__call" href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} aria-label={`${s.call} ${c.name}`}><IPhone size={16} /><span>{s.call}</span></a>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="ac-link" onClick={() => onOpen(list[0]?.serviceId)}>{s.openDirectory} →</button>
    </section>
  );
}

// Knowledge-base passages the answer cites: label, title, publisher (link) and how the fact was checked.
function SourcesList({ list, s }) {
  return (
    <section className="ac-sources" aria-label={s.sources}>
      <span className="ac-card__eyebrow">{s.sources}</span>
      <ol>
        {list.map((x) => (
          <li key={x.label}>
            <span className="ac-sources__k" aria-hidden="true">{x.label}</span>
            <div>
              <strong>{x.title}</strong>
              <a href={x.url} target="_blank" rel="noopener noreferrer" aria-label={`${s.openSource}: ${x.source}`}>{x.source} ↗</a>
              {x.verification && <small>{x.verification}</small>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Assistant({ ready = true, immersive = false, extra = null }) {
  const { base } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  // "Hi!" help-desk greeting that pops up by itself once per visit.
  const [teaser, setTeaser] = useState(false);
  const [lang, setLang] = useState(base);
  const s = useMemo(() => ({ ...aStrings(lang), chips: chipsFor(lang) }), [lang]);
  const [messages, setMessages] = useState(loadChat);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState("");
  const [notice, setNotice] = useState("");
  const [voiceOn, setVoiceOn] = useState(() => { try { return localStorage.getItem(VOICE_KEY) === "1"; } catch { return false; } });
  const [speakingId, setSpeakingId] = useState(null);
  const [listening, setListening] = useState(false);
  const [micOk, setMicOk] = useState(false);
  const [location, setLocation] = useState(null);
  const [copied, setCopied] = useState(null);
  const [moreQs, setMoreQs] = useState(false);
  const stopListen = useRef(null);
  const ctl = useRef(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);

  useEffect(() => { setLang(base); }, [base]);
  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(TEASER_KEY) === "1"; } catch { /* storage blocked */ }
    // Wait until the welcome splash has closed, then greet once per visit.
    if (!ready || seen || messages.length) return undefined;
    const t = setTimeout(() => setTeaser(true), 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  const hideTeaser = () => { setTeaser(false); try { sessionStorage.setItem(TEASER_KEY, "1"); } catch { /* ignore */ } };
  const openChat = () => { hideTeaser(); setOpen(true); };
  // The greeting bubble closes by itself after 8 seconds so it never covers the page for long.
  useEffect(() => {
    if (!teaser) return undefined;
    const t = setTimeout(hideTeaser, 8000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teaser]);
  useEffect(() => { saveChat(messages); }, [messages]);
  useEffect(() => { canListen().then(setMicOk); }, []);
  useEffect(() => { try { localStorage.setItem(VOICE_KEY, voiceOn ? "1" : "0"); } catch { /* ignore */ } }, [voiceOn]);
  useEffect(() => {
    const el = listRef.current;
    // Empty chat: show the greeting from the top; otherwise follow the newest message.
    if (el) el.scrollTop = messages.length || busy ? el.scrollHeight : 0;
  }, [messages, streaming, busy, open]);
  useEffect(() => {
    if (!open) return undefined;
    setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = useCallback(() => {
    setOpen(false);
    stopSpeaking(); setSpeakingId(null);
    stopListen.current?.(); setListening(false);
    setTimeout(() => launcherRef.current?.focus(), 0);
  }, []);

  const readAloud = useCallback(async (id, text) => {
    if (speakingId === id) { await stopSpeaking(); setSpeakingId(null); return; }
    if (!(await hasVoice(lang))) setNotice(s.noVoice);
    setSpeakingId(id);
    await speak(String(text).replace(/\s?\[K\d+\]/g, ""), lang); // citation labels are not read aloud
    setSpeakingId((cur) => (cur === id ? null : cur));
  }, [speakingId, lang, s.noVoice]);

  const send = useCallback(async (textIn) => {
    const text = String(textIn ?? draft).trim();
    if (!text || busy) return;
    stopListen.current?.();
    await stopSpeaking(); setSpeakingId(null);
    setNotice("");
    const next = [...messages, { id: `u${Date.now()}`, role: "user", content: text }];
    setMessages(next); setDraft(""); setBusy(true); setStreaming("");
    ctl.current = new AbortController();
    try {
      // A greeting gets a greeting back; in the preview (no AI model) a question that is not about farming or
      // the app gets one fixed sentence. With the server connected, the model applies the same rule.
      const quick = isGreeting(text) ? greetingReply(text, lang, user?.name)
        : API_MODE !== "live" && !isFarmingRelated(text) ? offTopicReply(lang) : null;
      if (quick) {
        await new Promise((res) => setTimeout(res, 300));
        const msg = { id: `a${Date.now()}`, role: "assistant", content: quick, lang };
        setMessages((m) => [...m, msg]);
        if (voiceOn) readAloud(msg.id, msg.content);
        return;
      }
      // Default questions answer instantly (no server or AI needed); live-data questions still go to the server.
      const faq = matchFaq(text, isFarmRequest(text));
      if (faq && !(API_MODE === "live" && faq.live)) {
        await new Promise((res) => setTimeout(res, 450));
        const cards = [];
        if (faq.centres) {
          try {
            const data = await vivasayamAPI.get();
            const c = findCentres(data, faq.centres.service, faq.centres.city, lang);
            if (c.centres.length) cards.push({ type: "centres", data: c });
          } catch { /* directory unavailable: answer without the card */ }
        }
        const msg = { id: `a${Date.now()}`, role: "assistant", content: pick(faq.a, lang), cards, lang };
        setMessages((m) => [...m, msg]);
        if (voiceOn) readAloud(msg.id, msg.content);
        return;
      }
      const r = await assistantAPI.chat({
        messages: next.map(({ role, content }) => ({ role, content })), lang, location, user,
        signal: ctl.current.signal, onText: (t) => setStreaming(t),
      });
      const msg = { id: `a${Date.now()}`, role: "assistant", content: r.reply, cards: r.cards || [], sources: r.sources || [], lang };
      setMessages((m) => [...m, msg]);
      if (voiceOn) readAloud(msg.id, msg.content);
    } catch (e) {
      const code = e?.code;
      if (code === "cancelled" || e?.message === "canceled") {
        if (e?.text) setMessages((m) => [...m, { id: `a${Date.now()}`, role: "assistant", content: e.text, lang }]);
      } else {
        const msg = code === "preview_unavailable" ? s.previewUnavailable
          : code === "not_granted" || code === "sampling_disabled" ? s.previewNeedsClaude
          : code === "rate_limited" ? s.rateLimited
          : e?.message && e?.success === false ? e.message : s.error;
        setMessages((m) => [...m, { id: `e${Date.now()}`, role: "assistant", content: msg, error: true, lang }]);
      }
    } finally {
      setBusy(false); setStreaming(""); ctl.current = null;
    }
  }, [draft, busy, messages, lang, location, user, voiceOn, readAloud, s]);

  const toggleMic = async () => {
    if (listening) { stopListen.current?.(); return; }
    if (!micOk) { setNotice(s.micUnavailable); return; }
    setNotice(""); await stopSpeaking(); setSpeakingId(null);
    try {
      setListening(true);
      stopListen.current = await listen(lang, {
        onText: (t) => setDraft(t),
        onEnd: (finalText) => {
          setListening(false); stopListen.current = null;
          if (finalText && finalText.trim()) send(finalText);
        },
      });
    } catch (e) {
      setListening(false);
      setNotice(e?.code === "denied" ? s.micDenied : s.micUnavailable);
    }
  };

  const askLocation = () => {
    if (location) { setLocation(null); return; }
    if (!navigator.geolocation) { setNotice(s.locationDenied); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocation({ lat: Number(p.coords.latitude.toFixed(4)), lng: Number(p.coords.longitude.toFixed(4)) }); setNotice(""); },
      () => setNotice(s.locationDenied),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  };

  // The voice assistant hands over anything that is not a page name: open the chat and ask it.
  const sendRef = useRef(send);
  sendRef.current = send;

  const newChat = () => { ctl.current?.abort(); stopSpeaking(); setSpeakingId(null); setMessages([]); setNotice(""); setDraft(""); };
  const copy = async (id, text) => {
    try { await navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied(null), 1500); } catch { /* clipboard blocked */ }
  };
  const openDirectory = (serviceId) => { close(); navigate("/book-slot", { state: serviceId ? { hash: `service/${serviceId}` } : undefined }); };

  const empty = messages.length === 0;
  const speakOk = useMemo(canSpeak, []);

  // Publishes how far the dock reaches up from the bottom of the screen (CSS variable --dock-top), so the
  // phone-size Feedback button can sit just above it whatever the dock holds (inbox, greeting, buttons).
  const dockObs = useRef(null);
  const dockRef = useCallback((el) => {
    dockObs.current?.disconnect();
    if (!el || typeof ResizeObserver === "undefined") return;
    const put = () => document.documentElement.style.setProperty("--dock-top", `${Math.round(window.innerHeight - el.getBoundingClientRect().top)}px`);
    dockObs.current = new ResizeObserver(put);
    dockObs.current.observe(el);
    put();
  }, []);
  useEffect(() => () => dockObs.current?.disconnect(), []);

  return (
    <>
      {!open && (
        <div ref={dockRef} className={`ac-dock${immersive ? " ac-dock--immersive" : ""}`}>
          {teaser && (
            <div className="ac-teaser" role="status" aria-live="polite" lang={lang}>
              <span className="ac-teaser__avatar"><IBot size={30} /><span className="ac-teaser__dot" aria-hidden="true" /></span>
              <div className="ac-teaser__text">
                <strong>{s.teaserHi}</strong>
                <p>{s.teaserText}</p>
                <button type="button" className="ac-teaser__cta" onClick={openChat}>{s.teaserChat}</button>
              </div>
              <button type="button" className="ac-teaser__close" onClick={hideTeaser} aria-label={s.teaserDismiss}><IClose size={16} /></button>
            </div>
          )}
          {extra}
          {/* Only the chatbot floats on the page: language is in the header, voice input is inside the chat. */}
          <button ref={launcherRef} type="button" className="ac-launcher" onClick={openChat} aria-label={s.open}>
            <span className="ac-launcher__icon"><IBot size={30} /><span className="ac-launcher__pulse" aria-hidden="true" /></span>
            <span className="ac-launcher__label">{s.open}</span>
          </button>
        </div>
      )}
      {open && (
        <div className="ac-panel" role="dialog" aria-modal="false" aria-labelledby="ac-title" lang={lang}>
          <header className="ac-head">
            <span className="ac-head__avatar"><IBot size={30} /><span className="ac-head__online" aria-hidden="true" /></span>
            <div className="ac-head__text">
              <h2 id="ac-title">{s.title}</h2>
              <p><span className="ac-head__status">{s.online}</span> · {s.subtitle}</p>
            </div>
            <div className="ac-head__tools">
              <label className="ac-lang">
                <span className="sr-only">{s.language}</span>
                <select value={lang} onChange={(e) => { setLang(e.target.value); stopSpeaking(); setSpeakingId(null); }} className="notranslate" translate="no">
                  {LANGS.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.label}</option>)}
                </select>
              </label>
              {speakOk && (
                <button type="button" className="ac-icon" aria-pressed={voiceOn} title={voiceOn ? s.voiceOn : s.voiceOff} aria-label={voiceOn ? s.voiceOn : s.voiceOff}
                  onClick={() => { setVoiceOn((v) => !v); if (voiceOn) { stopSpeaking(); setSpeakingId(null); } }}>
                  {voiceOn ? <ISpeaker size={19} /> : <IMute size={19} />}
                </button>
              )}
              {!empty && <button type="button" className="ac-icon" onClick={newChat} title={s.newChat} aria-label={s.newChat}><IRefresh size={18} /></button>}
              <button type="button" className="ac-icon" onClick={close} aria-label={s.close}><IClose size={19} /></button>
            </div>
          </header>

          <div className="ac-body" ref={listRef} aria-live="polite">
            <div className="ac-msg ac-msg--bot">
              <span className="ac-msg__who"><IBot size={18} /> {s.title}</span>
              <div className="ac-bubble"><p>{s.welcome}</p></div>
            </div>
            {empty && (
              <div className="ac-chips">
                <p className="ac-chips__label">{s.tryAsking}</p>
                {s.chips.map(([icon, q]) => (
                  <button key={q} type="button" className="ac-chip" onClick={() => send(q)}>
                    <span className="ac-chip__icon">{CHIP_ICONS[icon]}</span>{q}
                  </button>
                ))}
                {!moreQs ? (
                  <button type="button" className="ac-link" onClick={() => setMoreQs(true)}>{s.moreQuestions} →</button>
                ) : (
                  FAQ.filter((f) => !s.chips.some(([, q]) => q === pick(f.q, lang))).map((f) => (
                    <button key={f.id} type="button" className="ac-chip ac-chip--plain" onClick={() => send(pick(f.q, lang))}>{pick(f.q, lang)}</button>
                  ))
                )}
              </div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`ac-msg ${m.role === "user" ? "ac-msg--me" : "ac-msg--bot"}${m.error ? " ac-msg--error" : ""}`}>
                <div className="ac-bubble" lang={m.lang || undefined}>
                  {m.role === "user" ? <p>{m.content}</p> : <Markdown text={m.content} />}
                </div>
                {(m.cards || []).map((c, i) => (c.type === "weather"
                  ? <WeatherCard key={i} d={c.data} s={s} lang={m.lang || lang} />
                  : c.type === "centres" ? <CentresCard key={i} d={c.data} s={s} onOpen={openDirectory} />
                  : c.type === "fertilizer" ? <FertilizerCard key={i} d={c.data} s={s} lang={m.lang || lang} />
                  : c.type === "irrigation" ? <IrrigationCard key={i} d={c.data} s={s} lang={m.lang || lang} />
                  : c.type === "cropplan" ? <CropPlanCard key={i} d={c.data} s={s} lang={m.lang || lang} />
                  : c.type === "application" ? <ApplicationCard key={i} d={c.data} s={s} user={user} onSignIn={() => { close(); navigate("/login"); }} /> : null))}
                {m.sources?.length > 0 && <SourcesList list={m.sources} s={s} />}
                {m.role === "assistant" && !m.error && (
                  <div className="ac-actions">
                    {speakOk && (
                      <button type="button" onClick={() => readAloud(m.id, m.content)} aria-pressed={speakingId === m.id}>
                        {speakingId === m.id ? <IStop size={15} /> : <ISpeaker size={15} />}<span>{speakingId === m.id ? s.stopVoice : s.play}</span>
                      </button>
                    )}
                    <button type="button" onClick={() => copy(m.id, m.content)}><ICopy size={15} /><span>{copied === m.id ? s.copied : s.copy}</span></button>
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="ac-msg ac-msg--bot">
                <div className="ac-bubble">
                  {streaming ? <Markdown text={streaming} /> : <p className="ac-typing" aria-label={s.thinking}><span /><span /><span /><em>{s.thinking}</em></p>}
                </div>
              </div>
            )}
          </div>

          {notice && <p className="ac-notice" role="status">{notice}</p>}

          <form className="ac-compose" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <div className="ac-compose__row">
              <button type="button" className={`ac-icon ac-loc${location ? " is-on" : ""}`} onClick={askLocation} aria-pressed={!!location}
                title={location ? s.locationOn : s.useLocation} aria-label={location ? s.locationOn : s.useLocation}><IPin size={18} /></button>
              <label className="sr-only" htmlFor="ac-input">{s.placeholder}</label>
              <textarea id="ac-input" ref={inputRef} rows={1} value={draft} placeholder={listening ? s.listening : s.placeholder}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} maxLength={2000} />
              <button type="button" className={`ac-icon ac-mic${listening ? " is-on" : ""}`} onClick={toggleMic} aria-pressed={listening}
                aria-label={listening ? s.micStop : s.mic} title={listening ? s.micStop : s.mic}><IMic size={19} /></button>
              {busy
                ? <button type="button" className="ac-send" onClick={() => ctl.current?.abort()} aria-label={s.stop}><IStop size={18} /></button>
                : <button type="submit" className="ac-send" disabled={!draft.trim()} aria-label={s.send}><ISend size={18} /></button>}
            </div>
            <p className="ac-disclaimer">{s.disclaimer}</p>
          </form>
        </div>
      )}
    </>
  );
}
