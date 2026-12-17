import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, KeyRound, RefreshCw } from "lucide-react";
import { authAPI } from "../services/api";

export default function RecoverIdPage() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [cap, setCap] = useState(null);
  const [captcha, setCaptcha] = useState("");
  const [otp, setOtp] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadCaptcha = () => {
    authAPI.captcha().then(setCap).catch(() => {});
  };

  useEffect(() => {
    loadCaptcha();
  }, []);

  const start = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await authAPI.recoverStart(email.trim(), cap?.captchaId || cap?.id, captcha.trim());
      setStep(2);
    } catch (err) {
      setError(err?.message || "Could not verify email or CAPTCHA.");
      loadCaptcha();
      setCaptcha("");
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await authAPI.recoverVerify(email.trim(), otp.trim());
      setResult(r);
      setStep(3);
    } catch (err) {
      setError(err?.message || "Invalid OTP code.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="nv-card p-8 shadow-lg">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-forest">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="text-center font-display text-2xl font-extrabold text-forest">Recover Namma Vivasayee ID</h1>

        {step === 1 && (
          <form onSubmit={start} className="mt-6 space-y-4">
            <div>
              <label className="nv-label">Registered Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="nv-input" />
            </div>
            <div>
              <label className="nv-label">Security CAPTCHA</label>
              <div className="flex items-center gap-3 mb-2">
                {cap?.image ? (
                  <img src={cap.image} alt="CAPTCHA" className="h-12 rounded-lg border border-emerald-900/15" />
                ) : (
                  <div className="h-12 w-36 rounded-lg bg-emerald-50 animate-pulse" />
                )}
                <button type="button" onClick={loadCaptcha} className="nv-btn-outline !px-3 !py-2">
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
              <input type="text" required value={captcha} onChange={(e) => setCaptcha(e.target.value)} placeholder="Type characters above" className="nv-input" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={busy} className="nv-btn-primary w-full">{busy ? "Sending..." : "Send Recovery OTP"}</button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={verify} className="mt-6 space-y-4">
            <p className="text-sm text-slate-600 text-center">Enter the OTP sent to <strong>{email}</strong>.</p>
            <input type="text" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="6-digit OTP" className="nv-input text-center font-mono text-xl tracking-widest" />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={busy} className="nv-btn-primary w-full">{busy ? "Checking..." : "Recover My ID"}</button>
          </form>
        )}

        {step === 3 && result && (
          <div className="mt-6 text-center space-y-4">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5">
              <CheckCircle2 className="h-8 w-8 text-forest mx-auto mb-2" />
              <p className="text-xs font-bold uppercase text-emerald-700">Your Namma Vivasayee ID</p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-forest">{result.nvId}</p>
              {result.name && <p className="text-sm text-slate-600 mt-1">{result.name}</p>}
            </div>
            <Link to="/login" className="nv-btn-primary w-full">Proceed to Sign In</Link>
          </div>
        )}
      </div>
    </div>
  );
}
