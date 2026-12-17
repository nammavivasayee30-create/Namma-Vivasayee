import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { NAV } from "../../data/nav.js";
import { ILock } from "../../components/Icons.jsx";
import { UserTypeSelect } from "./shared.jsx";
import "./AuthPage.css";

// Your "Select user type → Login or Register" screen.
const AuthPage = () => {
  const { t } = useI18n();
  const { signedIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from;
  const [userType, setUserType] = useState(location.state?.userType || "General User");

  if (signedIn) return <Navigate to={from || "/profile"} replace />;

  const target = NAV.find((n) => n.path === from);

  return (
    <div className="auth-page-container">
      <div className="card-container text-center">
        <h1 className="auth-title notranslate" translate="no">NAMMA VIVASAYEE</h1>
        <h2 className="auth-subtitle notranslate" translate="no">நம்ம விவசாயி</h2>

        {location.state?.gated && (
          <div className="gate-note" role="status">
            <ILock size={18} />
            <span>{target ? t("gateNoteFor", { page: t(target.key) }) : t("gateNote")}</span>
          </div>
        )}

        <div className="auth-content">
          <UserTypeSelect id="userType" label={t("selectUserType")} value={userType} onChange={setUserType} />

          <div className="auth-actions">
            <button type="button" className="btn btn-primary mb-3" onClick={() => navigate("/login", { state: { userType, from } })}>
              {t("existingLogin")}
            </button>
            <div className="divider"><span>{t("or")}</span></div>
            <button type="button" className="btn btn-outline mt-3" onClick={() => navigate("/register", { state: { userType, from } })}>
              {t("newRegister")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
