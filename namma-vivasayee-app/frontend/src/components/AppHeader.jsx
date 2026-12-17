import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useI18n, pick } from "../i18n/I18nContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import LangPicker from "./LangPicker.jsx";
import GlobalSearch from "./GlobalSearch.jsx";
import { CONTACT, logoFor, PROMO_CATEGORIES, PROMO_ICONS, media, vivImg } from "../data/content.js";
import { useVivasayam } from "../api/vivasayam.js";
import { userNotificationsAPI } from "../api/index.js";
import { NAV, TRENDING_VIEWS } from "../data/nav.js";
import { useSv } from "../pages/sevai/strings.js";
import { MODULES as SEVAI_MODULES, moduleLabel } from "../pages/sevai/SevaiHub.jsx";
import { initials } from "../lib/image.js";
import {
  IArrow, ICalendar, IChevronD, IFlame, IGrid, IHome, IBell, ITag, ITrend, IId, IClose, IFacebook, IGlobe, IInstagram, ILock, ILogout, IMail, IMenu, IPhone, IUser, IWhatsapp, IYoutube,
} from "./Icons.jsx";

export function LangSelect({ id = "lang", tone = "light" }) {
  return <LangPicker variant="select" id={id} tone={tone} />;
}

// In-app Notification Bell for authenticated users
function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);
  const navigate = useNavigate();

  const loadNotifications = useCallback(() => {
    userNotificationsAPI.list()
      .then((res) => {
        setItems(res?.items || []);
        setUnread(res?.unread || 0);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 25000); // 25s polling
    return () => clearInterval(interval);
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", key);
    };
  }, [open]);

  const handleItemClick = async (item) => {
    if (!item.read) {
      try {
        await userNotificationsAPI.markRead(item.id);
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
        setUnread((prev) => Math.max(0, prev - 1));
      } catch (e) {}
    }
    setOpen(false);
    if (item.link) {
      navigate(item.link);
    }
  };

  const handleMarkAll = async () => {
    try {
      await userNotificationsAPI.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnread(0);
    } catch (e) {}
  };

  return (
    <div className="notif-bell-wrap" ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        className="icon-btn notif-bell-btn"
        onClick={() => setOpen((v) => !v)}
        title="Notifications"
        aria-label="Notifications"
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "40px",
          height: "40px",
          borderRadius: "50%",
          background: open ? "#e8f5e9" : "transparent",
          color: open ? "#1b5e20" : "inherit",
          border: "none",
          cursor: "pointer"
        }}
      >
        <IBell size={20} />
        {unread > 0 && (
          <span
            style={{
              position: "absolute",
              top: "3px",
              right: "3px",
              background: "#d32f2f",
              color: "#fff",
              borderRadius: "10px",
              fontSize: "0.68rem",
              fontWeight: "700",
              minWidth: "18px",
              height: "18px",
              lineHeight: "18px",
              textAlign: "center",
              padding: "0 4px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.3)"
            }}
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          className="notif-dropdown"
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            width: "360px",
            maxWidth: "92vw",
            background: "#fff",
            borderRadius: "12px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
            border: "1px solid #e0e0e0",
            zIndex: 1000,
            overflow: "hidden",
            animation: "fadeIn 0.15s ease-out"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "12px 16px",
              borderBottom: "1px solid #f0f0f0",
              background: "#f9fbf9"
            }}
          >
            <div style={{ fontWeight: "700", fontSize: "0.95rem", color: "#1b5e20" }}>
              Notifications {unread > 0 && `(${unread})`}
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                style={{
                  background: "none",
                  border: "none",
                  color: "#2e7d32",
                  fontSize: "0.78rem",
                  fontWeight: "600",
                  cursor: "pointer",
                  padding: 0
                }}
              >
                Mark all read
              </button>
            )}
          </div>

          <div style={{ maxHeight: "360px", overflowY: "auto" }}>
            {items.length === 0 ? (
              <div style={{ padding: "36px 16px", textAlign: "center", color: "#888", fontSize: "0.88rem" }}>
                No notifications right now
              </div>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleItemClick(n)}
                  style={{
                    padding: "12px 16px",
                    borderBottom: "1px solid #f5f5f5",
                    cursor: "pointer",
                    background: n.read ? "#fff" : "#f1f8e9",
                    transition: "background 0.15s"
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = n.read ? "#fafafa" : "#e8f5e9")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = n.read ? "#fff" : "#f1f8e9")}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "4px" }}>
                    <div style={{ fontWeight: n.read ? "600" : "700", fontSize: "0.88rem", color: "#222" }}>
                      {!n.read && (
                        <span
                          style={{
                            display: "inline-block",
                            width: "7px",
                            height: "7px",
                            borderRadius: "50%",
                            background: "#2e7d32",
                            marginRight: "6px"
                          }}
                        />
                      )}
                      {n.title}
                    </div>
                    <span style={{ fontSize: "0.72rem", color: "#888", whiteSpace: "nowrap" }}>
                      {n.created_at ? new Date(n.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" }) : ""}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "#555", lineHeight: "1.35" }}>
                    {n.message}
                  </div>
                </div>
              ))
            )}
          </div>

          <div
            style={{
              padding: "10px 16px",
              textAlign: "center",
              borderTop: "1px solid #f0f0f0",
              background: "#fafafa"
            }}
          >
            <Link
              to="/my-bookings"
              onClick={() => setOpen(false)}
              style={{ fontSize: "0.82rem", color: "#2e7d32", fontWeight: "600", textDecoration: "none" }}
            >
              View My Bookings & Slot Status →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

