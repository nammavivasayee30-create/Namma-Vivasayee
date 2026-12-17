import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { feedbackAPI, voiceAPI } from "../api/uzhavan.js";
import { localeOf } from "../i18n/langs.js";
import SpeakButton from "./SpeakButton.jsx";

// Feedback tab on the right edge of every page:
//   • Feedback — star rating, topic and message (guests too)
//   • Ask by voice — record a question (up to 2 minutes); the agri desk listens and replies in writing
//   • My questions — your recordings, their status and the replies (with Listen)
const MAX_SECONDS = 120;
const Svg = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const IStar = ({ size = 28, on }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
    <path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z" />
  </svg>
);
const IMic = (p) => <Svg {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></Svg>;
const IStop = (p) => <Svg {...p}><rect x="6.5" y="6.5" width="11" height="11" rx="2" /></Svg>;
const IClose = (p) => <Svg {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>;
const IChat = (p) => <Svg {...p}><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12h5" /></Svg>;

const pickMime = () => {
  if (typeof window === "undefined" || !window.MediaRecorder) return null;
  for (const m of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", "audio/ogg"]) {
    try { if (window.MediaRecorder.isTypeSupported(m)) return m; } catch { /* keep looking */ }
  }
  return "";
};
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function FeedbackWidget({ hidden = false }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("feedback");
  const tabRef = useRef(null);
  useEffect(() => {
    const show = () => { setOpen(true); setTab("feedback"); };
    window.addEventListener("nv:feedback", show);
    return () => window.removeEventListener("nv:feedback", show);
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const key = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  if (hidden && !open) return null;
  return (
    <>
      {!open && (
        <button ref={tabRef} type="button" className="fb-tab" onClick={() => setOpen(true)} aria-label={t("fbTitle")}>
          <IChat size={16} /><span>{t("fbTab")}</span>
        </button>
      )}
      {open && (
        <div className="fb-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <section className="fb-panel" role="dialog" aria-modal="true" aria-labelledby="fb-title">
            <header className="fb-panel__head">
              <div>
                <h2 id="fb-title">{t("fbTitle")}</h2>
                <p>{t("fbLead")}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => { setOpen(false); setTimeout(() => tabRef.current?.focus(), 0); }} aria-label={t("close")}><IClose /></button>
            </header>
            <div className="fb-tabs" role="tablist">
              {[["feedback", t("fbTab")], ["voice", t("vqTab")], ["mine", t("vqMine")]].map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
              ))}
            </div>
            <div className="fb-body">
              {tab === "feedback" && <FeedbackForm />}
              {tab === "voice" && <VoiceQuestion onSent={() => setTab("mine")} />}
              {tab === "mine" && <MyQuestions />}
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function FeedbackForm() {
  const { t, base } = useI18n();
  const { pathname } = useLocation();
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState("app");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const labels = [t("fbR1"), t("fbR2"), t("fbR3"), t("fbR4"), t("fbR5")];
  const submit = async (e) => {
    e.preventDefault();
    if (!rating && !message.trim()) { setError(t("fbNeedSomething")); return; }
    setBusy(true); setError("");
    try {
      await feedbackAPI.send({ rating, category, message: message.trim(), page: pathname, lang: base });
      setDone(true);
    } catch (err) { setError(err.message || t("errServer")); } finally { setBusy(false); }
  };
  if (done) return <p className="fb-done" role="status">{t("fbThanks")}</p>;
  return (
    <form onSubmit={submit} className="stack">
      <fieldset className="fb-stars">
        <legend>{t("fbRate")}</legend>
        <div>
          {labels.map((l, i) => (
            <button key={l} type="button" className={rating > i ? "is-on" : ""} aria-pressed={rating === i + 1} aria-label={l} title={l} onClick={() => setRating(i + 1)}>
              <IStar on={rating > i} />
            </button>
          ))}
        </div>
        <span className="fb-stars__label" aria-live="polite">{rating ? labels[rating - 1] : ""}</span>
      </fieldset>
      <label className="field"><span>{t("fbCategory")}</span>
        <select id="fb-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="app">{t("fbCatApp")}</option><option value="content">{t("fbCatContent")}</option>
          <option value="service">{t("fbCatService")}</option><option value="idea">{t("fbCatIdea")}</option><option value="other">{t("fbCatOther")}</option>
        </select>
      </label>
      <label className="field"><span>{t("fbMessage")}</span>
        <textarea id="fb-msg" rows={4} maxLength={3000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t("fbMessagePh")} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-green" disabled={busy}>{t("fbSend")}</button>
    </form>
  );
}

function VoiceQuestion({ onSent }) {
  const { t, base } = useI18n();
  const { signedIn } = useAuth();
  const { pathname } = useLocation();
  const [state, setState] = useState("idle"); // idle | recording | recorded | sending
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState(null);
  const [url, setUrl] = useState("");
  const [topic, setTopic] = useState("");
  const [error, setError] = useState("");
  const rec = useRef(null);
  const timer = useRef(null);
  const started = useRef(0);
  const mime = pickMime();

  const stopTracks = () => rec.current?.stream?.getTracks().forEach((tr) => tr.stop());
  useEffect(() => () => { clearInterval(timer.current); stopTracks(); if (url) URL.revokeObjectURL(url); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = useCallback(() => {
    clearInterval(timer.current);
    if (rec.current && rec.current.state !== "inactive") rec.current.stop();
  }, []);

  const start = async () => {
    setError("");
    if (mime === null || !navigator.mediaDevices?.getUserMedia) { setError(t("vqNoRecorder")); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { setError(t("vqDenied")); return; }
    const chunks = [];
    const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    r.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
    r.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      const b = new Blob(chunks, { type: (r.mimeType || mime || "audio/webm").split(";")[0] });
      const secs = (Date.now() - started.current) / 1000;
      if (secs < 1.5 || b.size < 1000) { setState("idle"); setError(t("vqTooShort")); return; }
      setBlob(b); setSeconds(secs);
      setUrl((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(b); });
      setState("recorded");
    };
    rec.current = r;
    started.current = Date.now();
    setSeconds(0);
    r.start(1000);
    setState("recording");
    timer.current = setInterval(() => {
      const s = (Date.now() - started.current) / 1000;
      setSeconds(s);
      if (s >= MAX_SECONDS) stop();
    }, 250);
  };

  const discard = () => { if (url) URL.revokeObjectURL(url); setUrl(""); setBlob(null); setState("idle"); setSeconds(0); };

  const send = async () => {
    if (!blob) return;
    setState("sending"); setError("");
    try {
      await voiceAPI.send({ blob, topic: topic.trim(), lang: base, duration: seconds });
      discard(); setTopic("");
      onSent();
    } catch (err) { setError(err.message || t("errServer")); setState("recorded"); }
  };

  if (!signedIn) {
    return (
      <div className="fb-signin">
        <p>{t("vqSignIn")}</p>
        <Link className="btn btn-green btn-sm" to="/auth" state={{ from: pathname }}>{t("loginSignup")}</Link>
      </div>
    );
  }
  return (
    <div className="stack">
      <p className="fb-lead">{t("vqLead")}</p>
      <div className={`vq-rec vq-rec--${state}`}>
        {state === "recording" ? (
          <button type="button" className="vq-rec__btn is-on" onClick={stop} aria-label={t("vqStop")}><IStop size={30} /></button>
        ) : (
          <button type="button" className="vq-rec__btn" onClick={start} disabled={state === "sending"} aria-label={state === "recorded" ? t("vqAgain") : t("vqRecord")}><IMic size={30} /></button>
        )}
        <div className="vq-rec__text" aria-live="polite">
          <strong>{state === "recording" ? t("vqRecording", { time: mmss(seconds) }) : state === "recorded" ? t("vqYourRecording") : t("vqRecord")}</strong>
          {state === "recording" && <span className="vq-rec__bar"><span style={{ width: `${Math.min(100, (seconds / MAX_SECONDS) * 100)}%` }} /></span>}
          {state === "recorded" && <span className="sv-muted">{mmss(seconds)}</span>}
        </div>
      </div>
      {state === "recorded" && url && (
        <div className="vq-review">
          <audio controls src={url} preload="metadata" />
          <button type="button" className="btn btn-outline btn-sm" onClick={discard}>{t("vqDelete")}</button>
        </div>
      )}
      <label className="field"><span>{t("vqTopic")} <small>({t("optional")})</small></span>
        <input id="vq-topic" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={160} placeholder={t("vqTopicPh")} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="btn btn-green" disabled={!blob || state === "sending"} onClick={send}>{t("vqSend")}</button>
    </div>
  );
}

function MyQuestions() {
  const { t, base } = useI18n();
  const { signedIn } = useAuth();
  const [list, setList] = useState(null);
  const [audio, setAudio] = useState({});
  const [error, setError] = useState("");
  useEffect(() => {
    if (!signedIn) return;
    voiceAPI.mine().then((r) => setList(r.queries || [])).catch((e) => { setError(e.message); setList([]); });
  }, [signedIn]);
  const play = async (id) => {
    if (audio[id]) return;
    try { const u = await voiceAPI.audioUrl(id); setAudio((a) => ({ ...a, [id]: u })); } catch { setError(t("errServer")); }
  };
  if (!signedIn) return <div className="fb-signin"><p>{t("vqSignIn")}</p></div>;
  if (!list) return <p className="sv-muted">…</p>;
  if (!list.length) return <p className="sv-muted">{t("vqNone")}</p>;
  return (
    <ul className="vq-list">
      {error && <li className="error">{error}</li>}
      {list.map((q) => (
        <li key={q.id} className={`vq-item vq-item--${q.status}`}>
          <div className="vq-item__top">
            <span className="mono">{q.id}</span>
            <span className={`sv-status sv-status--${q.status === "answered" ? "approved" : "submitted"}`}>{q.status === "answered" ? t("vqReplied") : t("vqWaiting")}</span>
          </div>
          {q.topic && <strong>{q.topic}</strong>}
          <small className="sv-muted">{new Date(q.created_at).toLocaleString(localeOf(base), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {mmss(q.duration_s || 0)}</small>
          {audio[q.id] ? <audio controls src={audio[q.id]} /> : <button type="button" className="btn btn-outline btn-sm" onClick={() => play(q.id)}>{t("vqPlay")}</button>}
          {q.reply && (
            <div className="vq-reply">
              <span className="vq-reply__label">{t("vqReplied")}</span>
              <p>{q.reply}</p>
              <SpeakButton text={q.reply} label={t("vqListenReply")} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
