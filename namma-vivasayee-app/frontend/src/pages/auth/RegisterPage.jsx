import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authAPI } from "../../api/auth.js";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { shrinkImage } from "../../lib/image.js";
import { CaptchaField, Field, UserTypeSelect, useUserTypeLabel } from "./shared.jsx";
import "./RegisterPage.css";

// Your registration page. Added for My Profile: farmer profile photo, manufacturer primary / secondary phone
// and manufacturer profile photo (company logo was already there).
const SERVICES = [
  ["Agricultural Equipment", "svcEquipment"], ["Seeds", "svcSeeds"], ["Fertilizers", "svcFertilizers"], ["Pesticides", "svcPesticides"],
  ["Irrigation", "svcIrrigation"], ["Farm Machinery", "svcMachinery"], ["Organic Products", "svcOrganic"], ["Food Processing", "svcFood"],
  ["Agricultural Technology", "svcTech"], ["Other", "svcOther"],
];

// Agri Entrepreneur: enterprise types and stages; states of India for the address.
const ENT_TYPES = [
  ["input_dealer", "etInput"], ["startup", "etStartup"], ["fpo", "etFpo"], ["processing", "etProcessing"], ["custom_hiring", "etHiring"],
  ["livestock", "etLivestock"], ["organic", "etOrganic"], ["nursery", "etNursery"], ["export", "etExport"], ["other", "etOther"],
];
const STAGES = [["idea", "entStageIdea"], ["new", "entStageNew"], ["established", "entStageEst"]];
export const STATES = ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand",
  "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
  "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];

const EMPTY = {
  name: "", email: "", phone: "", phone2: "", farmerId: "", address: "", aadhaar: "", pan: "",
  manufacturerName: "", companyName: "", companyLocation: "", gstNumber: "", service: "Agricultural Equipment",
  customService: "", companyDescription: "", logo: null, photo: null,
  entName: "", enterpriseName: "", entType: "", stage: "", udyam: "", website: "", entState: "Tamil Nadu", entDistrict: "",
};

function ImagePick({ id, name, label, required, optional, error, preview, onChange, help }) {
  const { t } = useI18n();
  return (
    <Field id={id} label={label} required={required} optional={optional} error={error} help={help}>
      <input type="file" id={id} name={name} accept=".jpg,.jpeg,.png,.webp" onChange={onChange}
        className={`form-control file-input ${error ? "is-invalid" : ""}`} />
      {preview && (
        <div className="logo-preview-container">
          <p className="preview-label">{t("preview")}:</p>
          <img src={preview} alt="" className="logo-preview-img" />
        </div>
      )}
    </Field>
  );
}

