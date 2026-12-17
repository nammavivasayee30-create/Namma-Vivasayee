import { NavLink, useNavigate } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { ICalendar, IFlame, IGrid, IHome } from "./Icons.jsx";

const IPlus = (p) => (
  <svg width={p.size || 22} height={p.size || 22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 8v8M8 12h8" />
  </svg>
);

// Bottom tab bar for phones and the installed app (LinkedIn-style: Home, Trending, Post, Book Slot, Sevai).
// On the Vivasayam pages it shows on every screen size, because those pages use their own header.
export default function TabBar({ always = false }) {
  const { t } = useI18n();
  const { user, signedIn } = useAuth();
  const navigate = useNavigate();
  const canPost = signedIn && (user.role === "farmer" || user.role === "manufacturer");
  const post = () => navigate(signedIn ? "/trending" : "/auth", { state: canPost ? { upload: true } : signedIn ? {} : { from: "/trending" } });
  const tab = ({ isActive }) => `tabbar__tab${isActive ? " is-active" : ""}`;
  return (
    <nav className={`tabbar${always ? " tabbar--always" : ""}`} aria-label={t("menu")}>
      <NavLink to="/" end className={tab}><IHome size={21} /><span>{t("navHome")}</span></NavLink>
      <NavLink to="/trending" className={tab}><IFlame size={21} /><span>{t("tabTrending")}</span></NavLink>
      <button type="button" className="tabbar__tab" onClick={post}><IPlus size={22} /><span>{t("tabPost")}</span></button>
      <NavLink to="/book-slot" className={tab}><ICalendar size={21} /><span>{t("tabBook")}</span></NavLink>
      <NavLink to="/sevai" className={tab}><IGrid size={21} /><span>{t("tabSevai")}</span></NavLink>
    </nav>
  );
}
