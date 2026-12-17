import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useVivasayam } from "../api/vivasayam.js";
import { bookingsAPI } from "../api/index.js";
import { logoFor } from "../data/content.js";
import {
  AServices,
  APrices,
  AFarmDash,
  ACow,
  AMillet,
  AMarket,
  ASack,
  ASchemes,
  AExpert,
  ACalc,
  ANews,
  ADirectory,
  ASprout,
  ATractor,
} from "../components/AgriIcons.jsx";
import {
  IArrow,
  ICalendar,
  IChevronD,
  IFlame,
  IShieldCheck,
  IPin,
  IPhone,
  IMail,
  IFacebook,
  IInstagram,
  IYoutube,
} from "../components/Icons.jsx";
import "../styles/mobile-app.css";

const FALLBACK_KURAL = {
  kuralNo: 1031,
  ta: {
    line1: "சுழன்றும்ஏர்ப் பின்னது உலகம் அதனால்",
    line2: "உழந்தும் உழவே தலை.",
    porul: "பல தொழில்களைச் செய்து உலகம் சுழன்றாலும் ஏர்த் தொழிலின் பின்னேதான் நிற்கிறது; அதனால் எவ்வளவு துன்புற்றாலும் உழவுத் தொழிலே முதன்மையானது.",
  },
  en: {
    verse: "Howe'er they roam, the world must follow still the plough,\nOf all toil that for bread, is chiefest toil, I trow.",
    meaning: "Agriculture, though laborious, is the most praiseworthy of all professions, for humanity depends on food produced by the plough.",
  },
};

// The 7 core feature widgets and the extra tool shortcuts (shared by the app and the website).
export function dashboardLinks(isTa) {
  // The 7 Core Feature Widgets (Navigation Cards)
  const coreFeatures = [
    {
      key: "farming",
      to: "/farming",
      cardClass: "nv-feature-card--farming",
      icon: ASprout,
      tag: isTa ? "வழிகாட்டி" : "Advisory",
      title: isTa ? "பயிர் சாகுபடி" : "Farming",
      desc: isTa
        ? "பூக்கள், கீரைகள், விதைகள், மூலிகைகள் மற்றும் பயிர் சாகுபடி வழிகாட்டல்கள்."
        : "Crop guides, flowers, greens, seeds, herbs & organic pest care.",
    },
    {
      key: "trending",
      to: "/trending",
      cardClass: "nv-feature-card--trending",
      icon: IFlame,
      tag: isTa ? "சமூகம்" : "Community",
      title: isTa ? "ட்ரெண்டிங் விவசாயி" : "Trending Vivasayee",
      desc: isTa
        ? "விவசாயிகளின் வீடியோக்கள், புதுமை கண்டுபிடிப்புகள் & சமூகப் பதிவுகள்."
        : "Farmer community videos, short reels, innovations & success stories.",
    },
    {
      key: "bms",
      to: "/book-slot",
      cardClass: "nv-feature-card--bms",
      icon: ATractor,
      tag: isTa ? "முன்பதிவு" : "Instant Book",
      title: isTa ? "ஸ்லாட் முன்பதிவு" : "Book My Slot",
      desc: isTa
        ? "டிராக்டர், நாற்று நடுவு & அறுவடை இயந்திரங்கள் வாடகை முன்பதிவு."
        : "Hire tractors, harvesters, drone sprayers & agricultural tools.",
    },
    {
      key: "news",
      to: "/news",
      cardClass: "nv-feature-card--news",
      icon: ANews,
      tag: isTa ? "செய்திகள்" : "Live News",
      title: isTa ? "விவசாய செய்திகள்" : "Farm News",
      desc: isTa
        ? "தினசரி வேளாண் செய்திகள், வானிலை எச்சரிக்கை & அரசு அறிவிப்புகள்."
        : "Daily agri news, weather alerts, MSP rates & market updates.",
    },
    {
      key: "schemes",
      to: "/sevai/schemes",
      cardClass: "nv-feature-card--schemes",
      icon: ASchemes,
      tag: isTa ? "மானியம்" : "Subsidies",
      title: isTa ? "அரசு நலத்திட்டங்கள்" : "Schemes",
      desc: isTa
        ? "மத்திய, மாநில அரசு விவசாய மானியங்கள், கிசான் திட்டம் & காப்பீடு."
        : "Central & TN state subsidies, solar pumps & crop insurance.",
    },
    {
      key: "division",
      to: "/division",
      cardClass: "nv-feature-card--division",
      icon: AFarmDash,
      tag: isTa ? "துறைகள்" : "Divisions",
      title: isTa ? "வேளாண் துறைகள்" : "Division",
      desc: isTa
        ? "தோட்டக்கலை, வேளாண் பொறியியல், கால்நடை & அலுவலர் தொடர்பு."
        : "Horticulture, engineering, animal husbandry & officer directory.",
    },
    {
      key: "marketplace",
      to: "/sevai/market",
      cardClass: "nv-feature-card--marketplace",
      icon: AMarket,
      tag: isTa ? "நேரடி சந்தை" : "Direct Trade",
      title: isTa ? "உழவர் சந்தை" : "Marketplace",
      desc: isTa
        ? "விவசாய விளைபொருட்கள் நேரடி விற்பனை, வாங்குவோர் & ஒழுங்குமுறை விலை."
        : "Direct farmer-to-buyer crop marketplace & mandi commodities.",
    },
  ];

  // Secondary Agricultural Tools & Services
  const secondaryTools = [
    { to: "/sevai/prices", label: isTa ? "மண்டி விலை" : "Mandi Prices", icon: APrices, color: "amber" },
    { to: "/sevai/calculator", label: isTa ? "கணிப்பான்" : "Calculator", icon: ACalc, color: "indigo" },
    { to: "/sevai/ask", label: isTa ? "கேள்வி-பதில்" : "Ask Expert", icon: AExpert, color: "rose" },
    { to: "/sevai/stock", label: isTa ? "கிடங்குகள்" : "Storage", icon: ASack, color: "green" },
    { to: "/sevai/livestock", label: isTa ? "கால்நடை" : "Livestock", icon: ACow, color: "teal" },
    { to: "/sevai/foods", label: isTa ? "சிறுதானியம்" : "Millets", icon: AMillet, color: "orange" },
    { to: "/sevai/directory", label: isTa ? "அலுவலர்கள்" : "Directory", icon: ADirectory, color: "cyan" },
    { to: "/my-bookings", label: isTa ? "முன்பதிவுகள்" : "My Bookings", icon: AFarmDash, color: "blue" },
  ];

  return { coreFeatures, secondaryTools };
}

