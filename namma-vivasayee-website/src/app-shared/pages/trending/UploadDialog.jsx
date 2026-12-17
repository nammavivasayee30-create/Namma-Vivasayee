import { useCallback, useEffect, useState } from "react";
import { captchaMatches, makeCaptcha } from "./captcha.js";
import { authAPI } from "../../api/auth.js";
import { isLive } from "../../lib/realtime.js";
import { isVideoTooLong, maxFilesFor, readVideoDuration, MAX_VIDEO_SECONDS } from "./uploadRules.js";
import { Close, Refresh } from "./Icons.jsx";

// Step 1: confirm your Namma Vivasayee ID + captcha. Step 2: video (max 2, ≤ 40 s each) or photos (max 5), title, description.
// The signed-in account decides the role (farmer / manufacturer); the typed ID must match it.
// Live mode: the Go/Gin server re-checks the ID, captcha and upload limits, and stores files in Supabase Storage.
const TILTS = ["rotate(-8deg)", "rotate(6deg) translateY(3px)", "rotate(-4deg) translateY(-3px)", "rotate(10deg)", "rotate(-6deg) translateY(2px)"];

export default function UploadDialog({ t, account, onClose, onPost }) {
  const [step, setStep] = useState("verify");
  const role = account.role;
  const [userId, setUserId] = useState("");
  const [captcha, setCaptcha] = useState(makeCaptcha);
  const [captchaIn, setCaptchaIn] = useState("");
  // Live: the code comes from the server and is checked there when you post (exact capital/small letters).
  const [serverCap, setServerCap] = useState(null);
  const [busy, setBusy] = useState(false);
  const loadServerCap = useCallback(async () => {
    setCaptchaIn("");
    try { setServerCap(await authAPI.captcha()); } catch { setServerCap(null); }
  }, []);
  useEffect(() => { if (isLive) loadServerCap(); }, [loadServerCap]);
  const [kind, setKind] = useState("video");
  const [files, setFiles] = useState([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const isManu = role === "manufacturer";

  const verify = () => {
    if (!userId.trim()) return setError(t.errId);
    if (userId.trim().toUpperCase() !== account.nvId) return setError(t.errIdMismatch);
    if (isLive) {
      if (!captchaIn.trim()) return setError(t.errCap);
    } else if (!captchaMatches(captchaIn, captcha)) {
      setCaptcha(makeCaptcha());
      setCaptchaIn("");
      return setError(t.errCap);
    }
    setError("");
    setStep("upload");
  };

  const pickKind = (k) => { setKind(k); setFiles([]); setError(""); };

  const onFiles = async (e) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length > maxFilesFor(kind)) {
      setFiles([]);
      e.target.value = "";
      return setError(kind === "video" ? t.errTooManyV : t.errTooManyP);
    }
    setError("");
    const list = picked.map((f) => ({ file: f, name: f.name, url: URL.createObjectURL(f), kind, checking: kind === "video", duration: kind === "video" ? null : 0 }));
    setFiles(list);
    if (kind === "video") {
      const durations = await Promise.all(list.map((f) => readVideoDuration(f.url)));
      setFiles((cur) => (cur.length && cur[0].url === list[0].url ? list.map((f, i) => ({ ...f, checking: false, duration: durations[i] })) : cur));
    }
  };

  const post = async () => {
    if (busy) return;
    if (!files.length) return setError(t.errNoFiles);
    if (files.some((f) => f.checking)) return setError(t.errWait);
    const bad = files.filter(isVideoTooLong);
    if (bad.length) return setError(`${t.errLong}\n${bad.map((f) => f.name).join("\n")}`);
    if (!title.trim()) return setError(t.errTitle);
    setBusy(true);
    const res = await onPost({ type: role, id: account.nvId, name: account.companyName || account.name, files: files.map((f) => f.file), title: title.trim(), desc: desc.trim(), media: files.map((f) => ({ kind: f.kind, src: f.url })), durations: files.map((f) => f.duration), captchaId: serverCap?.id || serverCap?.captcha_id, captcha: captchaIn.trim() });
    setBusy(false);
    if (res?.captcha) {
      // Wrong code: back to step 1 with a fresh code; the chosen files stay.
      await loadServerCap();
      setStep("verify");
      setError(t.errCapServer || t.errCap);
    }
  };

  const fileInfo = (f) => {
    if (f.kind === "photo") return { text: t.okLabel, bad: false };
    if (f.checking) return { text: t.checking, bad: false };
    if (!Number.isFinite(f.duration)) return { text: t.unknownLen, bad: false };
    if (f.duration > MAX_VIDEO_SECONDS) return { text: `${Math.round(f.duration)} s · ${t.tooLong}`, bad: true };
    return { text: `${Math.round(f.duration)} s · ${t.okLabel}`, bad: false };
  };

  return (
    <div className="modal">
      <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="upload-title">
        <div className="modal__top">
          <span className="modal__step">{step === "verify" ? t.step1 : t.step2}</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.close}><Close /></button>
        </div>

        {step === "verify" ? (
          <>
            <div>
              <h2 id="upload-title">{t.verifyTitle}</h2>
              <p className="modal__lead">{isManu ? t.manuVerifyDesc : t.verifyDesc}</p>
            </div>
            <p className="field__rule">{t.uploadingAs}: {account.name} · {isManu ? t.roleManu : t.roleFarmer}</p>
            <div className="field">
              <label htmlFor="nv-id">{isManu ? t.idManu : t.nvId}</label>
              <input id="nv-id" type="text" value={userId} autoComplete="off"
                placeholder={isManu ? t.idManuPh : t.nvPh}
                onChange={(e) => { setUserId(e.target.value); setError(""); }} />
            </div>
            <div className="field">
              <span className="field__label">{t.captcha}</span>
              <div className="captcha">
                {isLive ? (
                  serverCap?.image
                    ? <img className="captcha__img captcha__img--server" src={serverCap.image} alt={t.captcha} width="180" height="60" />
                    : <div className="captcha__img" aria-busy="true" />
                ) : (
                  <div className="captcha__img notranslate" translate="no" role="img" aria-label={`${t.captchaRead} ${captcha.split("").join(" ")}`}>
                    {captcha.split("").map((c, i) => <span key={i} style={{ transform: TILTS[i % TILTS.length] }}>{c}</span>)}
                  </div>
                )}
                <button type="button" className="captcha__refresh" aria-label={t.newCap}
                  onClick={() => { if (isLive) loadServerCap(); else { setCaptcha(makeCaptcha()); setCaptchaIn(""); } }}>
                  <Refresh />
                </button>
              </div>
              <label htmlFor="cap-in" className="field__hint">{t.capHint}</label>
              <input id="cap-in" type="text" className="captcha-input" value={captchaIn} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck="false"
                onChange={(e) => { setCaptchaIn(e.target.value); setError(""); }} />
            </div>
            {error && <div role="alert" className="error">{error}</div>}
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={onClose}>{t.cancel}</button>
              <button type="button" className="btn btn-green" onClick={verify}>{t.verifyBtn}</button>
            </div>
          </>
        ) : (
          <>
            <div>
              <h2 id="upload-title">{t.uploadTitle}</h2>
              <p className="modal__lead">
                {t.verifiedAs} <strong className="notranslate" translate="no" style={{ color: "var(--green-dark)" }}>{account.nvId}</strong> · {isManu ? t.roleManu : t.roleFarmer}
              </p>
            </div>
            <div className="seg" role="group" aria-label={t.postType}>
              <button type="button" aria-pressed={kind === "video"} onClick={() => pickKind("video")}>{t.kindVideo}</button>
              <button type="button" aria-pressed={kind === "photo"} onClick={() => pickKind("photo")}>{t.kindPhotos}</button>
            </div>
            <div className="field">
              <label htmlFor="up-file">{kind === "video" ? t.fileVideo : t.filePhoto}</label>
              <p className="field__rule">{kind === "video" ? t.ruleVideo : t.rulePhoto}</p>
              <input key={kind} id="up-file" type="file" multiple accept={kind === "video" ? "video/*" : "image/*"} onChange={onFiles} />
              {files.length > 0 && (
                <ul className="files">
                  {files.map((f) => {
                    const info = fileInfo(f);
                    return (
                      <li key={f.url}>
                        <span className="files__name">{f.name}</span>
                        <span className={info.bad ? "files__bad" : "files__ok"}>{info.text}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="field">
              <label htmlFor="post-title">{t.vtitle}</label>
              <input id="post-title" type="text" value={title} placeholder={t.vtitlePh}
                onChange={(e) => { setTitle(e.target.value); setError(""); }} />
            </div>
            <div className="field">
              <label htmlFor="post-desc">{t.desc} <span className="optional">({t.optional})</span></label>
              <textarea id="post-desc" rows={3} value={desc} placeholder={t.descPh} onChange={(e) => setDesc(e.target.value)} />
            </div>
            {error && <div role="alert" className="error">{error}</div>}
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={onClose}>{t.cancel}</button>
              <button type="button" className="btn btn-green" onClick={post}>{t.post}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