// Signed-in profile bar: photo, full name, role and Namma Vivasayee ID, with a menu.
function ProfileBar({ user, onLogout }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); window.removeEventListener("keydown", key); };
  }, [open]);
  const role = { farmer: "utFarmer", manufacturer: "utManufacturer", entrepreneur: "utEntrepreneur", general: "utGeneral" }[user.role] || "utGeneral";
  return (
    <div className="pbar-top" ref={ref}>
      <button type="button" className="ln__link ln__mebtn" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((v) => !v)} title={t("myProfile")}>
        <span className="ln__icon"><Avatar user={user} size={24} /></span>
        <span className="ln__label">{t("navMe")} <IChevronD size={12} /></span>
      </button>
      {open && (
        <div className="pbar-top__menu" role="menu">
          <div className="pbar-top__head">
            <Avatar user={user} size={48} />
            <span>
              <strong>{user.name}</strong>
              <span className="notranslate" translate="no">{user.email}</span>
              {user.role !== "general" && <span className="pbar-top__id notranslate" translate="no">{user.nvId}</span>}
              {user.status === "pending" && <span className="pbar-top__pending">{t("accPending")}</span>}
              {user.status === "active" && user.role !== "general" && <span className="pbar-top__approved" style={{ background: '#e8f5e9', color: '#2e7d32', fontSize: '11px', fontWeight: 'bold', padding: '2px 8px', borderRadius: '12px', border: '1px solid #a5d6a7' }}>Approved</span>}
            </span>
          </div>
          <Link role="menuitem" to="/profile" className="pbar-top__view">{t("viewProfile")}</Link>
          <span className="pbar-top__role-line"><span className={`pbar-top__role pbar-top__role--${user.role}`}>{t(role)}</span></span>
          <Link role="menuitem" to="/my-bookings"><ICalendar size={17} /> {t("myBookings")}</Link>
          <Link role="menuitem" to="/my-farm"><ITrend size={17} /> {t("fdTitle")}</Link>
          <Link role="menuitem" to="/sevai/requests"><IGrid size={17} /> {t("esMine")}</Link>
          <Link role="menuitem" to="/sevai/livestock" state={{ tab: "mine" }}><ICalendar size={17} /> {t("lvMine")}</Link>
          {(user.role === "farmer" || user.role === "manufacturer") && <Link role="menuitem" to="/trending" state={{ view: "mine" }}><IFlame size={17} /> {t("myUploads")}</Link>}
          <Link role="menuitem" to="/sevai/market" state={{ mine: true }}><ITag size={17} /> {t("myListings")}</Link>
          <Link role="menuitem" to="/sevai/schemes" state={{ mine: true }}><IId size={17} /> {t("myApplications")}</Link>
          <div className="pbar-top__lang"><LangSelect id="lang-me" /></div>
          <button type="button" role="menuitem" onClick={onLogout}><ILogout size={17} /> {t("logout")}</button>
        </div>
      )}
    </div>
  );
}

