import { useI18n } from "../../i18n/I18nContext.jsx";
import { IRefresh } from "../../components/Icons.jsx";

export const USER_TYPES = ["General User", "Farmer", "Manufacturer", "Agri Entrepreneur"];
const KEY = { "General User": "utGeneral", Farmer: "utFarmer", Manufacturer: "utManufacturer", "Agri Entrepreneur": "utEntrepreneur" };

export const useUserTypeLabel = () => {
  const { t } = useI18n();
  return (ut) => t(KEY[ut] || "utGeneral");
};

export function UserTypeSelect({ id, label, value, onChange, mini = false }) {
  const label4 = useUserTypeLabel();
  return (
    <div className={`form-group ${mini ? "user-type-select-mini" : "user-type-select"}`}>
      <label htmlFor={id}>{label}</label>
      <div className="select-wrapper">
        <select id={id} className="form-control custom-select" value={value} onChange={(e) => onChange(e.target.value)}>
          {USER_TYPES.map((u) => <option key={u} value={u}>{label4(u)}</option>)}
        </select>
      </div>
    </div>
  );
}

export function Field({ id, label, required, optional, error, help, children }) {
  const { t } = useI18n();
  return (
    <div className="form-group">
      <label htmlFor={id}>
        {label}{" "}
        {required && <span className="required-tag">*</span>}
        {optional && <span className="optional-tag">({t("optional")})</span>}
      </label>
      {children}
      {help && <span className="help-text">{help}</span>}
      {error && <span className="error-text">{error}</span>}
    </div>
  );
}

export function CaptchaField({ id = "captcha", captcha, onRefresh, value, onChange, error }) {
  const { t } = useI18n();
  return (
    <div className="form-group captcha-group">
      <label htmlFor={id}>
        {t("captchaLabel")}{" "}
        <span className="required-tag">*</span>
      </label>
      <div className="recover__captcha" style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
        {captcha?.image ? (
          <img src={captcha.image} alt={t("captchaLabel")} width="180" height="60" style={{ borderRadius: "10px", border: "1px solid var(--border-color, #b9dcc6)" }} />
        ) : (
          <span className="recover__capph" style={{ display: "inline-block", width: "180px", height: "60px", borderRadius: "10px", background: "var(--paper, #f0f8f3)", border: "1px solid var(--border-color, #b9dcc6)" }} />
        )}
        <button
          type="button"
          className="icon-btn"
          onClick={onRefresh}
          aria-label={t("newCaptcha")}
          title={t("newCaptcha")}
          style={{ width: "42px", height: "42px", display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: "10px", border: "1px solid var(--border-color, #b9dcc6)", background: "#fff", cursor: "pointer", color: "var(--primary-color, #00703c)" }}
        >
          <IRefresh size={18} />
        </button>
      </div>
      <input
        type="text"
        id={id}
        name="captcha"
        className={`form-control ${error ? "is-invalid" : ""}`}
        placeholder="Enter security code"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={6}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck="false"
      />
      {error && <span className="error-text">{error}</span>}
    </div>
  );
}
