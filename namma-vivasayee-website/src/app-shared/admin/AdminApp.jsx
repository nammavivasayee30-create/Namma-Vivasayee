import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AdminProvider, useAdmin } from "./AdminContext.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import AdminUsers from "./AdminUsers.jsx";
import AdminContent from "./AdminContent.jsx";
import AdminList from "./AdminList.jsx";
import AdminAdmins from "./AdminAdmins.jsx";
import AdminVideoApproval from "./AdminVideoApproval.jsx";
import AdminBookingApproval from "./AdminBookingApproval.jsx";
import AdminFarmingContent from "./AdminFarmingContent.jsx";
import AdminPromotions from "./AdminPromotions.jsx";
import AdminNotifications from "./AdminNotifications.jsx";
import AdminFarmers from "./AdminFarmers.jsx";
import AdminSevai from "./AdminSevai.jsx";
import AdminRequests from "./AdminRequests.jsx";
import AdminFeedback from "./AdminFeedback.jsx";
import { LOGO_SRC } from "../data/content.js";
import {
  IBook, IHome, ILock, ILogout, IMail, IMenu, IClose, IShield, ITag, IUsers, IFlame, IClock, ICalendar, ISprout, IBell, IGrid, IStore, ISearch, IGlobe, IChevronD
} from "../components/Icons.jsx";
import { authAPI } from "../api/auth.js";
import { adminAPI } from "../api/admin.js";
import { APP_URL, WEBSITE_URL } from "../lib/appLinks.js";
import "./admin.css";

// Navigation: the uploaded admin console's sections first, then this app's own sections (Uzhavar Sevai,
// e-Sevai requests, feedback & voice questions, buy & sell listings, subscribers).
const NAV = [
  { to: "/admin", label: "Dashboard", icon: IHome, end: true },
  { to: "/admin/videos", label: "Trending Vivasayee", icon: IFlame },
  { to: "/admin/farmers", label: "Farmers & Verification", icon: IUsers },
  { to: "/admin/bookings", label: "Book My Slot", icon: ICalendar },
  { to: "/admin/promotions", label: "Promotions & Ads", icon: ITag },
  { to: "/admin/notifications", label: "Notifications & Messages", icon: IBell },
  { to: "/admin/farming", label: "Farming Content", icon: ISprout },
  { to: "/admin/users", label: "All Users Directory", icon: IUsers },
  { to: "/admin/content", label: "Services & Centers", icon: IBook },
  { to: "/admin/sevai", label: "Uzhavar Sevai", icon: IGrid },
  { to: "/admin/requests", label: "e-Sevai requests", icon: IGrid },
  { to: "/admin/feedback", label: "Feedback & voice questions", icon: IMail },
  { to: "/admin/listings", label: "Buy & sell listings", icon: IStore },
  { to: "/admin/subscribers", label: "Subscribers", icon: IMail },
  { to: "/admin/audit", label: "Activity Log", icon: IClock },
  { to: "/admin/admins", label: "Administrators", icon: IShield, superOnly: true },
];

