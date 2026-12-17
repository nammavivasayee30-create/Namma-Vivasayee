import { useI18n } from "../i18n/I18nContext.jsx";
import { logoFor, media } from "../data/content.js";
import { ICalendar, IFlame, IId, IShield } from "./Icons.jsx";

// Photo panel beside the sign-in / sign-up forms.
export default function AuthAside() {
  const { t, base } = useI18n();
  const points = [
    { icon: IId, text: t("asideId") },
    { icon: IFlame, text: t("asideTrending") },
    { icon: ICalendar, text: t("asideBook") },
    { icon: IShield, text: t("asideOtp") },
  ];
  return (
    <aside className="auth-aside" style={{ backgroundImage: `url(${media("gallery-farmer.jpg")})` }}>
      <div className="auth-aside__shade" aria-hidden="true" />
      <div className="auth-aside__inner">
        <div className="auth-aside__brand">
          <img className="auth-aside__logo" src={logoFor(base)} alt="" />
          <span className="auth-aside__name notranslate" translate="no">{base === "ta" ? "நம்ம விவசாயி" : "Namma Vivasayee"}</span>
        </div>
        <p className="eyebrow eyebrow--light">{t("asideEyebrow")}</p>
        <h2>{t("asideTitle")}</h2>
        <ul>
          {points.map(({ icon: Icon, text }) => <li key={text}><span><Icon size={18} /></span>{text}</li>)}
        </ul>
      </div>
    </aside>
  );
}
