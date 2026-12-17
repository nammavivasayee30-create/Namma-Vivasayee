import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { recoverAPI } from "../../api/sevai.js";
import { OtpBoxes, PreviewOtpNote } from "../../components/Otp.jsx";
import { Field } from "./shared.jsx";
import { ICopy, IRefresh } from "../../components/Icons.jsx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UT = { farmer: "Farmer", manufacturer: "Manufacturer", entrepreneur: "Agri Entrepreneur", general: "General User" };

// "Forgot your Namma Vivasayee ID?" — email + captcha → one-time code to email and mobile → the ID is shown and emailed.
export default function RecoverID() {
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [step, setStep] = useState("email"); // email → code → done
  const [email, setEmail] = useState(location.state?.email || "");
  const [cap, setCap] = useState(null);
  const [capIn, setCapIn] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const loadCaptcha = useCallback(async () => {
    setCapIn("");
    try { setCap(await recoverAPI.captcha()); } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { loadCaptcha(); }, [loadCaptcha]);

  const start = async (e) => {
    e.preventDefault();
    setError("");
    if (!EMAIL_RE.test(email.trim())) return setError(t("errEmail"));
    if (!capIn.trim()) return setError(t("errCaptchaReq"));
    setBusy(true);
    try {
      await recoverAPI.start(email.trim(), cap?.id, capIn.trim());
      setStep("code");
    } catch (err) {
      setError(err.message);
      loadCaptcha();
    } finally { setBusy(false); }
  };

  const verify = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return setError(t("errOtpLen"));
    setBusy(true); setError("");
    try {
      setResult(await recoverAPI.verify(email.trim(), otp));
      setStep("done");
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="login-page-container">
      <div className="card-container recover">
        <button type="button" className="btn-link back-btn" onClick={() => navigate("/login", { state: { from: location.state?.from } })}>&larr; {t("back")}</button>
        <h2 className="title-center">{t("recoverTitle")}</h2>

        {step === "email" && (
          <form onSubmit={start} noValidate>
            <p className="recover__lead">{t("recoverLead")}</p>
            {error && <div className="alert-error" role="alert">{error}</div>}
            <Field id="rec-email" label={t("emailId")}>
              <input type="email" id="rec-email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="example@domain.com" />
            </Field>
            <div className="form-group">
              <label htmlFor="rec-cap">{t("captchaLabel")}</label>
              <div className="recover__captcha">
                {cap ? <img src={cap.image} alt={t("captchaLabel")} width="180" height="60" /> : <span className="recover__capph" />}
                <button type="button" className="icon-btn" onClick={loadCaptcha} aria-label={t("newCaptcha")} title={t("newCaptcha")}><IRefresh size={18} /></button>
              </div>
              <input id="rec-cap" className="form-control" value={capIn} onChange={(e) => setCapIn(e.target.value)} maxLength={6} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck="false" placeholder="Type the 6 characters" />
            </div>
            <button type="submit" className="btn btn-primary mt-2" disabled={busy}>{busy ? t("sending") : t("sendCode")}</button>
            <p className="recover__note">{t("noPasswords")}</p>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={verify} noValidate>
            <p className="recover__lead">{t("recoverCodeLead")}</p>
            <PreviewOtpNote />
            {error && <div className="alert-error" role="alert">{error}</div>}
            <OtpBoxes value={otp} onChange={(v) => { setOtp(v); setError(""); }} invalid={!!error} />
            <button type="submit" className="btn btn-primary mt-3" disabled={busy}>{busy ? t("verifying") : t("verifyCode")}</button>
            <div className="text-center mt-3"><button type="button" className="btn-link" onClick={() => { setStep("email"); setOtp(""); loadCaptcha(); }}>{t("resendOtp")}</button></div>
          </form>
        )}

        {step === "done" && result && !result.nvId && (
          <div className="recover__done">
            <p className="recover__label">{t("recoverGeneralTitle")}</p>
            <p className="recover__name">{result.name}</p>
            <p className="recover__note">{t("noIdGeneral")} {t("recoverGeneralEmailed")}</p>
            <button type="button" className="btn btn-primary mt-3" onClick={() => navigate("/login", { state: { userType: UT.general, email: email.trim(), from: location.state?.from } })}>{t("signInGeneral")}</button>
          </div>
        )}
        {step === "done" && result && result.nvId && (
          <div className="recover__done">
            <p className="recover__label">{t("recoverDone")}</p>
            <div className="recover__id">
              <span className="notranslate" translate="no">{result.nvId}</span>
              <button type="button" className="btn btn-outline btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(result.nvId); setCopied(true); } catch { /* blocked */ } }}><ICopy size={15} /> {copied ? t("copied") : t("copy")}</button>
            </div>
            <p className="recover__name">{result.name}</p>
            <p className="recover__note">{t("recoverEmailed")}</p>
            <button type="button" className="btn btn-primary mt-3" onClick={() => navigate("/login", { state: { userType: UT[result.role], email: email.trim(), nvId: result.nvId, from: location.state?.from } })}>{t("loginWithId")}</button>
          </div>
        )}
      </div>
    </div>
  );
}