function AdminLogin() {
  const { admin, login } = useAdmin();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Security code from the server; the server checks it (exact capital/small letters) before the password.
  const [captcha, setCaptcha] = useState(null);
  const [typedCaptcha, setTypedCaptcha] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refreshCaptcha = useCallback(async () => {
    setTypedCaptcha("");
    try { setCaptcha(await authAPI.captcha()); } catch { setCaptcha(null); }
  }, []);
  useEffect(() => { refreshCaptcha(); }, [refreshCaptcha]);

  if (admin) return <Navigate to={location.state?.from || "/admin"} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!typedCaptcha.trim()) {
      setError("Type the security code shown in the picture.");
      return;
    }

    setBusy(true);
    try {
      await login(email.trim(), password, captcha?.id || captcha?.captcha_id || "", typedCaptcha.trim());
      navigate(location.state?.from || "/admin", { replace: true });
    } catch (err) {
      setError(err.message || "Failed to sign in. Please verify your credentials.");
      refreshCaptcha();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-login">
      <form className="adm-login__card" onSubmit={submit}>
        <div className="adm-login__brand">
          <img src={LOGO_SRC} alt="Namma Vivasayee" />
          <div>
            <strong className="notranslate" translate="no">Namma Vivasayee</strong>
            <span>Administrator Console Sign-In</span>
          </div>
        </div>

        <label className="fld">
          <span>Email ID</span>
          <input
            id="adm-email"
            type="email"
            autoComplete="username"
            placeholder="admin@nammavivasayee.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <label className="fld">
          <span>Password</span>
          <input
            id="adm-password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {/* Security CAPTCHA field */}
        <div className="fld">
          <span>Security code</span>
          <div className="adm-captcha">
            {captcha?.image
              ? <img className="adm-captcha__img" src={captcha.image} alt="Security code" width="180" height="60" />
              : <span className="adm-captcha__img" aria-busy="true" />}
            <button
              type="button"
              className="btn btn-outline btn-sm adm-captcha__reload"
              onClick={refreshCaptcha}
              title="Show a new code"
            >
              New code
            </button>
          </div>
          <input
            id="adm-captcha-input"
            type="text"
            className="form-control"
            placeholder="Type it exactly, capital and small letters"
            maxLength={6}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck="false"
            value={typedCaptcha}
            onChange={(e) => setTypedCaptcha(e.target.value)}
            required
          />
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        <button type="submit" className="btn btn-green btn-lg btn-block" disabled={busy}>
          <ILock size={17} /> {busy ? "Authenticating…" : "Sign In to Admin Console"}
        </button>

        <p className="adm-login__note">
          For Namma Vivasayee staff only. Ten wrong passwords lock the account for 10 minutes. Every action is recorded in the activity log.
        </p>

        <a href={APP_URL} className="adm-login__back">Return to the Namma Vivasayee app</a>
      </form>
    </div>
  );
}