// Thirukkural couplet of the day (from the Vivasayam content, with a fixed couplet as fallback).
export function KuralCard() {
  const { t, base } = useI18n();
  const viv = useVivasayam();
  const [kuralOpen, setKuralOpen] = useState(false);
  const kural = viv?.thirukkurals?.[0] || FALLBACK_KURAL;
  return (
    <>
      {/* ── Thirukkural Couplet of the Day ── */}
      {kural && (
        <section className="th-kural" aria-labelledby="th-kural-h">
          <div className="th-kural__head">
            <span className="th-kural__badge" id="th-kural-h">
              📜 {base === "ta" ? "திருக்குறள் (உழவு அதிகாரம்)" : t("todayKural")}
            </span>
            <span className="th-kural__no">{t("kuralNo", { n: kural.kuralNo })}</span>
          </div>
          <p className="th-kural__verse notranslate" translate="no" lang="ta">
            {kural.ta.line1}<br />{kural.ta.line2}
          </p>
          <button
            type="button"
            className="th-kural__more"
            aria-expanded={kuralOpen}
            onClick={() => setKuralOpen((v) => !v)}
          >
            {kuralOpen ? t("thLess") : t("thMeaning")}{" "}
            <IChevronD size={15} style={{ transform: kuralOpen ? "rotate(180deg)" : "none" }} />
          </button>
          {kuralOpen && (
            <p className="th-kural__porul">
              {base === "ta" ? kural.ta.porul : (kural.en.meaning || kural.en.verse)}
            </p>
          )}
        </section>
      )}

    </>
  );
}

export function FeatureWidgets() {
  const { base } = useI18n();
  const isTa = base === "ta";
  const { coreFeatures } = dashboardLinks(isTa);
  return (
    <>
      {/* ── Available Feature Widgets (Navigation Cards Grid) ── */}
      <section className="nv-features-section" aria-labelledby="nv-features-h">
        <div className="nv-sec-header">
          <h2 id="nv-features-h">
            {isTa ? "முதன்மைச் சேவைகள் & அம்சங்கள்" : "Available Feature Widgets"}
          </h2>
          <span className="nv-sec-badge">
            {isTa ? "7 முதன்மைப் பிரிவுகள்" : "7 Core Widgets"}
          </span>
        </div>
        <div className="nv-features-grid">
          {coreFeatures.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.key}
                to={feat.to}
                className={`nv-feature-card ${feat.cardClass}`}
              >
                <div className="nv-feature-card__top">
                  <span className="nv-feature-card__icon-box">
                    <Icon size={24} />
                  </span>
                  <span className="nv-feature-card__tag">{feat.tag}</span>
                </div>
                <h3 className="nv-feature-card__title">{feat.title}</h3>
                <p className="nv-feature-card__desc">{feat.desc}</p>
                <span className="nv-feature-card__cta">
                  <span>{isTa ? "திறக்க" : "Open"}</span>
                  <IArrow size={13} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

    </>
  );
}

