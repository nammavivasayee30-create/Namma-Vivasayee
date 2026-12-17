import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { CONTACT, logoFor } from "../data/content.js";
import { NAV } from "../data/nav.js";
import { SOCIAL } from "./AppHeader.jsx";

// Slim footer: brand and copyright, main links and social, and the administrator sign-in in the bottom-right corner.
const FOOTER_LINKS = ["/sevai", "/about", "/contact"];

export default function AppFooter() {
  const { t, base } = useI18n();
  return (
    <footer className="site-footer site-footer--slim">
      <div className="container sf">
        <Link to="/" className="sf__brand" aria-label="Namma Vivasayee — home">
          <img src={logoFor(base)} alt="" />
          <span>
            <span className="sf__en notranslate" translate="no">Namma Vivasayee</span>
            <span className="sf__ta notranslate" translate="no">நம்ம விவசாயி</span>
          </span>
        </Link>
        <nav className="sf__links" aria-label={t("footerLinks")}>
          {NAV.filter((n) => FOOTER_LINKS.includes(n.path)).map((n) => <Link key={n.path} to={n.path}>{t(n.key)}</Link>)}
          <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="notranslate" translate="no">{CONTACT.phone}</a>
        </nav>
        <div className="sf__social">
          {SOCIAL.map(({ href, label, icon: Icon }) => (
            <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label}><Icon size={16} /></a>
          ))}
        </div>
      </div>
      <div className="sf__bottom">
        <div className="container sf__bottom-inner">
          <span>{t("rights")} · {t("footerMadeFor")}</span>
        </div>
      </div>
    </footer>
  );
}