export function Avatar({ user, size = 36 }) {
  const src = user?.avatarUrl || user?.logoUrl;
  return src
    ? <img className="avatar" src={src} alt="" style={{ width: size, height: size }} />
    : <span className="avatar avatar--initials notranslate" translate="no" style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials(user?.name)}</span>;
}

export const SOCIAL = [
  { href: "https://www.facebook.com/share/1KRmExGGTZ/", label: "Facebook", icon: IFacebook },
  { href: "https://www.instagram.com/namma_vivasayee_?dlrf=dmg0YWsxdmR3dm5k", label: "Instagram", icon: IInstagram },
  { href: "https://youtube.com/@nammavivasayee-s6z", label: "YouTube", icon: IYoutube },
];

// LinkedIn-style icon navigation (labels under the icons). About and Contact live in the side menu.
const TOP_NAV = [
  { path: "/", key: "navHome", icon: IHome },
  ...NAV.filter((n) => ["/trending", "/farming", "/book-slot", "/sevai"].includes(n.path)),
  { ...NAV.find((n) => n.path === "/promotions"), key: "navOffers" },
];

// Dropdown contents for each menu item (mega menus for Farming and Book My Slot).
function MenuPanel({ kind, signedIn }) {
  const { t, base } = useI18n();
  const viv = useVivasayam();
  const lockNote = !signedIn && <p className="mega__lock"><ILock size={13} /> {t("loginToOpen")}</p>;

  if (kind === "trending") {
    return (
      <div className="dropdown">
        {TRENDING_VIEWS.map((v) => (
          <Link key={v.view} to="/trending" state={{ view: v.view }} className="dropdown__link">{t(v.key)}</Link>
        ))}
        {lockNote}
      </div>
    );
  }
  if (kind === "sevai") {
    const S = useSv(base);
    return (
      <div className="dropdown">
        {SEVAI_MODULES.map((m) => <Link key={m.to} to={m.to} className="dropdown__link">{moduleLabel(S, t, m.t)}</Link>)}
      </div>
    );
  }
  if (kind === "promos") {
    return (
      <div className="dropdown">
        {PROMO_CATEGORIES.map((c) => (
          <Link key={c.id} to="/promotions" state={{ cat: c.id }} className="dropdown__link">
            {c.id !== "all" && <span aria-hidden="true">{PROMO_ICONS[c.id]}</span>} {pick(c.label, base)}
          </Link>
        ))}
        {lockNote}
      </div>
    );
  }
  if (kind === "farming") {
    const cats = viv?.categories || [];
    const half = Math.ceil(Math.min(cats.length, 16) / 2);
    return (
      <div className="mega">
        {[cats.slice(0, half), cats.slice(half, 16)].map((col, k) => (
          <div key={k} className="mega__col">
            <p className="mega__head">{k === 0 ? t("vivGuides") : "\u00a0"}</p>
            {col.map((c) => <Link key={c.id} to="/farming" state={{ hash: `category/${c.id}` }} className="mega__link">{pick(c, base)?.title || c.en?.title || c.title}</Link>)}
            {k === 1 && <Link to="/farming" className="mega__all">{t("viewAllGuides")} ({cats.length}) <IArrow size={14} /></Link>}
          </div>
        ))}
        <Link to="/farming" className="mega__promo" style={{ backgroundImage: `url(${vivImg(cats[0]?.image || "images/farming.webp")})` }}>
          <span className="mega__promo-tag">{t("navFarming")}</span>
          <strong>{t("megaFarmingTitle")}</strong>
          <span className="mega__promo-cta">{t("explore")} <IArrow size={14} /></span>
        </Link>
        {lockNote}
      </div>
    );
  }
  // Book My Slot directory
  const services = viv?.bookingServices || [];
  return (
    <div className="mega mega--two">
      <div className="mega__col">
        <p className="mega__head">{t("serviceDirectory")}</p>
        {services.map((s) => (
          <Link key={s.id} to="/book-slot" state={{ hash: `service/${s.id}` }} className="mega__link mega__link--price">
            <span aria-hidden="true">{s.icon}</span>
            <span className="mega__link-text">{pick(s, base)?.title || s.en?.title || s.title}</span>
            <span className="mega__price">{t("countPlaces", { n: s.listings?.length || 0 })}</span>
          </Link>
        ))}
        <Link to="/book-slot" className="mega__all">{t("allServices")} <IArrow size={14} /></Link>
      </div>
      <Link to="/book-slot" className="mega__promo" style={{ backgroundImage: `url(${media("photo-machines.jpg")})` }}>
        <span className="mega__promo-tag">{t("directCall")}</span>
        <strong>{t("megaSlotTitle")}</strong>
        <span className="mega__promo-cta">{t("viewCentres")} <IArrow size={14} /></span>
      </Link>
      {lockNote}
    </div>
  );
}

