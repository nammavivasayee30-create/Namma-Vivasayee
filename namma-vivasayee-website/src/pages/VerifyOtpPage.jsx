import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import { authAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function VerifyOtpPage() {
  const { signIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state;

  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!state?.email || !state?.userType) {
    return <Navigate to="/login" replace />;
  }

  const verify = async (e) => {
    e.preventDefault();
    const code = otp.replace(/\D/g, "");
    if (code.length !== 6) return setError("Please enter the 6-digit OTP.");
    setBusy(true);
    setError("");
    try {
      const res = await authAPI.verifyOtp(state.userType, { email: state.email, otp: code });
      signIn(res.token, res.user);
      navigate(state.from || "/dashboard", { replace: true });
    } catch (err) {
      setError(err?.message || "Invalid OTP. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const resend = async (channel = "email") => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError("");
    setInfo("");
    try {
      await authAPI.resendOtp(state.userType, { email: state.email, channel });
      setCooldown(60);
      setInfo(`A new OTP has been sent via ${channel}.`);
    } catch (err) {
      setError(err?.message || "Could not resend OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="nv-card p-8 shadow-lg">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-forest">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <h1 className="text-center font-display text-2xl font-extrabold text-forest">Verify OTP</h1>
        <p className="mt-2 text-center text-sm text-slate-600">
          Enter the 6-digit code sent to <strong className="text-charcoal">{state.sentTo?.email || state.email}</strong>
          {state.sentTo?.phone ? ` and ${state.sentTo.phone}` : ""}.
        </p>

        <form onSubmit={verify} className="mt-6 space-y-4">
          <div>
            <label className="nv-label text-center">6-Digit OTP Code</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
              placeholder="••••••"
              className="nv-input text-center font-mono text-2xl tracking-[0.5em] font-bold"
              autoFocus
              required
            />
          </div>

          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</div>}
          {info && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-forest flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {info}
            </div>
          )}

          <button type="submit" disabled={busy || otp.length !== 6} className="nv-btn-primary w-full !py-3">
            {busy ? "Verifying..." : "Verify & Sign In"}
          </button>
        </form>

        <div className="mt-6 border-t border-emerald-900/10 pt-4 text-center space-y-2">
          <p className="text-xs text-slate-500">
            {cooldown > 0 ? `Resend available in ${cooldown}s` : "Didn't receive the code?"}
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              disabled={cooldown > 0 || resending}
              onClick={() => resend("email")}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-forest hover:underline disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Resend Email OTP
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || resending}
              onClick={() => resend("phone")}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-forest hover:underline disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Resend SMS OTP
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
