import { normalizeId } from "../../api/demoServer.js";
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authAPI } from "../../api/auth.js";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { CaptchaField, Field, UserTypeSelect, useUserTypeLabel } from "./shared.jsx";
import "./LoginPage.css";

// Your login page: role → (NV / MF / E ID) + email + CAPTCHA → OTP.
const LoginPage = () => {
  const { t } = useI18n();
  const utLabel = useUserTypeLabel();
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from;
  const [userType, setUserType] = useState(location.state?.userType || "General User");
  const [formData, setFormData] = useState(() => {
    const st = location.state || {};
    return {
      email: st.email || "",
      nvId: st.nvId?.startsWith("NV-") ? st.nvId : "",
      mfId: st.nvId?.startsWith("MF-") ? st.nvId : "",
      aeId: (st.nvId?.startsWith("AE-") || st.nvId?.startsWith("E-")) ? st.nvId : "",
    };
  });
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    setServerError("");
  };

  const handleUserTypeChange = (v) => { setUserType(v); setErrors({}); setServerError(""); };

  const validate = () => {
    const e = {};
    if (!formData.email.trim()) e.email = t("errEmailReq");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) e.email = t("errEmail");
    if (userType === "Farmer") {
      if (!formData.nvId.trim()) e.nvId = t("errNvIdReq");
      else if (!/^NV\s*-?\s*\d{6}$/i.test(formData.nvId.trim())) e.nvId = t("errNvIdFmt");
    }
    if (userType === "Manufacturer") {
      if (!formData.mfId.trim()) e.mfId = t("errMfIdReq");
      else if (!/^MF\s*-?\s*\d{6}$/i.test(formData.mfId.trim())) e.mfId = t("errMfIdFmt");
    }
    if (userType === "Agri Entrepreneur") {
      if (!formData.aeId.trim()) e.aeId = t("errEntIdReq");
      else if (!/^(AE|E)\s*-?\s*\d{6}$/i.test(formData.aeId.trim())) e.aeId = t("errEntIdFmt");
    }
    if (!captchaInput.trim()) {
      e.captcha = t("errCaptchaReq");
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setServerError("");
    try {
      const payload = {
        email: formData.email.trim(),
        userType,
        captcha_id: captcha?.id,
        captcha: captchaInput.trim(),
      };
      if (userType === "Farmer") payload.nv_id = normalizeId(formData.nvId);
      if (userType === "Manufacturer") payload.mf_id = normalizeId(formData.mfId);
      if (userType === "Agri Entrepreneur") payload.ae_id = normalizeId(formData.aeId);
      const response = await authAPI.login(userType, payload);
      if (response.success) {
        navigate("/verify-otp", { state: { context: "login", userType, email: payload.email, sentTo: response.sentTo, from } });
      } else {
        setServerError(response.message || t("errLogin"));
        loadCaptcha();
      }
    } catch (err) {
      setServerError(err.message || t("errServer"));
      loadCaptcha();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-container">
      <div className="card-container">
        <button type="button" className="btn-link back-btn" onClick={() => navigate("/auth", { state: { userType, from } })}>&larr; {t("back")}</button>
        <h2 className="title-center">{t("login")}</h2>
        <p className="subtitle-center">{t("roleLogin", { role: utLabel(userType) })}</p>

        <UserTypeSelect id="userTypeSelect" mini label={t("userType")} value={userType} onChange={handleUserTypeChange} />

        {serverError && <div className="alert-error" role="alert">{serverError}</div>}

        <form onSubmit={handleSubmit} className="login-form" noValidate>
          {userType === "Farmer" && (
            <Field id="nvId" label={t("nvFarmerId")} error={errors.nvId}>
              <input type="text" id="nvId" name="nvId" className={`form-control uppercase-input ${errors.nvId ? "is-invalid" : ""}`}
                placeholder="NV-020010" value={formData.nvId} onChange={handleChange} autoComplete="off" />
            </Field>
          )}
          {userType === "Manufacturer" && (
            <Field id="mfId" label={t("nvMfId")} error={errors.mfId}>
              <input type="text" id="mfId" name="mfId" className={`form-control uppercase-input ${errors.mfId ? "is-invalid" : ""}`}
                placeholder="MF-005010" value={formData.mfId} onChange={handleChange} autoComplete="off" />
            </Field>
          )}
          {userType === "Agri Entrepreneur" && (
            <Field id="aeId" label={t("nvEntId")} error={errors.aeId}>
              <input type="text" id="aeId" name="aeId" className={`form-control uppercase-input ${errors.aeId ? "is-invalid" : ""}`}
                placeholder="E-100001" value={formData.aeId} onChange={handleChange} autoComplete="off" />
            </Field>
          )}
          <Field id="email" label={t("emailId")} error={errors.email}>
            <input type="email" id="email" name="email" className={`form-control ${errors.email ? "is-invalid" : ""}`}
              placeholder="example@domain.com" value={formData.email} onChange={handleChange} autoComplete="email" />
          </Field>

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

          <button type="submit" className="btn btn-primary mt-4" disabled={loading}>{loading ? t("generatingOtp") : t("generateOtp")}</button>

          <div className="text-center mt-3">
            <button type="button" className="btn-link forgot-link" onClick={() => navigate("/recover-id", { state: { email: formData.email, from } })}>{t("forgotId")}</button>
          </div>
          <div className="text-center mt-2">
            <button type="button" className="btn-link" onClick={() => navigate("/register", { state: { userType, from } })}>{t("registerHere")}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