export default function AppHeader() {
  const { t, base, changeLang } = useI18n();
  const { user, signedIn, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => setOpen(false), [location.pathname, location.key]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const logout = () => { signOut(); navigate("/"); };

  return (
    <>
      {/* ── Compact mobile app top bar ── */}
      <header className={`ln${scrolled ? " is-scrolled" : ""}`}>
        <div className="ln__inner">
          {/* LEFT: Back button (if on sub-page) + official Logo + Namma Vivasayee title */}
          <div className="ln__brand-wrap" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            {location.pathname !== "/" && (
              <button
                type="button"
                className="ln__back-btn"
                onClick={() => {
                  if (window.history.length > 1) {
                    navigate(-1);
                  } else {
                    navigate("/");
                  }
                }}
                aria-label="Back"
                style={{
                  background: "transparent",
                  border: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  padding: "6px 2px",
                  color: "#1b5e20"
                }}
              >
                <IArrow dir="left" size={20} />
              </button>
            )}
            <Link to="/" className="ln__brand-btn" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
              <img className="ln__logo-img" src={logoFor(base)} alt="Namma Vivasayee" />
              <span className="ln__app-name notranslate" translate="no">Namma Vivasayee</span>
            </Link>
          </div>

          {/* GlobalSearch — hidden visually in header, still accessible via drawer */}
          <GlobalSearch id="gsearch-top" />

          {/* Desktop nav — HIDDEN (bottom TabBar handles navigation) */}
          <nav className="ln__nav" aria-label={t("menu")}>
            {TOP_NAV.map(({ path, key, icon: Icon, locked, menu }) => (
              <div key={path} className={`nav__item ln__item${menu ? " has-menu" : ""}`}>
                <NavLink to={path} end={path === "/"} className={({ isActive }) => `ln__link${isActive ? " is-active" : ""}`}>
                  <span className="ln__icon"><Icon size={22} />{locked && !signedIn && <span className="ln__lock"><ILock size={10} /></span>}</span>
                  <span className="ln__label">{t(key)}</span>
                </NavLink>
                {menu && <div className="nav__panel"><MenuPanel kind={menu} signedIn={signedIn} /></div>}
              </div>
            ))}
          </nav>

          {/* RIGHT: lang toggle, bell, avatar */}
          <div className="ln__right">
            {/* 1-tap language toggle pill */}
            <button
              type="button"
              className="ln__lang-btn"
              onClick={() => changeLang(base === "ta" ? "en" : "ta")}
              title={base === "ta" ? "Switch to English" : "தமிழுக்கு மாற்று"}
              aria-label={t("language")}
            >
              <span className="notranslate" translate="no">{base === "ta" ? "EN" : "தமிழ்"}</span>
            </button>

            {/* Notification bell */}
            {signedIn && <NotificationBell />}

            {/* User avatar / auth buttons */}
            {signedIn ? (
              <button
                type="button"
                className="ln__avatar-btn"
                onClick={() => setOpen(true)}
                aria-label={t("myProfile")}
              >
                <Avatar user={user} size={30} />
              </button>
            ) : (
              <Link to="/login" className="ln__avatar-btn ln__avatar-btn--login" aria-label={t("signIn")}>
                <IUser size={18} />
              </Link>
            )}

            {/* Menu toggle button */}
            <button
              type="button"
              className="ln__menu-btn"
              onClick={() => setOpen(true)}
              aria-label={t("menu")}
              style={{
                background: "transparent",
                border: "none",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                padding: "6px",
                color: "#1b5e20"
              }}
            >
              <IMenu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* ── Mobile app slide-out drawer ── */}
      {open && (
        <div className="drawer">
          <button type="button" className="drawer__scrim" onClick={() => setOpen(false)} aria-label={t("close")} />
          <aside className="drawer__panel" aria-label={t("menu")}>
            <div className="drawer__head">
              <span className="drawer__brand">
                <img src={logoFor(base)} alt="" />
                <span className="notranslate" translate="no">Namma Vivasayee</span>
              </span>
              <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={t("close")}><IClose /></button>
            </div>
            {signedIn ? (
              <Link to="/profile" className="drawer__account" onClick={() => setOpen(false)}>
                <Avatar user={user} size={44} />
                <span><strong>{user.name}</strong>{user.role !== "general" && <span className="notranslate" translate="no">{user.nvId}</span>}</span>
              </Link>
            ) : (
              <div className="drawer__auth">
                <Link to="/login" className="btn btn-green" onClick={() => setOpen(false)}>{t("login")}</Link>
                <Link to="/register" className="btn btn-outline" onClick={() => setOpen(false)}>{t("signUp")}</Link>
              </div>
            )}
            <nav className="dnav">
              {NAV.map(({ path, key, icon: Icon, locked, menu }) => (
                <NavLink key={path} to={path} end={path === "/"} className={({ isActive }) => `dnav__link${isActive ? " is-active" : ""}`} onClick={() => setOpen(false)}>
                  <Icon size={19} /> <span>{t(path === "/" ? "navHome" : key)}</span>
                  {locked && !signedIn && <ILock size={14} />}
                  {menu && <IChevronD size={14} className="dnav__chev" />}
                </NavLink>
              ))}
              {signedIn && (
                <NavLink to="/my-bookings" className={({ isActive }) => `dnav__link${isActive ? " is-active" : ""}`} onClick={() => setOpen(false)}>
                  <ICalendar size={19} /> <span>My Slot Bookings</span>
                </NavLink>
              )}
            </nav>
            <Link to="/book-slot" className="btn btn-yellow btn-block" onClick={() => setOpen(false)}><ICalendar size={17} /> {t("bookASlot")}</Link>
            <LangSelect id="lang-drawer" />
            {signedIn && <button type="button" className="btn btn-outline btn-block" onClick={logout}><ILogout size={17} /> {t("logout")}</button>}
            <div className="drawer__follow">
              <p className="drawer__label">{t("navContact")}</p>
              <div className="drawer__contact">
                <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`}><IPhone size={16} /> <span className="notranslate" translate="no">{CONTACT.phone}</span></a>
                <a href={`mailto:${CONTACT.email}`}><IMail size={16} /> <span className="notranslate" translate="no">{CONTACT.email}</span></a>
                <a href={`https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer"><IWhatsapp size={16} /> WhatsApp</a>
              </div>
            </div>
            <div className="drawer__follow">
              <p className="drawer__label">{t("followUs")}</p>
              <div className="drawer__social">
                {SOCIAL.map(({ href, label, icon: Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noreferrer"><Icon size={18} /> <span>{label}</span></a>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
