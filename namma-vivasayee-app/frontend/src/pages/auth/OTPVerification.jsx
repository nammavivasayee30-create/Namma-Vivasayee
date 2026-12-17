import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { authAPI } from "../../api/auth.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { OtpBoxes, OtpSentTo, PreviewOtpNote } from "../../components/Otp.jsx";
import "./OTPVerification.css";

// Your OTP screen. After sign-up it opens My Profile (with the new Namma Vivasayee ID);
// after login it returns to the page the user asked for, or the dashboard.
const OTPVerification = () => {
  const { t } = useI18n();
  const { signIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { context, userType, email, sentTo: firstSentTo, from } = location.state || {};

  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(60);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState(firstSentTo || null);

  useEffect(() => {
    if (timer <= 0) return undefined;
    const id = setInterval(() => setTimer((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [timer]);

  if (!context || !email) return <Navigate to="/auth" replace />;

  const handleVerify = async (code = otp) => {
    if (loading) return;
    const cleanCode = String(code).trim();
    if (cleanCode.length !== 6) { setError(t("errOtpLen")); return; }
    setLoading(true); setError(""); setSuccessMsg("");
    try {
      const response = await authAPI.verifyOtp(userType, { email: email.trim(), otp: cleanCode, context });
      if (!response || !response.success) {
        setError(response?.message || t("errOtp"));
        return;
      }
      signIn(response.token, response.user);
      if (context === "register") navigate("/profile", { replace: true, state: { justRegistered: true } });
      else navigate(from || "/", { replace: true });
    } catch (err) {
      const msg = err?.message || err?.error || t("errOtp");
      setError(msg === "Internal Server Error" ? "Authentication server is initializing. Please try again in a moment." : msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;
    setError(""); setSuccessMsg("");
    try {
      const response = await authAPI.resendOtp(userType, { email: email.trim() });
      if (response.success) {
        setTimer(60); setOtp(""); setSuccessMsg(t("otpResent"));
        if (response.sentTo) setSentTo(response.sentTo);
      } else setError(response.message || t("errResend"));
    } catch (err) {
      setError(err.message || t("errResend"));
    }
  };

  return (
    <div className="otp-page-container">
      <div className="card-container text-center">
        <h2>{t("verifyAccount")}</h2>
        <p className="otp-subtitle">{t("otpSentBoth")}</p>
        <OtpSentTo sentTo={sentTo || { email }} />
        <PreviewOtpNote />

        {successMsg && <div className="alert-success">{successMsg}</div>}
        {error && <div className="alert-error otp-error" role="alert">{error}</div>}

        <OtpBoxes value={otp} onChange={(v) => { setOtp(v); setError(""); }} invalid={!!error} />

        <div className="otp-actions">
          <button type="button" className="btn btn-primary" onClick={() => handleVerify()} disabled={loading}>{loading ? t("verifying") : t("verifyOtp")}</button>
          <button type="button" className={`btn btn-outline ${timer > 0 ? "btn-disabled" : ""}`} onClick={handleResend} disabled={timer > 0}>
            {timer > 0 ? t("resendIn", { s: timer }) : t("resendOtp")}
          </button>
        </div>

        <div className="text-center mt-3">
          <button type="button" className="btn-link" onClick={() => navigate("/auth", { state: { userType, from } })}>{t("backToUserType")}</button>
        </div>
      </div>
    </div>
  );
};

export default OTPVerification;
