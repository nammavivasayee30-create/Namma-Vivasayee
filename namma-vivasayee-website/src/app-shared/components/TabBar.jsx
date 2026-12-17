import { useState } from "react";
import { NavLink, useNavigate, Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import {
  IHome, IInfo, IUser, IGrid, IClose, ICalendar, IFlame,
  ISprout, ITag, IPhone, ILogout
} from "./Icons.jsx";
import { APrices, ASack, AMillet, ACalc, AExpert, ADirectory, ASchemes, AServices } from "./AgriIcons.jsx";
import LangPicker from "./LangPicker.jsx";
import "../styles/mobile-app.css";

// 4-Tab Bottom Navigation Bar directly inspired by user's hand-drawn reference image:
// Home | About Us | My Profile | More
export default function TabBar({ always = false }) {
  const { t, base } = useI18n();
  const { user, signedIn, signOut } = useAuth();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);

  const closeMore = () => setMoreOpen(false);

  const navClass = ({ isActive }) => `nv-nav-item${isActive ? " is-active" : ""}`;

  return (
    <>
      <nav className={`nv-bottom-nav${always ? " nv-bottom-nav--always" : ""}`} aria-label={t("menu")}>
        <div className="nv-bottom-nav__inner">
          {/* Tab 1: Home */}
          <NavLink to="/" end className={navClass}>
            <IHome size={22} />
            <span>{t("navHome")}</span>
          </NavLink>

          {/* Tab 2: Farming (Primary Feature) */}
          <NavLink to="/farming" className={navClass}>
            <ISprout size={22} />
            <span>{base === "ta" ? "விவசாயம்" : "Farming"}</span>
          </NavLink>

          {/* Tab 3: My Profile (from sketch) */}
          <NavLink to={signedIn ? "/profile" : "/login"} className={navClass}>
            <IUser size={22} />
            <span>{signedIn ? (base === "ta" ? "சுயவிவரம்" : "My Profile") : t("signIn")}</span>
          </NavLink>

          {/* Tab 4: More (from sketch - opens full tools sheet) */}
          <button
            type="button"
            className={`nv-nav-item${moreOpen ? " is-active" : ""}`}
            onClick={() => setMoreOpen(true)}
            aria-label={t("navMore")}
          >
            <IGrid size={22} />
            <span>{base === "ta" ? "மேலும்" : "More"}</span>
          </button>
        </div>
      </nav>

      {/* More Bottom Action Sheet */}
      {moreOpen && (
        <>
          <div className="nv-sheet-backdrop" onClick={closeMore} />
          <div className="nv-sheet-panel" role="dialog" aria-modal="true" aria-label="More Features">
            <div className="nv-sheet-handle" />
            <div className="nv-sheet-header">
              <h3>{base === "ta" ? "அனைத்து அம்சங்கள் & சேவைகள்" : "All Features & Tools"}</h3>
              <button type="button" className="icon-btn" onClick={closeMore} aria-label={t("close")}>
                <IClose size={20} />
              </button>
            </div>

            {/* Quick Core Services Grid */}
            <div className="nv-sheet-grid">
              <Link to="/farming" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #10b981, #047857)" }}>
                  <ISprout size={20} />
                </span>
                <span>{base === "ta" ? "விவசாயம்" : "Farming"}</span>
              </Link>

              <Link to="/trending" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #f97316, #c2410c)" }}>
                  <IFlame size={20} />
                </span>
                <span>{base === "ta" ? "டிரெண்டிங்" : "Trending"}</span>
              </Link>

              <Link to="/book-slot" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #3b82f6, #1d4ed8)" }}>
                  <ICalendar size={20} />
                </span>
                <span>{base === "ta" ? "முன்பதிவு" : "Book Slot"}</span>
              </Link>

              <Link to="/news" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #f43f5e, #be123c)" }}>
                  <AServices size={20} />
                </span>
                <span>{base === "ta" ? "செய்திகள்" : "News"}</span>
              </Link>

              <Link to="/sevai/schemes" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #f59e0b, #b45309)" }}>
                  <ASchemes size={20} />
                </span>
                <span>{base === "ta" ? "திட்டங்கள்" : "Schemes"}</span>
              </Link>

              <Link to="/division" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #8b5cf6, #6d28d9)" }}>
                  <IGrid size={20} />
                </span>
                <span>{base === "ta" ? "துறைகள்" : "Division"}</span>
              </Link>

              <Link to="/sevai/market" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #06b6d4, #0e7490)" }}>
                  <ITag size={20} />
                </span>
                <span>{base === "ta" ? "சந்தை" : "Market"}</span>
              </Link>

              <Link to="/sevai/prices" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #eab308, #a16207)" }}>
                  <APrices size={20} />
                </span>
                <span>{base === "ta" ? "மண்டி விலை" : "Mandi Prices"}</span>
              </Link>

              <Link to="/sevai/calculator" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #14b8a6, #0f766e)" }}>
                  <ACalc size={20} />
                </span>
                <span>{base === "ta" ? "கணக்கீடு" : "Calculator"}</span>
              </Link>

              <Link to="/sevai/ask" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #0284c7, #0369a1)" }}>
                  <AExpert size={20} />
                </span>
                <span>{base === "ta" ? "கேள்வி-பதில்" : "Ask Expert"}</span>
              </Link>

              <Link to="/sevai/stock" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #78716c, #44403c)" }}>
                  <ASack size={20} />
                </span>
                <span>{base === "ta" ? "கிடங்குகள்" : "Storage"}</span>
              </Link>

              <Link to="/sevai/directory" className="nv-sheet-item" onClick={closeMore}>
                <span className="nv-sheet-item__icon" style={{ background: "linear-gradient(135deg, #6366f1, #4338ca)" }}>
                  <ADirectory size={20} />
                </span>
                <span>{base === "ta" ? "தொடர்புகள்" : "Directory"}</span>
              </Link>
            </div>

            {/* Language Selection & Extras */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", borderTop: "1px solid var(--app-border-subtle)", paddingTop: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--app-text-muted)" }}>{t("language")}:</span>
                <LangPicker variant="select" id="lang-more-sheet" />
              </div>

              <Link to="/contact" className="btn btn-outline" style={{ width: "100%", minHeight: "40px", fontSize: "13px" }} onClick={closeMore}>
                <IPhone size={15} /> {t("navContact")}
              </Link>

              {signedIn ? (
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ width: "100%", minHeight: "40px", fontSize: "13px" }}
                  onClick={() => { signOut(); closeMore(); navigate("/"); }}
                >
                  <ILogout size={15} /> {t("logout")}
                </button>
              ) : (
                <Link to="/login" className="btn btn-green" style={{ width: "100%", minHeight: "40px", fontSize: "13px" }} onClick={closeMore}>
                  {t("signIn")} / {t("joinNow")}
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