export function ToolShortcuts() {
  const { base } = useI18n();
  const isTa = base === "ta";
  const { secondaryTools } = dashboardLinks(isTa);
  return (
    <>
      {/* ── Additional Agricultural Tools & Services (Navigation Shortcuts) ── */}
      <section className="nv-tools-section" aria-labelledby="nv-tools-h">
        <div className="nv-sec-header">
          <h2 id="nv-tools-h">
            {isTa ? "கூடுதல் சேவைக் கருவிகள்" : "Additional Tools & Services"}
          </h2>
        </div>
        <div className="nv-tools-grid">
          {secondaryTools.map(({ to, label, icon: Icon, color }) => (
            <Link
              key={to}
              to={to}
              className="nv-tool-card"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                padding: "12px 6px",
                background: "#fff",
                borderRadius: "14px",
                border: "1px solid var(--app-border-subtle)",
                textDecoration: "none",
                color: "inherit",
                boxShadow: "var(--app-shadow-sm)",
                transition: "transform 0.15s ease",
              }}
            >
              <span
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "10px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: "6px",
                  background: "var(--app-spring-bg)",
                }}
              >
                <Icon size={22} />
              </span>
              <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--app-text-main)", lineHeight: "1.2" }}>
                {label}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

export default function Dashboard() {
  const { t, base } = useI18n();
  const { user, signedIn } = useAuth();
  const [bookings, setBookings] = useState(null);

  useEffect(() => {
    if (!signedIn) {
      setBookings(null);
      return;
    }
    bookingsAPI.mine().then((r) => setBookings(r.bookings || [])).catch(() => setBookings(null));
  }, [signedIn]);

  const isTa = base === "ta";
  const role = user
    ? { farmer: "utFarmer", manufacturer: "utManufacturer", entrepreneur: "utEntrepreneur", general: "utGeneral" }[user.role] || "utGeneral"
    : "";
  const pending = bookings ? bookings.filter((b) => b.status === "pending").length : 0;
  const accepted = bookings ? bookings.filter((b) => b.status === "accepted").length : 0;
  const firstName = user?.name ? String(user.name).split(" ")[0] : "";

  return (
    <div className="nv-mobile-shell mobile-home">
      {/* ── Welcome Section ── */}
      <section className="mobile-home-banner" aria-label="Welcome">
        <div>
          <p className="mobile-home-banner__greeting">
            {signedIn ? t("thGreeting") : (isTa ? "வணக்கம்! 🙏" : "Welcome! 🙏")}
          </p>
          <h1 className="mobile-home-banner__name">
            {signedIn ? t("thHi", { name: firstName }) : (isTa ? "நம்ம விவசாயி செயலி" : "Namma Vivasayee")}
          </h1>
          <p className="mobile-home-banner__sub">
            {isTa ? "உங்கள் டிஜிட்டல் உழவர் வழிகாட்டி & சேவை மையம்" : "Central Agriculture & Services Dashboard"}
          </p>
        </div>
        <div className="mobile-home-banner__action">
          {signedIn ? (
            <Link to="/my-bookings" className="btn btn-yellow btn-sm">
              <ICalendar size={15} /> {t("myBookings")}
            </Link>
          ) : (
            <Link to="/login" className="btn btn-yellow btn-sm">
              {t("signIn")}
            </Link>
          )}
        </div>
      </section>

      {/* ── Thirukkural Couplet of the Day ── */}
      <KuralCard />

      {/* ── Available Feature Widgets (Navigation Cards Grid) ── */}
      <FeatureWidgets />

      {/* ── Quick Callout for Slot Booking ── */}
      <Link to="/book-slot" className="mobile-cta-card">
        <span className="mobile-cta-card__icon">🚜</span>
        <div className="mobile-cta-card__content">
          <h3 className="mobile-cta-card__title">
            {isTa ? "வேளாண் இயந்திரங்கள் அல்லது ட்ரோன் தேவையா?" : "Need Farm Machinery or Drone Spraying?"}
          </h3>
          <p className="mobile-cta-card__desc">
            {isTa ? "டிராக்டர், அறுவடை இயந்திரங்கள் வாடகை முன்பதிவு செய்ய கிளிக் செய்க" : "Tap here to open dedicated Book My Slot page"}
          </p>
        </div>
        <span className="mobile-cta-card__arrow">→</span>
      </Link>

      {/* ── Additional Agricultural Tools & Services (Navigation Shortcuts) ── */}
      <ToolShortcuts />
    </div>
  );
}
