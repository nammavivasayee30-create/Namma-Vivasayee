import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { STATES } from "./auth/RegisterPage.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useI18n } from "../i18n/I18nContext.jsx";
import { profileAPI } from "../api/index.js";
import { authAPI } from "../api/auth.js";
import { shrinkImage } from "../lib/image.js";
import { Avatar } from "../components/AppHeader.jsx";
import { OtpBoxes, OtpSentTo, PreviewOtpNote } from "../components/Otp.jsx";
import { ICamera, ICheck, IClose, ICopy, IEdit, ILock, ILogout, IMail, IPhone, IShield, IUser } from "../components/Icons.jsx";
import PageHead from "../components/PageHead.jsx";
import "./profile.css";

// What each role sees on My Profile, in order. `locked` fields can never be edited.
const FIELDS = {
  general: [
    { section: "secPersonal", items: [
      { key: "name", label: "fullName" }, { key: "email", label: "emailId", type: "email" }, { key: "phone", label: "phoneNumber", type: "tel" },
    ] },
  ],
  farmer: [
    { section: "secPersonal", items: [
      { key: "name", label: "farmerName" }, { key: "farmerId", label: "farmerIdLabel" },
      { key: "email", label: "emailId", type: "email" }, { key: "phone", label: "phoneNumber", type: "tel" },
      { key: "location", label: "location", multiline: true },
    ] },
    { section: "secIdentity", items: [
      { key: "pan", label: "panNumber", locked: true }, { key: "aadhaar", label: "aadhaarNumber", locked: true, mask: true },
    ] },
  ],
  manufacturer: [
    { section: "secCompany", items: [
      { key: "name", label: "manufacturerName" }, { key: "companyName", label: "companyName" },
      { key: "phone", label: "primaryPhone", type: "tel" }, { key: "phone2", label: "secondaryPhone", type: "tel", optional: true },
      { key: "email", label: "emailId", type: "email" }, { key: "location", label: "companyLocation" },
      { key: "service", label: "service" }, { key: "description", label: "companyDescription", multiline: true, optional: true },
    ] },
    { section: "secIdentity", items: [
      { key: "gst", label: "gstNumber", upper: true }, { key: "pan", label: "panNumber", locked: true },
      { key: "aadhaar", label: "aadhaarNumber", locked: true, mask: true },
    ] },
  ],
};

const ENT_TYPE_KEYS = { input_dealer: "etInput", startup: "etStartup", fpo: "etFpo", processing: "etProcessing", custom_hiring: "etHiring",
  livestock: "etLivestock", organic: "etOrganic", nursery: "etNursery", export: "etExport", other: "etOther" };
const STAGE_KEYS = { idea: "entStageIdea", new: "entStageNew", established: "entStageEst" };
FIELDS.entrepreneur = [
  { section: "secCompany", items: [
    { key: "name", label: "entName" }, { key: "companyName", label: "enterpriseName" },
    { key: "service", label: "enterpriseType", options: ENT_TYPE_KEYS }, { key: "stage", label: "entStage", options: STAGE_KEYS },
    { key: "phone", label: "phoneNumber", type: "tel" }, { key: "email", label: "emailId", type: "email" },
    { key: "district", label: "entDistrict" }, { key: "state", label: "entState", options: "states" },
    { key: "website", label: "entWebsite", optional: true }, { key: "description", label: "entOffer", multiline: true, optional: true },
  ] },
  { section: "secIdentity", items: [
    { key: "udyam", label: "entUdyam", upper: true, optional: true }, { key: "gst", label: "entGstOpt", upper: true, optional: true },
    { key: "pan", label: "panNumber", locked: true }, { key: "aadhaar", label: "aadhaarNumber", locked: true, mask: true },
  ] },
];
const ROLE_KEY = { general: "utGeneral", farmer: "utFarmer", manufacturer: "utManufacturer", entrepreneur: "utEntrepreneur" };
const maskAadhaar = (v) => (v ? `XXXX XXXX ${v.slice(-4)}` : "");