// Admin search: jump to any section by name.
function AdminSearch({ items, onDone }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const hits = q.trim() ? items.filter((n) => n.label.toLowerCase().includes(q.trim().toLowerCase())) : [];
  const go = (n) => { if (!n) return; navigate(n.to); setQ(""); onDone?.(); };
  return (
    <div className="gs adm2__search" role="search">
      <label htmlFor="adm-search" className="sr-only">Search admin sections</label>
      <ISearch size={17} className="gs__icon" />
      <input id="adm-search" type="search" className="gs__input" placeholder="Search sections" autoComplete="off" value={q}
        onChange={(e) => { setQ(e.target.value); setActive(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((x) => Math.min(x + 1, hits.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((x) => Math.max(x - 1, 0)); }
          if (e.key === "Enter") { e.preventDefault(); go(hits[active]); }
          if (e.key === "Escape") setQ("");
        }} />
      {q.trim() && (
        <div className="gs__panel" role="listbox">
          {hits.length === 0 && <p className="gs__none">No section matches.</p>}
          {hits.map((n, i) => {
            const Icon = n.icon;
            return (
              <button key={n.to} type="button" role="option" aria-selected={i === active} className={`gs__item${i === active ? " is-active" : ""}`} onMouseEnter={() => setActive(i)} onClick={() => go(n)}>
                <span className="gs__item-icon"><Icon size={17} /></span><span className="gs__item-text"><strong>{n.label}</strong></span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Icon tabs in the top bar (and the bottom tab bar on phones).
const TOP = [
  { to: "/admin", label: "Dashboard", short: "Home", icon: IHome, end: true },
  { to: "/admin/videos", label: "Trending Vivasayee", short: "Posts", icon: IFlame },
  { to: "/admin/farmers", label: "Farmers & Verification", short: "Farmers", icon: IUsers },
  { to: "/admin/bookings", label: "Book My Slot", short: "Bookings", icon: ICalendar },
  { to: "/admin/notifications", label: "Notifications & Messages", short: "Alerts", icon: IBell },
];

function AdminLayout({ children }) {
  const { admin, ready, logout } = useAdmin();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  useEffect(() => {
    if (admin && adminAPI.getNotifications) {
      adminAPI.getNotifications().then((r) => {
        const unread = (r.items || []).filter((n) => !n.read).length;
        setUnreadNotifs(unread);
      }).catch(() => {});
    }
  }, [admin, location.pathname]);
  useEffect(() => { setOpen(false); setMe(false); }, [location.pathname]);
  useEffect(() => {
    if (!me) return undefined;
    const away = (e) => { if (!e.target.closest?.(".adm2__me")) setMe(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [me]);

  if (!ready) return <div className="adm-loading">Loading admin console…</div>;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  const nav = NAV.filter((n) => !n.superOnly || admin.role === "superadmin");
  const current = NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)));
  const initial = admin.name ? admin.name.slice(0, 1).toUpperCase() : "A";
  const roleLabel = admin.role === "superadmin" ? "Super Administrator" : "Administrator";
  const badge = (to) => (to === "/admin/notifications" && unreadNotifs > 0 ? <span className="adm2__badge">{unreadNotifs}</span> : null);

  return (
    <div className={`adm2${open ? " is-open" : ""}`}>
      <header className="ln adm2__top">
        <div className="container ln__inner">
          <button type="button" className="ln__me-btn" onClick={() => setOpen(true)} aria-label="Open menu"><span className="adm__avatar">{initial}</span></button>
          <Link to="/admin" className="ln__logo adm2__brand" aria-label="Admin dashboard">
            <img className="ln__logo-img" src={LOGO_SRC} alt="" />
            <span className="adm2__tag">Admin</span>
          </Link>
          <AdminSearch items={nav} />
          <nav className="ln__nav" aria-label="Admin sections">
            {TOP.map(({ to, short, icon: Icon, end }) => (
              <div key={to} className="ln__item">
                <NavLink to={to} end={end} className={({ isActive }) => `ln__link${isActive ? " is-active" : ""}`}>
                  <span className="ln__icon"><Icon size={22} />{badge(to)}</span>
                  <span className="ln__label">{short}</span>
                </NavLink>
              </div>
            ))}
          </nav>
          <div className="ln__right">
            <div className="adm2__me">
              <button type="button" className="ln__link" aria-expanded={me} aria-haspopup="menu" onClick={() => setMe((v) => !v)}>
                <span className="ln__icon"><span className="adm__avatar adm__avatar--sm">{initial}</span></span>
                <span className="ln__label">Me <IChevronD size={12} /></span>
              </button>
              {me && (
                <div className="pbar-top__menu" role="menu">
                  <div className="pbar-top__head">
                    <span className="adm__avatar">{initial}</span>
                    <span><strong>{admin.name}</strong><span>{admin.email}</span><span>{roleLabel}</span></span>
                  </div>
                  <a role="menuitem" href={APP_URL} target="_blank" rel="noopener"><IGlobe size={17} /> Open the Namma Vivasayee app</a>
                  <a role="menuitem" href={WEBSITE_URL} target="_blank" rel="noopener"><IGlobe size={17} /> Open the Namma Vivasayee website</a>
                  <button type="button" role="menuitem" onClick={logout}><ILogout size={17} /> Sign out</button>
                </div>
              )}
            </div>
            <a href={APP_URL} className="ln__link ln__more" title="Open the public app in a new tab" target="_blank" rel="noopener">
              <span className="ln__icon"><IGlobe size={22} /></span>
              <span className="ln__label">View app</span>
            </a>
            <a href={WEBSITE_URL} className="ln__link ln__more" title="Open the public website in a new tab" target="_blank" rel="noopener">
              <span className="ln__icon"><IGlobe size={22} /></span>
              <span className="ln__label">View website</span>
            </a>
          </div>
        </div>
      </header>

      <div className="container adm2__wrap">
        <aside className="adm2__rail" aria-label="Admin menu">
          <div className="adm2__rail-head">
            <strong>Menu</strong>
            <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Close menu"><IClose size={18} /></button>
          </div>
          <section className="lcard lprofile adm2__card">
            <div className="lprofile__cover adm2__cover" />
            <span className="lprofile__avatar"><span className="adm__avatar adm__avatar--lg">{initial}</span></span>
            <p className="lprofile__name">{admin.name}</p>
            <p className="lprofile__meta">{roleLabel}</p>
            <p className="lprofile__meta adm2__email">{admin.email}</p>
          </section>
          <nav className="lcard lshort adm2__nav">
            {nav.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? "is-active" : "")}>
                <Icon size={17} /> <span>{label}</span>{badge(to)}
              </NavLink>
            ))}
          </nav>
          <button type="button" className="btn btn-outline btn-block adm2__logout" onClick={logout}><ILogout size={17} /> Sign out</button>
        </aside>
        <button type="button" className="adm2__scrim" aria-label="Close menu" onClick={() => setOpen(false)} />
        <main className="adm2__main">
          <div className="lcard adm2__title"><h1>{current?.label || "Admin Console"}</h1></div>
          <div className="adm2__body">{children}</div>
        </main>
      </div>

      <nav className="tabbar adm2__tabs" aria-label="Admin sections">
        {TOP.map(({ to, short, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `tabbar__tab${isActive ? " is-active" : ""}`}>
            <span className="ln__icon"><Icon size={21} />{badge(to)}</span><span>{short}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

const LIST_DEFS = {
  posts: { title: "Trending posts", key: "key", deletable: true, cols: [["title", "Title"], ["nv_id", "By"], ["type", "Type"], ["views", "Views"], ["likes", "Likes"], ["created_at", "Posted"]] },
  listings: { title: "Buy & sell listings", key: "id", creatable: true, editable: true, deletable: true, cols: [["id", "ID"], ["title", "Title"], ["kind", "Type"], ["nv_id", "By"], ["district", "District"], ["phone", "Phone"], ["status", "Status"], ["created_at", "Posted"]] },
  messages: { title: "Messages & Enquiries", key: "id", cols: [["id", "Ref"], ["name", "Name"], ["email", "Email"], ["phone", "Phone"], ["topic", "Topic"], ["message", "Message"], ["created_at", "Received"]] },
  subscribers: { title: "Subscribers", key: "email", cols: [["email", "Email"], ["created_at", "Since"]] },
  audit: { title: "Activity log", key: "id", cols: [["created_at", "When"], ["admin_email", "Administrator"], ["action", "Action"], ["entity", "On"], ["entity_id", "ID"]] },
};

export default function AdminApp() {
  return (
    <AdminProvider>
      <Routes>
        <Route path="login" element={<AdminLogin />} />
        <Route path="*" element={
          <AdminLayout>
            <Routes>
              <Route index element={<AdminDashboard />} />
              <Route path="videos" element={<AdminVideoApproval />} />
              <Route path="farmers" element={<AdminFarmers defaultRoleFilter="farmer" />} />
              <Route path="bookings" element={<AdminBookingApproval />} />
              <Route path="promotions" element={<AdminPromotions />} />
              <Route path="notifications" element={<AdminNotifications />} />
              <Route path="farming" element={<AdminFarmingContent />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="content" element={<AdminContent />} />
              <Route path="sevai" element={<AdminSevai />} />
              <Route path="requests" element={<AdminRequests />} />
              <Route path="feedback" element={<AdminFeedback />} />
              {Object.entries(LIST_DEFS).map(([k, def]) => <Route key={k} path={k} element={<AdminList what={k} def={def} />} />)}
              <Route path="admins" element={<AdminAdmins />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </AdminLayout>
        } />
      </Routes>
    </AdminProvider>
  );
}