const RegisterPage = () => {
  const { t } = useI18n();
  const utLabel = useUserTypeLabel();
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from;
  const [userType, setUserType] = useState(location.state?.userType || "General User");
  const [formData, setFormData] = useState(EMPTY);
  const [previews, setPreviews] = useState({ logo: null, photo: null });
  const [captcha, setCaptcha] = useState(null);
  const [captchaInput, setCaptchaInput] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadCaptcha = useCallback(async () => {
    setCaptchaInput("");
    try {
      const res = await authAPI.captcha();
      setCaptcha(res);
    } catch {
      /* network or server error */
    }
  }, []);

  useEffect(() => {
    loadCaptcha();
  }, [loadCaptcha]);

  useEffect(() => () => Object.values(previews).forEach((u) => u && URL.revokeObjectURL(u)), [previews]);

  const handleChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === "file") {
      const file = files[0];
      if (file) {
        setFormData((prev) => ({ ...prev, [name]: file }));
        setPreviews((prev) => ({ ...prev, [name]: URL.createObjectURL(file) }));
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    setServerError("");
  };

  // true when the email or mobile number already belongs to an account made in the app or on the website
  const [userExists, setUserExists] = useState(false);
  const handleUserTypeChange = (v) => { setUserType(v); setErrors({}); setServerError(""); setUserExists(false); };

  const validate = () => {
    const e = {};
    const f = formData;
    const phoneOk = (v) => /^\d{10}$/.test(v.trim());
    const panOk = (v) => /^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(v.trim());
    if (!f.email.trim()) e.email = t("errEmailReq");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = t("errEmail");

    if (userType === "General User" || userType === "Farmer") {
      if (!f.name.trim()) e.name = t("errNameReq");
      if (!f.phone.trim()) e.phone = t("errPhoneReq");
      else if (!phoneOk(f.phone)) e.phone = t("errPhone");
    }
    if (userType === "Farmer") {
      if (!f.farmerId.trim()) e.farmerId = t("errFarmerIdReq");
      if (!f.address.trim()) e.address = t("errAddressReq");
    }
    if (userType === "Manufacturer") {
      if (!f.manufacturerName.trim()) e.manufacturerName = t("errMfNameReq");
      if (!f.companyName.trim()) e.companyName = t("errCompanyReq");
      if (!f.companyLocation.trim()) e.companyLocation = t("errLocationReq");
      if (!f.phone.trim()) e.phone = t("errPhoneReq");
      else if (!phoneOk(f.phone)) e.phone = t("errPhone");
      if (f.phone2.trim() && !phoneOk(f.phone2)) e.phone2 = t("errPhone");
      if (!f.gstNumber.trim()) e.gstNumber = t("errGstReq");
      else if (!/^[0-9A-Z]{15}$/i.test(f.gstNumber.trim())) e.gstNumber = t("errGst");
      if (f.service === "Other" && !f.customService.trim()) e.customService = t("errServiceReq");
      if (!f.logo) e.logo = t("errLogoReq");
    }
    if (userType === "Agri Entrepreneur") {
      if (!f.entName.trim()) e.entName = t("errNameReq");
      if (!f.enterpriseName.trim()) e.enterpriseName = t("errEnterpriseReq");
      if (!f.entType) e.entType = t("errTypeReq");
      if (!f.stage) e.stage = t("errTypeReq");
      if (!f.entState) e.entState = t("errStateReq");
      if (!f.entDistrict.trim()) e.entDistrict = t("errDistrictReq");
      if (!f.phone.trim()) e.phone = t("errPhoneReq");
      else if (!phoneOk(f.phone)) e.phone = t("errPhone");
      if (f.udyam.trim() && !/^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/i.test(f.udyam.trim())) e.udyam = t("errUdyam");
      if (f.gstNumber.trim() && !/^[0-9A-Z]{15}$/i.test(f.gstNumber.trim())) e.gstNumber = t("errGst");
    }
    if (userType !== "General User") {
      if (!f.pan.trim()) e.pan = t("errPanReq");
      else if (!panOk(f.pan)) e.pan = t("errPan");
      if (f.aadhaar.trim() && !/^\d{12}$/.test(f.aadhaar.trim())) e.aadhaar = t("errAadhaar");
    }
    if (!captchaInput.trim()) {
      e.captcha = t("errCaptchaReq");
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const uploadIf = async (file, kind) => {
    if (!file) return null;
    const res = await authAPI.upload(await shrinkImage(file, kind === "logo" ? 400 : 512), kind);
    if (!res.success) throw new Error(res.message || t("errUpload"));
    return res.url;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setServerError("");
    try {
      const f = formData;
      let payload;
      const capData = { captcha_id: captcha?.id, captcha: captchaInput.trim() };
      if (userType === "General User") {
        payload = { ...capData, name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim() };
      } else if (userType === "Farmer") {
        payload = {
          ...capData,
          name: f.name.trim(), farmer_id: f.farmerId.trim(), phone: f.phone.trim(), email: f.email.trim(), address: f.address.trim(),
          aadhaar: f.aadhaar.trim() || null, pan: f.pan.trim().toUpperCase(), profile_photo: await uploadIf(f.photo, "avatar"),
        };
      } else if (userType === "Agri Entrepreneur") {
        payload = {
          ...capData,
          entrepreneur_name: f.entName.trim(), enterprise_name: f.enterpriseName.trim(), enterprise_type: f.entType, stage: f.stage,
          email: f.email.trim(), phone: f.phone.trim(), state: f.entState, district: f.entDistrict.trim(),
          pan_number: f.pan.trim().toUpperCase(), aadhaar: f.aadhaar.trim() || null, udyam: f.udyam.trim().toUpperCase() || null,
          gst_number: f.gstNumber.trim().toUpperCase() || null, website: f.website.trim() || null,
          company_description: f.companyDescription.trim() || null,
          company_logo: await uploadIf(f.logo, "logo"), profile_photo: await uploadIf(f.photo, "avatar"),
        };
      } else {
        payload = {
          ...capData,
          manufacturer_name: f.manufacturerName.trim(), company_name: f.companyName.trim(), company_location: f.companyLocation.trim(),
          email: f.email.trim(), phone: f.phone.trim(), phone2: f.phone2.trim() || null, gst_number: f.gstNumber.trim().toUpperCase(),
          pan_number: f.pan.trim().toUpperCase(), aadhaar: f.aadhaar.trim() || null,
          service: f.service === "Other" ? f.customService.trim() : f.service,
          company_logo: await uploadIf(f.logo, "logo"), profile_photo: await uploadIf(f.photo, "avatar"),
          company_description: f.companyDescription.trim() || null,
        };
      }
      const response = await authAPI.register(userType, payload);
      if (response.success) {
        navigate("/verify-otp", { state: { context: "register", userType, email: payload.email, sentTo: response.sentTo, from } });
      } else {
        setServerError(response.message || t("errRegister"));
        loadCaptcha();
      }
    } catch (err) {
      setUserExists(err?.code === "user_exists");
      setServerError(err.message || t("errRegister"));
      loadCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const input = (name, props = {}) => (
    <input id={props.id || name} name={name} value={formData[name]} onChange={handleChange}
      className={`form-control ${props.upper ? "uppercase-input " : ""}${errors[name] ? "is-invalid" : ""}`}
      placeholder={props.placeholder} maxLength={props.maxLength} inputMode={props.inputMode} type={props.type || "text"} />
  );

  const identity = (
    <>
      <Field id="pan" label={t("panNumber")} required error={errors.pan} help={t("permanentHelp")}>
        {input("pan", { id: "pan", upper: true, maxLength: 10, placeholder: "ABCDE1234F" })}
      </Field>
      <Field id="aadhaar" label={t("aadhaarNumber")} optional error={errors.aadhaar} help={t("permanentHelp")}>
        {input("aadhaar", { id: "aadhaar", maxLength: 12, inputMode: "numeric", placeholder: t("aadhaarPh") })}
      </Field>
    </>
  );

  return (
    <div className="register-page-container">
      <div className="card-container register-card">
        <button type="button" className="btn-link back-btn" onClick={() => navigate("/auth", { state: { userType, from } })}>&larr; {t("back")}</button>
        <h2 className="title-center">{t("register")}</h2>
        <p className="subtitle-center">{t("roleRegistration", { role: utLabel(userType) })}</p>

        <UserTypeSelect id="userTypeSelect" mini label={t("userType")} value={userType} onChange={handleUserTypeChange} />

        {serverError && (
          <div className="alert-error" role="alert">
            {serverError}
            {userExists && (
              <div style={{ marginTop: 8, display: "flex", gap: 14, flexWrap: "wrap" }}>
                <Link to="/login" style={{ fontWeight: 700, textDecoration: "underline" }}>{t("signIn")}</Link>
                <Link to="/recover-id" style={{ textDecoration: "underline" }}>{t("forgotId") !== "forgotId" ? t("forgotId") : "Forgot your ID?"}</Link>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="register-form" noValidate>
          {(userType === "General User" || userType === "Farmer") && (
            <>
              <Field id="name" label={t("fullName")} required error={errors.name}>{input("name", { placeholder: t("fullNamePh") })}</Field>
              <Field id="phone" label={t("phoneNumber")} required error={errors.phone}>{input("phone", { type: "tel", maxLength: 10, inputMode: "numeric", placeholder: t("phonePh") })}</Field>
            </>
          )}

          {userType === "Manufacturer" && (
            <>
              <Field id="manufacturerName" label={t("manufacturerName")} required error={errors.manufacturerName}>{input("manufacturerName", { placeholder: t("manufacturerNamePh") })}</Field>
              <Field id="companyName" label={t("companyName")} required error={errors.companyName}>{input("companyName", { placeholder: t("companyNamePh") })}</Field>
              <Field id="phone" label={t("primaryPhone")} required error={errors.phone}>{input("phone", { type: "tel", maxLength: 10, inputMode: "numeric", placeholder: t("phonePh") })}</Field>
              <Field id="phone2" label={t("secondaryPhone")} optional error={errors.phone2}>{input("phone2", { type: "tel", maxLength: 10, inputMode: "numeric", placeholder: t("phonePh") })}</Field>
            </>
          )}

          <Field id="email" label={t("emailId")} required error={errors.email}>{input("email", { type: "email", placeholder: "example@domain.com" })}</Field>

          {userType === "Farmer" && (
            <>
              <Field id="farmerId" label={t("externalFarmerId")} required error={errors.farmerId}>{input("farmerId", { placeholder: "e.g. TN-FARM-98721" })}</Field>
              <Field id="address" label={t("farmLocation")} required error={errors.address}>
                <textarea id="address" name="address" rows="3" value={formData.address} onChange={handleChange}
                  className={`form-control ${errors.address ? "is-invalid" : ""}`} placeholder={t("farmLocationPh")} />
              </Field>
              {identity}
              <ImagePick id="photo" name="photo" label={t("profilePhoto")} optional preview={previews.photo} onChange={handleChange} help={t("imageHelp")} />
            </>
          )}

          {userType === "Manufacturer" && (
            <>
              <Field id="companyLocation" label={t("companyLocation")} required error={errors.companyLocation}>{input("companyLocation", { placeholder: t("companyLocationPh") })}</Field>
              <Field id="gstNumber" label={t("gstNumber")} required error={errors.gstNumber}>{input("gstNumber", { upper: true, maxLength: 15, placeholder: "33AAAAA0000A1Z5" })}</Field>
              {identity}
              <Field id="service" label={t("service")} required>
                <div className="select-wrapper">
                  <select id="service" name="service" value={formData.service} onChange={handleChange} className="form-control custom-select">
                    {SERVICES.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}
                  </select>
                </div>
              </Field>
              {formData.service === "Other" && (
                <Field id="customService" label={t("specifyService")} required error={errors.customService}>{input("customService", { placeholder: t("specifyServicePh") })}</Field>
              )}
              <ImagePick id="logo" name="logo" label={t("companyLogo")} required error={errors.logo} preview={previews.logo} onChange={handleChange} help={t("imageHelp")} />
              <ImagePick id="photo" name="photo" label={t("profilePhoto")} optional preview={previews.photo} onChange={handleChange} help={t("imageHelp")} />
              <Field id="companyDescription" label={t("companyDescription")} optional>
                <textarea id="companyDescription" name="companyDescription" rows="3" value={formData.companyDescription} onChange={handleChange}
                  className="form-control" placeholder={t("companyDescriptionPh")} />
              </Field>
            </>
          )}

          {userType === "Agri Entrepreneur" && (
            <>
              <p className="ent-note">{t("entBenefits")}</p>
              <Field id="entName" label={t("entName")} required error={errors.entName}>{input("entName", { placeholder: t("entNamePh") })}</Field>
              <Field id="enterpriseName" label={t("enterpriseName")} required error={errors.enterpriseName}>{input("enterpriseName", { placeholder: t("enterpriseNamePh") })}</Field>
              <Field id="entType" label={t("enterpriseType")} required error={errors.entType}>
                <div className="select-wrapper">
                  <select id="entType" name="entType" value={formData.entType} onChange={handleChange} className={`form-control custom-select ${errors.entType ? "is-invalid" : ""}`}>
                    <option value="">—</option>
                    {ENT_TYPES.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}
                  </select>
                </div>
              </Field>
              <Field id="stage" label={t("entStage")} required error={errors.stage}>
                <div className="select-wrapper">
                  <select id="stage" name="stage" value={formData.stage} onChange={handleChange} className={`form-control custom-select ${errors.stage ? "is-invalid" : ""}`}>
                    <option value="">—</option>
                    {STAGES.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}
                  </select>
                </div>
              </Field>
              <Field id="phone" label={t("phoneNumber")} required error={errors.phone}>{input("phone", { type: "tel", maxLength: 10, inputMode: "numeric", placeholder: t("phonePh") })}</Field>
              <Field id="entState" label={t("entState")} required error={errors.entState}>
                <div className="select-wrapper">
                  <select id="entState" name="entState" value={formData.entState} onChange={handleChange} className="form-control custom-select">
                    {STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
              </Field>
              <Field id="entDistrict" label={t("entDistrict")} required error={errors.entDistrict}>{input("entDistrict", { placeholder: "e.g. Coimbatore" })}</Field>
              {identity}
              <Field id="udyam" label={t("entUdyam")} optional error={errors.udyam}>{input("udyam", { upper: true, maxLength: 19, placeholder: "UDYAM-TN-00-0000000" })}</Field>
              <Field id="gstNumber" label={t("entGstOpt")} optional error={errors.gstNumber}>{input("gstNumber", { upper: true, maxLength: 15, placeholder: "33AAAAA0000A1Z5" })}</Field>
              <Field id="website" label={t("entWebsite")} optional>{input("website", { placeholder: "https://" })}</Field>
              <Field id="companyDescription" label={t("entOffer")} optional>
                <textarea id="companyDescription" name="companyDescription" rows="3" value={formData.companyDescription} onChange={handleChange}
                  className="form-control" placeholder={t("entOfferPh")} />
              </Field>
              <ImagePick id="logo" name="logo" label={t("entLogo")} optional preview={previews.logo} onChange={handleChange} help={t("imageHelp")} />
              <ImagePick id="photo" name="photo" label={t("profilePhoto")} optional preview={previews.photo} onChange={handleChange} help={t("imageHelp")} />
            </>
          )}

          <CaptchaField
            captcha={captcha}
            onRefresh={loadCaptcha}
            value={captchaInput}
            onChange={(val) => {
              setCaptchaInput(val);
              if (errors.captcha) setErrors((prev) => ({ ...prev, captcha: "" }));
            }}
            error={errors.captcha}
          />

          <button type="submit" className="btn btn-primary mt-4" disabled={loading}>{loading ? t("processingOtp") : t("generateOtp")}</button>
          <div className="text-center mt-3">
            <button type="button" className="btn-link" onClick={() => navigate("/login", { state: { userType, from } })}>{t("loginHere")}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegisterPage;
