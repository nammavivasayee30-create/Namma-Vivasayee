import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { MODULES } from "../data/nav.js";
import { media } from "../data/content.js";
import { IArrow, IInfo, IShield, IGlobe, IScale, ISprout, ITractor, IBuilding, IUser } from "../components/Icons.jsx";
import PageHead from "../components/PageHead.jsx";

const VALUES = [["valTrust", "valTrustText", IShield], ["valLanguage", "valLanguageText", IGlobe], ["valFair", "valFairText", IScale], ["valSoil", "valSoilText", ISprout]];
const SERVE = [["utFarmer", "serveFarmer", ITractor], ["utManufacturer", "serveManufacturer", IBuilding], ["utGeneral", "serveGeneral", IUser]];

export default function AboutUs() {
  const { t } = useI18n();
  const { signedIn } = useAuth();
  return (
    <div className="page">
      <PageHead image="gallery-sunset.jpg" icon={IInfo} title={t("navAbout")} lead={t("aboutLead")} />
      <div className="container stack-xl page-body">

      <section className="about-split">
        <img src={media("gallery-farmer.jpg")} alt="" />
        <div className="stack-sm">
          <h2 className="h2">{t("ourMission")}</h2>
          <p>{t("missionText1")}</p>
          <p>{t("missionText2")}</p>
        </div>
      </section>

      <section className="stack">
        <h2 className="h2">{t("whoWeServe")}</h2>
        <div className="tiles tiles--3">
          {SERVE.map(([h, p, Icon]) => (
            <article key={h} className="tile"><span className="tile__icon" aria-hidden="true"><Icon size={26} /></span><h3>{t(h)}</h3><p>{t(p)}</p></article>
          ))}
        </div>
      </section>

      <section className="stack">
        <h2 className="h2">{t("whatYouCanDo")}</h2>
        <ul className="what-list">
          {MODULES.filter((m) => m.locked).map(({ path, key, descKey, icon: Icon }) => (
            <li key={path}><Icon size={22} /><span><strong>{t(key)}</strong> — {t(descKey)}</span></li>
          ))}
        </ul>
      </section>

      <section className="stack">
        <h2 className="h2">{t("ourValues")}</h2>
        <div className="tiles">
          {VALUES.map(([h, p, Icon]) => (
            <article key={h} className="tile"><span className="tile__icon" aria-hidden="true"><Icon size={26} /></span><h3>{t(h)}</h3><p>{t(p)}</p></article>
          ))}
        </div>
      </section>

      <section className="cta-band">
        <div>
          <h2>{signedIn ? t("aboutCtaIn") : t("aboutCtaOut")}</h2>
          <p>{t("aboutCtaLead")}</p>
        </div>
        <Link to={signedIn ? "/trending" : "/auth"} className="btn btn-green">{signedIn ? t("navTrending") : t("loginSignup")} <IArrow size={16} /></Link>
      </section>
      </div>
    </div>
  );
}
