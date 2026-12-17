// Security code (captcha) for forms that send to the server: enquiry, contact, Trending upload.
// Live: the picture and the check come from the server (GET /api/captcha), so the check cannot be skipped
// by changing the page. Capital and small letters must match exactly.
// In-browser demo (no server): a code made on the page, checked the same exact way.
import { useCallback, useEffect, useState } from "react";
import { authAPI } from "../api/auth.js";
import { isLive } from "../lib/realtime.js";
import { captchaMatches, makeCaptcha } from "../pages/trending/captcha.js";

export function useSecurityCode() {
  const [local, setLocal] = useState(makeCaptcha);
  const [server, setServer] = useState(null);
  const [value, setValue] = useState("");

  const reload = useCallback(async () => {
    setValue("");
    if (!isLive) { setLocal(makeCaptcha()); return; }
    try { setServer(await authAPI.captcha()); } catch { setServer(null); }
  }, []);
  useEffect(() => { if (isLive) reload(); }, [reload]);

  return {
    live: isLive,
    image: server?.image || "",
    text: local,
    value,
    setValue,
    reload,
    // Quick check before sending. Live: only that something was typed — the server does the exact check.
    ready: () => (isLive ? value.trim().length > 0 : captchaMatches(value, local)),
    // Fields to add to the request body.
    payload: () => (isLive ? { captcha_id: server?.id || server?.captcha_id || "", captcha: value.trim() } : {}),
  };
}

export function SecurityCodeBox({ sc, label, newLabel, placeholder, invalid, id }) {
  return (
    <div className="seccode">
      <span className="seccode__label">{label}</span>
      <div className="seccode__row">
        {sc.live ? (
          sc.image ? <img className="seccode__img" src={sc.image} alt={label} width="160" height="52" /> : <span className="seccode__img" aria-busy="true" />
        ) : (
          <span className="seccode__img seccode__img--text notranslate" translate="no" aria-label={`${label}: ${sc.text.split("").join(" ")}`}>{sc.text}</span>
        )}
        <button type="button" className="seccode__new" onClick={sc.reload}>{newLabel}</button>
      </div>
      <input
        id={id}
        type="text"
        className="seccode__input"
        value={sc.value}
        placeholder={placeholder}
        maxLength={8}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={invalid || undefined}
        onChange={(e) => sc.setValue(e.target.value)}
      />
    </div>
  );
}
