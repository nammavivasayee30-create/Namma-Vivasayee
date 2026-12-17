import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, RefreshCw, UserPlus } from "lucide-react";
import { authAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";

const STATES = [
  "Tamil Nadu", "Andhra Pradesh", "Karnataka", "Kerala", "Telangana", "Maharashtra", "Gujarat",
  "Madhya Pradesh", "Rajasthan", "Uttar Pradesh", "Punjab", "Haryana", "Bihar", "West Bengal",
  "Odisha", "Assam", "Chhattisgarh", "Jharkhand", "Uttarakhand", "Himachal Pradesh", "Puducherry", "Delhi",
];

const ENT_TYPES = [
  { v: "input_dealer", l: "Agri Input Dealer" },
  { v: "startup", l: "AgriTech Startup" },
  { v: "fpo", l: "FPO / Farmer Collective" },
  { v: "processing", l: "Food / Crop Processing" },
  { v: "custom_hiring", l: "Custom Hiring Centre" },
  { v: "livestock", l: "Livestock / Dairy" },
  { v: "organic", l: "Organic Farming" },
  { v: "nursery", l: "Plant Nursery" },
  { v: "export", l: "Agri Export" },
  { v: "other", l: "Other" },
];

export default function RegisterPage() {
  const { signedIn } = useAuth();
  const navigate = useNavigate();

  const [userType, setUserType] = useState("Farmer");
  const [f, setF] = useState({
    name: "", email: "", phone: "", phone2: "", farmerId: "", location: "",
    pan: "", aadhaar: "", companyName: "", gst: "", service: "input_dealer",
    stage: "new", district: "", state: "Tamil Nadu", udyam: "", website: "", description: "",
  });
  const [cap, setCap] = useState(null);
  const [captcha, setCaptcha] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [exists, setExists] = useState(false); // true when the email or mobile is already used in the app or on the website

  const loadCaptcha = () => {
    authAPI.captcha().then(setCap).catch(() => {});
  };

  useEffect(() => {
    loadCaptcha();
  }, []);

  if (signedIn) return <Navigate to="/dashboard" replace />;

  const set = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setExists(false);
    if (!f.name.trim()) return setError("Full name is required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return setError("Please enter a valid email address.");
    if (!/^\d{10}$/.test(f.phone.trim())) return setError("Mobile number must be exactly 10 digits.");
    if (!captcha.trim()) return setError("Please enter the security code.");

    const payload = {
      name: f.name.trim(),
      email: f.email.trim(),
      phone: f.phone.trim(),
      captcha_id: cap?.captchaId || cap?.id || "",
      captcha: captcha.trim(),
    };

    if (userType === "Farmer") {
      if (!f.farmerId.trim() || !f.location.trim()) return setError("Farmer ID and location are required.");
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(f.pan.trim())) return setError("Enter a valid 10-character PAN number.");
      if (!/^\d{12}$/.test(f.aadhaar.trim())) return setError("Aadhaar number must be 12 digits.");
      Object.assign(payload, {
        farmer_id: f.farmerId.trim(),
        address: f.location.trim(),
        pan: f.pan.trim().toUpperCase(),
        aadhaar: f.aadhaar.trim(),
      });
    } else if (userType === "Manufacturer") {
      if (!f.companyName.trim() || !f.location.trim()) return setError("Company name and location are required.");
      if (!/^[0-9A-Z]{15}$/i.test(f.gst.trim())) return setError("Enter a valid 15-character GST number.");
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(f.pan.trim())) return setError("Enter a valid 10-character PAN number.");
      if (!/^\d{12}$/.test(f.aadhaar.trim())) return setError("Aadhaar number must be 12 digits.");
      Object.assign(payload, {
        manufacturer_name: f.name.trim(),
        company_name: f.companyName.trim(),
        company_location: f.location.trim(),
        gst_number: f.gst.trim().toUpperCase(),
        pan_number: f.pan.trim().toUpperCase(),
        aadhaar: f.aadhaar.trim(),
        phone2: f.phone2.trim(),
        service: f.service.trim() || "Agricultural Equipment & Inputs",
        company_description: f.description.trim(),
      });
    } else if (userType === "Agri Entrepreneur") {
      if (!f.companyName.trim() || !f.district.trim()) return setError("Enterprise name and district are required.");
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(f.pan.trim())) return setError("Enter a valid 10-character PAN number.");
      if (!/^\d{12}$/.test(f.aadhaar.trim())) return setError("Aadhaar number must be 12 digits.");
      Object.assign(payload, {
        company_name: f.companyName.trim(),
        service: f.service,
        stage: f.stage,
        district: f.district.trim(),
        state: f.state,
        pan_number: f.pan.trim().toUpperCase(),
        aadhaar: f.aadhaar.trim(),
        udyam: f.udyam.trim().toUpperCase(),
        gst_number: f.gst.trim().toUpperCase(),
        website: f.website.trim(),
        company_description: f.description.trim(),
      });
    }

    setBusy(true);
    try {
      const res = await authAPI.register(userType, payload);
      navigate("/verify-otp", {
        state: {
          mode: "register",
          userType,
          email: payload.email,
          phone: payload.phone,
          sentTo: res.sentTo || { email: payload.email },
          from: "/dashboard",
        },
      });
    } catch (err) {
      setExists(err?.code === "user_exists");
      setError(err?.message || "Registration failed. Please check your details.");
      loadCaptcha();
      setCaptcha("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="nv-card p-6 sm:p-10 shadow-lg">
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-harvest">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-forest">Create Your Namma Vivasayee Account</h1>
            <p className="text-sm text-slate-600">Register with Security Code &amp; OTP verification to get your permanent Agri ID.</p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-5">
          <div>
            <label className="nv-label">Select User Type</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {["Farmer", "General User", "Manufacturer", "Agri Entrepreneur"].map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setUserType(role)}
                  className={`rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-bold transition ${
                    userType === role
                      ? "border-forest bg-forest text-white shadow-sm"
                      : "border-emerald-900/15 bg-cream/60 text-charcoal hover:bg-emerald-50"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="nv-label">Full Name *</label>
              <input type="text" required value={f.name} onChange={set("name")} className="nv-input" placeholder="Your full name" />
            </div>
            <div>
              <label className="nv-label">Email Address *</label>
              <input type="email" required value={f.email} onChange={set("email")} className="nv-input" placeholder="name@example.com" />
            </div>
            <div>
              <label className="nv-label">Mobile Number (10 digits) *</label>
              <input type="tel" maxLength={10} required value={f.phone} onChange={(e) => setF((p) => ({ ...p, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))} className="nv-input" placeholder="9876543210" />
            </div>

            {userType === "Farmer" && (
              <>
                <div>
                  <label className="nv-label">Farmer ID *</label>
                  <input type="text" required value={f.farmerId} onChange={set("farmerId")} className="nv-input" placeholder="TN-FARM-12345" />
                </div>
                <div className="sm:col-span-2">
                  <label className="nv-label">Village / Address *</label>
                  <input type="text" required value={f.location} onChange={set("location")} className="nv-input" placeholder="Village, Taluk, District" />
                </div>
              </>
            )}

            {userType === "Manufacturer" && (
              <>
                <div>
                  <label className="nv-label">Company Name *</label>
                  <input type="text" required value={f.companyName} onChange={set("companyName")} className="nv-input" />
                </div>
                <div>
                  <label className="nv-label">GST Number (15 chars) *</label>
                  <input type="text" maxLength={15} required value={f.gst} onChange={set("gst")} className="nv-input uppercase font-mono" />
                </div>
                <div>
                  <label className="nv-label">Company Location *</label>
                  <input type="text" required value={f.location} onChange={set("location")} className="nv-input" />
                </div>
              </>
            )}

            {userType === "Agri Entrepreneur" && (
              <>
                <div>
                  <label className="nv-label">Enterprise Name *</label>
                  <input type="text" required value={f.companyName} onChange={set("companyName")} className="nv-input" />
                </div>
                <div>
                  <label className="nv-label">Enterprise Type *</label>
                  <select value={f.service} onChange={set("service")} className="nv-input">
                    {ENT_TYPES.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="nv-label">Stage *</label>
                  <select value={f.stage} onChange={set("stage")} className="nv-input">
                    <option value="idea">Idea / Early</option>
                    <option value="new">New Venture</option>
                    <option value="established">Established</option>
                  </select>
                </div>
                <div>
                  <label className="nv-label">District *</label>
                  <input type="text" required value={f.district} onChange={set("district")} className="nv-input" />
                </div>
                <div>
                  <label className="nv-label">State *</label>
                  <select value={f.state} onChange={set("state")} className="nv-input">
                    {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </>
            )}

            {userType !== "General User" && (
              <>
                <div>
                  <label className="nv-label">PAN Number *</label>
                  <input type="text" maxLength={10} required value={f.pan} onChange={set("pan")} className="nv-input uppercase font-mono" placeholder="ABCDE1234F" />
                </div>
                <div>
                  <label className="nv-label">Aadhaar Number (12 digits) *</label>
                  <input type="text" maxLength={12} required value={f.aadhaar} onChange={(e) => setF((p) => ({ ...p, aadhaar: e.target.value.replace(/\D/g, "").slice(0, 12) }))} className="nv-input font-mono" placeholder="123456789012" />
                </div>
              </>
            )}

            {/* Security Code */}
            <div className="sm:col-span-2">
              <label className="nv-label">Security Code *</label>
              <div className="flex items-center gap-3 mb-2">
                {cap?.image ? (
                  <img src={cap.image} alt="Security code" className="h-12 rounded-xl border border-emerald-900/15 bg-emerald-50" />
                ) : (
                  <div className="h-12 w-40 rounded-xl bg-emerald-50 animate-pulse" />
                )}
                <button type="button" onClick={loadCaptcha} className="nv-btn-outline !px-3 !py-2.5" title="Refresh security code">
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
              <input type="text" required value={captcha} onChange={(e) => setCaptcha(e.target.value)} placeholder="Type the characters shown above" className="nv-input font-mono tracking-wider" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {exists && <p className="font-bold text-red-800 mb-0.5">User already exists</p>}
              {exists ? error.replace(/^User already exists\.\s*/, "") : error}
              {exists && (
                <div className="mt-2 flex flex-wrap gap-3">
                  <Link to="/login" className="font-bold text-forest underline">Log in</Link>
                  <Link to="/recover-id" className="font-semibold text-forest underline">Forgot your ID?</Link>
                </div>
              )}
            </div>
          )}

          <button type="submit" disabled={busy} className="nv-btn-primary w-full !py-3.5">
            {busy ? "Creating Account..." : "Register & Verify OTP"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link to="/login" className="font-bold text-forest hover:underline">Sign in here</Link>
        </p>
      </div>
    </div>
  );
}
