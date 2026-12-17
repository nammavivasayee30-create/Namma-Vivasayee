import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Bell, Check, ChevronDown, Globe, LogOut, Menu, Sprout, User, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LangContext";
import { notificationsAPI } from "../services/api";

const SERVICES_DROPDOWN = [
  { to: "/services", label: "All Agri Services", desc: "Explore 14 agricultural categories" },
  { to: "/book-slot", label: "Book My Slot", desc: "Reserve machinery, drones & labs" },
  { to: "/sevai", label: "Uzhavar Sevai", desc: "Mandi prices, calculators & e-Sevai" },
  { to: "/sevai/directory", label: "Agri Directory", desc: "Agri officers, vets, FPOs & reservoir levels" },
  { to: "/division", label: "Agri Divisions", desc: "Horticulture, engineering & animal husbandry" },
  { to: "/sevai/market", label: "Buy & Sell Market", desc: "Direct farmer-to-buyer marketplace" },
];

const MORE_LINKS = [
  { to: "/dashboard", label: "Farmer Dashboard", auth: true },
  { to: "/my-farm", label: "My Farm & Mandi", auth: true },
  { to: "/my-bookings", label: "My Bookings", auth: true },
  { to: "/sevai/requests", label: "My e-Sevai Requests", auth: true },
  { to: "/livestock", label: "Livestock Register" },
  { to: "/sevai/prices", label: "Mandi Prices" },
  { to: "/sevai/schemes", label: "Government Schemes" },
  { to: "/sevai/foods", label: "Millets & Foods" },
  { to: "/promotions", label: "Promotions & Offers" },
  { to: "/news", label: "Agri News" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact & Support" },
];

const ALL_MOBILE_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/services", label: "Services" },
  { to: "/book-slot", label: "Book My Slot" },
  { to: "/farming", label: "Farming Guide" },
  { to: "/sevai", label: "Uzhavar Sevai" },
  { to: "/sevai/directory", label: "Agri Directory" },
  { to: "/division", label: "Agri Divisions" },
  { to: "/sevai/market", label: "Buy & Sell Market" },
  { to: "/trending", label: "Trending" },
  ...MORE_LINKS,
];

