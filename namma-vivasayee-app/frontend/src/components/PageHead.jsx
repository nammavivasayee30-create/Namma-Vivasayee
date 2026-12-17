import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { media } from "../data/content.js";
import { IChevronR } from "./Icons.jsx";

// Inner-page header in the LinkedIn page style: a white card with a photo cover strip, the page icon
// overlapping the cover, title, short lead, a breadcrumb back to Home and the page's main actions.
export default function PageHead({ icon: Icon, title, lead, image = "photo-paddy.jpg", children }) {
  const { t } = useI18n();
  return (
    <header className="phead">
      <div className="container">
        <div className="phead__card">
          <div className="phead__cover" style={{ backgroundImage: `url(${media(image)})` }} aria-hidden="true" />
          <div className="phead__body">
            {Icon && <span className="phead__icon"><Icon size={30} /></span>}
            <div className="phead__row">
              <div className="phead__text">
                <nav className="crumbs" aria-label={t("breadcrumb")}>
                  <Link to="/">{t("navHome")}</Link>
                  <IChevronR size={13} />
                  <span aria-current="page">{title}</span>
                </nav>
                <h1>{title}</h1>
                {lead && <p>{lead}</p>}
              </div>
              {children && <div className="phead__side">{children}</div>}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
