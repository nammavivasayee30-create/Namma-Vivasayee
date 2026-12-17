import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, Check, Copy, Edit3, Lock, LogOut, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { authAPI, bookingsAPI, profileAPI } from "../services/api";

export default function ProfilePage() {
  const { user, setUser, signOut } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [copied, setCopied] = useState(false);

  // OTP Edit Flow
  const [otpModal, setOtpModal] = useState(false);
  const [channel, setChannel] = useState("email");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [editToken, setEditToken] = useState("");
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    profileAPI.me().then((r) => r.user && setUser(r.user)).catch(() => {});
    bookingsAPI.mine().then((r) => setBookings((r.bookings || []).slice(0, 5))).catch(() => {});
  }, [setUser]);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(user?.nvId || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  };

  const sendEditOtp = async () => {
    setBusy(true);
    setErr("");
    try {
      await profileAPI.requestEditOtp(channel);
      setOtpSent(true);
    } catch (e) {
      setErr(e?.message || "Could not send OTP");
    } finally {
      setBusy(false);
    }
  };

  const verifyEditOtp = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await profileAPI.verifyEditOtp(otp.replace(/\D/g, ""));
      setEditToken(r.editToken);
      setDraft({
        name: user?.name || "",
        email: user?.email || "",
        phone: user?.phone || "",
        location: user?.location || "",
        companyName: user?.companyName || "",
        description: user?.description || "",
        avatarUrl: user?.avatarUrl || "",
      });
      setOtpModal(false);
      setOtpSent(false);
      setOtp("");
    } catch (e2) {
      setErr(e2?.message || "OTP verification failed");
    } finally {
      setBusy(false);
    }
  };

  const uploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const r = await authAPI.upload(file, "avatar");
      setDraft((d) => ({ ...d, avatarUrl: r.url }));
    } catch (e2) {
      setErr(e2?.message || "Upload failed");
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const changes = {};
      for (const [k, v] of Object.entries(draft)) {
        if ((user?.[k] || "") !== v) changes[k] = v;
      }
      if (Object.keys(changes).length === 0) {
        setEditToken("");
        return;
      }
      const r = await profileAPI.update(editToken, changes);
      setUser(r.user);
      setEditToken("");
      setMsg("Profile updated successfully.");
      setTimeout(() => setMsg(""), 3000);
    } catch (e2) {
      setErr(e2?.message || "Could not save profile");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Hero Card */}
      <div className="rounded-3xl border border-emerald-900/10 bg-white p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 flex items-center gap-5">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="h-20 w-20 rounded-2xl object-cover border-2 border-harvest" />
          ) : (
            <div className="h-20 w-20 rounded-2xl bg-emerald-50 border-2 border-harvest flex items-center justify-center text-forest">
              <User className="h-9 w-9" />
            </div>
          )}
          <div>
            <span className="inline-block rounded-full bg-forest px-3 py-0.5 text-xs font-bold uppercase text-white">
              {user?.role || "member"}
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-forest mt-1">{user?.name}</h1>
            <p className="text-sm text-slate-600">{user?.email} • {user?.phone}</p>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-forest p-5 text-white border-l-4 border-harvest flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">Namma Vivasayee ID</p>
            <p className="font-mono text-2xl font-extrabold mt-0.5">{user?.nvId || "—"}</p>
            <p className="text-[11px] text-emerald-200 flex items-center gap-1 mt-1"><ShieldCheck className="h-3.5 w-3.5" /> Permanent Verified ID</p>
          </div>
          {user?.nvId && (
            <button type="button" onClick={copyId} className="nv-btn-accent !px-3.5 !py-2 !text-xs">
              {copied ? <><Check className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
            </button>
          )}
        </div>
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-forest">{msg}</div>}
      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Profile Details / Edit Form */}
        <div className="lg:col-span-7 nv-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-900/10 pb-4">
            <h2 className="font-display text-xl font-bold text-forest">Personal &amp; Account Details</h2>
            {!editToken ? (
              <div className="flex gap-2">
                <button type="button" onClick={() => { setErr(""); setOtpModal(true); }} className="nv-btn-primary !py-2">
                  <Edit3 className="h-4 w-4" /> Edit Profile
                </button>
                <button type="button" onClick={signOut} className="nv-btn-outline !py-2 !text-red-700 !border-red-200">
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            ) : null}
          </div>

          {editToken ? (
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="nv-label">Full Name</label>
                  <input type="text" required value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} className="nv-input" />
                </div>
                <div>
                  <label className="nv-label">Email</label>
                  <input type="email" required value={draft.email} onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))} className="nv-input" />
                </div>
                <div>
                  <label className="nv-label">Phone</label>
                  <input type="tel" maxLength={10} required value={draft.phone} onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))} className="nv-input" />
                </div>
                <div>
                  <label className="nv-label">Profile Photo</label>
                  <input type="file" accept="image/*" onChange={uploadAvatar} className="nv-input !py-1.5" />
                </div>
                <div className="sm:col-span-2">
                  <label className="nv-label">Address / Location</label>
                  <textarea rows={2} value={draft.location} onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))} className="nv-input" />
                </div>
              </div>
              <div className="flex gap-3">
                <button type="submit" disabled={busy} className="nv-btn-primary">{busy ? "Saving..." : "Save Changes"}</button>
                <button type="button" onClick={() => setEditToken("")} className="nv-btn-outline">Cancel</button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: "Full Name", val: user?.name },
                { label: "Email Address", val: user?.email },
                { label: "Mobile Number", val: user?.phone },
                { label: "Farmer ID", val: user?.farmerId },
                { label: "Address / Location", val: user?.location, wide: true },
                { label: "PAN Number", val: user?.pan, locked: true },
                { label: "Aadhaar Number", val: user?.aadhaar ? `XXXX XXXX ${user.aadhaar.slice(-4)}` : "", locked: true },
              ].map((f) => (
                <div key={f.label} className={`rounded-xl border border-emerald-900/10 bg-cream/60 p-3.5 ${f.wide ? "sm:col-span-2" : ""}`}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                    <span>{f.label}</span>
                    {f.locked && <span className="inline-flex items-center gap-1 text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full"><Lock className="h-2.5 w-2.5" /> Permanent</span>}
                  </p>
                  <p className="mt-1 text-sm font-bold text-charcoal break-words">{f.val || "Not provided"}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Booking History */}
        <div className="lg:col-span-5 nv-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-emerald-900/10 pb-4">
            <h2 className="font-display text-lg font-bold text-forest flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-harvest" /> Booking History
            </h2>
            <Link to="/my-bookings" className="text-xs font-bold text-forest hover:underline">Manage All</Link>
          </div>
          {bookings.length === 0 ? (
            <p className="text-sm text-slate-500">No bookings recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div key={b.id} className="rounded-xl bg-cream/70 border border-emerald-900/10 p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-forest">{b.productName || b.categoryName}</p>
                    <p className="text-xs text-slate-500">{b.date} • {b.time}</p>
                  </div>
                  <span className="rounded-full bg-white border border-emerald-200 px-2.5 py-0.5 text-xs font-bold capitalize text-forest">{b.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* OTP Verification Modal for Profile Edit */}
      {otpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="nv-card w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-forest">Verify with OTP to Edit Profile</h3>
            {!otpSent ? (
              <>
                <p className="text-sm text-slate-600">Choose where to receive your 6-digit verification code:</p>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setChannel("email")} className={`rounded-xl border p-3 text-sm font-bold ${channel === "email" ? "border-forest bg-emerald-50 text-forest" : "border-slate-200"}`}>Email</button>
                  <button type="button" onClick={() => setChannel("phone")} className={`rounded-xl border p-3 text-sm font-bold ${channel === "phone" ? "border-forest bg-emerald-50 text-forest" : "border-slate-200"}`}>Mobile SMS</button>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setOtpModal(false)} className="nv-btn-outline flex-1">Cancel</button>
                  <button type="button" onClick={sendEditOtp} disabled={busy} className="nv-btn-primary flex-1">{busy ? "Sending..." : "Send OTP"}</button>
                </div>
              </>
            ) : (
              <form onSubmit={verifyEditOtp} className="space-y-4">
                <input type="text" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="Enter 6-digit OTP" className="nv-input text-center font-mono text-xl tracking-widest" />
                <div className="flex gap-3">
                  <button type="button" onClick={() => { setOtpModal(false); setOtpSent(false); }} className="nv-btn-outline flex-1">Cancel</button>
                  <button type="submit" disabled={busy} className="nv-btn-primary flex-1">{busy ? "Verifying..." : "Unlock Edit"}</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