export default function Navbar() {
  const { user, signedIn, signOut } = useAuth();
  const { lang, setLang, langs, currentLang } = useLang();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null); // "services" | "more" | "lang" | null
  const [unread, setUnread] = useState(0);

  // When the menu words do not fit on one row (long words after a language change, or a narrow laptop
  // screen), switch to the compact menu button instead of letting the words run under the buttons.
  const rowRef = useRef(null);
  const brandRef = useRef(null);
  const navRef = useRef(null);
  const rightRef = useRef(null);
  // "full" → normal spacing; "tight" → closer spacing and slightly smaller words; "compact" → menu button.
  const [mode, setMode] = useState("full");
  const [tick, setTick] = useState(0);
  const compact = mode === "compact";
  const tight = mode === "tight";
  const fits = useCallback(() => {
    const row = rowRef.current, brand = brandRef.current, nav = navRef.current, right = rightRef.current;
    if (!row || !brand || !nav || !right) return true;
    const cs = getComputedStyle(row);
    const available = row.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const leftGap = parseFloat(getComputedStyle(brand.parentElement).columnGap) || 0;
    const rowGap = parseFloat(cs.columnGap) || 0;
    return brand.offsetWidth + leftGap + nav.scrollWidth + rowGap + right.scrollWidth + 8 <= available; // 8px breathing room
  }, []);
  // Runs before the screen is painted, so stepping down from full → tight → compact never flickers.
  useLayoutEffect(() => {
    if (window.innerWidth < 1024 || compact || fits()) return;
    setMode(tight ? "compact" : "tight");
  }, [mode, tick, lang, signedIn, unread, compact, tight, fits]);
  // Start again from the full menu whenever the screen size or the words change.
  const remeasure = useCallback(() => { setMode("full"); setTick((t) => t + 1); }, []);
  useEffect(() => {
    const row = rowRef.current;
    const header = row?.parentElement;
    if (!header) return undefined;
    let lastW = row.clientWidth;
    const ro = new ResizeObserver(() => { if (row.clientWidth !== lastW) { lastW = row.clientWidth; remeasure(); } });
    ro.observe(row);
    // Google Translate replaces the words after the page has drawn, so check again whenever the text changes.
    let raf = 0;
    const mo = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(remeasure); });
    mo.observe(header, { childList: true, subtree: true, characterData: true });
    document.fonts?.ready?.then(remeasure).catch(() => {});
    return () => { ro.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); };
  }, [remeasure]);
  useEffect(() => { remeasure(); }, [lang, signedIn, remeasure]);
  // Kept in the page (but invisible) while compact, so their full width can still be measured.
  const measureOnly = compact ? { position: "absolute", visibility: "hidden", pointerEvents: "none", left: 0, top: 0 } : undefined;

  useEffect(() => {
    if (!signedIn) {
      setUnread(0);
      return;
    }
    notificationsAPI
      .list()
      .then((r) => {
        const list = r.notifications || r.items || [];
        setUnread(list.filter((n) => !n.is_read && !n.read).length);
      })
      .catch(() => {});
  }, [signedIn]);

  const linkCls = ({ isActive }) =>
    `inline-flex h-9 items-center ${tight ? "px-2 text-[13px]" : "px-3 text-sm"} rounded-lg font-semibold whitespace-nowrap transition-colors ${
      isActive ? "bg-emerald-50 text-forest" : "text-slate-700 hover:bg-emerald-50/70 hover:text-forest"
    }`;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-emerald-900/10 bg-white/95 backdrop-blur-md">
      <div ref={rowRef} className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand + Clean Single-Row Nav */}
        <div className={`flex items-center ${tight ? "gap-3" : "gap-6 xl:gap-8"} min-w-0`}>
          <Link ref={brandRef} to="/" className="flex items-center gap-2.5 shrink-0" onClick={() => setMobileOpen(false)}>
            <img
              src="/logo.png"
              alt="Namma Vivasayee"
              className="h-9 w-9 rounded-xl border-2 border-harvest object-contain bg-white shadow-sm shrink-0"
            />
            {/* Brand name stays as it is in every language */}
            <span className="font-display text-lg font-extrabold tracking-tight text-forest whitespace-nowrap notranslate" translate="no">
              Namma Vivasayee
            </span>
          </Link>

          <nav ref={navRef} style={measureOnly} aria-hidden={compact || undefined} className="hidden lg:flex items-center gap-1 shrink-0" aria-label="Primary Navigation">
            <NavLink to="/" end className={linkCls}>Home</NavLink>

            {/* Services Dropdown */}
            <div className="relative" onMouseEnter={() => setOpenMenu("services")} onMouseLeave={() => setOpenMenu(null)}>
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === "services" ? null : "services"))}
                className={`inline-flex h-9 items-center gap-1 ${tight ? "px-2 text-[13px]" : "px-3 text-sm"} rounded-lg font-semibold whitespace-nowrap text-slate-700 hover:bg-emerald-50/70 hover:text-forest transition-colors`}
              >
                Services <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {openMenu === "services" && (
                <div className="absolute left-0 top-full pt-2 w-72 z-50">
                  <div className="relative rounded-2xl border border-emerald-900/10 bg-white p-2.5 shadow-2xl">
                    <div className="absolute -top-1.5 left-6 h-3 w-3 rotate-45 border-l border-t border-emerald-900/10 bg-white" />
                    {SERVICES_DROPDOWN.map((s) => (
                      <Link
                        key={s.to}
                        to={s.to}
                        onClick={() => setOpenMenu(null)}
                        className="block rounded-xl px-3.5 py-2.5 hover:bg-emerald-50 transition"
                      >
                        <span className="block text-sm font-bold text-forest">{s.label}</span>
                        <span className="block text-xs text-slate-500 mt-0.5">{s.desc}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/farming" className={linkCls}>Farming Guide</NavLink>
            <NavLink to="/trending" className={linkCls}>Trending</NavLink>

            {/* More Dropdown */}
            <div className="relative" onMouseEnter={() => setOpenMenu("more")} onMouseLeave={() => setOpenMenu(null)}>
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === "more" ? null : "more"))}
                className={`inline-flex h-9 items-center gap-1 ${tight ? "px-2 text-[13px]" : "px-3 text-sm"} rounded-lg font-semibold whitespace-nowrap text-slate-700 hover:bg-emerald-50/70 hover:text-forest transition-colors`}
              >
                More <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {openMenu === "more" && (
                <div className="absolute left-0 top-full pt-2 w-60 z-50">
                  <div className="relative rounded-2xl border border-emerald-900/10 bg-white p-2 shadow-2xl">
                    <div className="absolute -top-1.5 left-6 h-3 w-3 rotate-45 border-l border-t border-emerald-900/10 bg-white" />
                    {MORE_LINKS.map((m) => (
                      <Link
                        key={m.to}
                        to={m.to}
                        onClick={() => setOpenMenu(null)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-forest"
                      >
                        <span>{m.label}</span>
                        {m.auth && !signedIn && (
                          <span className="text-[10px] font-bold uppercase text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">Login</span>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Right: Language + Auth / Profile */}
        <div ref={rightRef} style={measureOnly} aria-hidden={compact || undefined} className={`hidden lg:flex items-center ${tight ? "gap-2" : "gap-3"} shrink-0`}>
          <div className="relative" onMouseEnter={() => setOpenMenu("lang")} onMouseLeave={() => setOpenMenu(null)}>
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === "lang" ? null : "lang"))}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-emerald-50/60 px-3 text-xs font-bold text-forest whitespace-nowrap hover:bg-emerald-100 transition notranslate"
              title="Switch Language"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{currentLang.label}</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {openMenu === "lang" && (
              <div className="absolute right-0 top-full pt-2 w-44 z-50 notranslate">
                <div className="rounded-2xl border border-emerald-900/10 bg-white p-1.5 shadow-2xl">
                  {langs.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => { setLang(l.code); setOpenMenu(null); }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        lang === l.code ? "bg-emerald-50 text-forest" : "text-slate-700 hover:bg-emerald-50/70 hover:text-forest"
                      }`}
                    >
                      <span>{l.label}</span>
                      {lang === l.code && <Check className="h-3.5 w-3.5 text-forest" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {signedIn ? (
            <>
              <Link
                to="/notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-900/15 text-slate-700 hover:bg-emerald-50 hover:text-forest transition"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-harvest px-1 text-[10px] font-extrabold text-forest-950">
                    {unread}
                  </span>
                )}
              </Link>
              <Link to="/dashboard" className={`nv-btn-primary !h-9 !py-0 ${tight ? "!px-3" : "!px-4"} !rounded-full`}>
                <Sprout className="h-4 w-4" /> Dashboard
              </Link>
              <Link
                to="/profile"
                className="inline-flex h-9 items-center gap-2 rounded-full border border-emerald-900/15 bg-white px-3 text-sm font-semibold text-forest hover:bg-emerald-50 transition"
              >
                <User className="h-4 w-4" />
                <span className="max-w-[100px] truncate">{user?.name?.split(" ")[0] || "Profile"}</span>
              </Link>
              <button
                type="button"
                onClick={() => { signOut(); navigate("/"); }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 transition"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-semibold text-slate-700 hover:text-forest whitespace-nowrap px-2">
                Log in
              </Link>
              <Link to="/register" className="nv-btn-primary !h-9 !py-0 !px-5 !rounded-full">
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <div className={`${compact ? "flex" : "flex lg:hidden"} items-center gap-2`}>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label="Select Language"
            className="rounded-lg border border-emerald-900/15 bg-emerald-50 px-2 py-1.5 text-xs font-bold text-forest notranslate"
          >
            {langs.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
          {signedIn && (
            <Link to="/notifications" className="relative p-2 rounded-lg border border-emerald-900/15 text-forest">
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute -top-1 -right-1 h-4 min-w-[16px] rounded-full bg-harvest text-[10px] font-bold flex items-center justify-center">{unread}</span>}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 rounded-lg border border-emerald-900/15 text-forest"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className={`${compact ? "" : "lg:hidden "}border-t border-emerald-900/10 bg-white px-4 py-4 space-y-2 max-h-[80vh] overflow-y-auto`}>
          {ALL_MOBILE_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                  isActive ? "bg-emerald-50 text-forest" : "text-slate-700 hover:bg-emerald-50"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-3 border-t border-emerald-900/10 flex flex-col gap-2">
            {signedIn ? (
              <>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="nv-btn-primary justify-center">Dashboard</Link>
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="nv-btn-outline justify-center">My Profile</Link>
                <button type="button" onClick={() => { signOut(); setMobileOpen(false); navigate("/"); }} className="rounded-xl border border-red-200 py-2.5 text-sm font-semibold text-red-600">Sign Out</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="nv-btn-outline justify-center">Log in</Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="nv-btn-primary justify-center">Get Started</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
