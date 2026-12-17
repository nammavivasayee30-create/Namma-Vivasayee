import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AppHeader from "./components/AppHeader.jsx";
import AuthAside from "./components/AuthAside.jsx";
import Splash from "./components/Splash.jsx";
import RequireAuth from "./auth/RequireAuth.jsx";
import { useI18n } from "./i18n/I18nContext.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import FarmingScreen from "./pages/FarmingScreen.jsx";
import DivisionScreen from "./pages/DivisionScreen.jsx";
import VivasayamHost from "./pages/VivasayamHost.jsx";
import BookMySlot from "./bms/BookMySlot.jsx";
import { ADMIN_URL } from "./lib/appLinks.js";
import TabBar from "./components/TabBar.jsx";
import Assistant from "./assistant/Assistant.jsx";
import { DemoInboxInline } from "./components/DemoInbox.jsx";
import { API_MODE } from "./api/http.js";
import LangPicker from "./components/LangPicker.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import Services, { MyRequests } from "./pages/sevai/Services.jsx";
import Livestock from "./pages/sevai/Livestock.jsx";
import Foods from "./pages/sevai/Foods.jsx";
import Directory from "./pages/sevai/Directory.jsx";
import FarmDashboard from "./pages/FarmDashboard.jsx";
import News from "./pages/News.jsx";
import Promotions from "./pages/Promotions.jsx";
import ContactUs from "./pages/ContactUs.jsx";
import AboutUs from "./pages/AboutUs.jsx";
import Profile from "./pages/Profile.jsx";
import TrendingPage from "./pages/trending/TrendingPage.jsx";
import AuthPage from "./pages/auth/AuthPage.jsx";
import LoginPage from "./pages/auth/LoginPage.jsx";
import RegisterPage from "./pages/auth/RegisterPage.jsx";
import OTPVerification from "./pages/auth/OTPVerification.jsx";
import RecoverID from "./pages/auth/RecoverID.jsx";
import SevaiHub from "./pages/sevai/SevaiHub.jsx";
import Prices from "./pages/sevai/Prices.jsx";
import Stock from "./pages/sevai/Stock.jsx";
import Schemes from "./pages/sevai/Schemes.jsx";
import Market from "./pages/sevai/Market.jsx";
import Ask from "./pages/sevai/Ask.jsx";
import Calculator from "./pages/sevai/Calculator.jsx";
import "./styles/mobile-app.css";

const SPLASH_KEY = "nv_splash_seen";
const seenSplash = () => { try { return sessionStorage.getItem(SPLASH_KEY) === "1"; } catch { return false; } };

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

// Language dropdown (clean single selector replacing congested chips) shown on the sign-in, sign-up and OTP screens.
const AuthLangToggle = () => (
  <div className="auth-lang-dropdown-bar">
    <LangPicker variant="select" tone="light" id="auth-lang-select" />
  </div>
);

const Auth = ({ children }) => (
  <div className="auth-shell">
    <div className="container auth-shell__grid">
      <AuthAside />
      <div className="auth-scope">
        <AuthLangToggle />
        {children}
        {API_MODE !== "live" && <DemoInboxInline />}
      </div>
    </div>
  </div>
);
const Locked = ({ children }) => <RequireAuth>{children}</RequireAuth>;

export default function App() {
  const { pathname } = useLocation();
  // The administrator console is a separate app (admin.html); old /admin links are sent there.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return <GoToAdmin />;
  return <SiteApp pathname={pathname} />;
}

function GoToAdmin() {
  useEffect(() => { window.location.replace(ADMIN_URL); }, []);
  return <p className="container" style={{ padding: 32 }}><a href={ADMIN_URL}>Administrator login →</a></p>;
}

function SiteApp({ pathname }) {
  const { t, gtFailed, dismissGt, changeLang } = useI18n();
  // AppHeader is now shown universally across ALL widgets and pages as strictly requested
  const immersive = false;
  const [splash, setSplash] = useState(() => !seenSplash());
  const endSplash = useCallback(() => {
    setSplash(false);
    try { sessionStorage.setItem(SPLASH_KEY, "1"); } catch { /* ignore */ }
  }, []);

  return (
    <div className={`app${immersive ? " app--immersive" : ""}`}>
      <ScrollToTop />
      {!immersive && <AppHeader />}
      {gtFailed && (
        <div className="notice" role="status">
          <div className="notice__inner">
            <span>{t("gtFailed")}</span>
            <span style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => changeLang("en")}>English</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => changeLang("ta")}>தமிழ்</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => changeLang("hi")}>हिन्दी</button>
              <button type="button" className="btn btn-sm" onClick={dismissGt} aria-label={t("close")}>✕</button>
            </span>
          </div>
        </div>
      )}
      <main className="app__main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/contact" element={<ContactUs />} />

          <Route path="/trending" element={<Locked><TrendingPage /></Locked>} />
          {/* Native Mobile Farming Experience matching hand-drawn UI reference, with Classic View fallback */}
          <Route path="/farming" element={<FarmingScreen />} />
          <Route path="/farming/classic" element={<VivasayamHost />} />
          {/* Agricultural Divisions screen connecting to all departmental modules */}
          <Route path="/division" element={<DivisionScreen />} />
          {/* Book My Slot: Category → Service → Product → details + Request for a Slot */}
          <Route path="/book-slot" element={<Locked><BookMySlot /></Locked>} />
          <Route path="/book-slot/:catId" element={<Locked><BookMySlot /></Locked>} />
          <Route path="/book-slot/:catId/:svcId" element={<Locked><BookMySlot /></Locked>} />
          <Route path="/book-slot/:catId/:svcId/:prodId" element={<Locked><BookMySlot /></Locked>} />
          <Route path="/sevai" element={<SevaiHub />} />
          <Route path="/sevai/prices" element={<Prices />} />
          <Route path="/sevai/stock" element={<Stock />} />
          <Route path="/sevai/schemes" element={<Schemes />} />
          <Route path="/sevai/market" element={<Market />} />
          <Route path="/sevai/ask" element={<Ask />} />
          <Route path="/sevai/ask/:id" element={<Ask />} />
          <Route path="/sevai/calculator" element={<Calculator />} />
          <Route path="/sevai/services" element={<Services />} />
          <Route path="/sevai/services/:id" element={<Services />} />
          <Route path="/sevai/requests" element={<Locked><MyRequests /></Locked>} />
          <Route path="/my-bookings" element={<Locked><MyBookings /></Locked>} />
          <Route path="/sevai/livestock" element={<Livestock />} />
          <Route path="/sevai/foods" element={<Foods />} />
          <Route path="/sevai/directory" element={<Directory />} />
          <Route path="/my-farm" element={<Locked><FarmDashboard /></Locked>} />
          <Route path="/news" element={<News />} />
          <Route path="/promotions" element={<Locked><Promotions /></Locked>} />
          <Route path="/profile" element={<Locked><Profile /></Locked>} />

          <Route path="/auth" element={<Auth><AuthPage /></Auth>} />
          <Route path="/login" element={<Auth><LoginPage /></Auth>} />
          <Route path="/register" element={<Auth><RegisterPage /></Auth>} />
          <Route path="/verify-otp" element={<Auth><OTPVerification /></Auth>} />
          <Route path="/recover-id" element={<Auth><RecoverID /></Auth>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <TabBar always={immersive} />
      <Assistant ready={!splash} immersive={immersive} />
      {splash && <Splash onDone={endSplash} />}
    </div>
  );
}