function useCountdown(until) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!until) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [until]);
  if (!until) return null;
  const left = Math.max(0, Math.round((until - now) / 1000));
  return { left, text: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` };
}

// Step 1 of editing: prove it's you with an OTP to your phone or email.
function VerifyDialog({ user, onClose, onVerified }) {
  const { t } = useI18n();
  const [channel, setChannel] = useState("phone");
  const [sent, setSent] = useState(null); // { sentTo, channel }
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const send = async () => {
    setBusy(true); setError("");
    try {
      const r = await profileAPI.requestEditOtp(channel);
      setSent({ sentTo: r.sentTo, channel: r.channel });
      setOtp("");
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const verify = async (code = otp) => {
    const cleanCode = (code || "").replace(/\D/g, "");
    if (cleanCode.length !== 6) return setError(t("errOtpLen"));
    setBusy(true); setError("");
    try {
      const r = await profileAPI.verifyEditOtp(cleanCode);
      onVerified(r.editToken, Date.now() + r.expiresIn * 1000);
    } catch (e) { setError(e.message || "OTP verification failed. Please check the code and try again."); } finally { setBusy(false); }
  };

  return (
    <div className="modal">
      <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="verify-title">
        <div className="modal__top">
          <span className="modal__step">{sent ? t("editStep2") : t("editStep1")}</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t("close")}><IClose /></button>
        </div>
        <div>
          <h2 id="verify-title">{t("verifyToEdit")}</h2>
          <p className="modal__lead">{t("verifyToEditLead")}</p>
        </div>

        {!sent ? (
          <>
            <div className="choice" role="radiogroup" aria-label={t("sendOtpTo")}>
              <button type="button" role="radio" aria-checked={channel === "phone"} className="choice__opt" onClick={() => setChannel("phone")}>
                <IPhone /> <span><strong>{t("viaMobile")}</strong><span className="notranslate" translate="no">•••••• {user.phone?.slice(-4)}</span></span>
              </button>
              <button type="button" role="radio" aria-checked={channel === "email"} className="choice__opt" onClick={() => setChannel("email")}>
                <IMail /> <span><strong>{t("viaEmail")}</strong><span className="notranslate" translate="no">{user.email}</span></span>
              </button>
            </div>
            {error && <div className="error" role="alert">{error}</div>}
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={onClose}>{t("cancel")}</button>
              <button type="button" className="btn btn-green" onClick={send} disabled={busy}>{busy ? t("sending") : t("sendOtp")}</button>
            </div>
          </>
        ) : (
          <>
            <p className="modal__lead">{t("otpTypeIt")}</p>
            <OtpSentTo sentTo={{ [sent.channel]: sent.sentTo }} />
            <PreviewOtpNote />
            <OtpBoxes value={otp} onChange={(v) => { setOtp(v); setError(""); }} invalid={!!error} />
            {error && <div className="error" role="alert">{error}</div>}
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => { setSent(null); setError(""); }}>{t("changeMethod")}</button>
              <button type="button" className="btn btn-green" onClick={() => verify()} disabled={busy}>{busy ? t("verifying") : t("verifyOtp")}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ImageEditor({ label, url, fallbackUser, onPick, editing }) {
  const { t } = useI18n();
  return (
    <div className="img-edit">
      {url ? <img src={url} alt="" /> : <Avatar user={{ name: fallbackUser }} size={72} />}
      <div>
        <div className="img-edit__label">{label}</div>
        {editing ? (
          <label className="btn btn-outline btn-sm">
            <ICamera size={16} /> {url ? t("change") : t("add")}
            <input type="file" accept=".jpg,.jpeg,.png,.webp" className="sr-only" onChange={(e) => e.target.files[0] && onPick(e.target.files[0])} />
          </label>
        ) : (
          <div className="img-edit__state">{url ? t("added") : t("notAdded")}</div>
        )}
      </div>
    </div>
  );
}

export default function Profile() {
  const { t, base } = useI18n();
  const { user, setUser, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [justRegistered] = useState(!!location.state?.justRegistered);
  const [copied, setCopied] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [edit, setEdit] = useState(null); // { token, until }
  const [draft, setDraft] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState("");
  const [serverError, setServerError] = useState("");
  const countdown = useCountdown(edit?.until);

  const sections = FIELDS[user?.role] || FIELDS.general;
  const editableKeys = useMemo(() => sections.flatMap((s) => s.items.filter((f) => !f.locked).map((f) => f.key)), [sections]);

  useEffect(() => {
    profileAPI.me().then((r) => r.user && setUser(r.user)).catch(() => {});
  }, [setUser]);

  useEffect(() => {
    if (edit && countdown && countdown.left === 0) { setEdit(null); setFlash(t("editExpired")); }
  }, [countdown, edit, t]);

  if (!user) {
    return (
      <div className="page">
        <PageHead image="photo-soil.jpg" icon={IUser} title={t("myProfile")} lead={t("profileLead")} />
        <div className="container stack page-body" style={{ textAlign: "center", padding: "60px 16px" }}>
          <p style={{ color: "#666", fontSize: "1.1rem" }}>{t("loading") || "Loading profile..."}</p>
        </div>
      </div>
    );
  }

  const copyId = async () => {
    try { await navigator.clipboard.writeText(user?.nvId || ""); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
  };

  const startEdit = (token, until) => {
    setVerifying(false);
    setEdit({ token, until });
    setDraft(Object.fromEntries([...editableKeys, "avatarUrl", "logoUrl"].map((k) => [k, user?.[k] || ""])));
    setErrors({}); setFlash(""); setServerError("");
  };

  const validate = () => {
    const e = {};
    if (!draft.name?.trim()) e.name = t("errNameReq");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email?.trim() || "")) e.email = t("errEmail");
    if (!/^\d{10}$/.test(draft.phone?.trim() || "")) e.phone = t("errPhone");
    if (user?.role === "manufacturer") {
      if (draft.phone2?.trim() && !/^\d{10}$/.test(draft.phone2.trim())) e.phone2 = t("errPhone");
      if (!/^[0-9A-Z]{15}$/i.test(draft.gst?.trim() || "")) e.gst = t("errGst");
      if (!draft.companyName?.trim()) e.companyName = t("errCompanyReq");
      if (!draft.location?.trim()) e.location = t("errLocationReq");
    }
    if (user?.role === "entrepreneur") {
      if (!draft.companyName?.trim()) e.companyName = t("errEnterpriseReq");
      if (!draft.district?.trim()) e.district = t("errDistrictReq");
      if (draft.gst?.trim() && !/^[0-9A-Z]{15}$/i.test(draft.gst.trim())) e.gst = t("errGst");
      if (draft.udyam?.trim() && !/^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/i.test(draft.udyam.trim())) e.udyam = t("errUdyam");
    }
    if (user?.role === "farmer") {
      if (!draft.farmerId?.trim()) e.farmerId = t("errFarmerIdReq");
      if (!draft.location?.trim()) e.location = t("errAddressReq");
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const pickImage = async (kind, file) => {
    setServerError("");
    try {
      const r = await authAPI.upload(await shrinkImage(file, kind === "logo" ? 400 : 512), kind);
      setDraft((d) => ({ ...d, [kind === "logo" ? "logoUrl" : "avatarUrl"]: r.url }));
    } catch (e) { setServerError(e.message || t("errUpload")); }
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true); setServerError("");
    try {
      const changes = {};
      for (const [k, v] of Object.entries(draft)) if ((user?.[k] || "") !== v) changes[k] = v;
      if (user?.role === "general") { delete changes.avatarUrl; delete changes.logoUrl; }
      if (user?.role === "farmer") delete changes.logoUrl;
      if (!Object.keys(changes).length) { setEdit(null); setFlash(t("noChanges")); return; }
      const r = await profileAPI.update(edit.token, changes);
      setUser(r.user);
      setEdit(null);
      setFlash(t("profileSaved"));
    } catch (e) {
      setServerError(e.message || t("errSave"));
    } finally { setSaving(false); }
  };

  const logout = () => { signOut(); navigate("/"); };

  const display = (f) => {
    const v = user?.[f.key];
    if (!v) return <span className="muted">{t("notProvided")}</span>;
    if (f.options && typeof f.options === "object") return f.options[v] ? t(f.options[v]) : v;
    return f.mask ? maskAadhaar(v) : v;
  };

  return (
    <div className="page">
      <PageHead image="photo-soil.jpg" icon={IUser} title={t("myProfile")} lead={t("profileLead")} />
      <div className="container stack-lg profile page-body">
      {justRegistered && (
        <div className="welcome" role="status">
          <ICheck size={24} />
          <div>
            <strong>{t("welcomeRegistered")}</strong>
            {user?.role !== "general" && user?.nvId ? (
              <div style={{ marginTop: "6px" }}>
                <p>{t("welcomeSaveId")}</p>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "10px", marginTop: "6px", padding: "6px 14px", background: "#ffffff", border: "1.5px solid var(--primary-color, #00703c)", borderRadius: "8px", fontWeight: "bold", fontSize: "1.2rem", letterSpacing: "0.06em", color: "var(--primary-color, #00703c)" }}>
                  <span className="notranslate" translate="no">{user?.nvId}</span>
                  <button type="button" className="btn-link" onClick={copyId} style={{ fontSize: "0.85rem", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    {copied ? <><ICheck size={14} /> {t("copied")}</> : <><ICopy size={14} /> {t("copy")}</>}
                  </button>
                </div>
              </div>
            ) : (
              <p>{t("welcomeGeneral")}</p>
            )}
          </div>
        </div>
      )}

      <section className="pcard">
        <div className="pcard__main">
          <div className="pcard__avatar">
            <Avatar user={user?.role === "manufacturer" || user?.role === "entrepreneur" ? { ...user, avatarUrl: user?.avatarUrl || user?.logoUrl } : user} size={96} />
            {(user.role === "manufacturer" || user.role === "entrepreneur") && user.logoUrl && user.avatarUrl && <img className="pcard__logo" src={user.logoUrl} alt={t("companyLogo")} />}
          </div>
          <div className="pcard__who">
            <span className={`role-chip role-chip--${user.role}`}>{t(ROLE_KEY[user.role])}</span>
            <h1>{user.name}</h1>
            {user.companyName && <p className="pcard__co">{user.companyName}</p>}
            <p className="pcard__contact"><span>{user.email}</span><span>·</span><span>{user.phone}</span></p>
          </div>
        </div>
        {user.role !== "general" ? (
          <div className="idcard">
            <span className="idcard__label">{t("nvIdLabel")}</span>
            <span className="idcard__id notranslate" translate="no">{user.nvId}</span>
            <button type="button" className="idcard__copy" onClick={copyId}>{copied ? <><ICheck size={16} /> {t("copied")}</> : <><ICopy size={16} /> {t("copy")}</>}</button>
            <span className="idcard__note"><IShield size={14} /> {t("idPermanent")}</span>
          </div>
        ) : (
          <p className="pcard__noid"><IShield size={14} /> {t("noIdGeneral")}</p>
        )}
      </section>
      {user.status === "pending" && (
        <div className="acc-pending" role="status">
          <IShield size={20} />
          <div><strong>{t("accPendingTitle")}</strong><p>{t("accPendingNote")}</p></div>
        </div>
      )}
      {user.status === "active" && user.role !== "general" && (
        <div className="acc-approved" role="status" style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#e8f5e9', color: '#1b5e20', padding: '12px 18px', borderRadius: '10px', margin: '14px 0', border: '1px solid #a5d6a7' }}>
          <IShield size={22} style={{ color: '#2e7d32', flexShrink: 0 }} />
          <div>
            <strong style={{ fontSize: '15px' }}>{base === "ta" ? "கணக்கு அங்கீகரிக்கப்பட்டது (Account Approved)" : "Account Approved"}</strong>
            <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#2e7d32' }}>
              {base === "ta" ? "உங்கள் கணக்கு நம்ம விவசாயி நிர்வாகத்தால் அங்கீகரிக்கப்பட்டுள்ளது. நீங்கள் அனைத்து வசதிகளையும் பயன்படுத்தலாம்." : "Your account is verified and approved by Namma Vivasayee."}
            </p>
          </div>
        </div>
      )}

      {flash && <div className="toast" role="status">{flash}</div>}

      <div className="pbar">
        {edit ? (
          <>
            <span className="pbar__unlocked"><ILock size={16} /> {t("editUnlocked", { time: countdown?.text || "" })}</span>
            <span className="pbar__actions">
              <button type="button" className="btn btn-outline" onClick={() => { setEdit(null); setErrors({}); setServerError(""); }}>{t("cancel")}</button>
              <button type="button" className="btn btn-green" onClick={save} disabled={saving}>{saving ? t("saving") : t("saveChanges")}</button>
            </span>
          </>
        ) : (
          <>
            <span className="pbar__hint"><IShield size={16} /> {t("editNeedsOtp")}</span>
            <span className="pbar__actions">
              <button type="button" className="btn btn-green" onClick={() => setVerifying(true)}><IEdit size={18} /> {t("editDetails")}</button>
              <button type="button" className="btn btn-outline" onClick={logout}><ILogout size={18} /> {t("logout")}</button>
            </span>
          </>
        )}
      </div>
      {serverError && <div className="error" role="alert">{serverError}</div>}

      {user.role !== "general" && (
        <section className="psec">
          <h2>{t("secPhotos")}</h2>
          <div className="img-row">
            <ImageEditor label={t("profilePhoto")} url={edit ? draft.avatarUrl : user.avatarUrl} fallbackUser={user.name} editing={!!edit} onPick={(f) => pickImage("avatar", f)} />
            {(user.role === "manufacturer" || user.role === "entrepreneur") && (
              <ImageEditor label={t("companyLogo")} url={edit ? draft.logoUrl : user.logoUrl} fallbackUser={user.companyName} editing={!!edit} onPick={(f) => pickImage("logo", f)} />
            )}
          </div>
        </section>
      )}

      {sections.map((s, si) => (
        <section key={s.section} className="psec">
          <h2>{t(s.section)}</h2>
          {s.section === "secIdentity" && <p className="psec__note"><ILock size={14} /> {t("panAadhaarLocked")}</p>}
          <dl className="fields">
            {si === 0 && user.role !== "general" && (
              <div className={`fieldrow${edit ? " is-locked" : ""}`}>
                <dt>{t("nvIdLabel")} <span className="perm"><ILock size={12} /> {t("permanent")}</span></dt>
                <dd className="notranslate mono" translate="no">{user.nvId}</dd>
              </div>
            )}
            {s.items.map((f) => (
              <div key={f.key} className={`fieldrow${f.multiline ? " fieldrow--wide" : ""}${edit && f.locked ? " is-locked" : ""}`}>
                <dt>
                  <label htmlFor={`pf-${f.key}`}>{t(f.label)}</label>
                  {f.locked && <span className="perm"><ILock size={12} /> {t("permanent")}</span>}
                </dt>
                <dd>
                  {edit && !f.locked ? (
                    <>
                      {f.options ? (
                        <select id={`pf-${f.key}`} value={draft[f.key]} onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}>
                          {(f.options === "states" ? STATES.map((st) => [st, st]) : Object.entries(f.options).map(([v, k]) => [v, t(k)])).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                      ) : f.multiline ? (
                        <textarea id={`pf-${f.key}`} rows={3} value={draft[f.key]} onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))} />
                      ) : (
                        <input id={`pf-${f.key}`} type={f.type || "text"} value={draft[f.key]} maxLength={f.type === "tel" ? 10 : f.upper ? 15 : undefined}
                          className={f.upper ? "uppercase-input" : ""} aria-invalid={!!errors[f.key] || undefined}
                          onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))} />
                      )}
                      {errors[f.key] && <span className="error-text">{errors[f.key]}</span>}
                    </>
                  ) : (
                    <span className={f.key === "pan" || f.key === "aadhaar" || f.key === "gst" ? "notranslate mono" : ""} translate={f.key === "pan" || f.key === "aadhaar" || f.key === "gst" ? "no" : undefined}>{display(f)}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      {verifying && <VerifyDialog user={user} onClose={() => setVerifying(false)} onVerified={startEdit} />}
      </div>
    </div>
  );
}
