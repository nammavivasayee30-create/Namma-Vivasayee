import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, KeyRound, Lock, Mail, RefreshCw, ShieldCheck, Sprout } from "lucide-react";
import { authAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import FieldLandscape from "../components/FieldLandscape";
import "../styles/field.css";

const ROLES = [
  { value: "General User", label: "General User", idHint: "Optional" },
  { value: "Farmer", label: "Farmer (NV ID)", idHint: "NV-XXXXXX" },
  { value: "Manufacturer", label: "Manufacturer (MF ID)", idHint: "MF-XXXXXX" },
  { value: "Agri Entrepreneur", label: "Agri Entrepreneur (E ID)", idHint: "E-XXXXXX" },
];

export default function LoginPage() {
  const { signedIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from || "/dashboard";

  const [userType, setUserType] = useState("Farmer");
  const [nvId, setNvId] = useState("");
  const [email, setEmail] = useState("");
  const [cap, setCap] = useState(null);
  const [captcha, setCaptcha] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadCaptcha = () => {
    authAPI.captcha().then(setCap).catch(() => {});
  };

  useEffect(() => {
    loadCaptcha();
  }, []);

  if (signedIn) return <Navigate to={from} replace />;

  const needsId = userType !== "General User";

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (needsId && !nvId.trim()) return setError("Please enter your Namma Vivasayee ID.");
    if (!email.trim()) return setError("Please enter your registered email.");
    if (!captcha.trim()) return setError("Please enter the security code.");

    setBusy(true);
    try {
      const idUpper = nvId.trim().toUpperCase();
      const payload = {
        email: email.trim(),
        captcha_id: cap?.captchaId || cap?.id || "",
        captcha: captcha.trim(),
      };
      if (userType === "Farmer") payload.nv_id = idUpper;
      else if (userType === "Manufacturer") payload.mf_id = idUpper;
      else if (userType === "Agri Entrepreneur") payload.ae_id = idUpper;

      const res = await authAPI.login(userType, payload);
      navigate("/verify-otp", {
        state: {
          mode: "login",
          userType,
          email: email.trim(),
          nvId: idUpper,
          sentTo: res.sentTo || { email: email.trim() },
          from,
        },
      });
    } catch (err) {
      setError(err?.message || "Could not sign in. Please verify your details.");
      loadCaptcha();
      setCaptcha("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-emerald-900/10 bg-white shadow-xl lg:grid-cols-12">
        {/* Left Branding Panel */}
        <div className="bg-forest p-8 text-white lg:col-span-5 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="Namma Vivasayee" className="h-12 w-12 rounded-xl border-2 border-harvest bg-white object-contain" />
              <div>
                <h2 className="font-display text-xl font-extrabold">Namma Vivasayee</h2>
                <p className="text-xs text-emerald-200">OTP-Protected Member Portal</p>
              </div>
            </div>
            <h1 className="font-display text-3xl font-extrabold pt-4 leading-tight">
              Welcome back
            </h1>
            <p className="text-sm text-emerald-100/90 leading-relaxed">
              Sign in securely with your registered email, permanent ID, and security code. We verify every sign-in with a one-time password.
            </p>
          </div>
          <div className="relative z-10 mt-8 space-y-2.5 text-xs text-emerald-200">
            <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-harvest" /> Security Code + OTP verified sign-in</p>
            <p className="flex items-center gap-2"><Lock className="h-4 w-4 text-harvest" /> Same account works on mobile app &amp; web</p>
          </div>
          <div className="relative -mx-8 -mb-8 mt-6 h-20" aria-hidden="true">
            <FieldLandscape variant="strip" />
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-10 lg:col-span-7">
          <h2 className="font-display text-2xl font-extrabold text-forest">Sign In</h2>
          <p className="mt-1 text-sm text-slate-600">Select your account type and enter your registered credentials.</p>

          {location.state?.gated && (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-forest flex items-start gap-3">
              <Sprout className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Login to Explore &amp; Book Agri Services</p>
                <p className="text-xs text-emerald-800/90 mt-0.5">
                  Good harvests begin with timely tools &amp; trusted guidance — sign in to unlock instant slot bookings, mandi rates, and farm support.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label className="nv-label">Account Type</label>
              <select
                value={userType}
                onChange={(e) => setUserType(e.target.value)}
                className="nv-input"
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>

            {needsId && (
              <div>
                <label className="nv-label">Namma Vivasayee ID</label>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={nvId}
                    onChange={(e) => setNvId(e.target.value.toUpperCase())}
                    placeholder={ROLES.find((r) => r.value === userType)?.idHint}
                    className="nv-input !pl-10 uppercase font-mono"
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label className="nv-label">Email Address</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="farmer@example.com"
                  className="nv-input !pl-10"
                  required
                />
              </div>
            </div>

            {/* Security Code (CAPTCHA) */}
            <div>
              <label className="nv-label">Security Code</label>
              <div className="flex items-center gap-3 mb-2">
                {cap?.image ? (
                  <img
                    src={cap.image}
                    alt="Security code"
                    className="h-12 rounded-xl border border-emerald-900/15 bg-emerald-50"
                  />
                ) : (
                  <div className="h-12 w-40 rounded-xl bg-emerald-50 animate-pulse" />
                )}
                <button
                  type="button"
                  onClick={loadCaptcha}
                  className="nv-btn-outline !px-3 !py-2.5"
                  title="Refresh security code"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
              <input
                type="text"
                required
                value={captcha}
                onChange={(e) => setCaptcha(e.target.value)}
                placeholder="Type the characters shown above"
                className="nv-input font-mono tracking-wider"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
                {error}
              </div>
            )}

            <button type="submit" disabled={busy} className="nv-btn-primary w-full !py-3">
              {busy ? "Sending OTP..." : "Continue with OTP"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-900/10 pt-5 text-sm">
            <Link to="/recover-id" className="font-semibold text-forest hover:underline">
              Forgot Namma Vivasayee ID?
            </Link>
            <span className="text-slate-600">
              New user?{" "}
              <Link to="/register" className="font-bold text-forest hover:underline">
                Register here
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
