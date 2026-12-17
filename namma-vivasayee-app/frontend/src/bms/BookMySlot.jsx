// Book My Slot: Category → Service → Product → product details + Request for a Slot.
// Routes: /book-slot, /book-slot/:catId, /book-slot/:catId/:svcId, /book-slot/:catId/:svcId/:prodId.
// Data: GET /api/vivasayam (each category carries its services and products); nothing here is made up.
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { localize, tx } from "../i18n/dict.js";
import { useVivasayamState } from "../api/vivasayam.js";
import { IArrow, IEye, ICalendar, IChevronL, IChevronR, ICheck, IPin, ISearch, IShieldCheck, IClock } from "../components/Icons.jsx";
import BookSlotDialog from "../pages/vivasayam/BookSlotDialog.jsx";
import WidgetSlideshow from "../components/WidgetSlideshow.jsx";
import { buildCatalog, categoryImage, priceLines, productHasPhoto, productImage, serviceImage } from "./catalog.js";
import "./bms.css";

// Text in the chosen language: hand-written Tamil fields first, then the translation dictionary (all five
// languages), then English.
const L = (o, lang) => localize(o, lang);
const ptitle = (p, lang) => (lang === "ta" && p.titleTa) || tx(p.title, lang);
const pfield = (p, k, lang) => (lang === "ta" && p[`${k}Ta`]) || tx(p[k] || "", lang);
const isUnavailable = (p) => p.isActive === false || /^unavailable$/i.test(p.availability || "");

function actionOf(p, t) {
  const k = String(p.optionType || "").toLowerCase();
  if (k.includes("rent")) return t("bmsActionRent");
  if (/buy|purchase|retail/.test(k)) return t("bmsActionBuy");
  if (k.includes("test")) return t("bmsActionTest");
  return t("bmsActionBook");
}

function Crumbs({ items }) {
  return (
    <nav className="bms-crumbs" aria-label="Breadcrumb">
      {items.map((x, i) => (
        <span key={x.label}>
          {i > 0 && <IChevronR size={13} />}
          {x.to ? <Link to={x.to}>{x.label}</Link> : <span aria-current="page">{x.label}</span>}
        </span>
      ))}
    </nav>
  );
}

function Head({ back, title, lead, image, icon, crumbs, step }) {
  const navigate = useNavigate();
  const { t } = useI18n();
  return (
    <header className="bms-head">
      <div className="bms-head__bar">
        {back && <button type="button" className="bms-back" onClick={() => navigate(back)} aria-label={t("bmsBack")}><IChevronL size={22} /></button>}
        <div className="bms-head__titles">
          <Crumbs items={crumbs} />
          <h1>{icon && <span className="bms-head__icon" aria-hidden="true">{icon}</span>}{title}</h1>
          {lead && <p>{lead}</p>}
        </div>
        {image && <img className="bms-head__img" src={image} alt="" />}
      </div>
      <ol className="bms-steps" aria-label={t("bmsSteps")}>
        {[t("bmsCategory"), t("bmsService"), t("bmsProduct"), t("bmsDetails")].map((s, i) => (
          <li key={s} className={i < step ? "is-done" : i === step ? "is-on" : ""}>{i < step ? <ICheck size={13} /> : <span>{i + 1}</span>} {s}</li>
        ))}
      </ol>
    </header>
  );
}

function Categories({ cats, lang }) {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const list = cats.filter((c) => {
    const x = `${L(c, lang).title} ${L(c, lang).description} ${c.en?.title} ${c.services.map((s) => `${L(s, lang).title} ${s.en?.title}`).join(" ")}`.toLowerCase();
    return !q.trim() || x.includes(q.trim().toLowerCase());
  });

  const bmsSlides = [
    {
      image: "hd/farming-tractor-hd.jpg",
      tag: lang === "ta" ? "வாடகை முன்பதிவு" : "Machinery Hire",
      title: lang === "ta" ? "டிராக்டர் & உழவு இயந்திரங்கள் வாடகை சேவை" : "Tractor & Farm Implements Rental",
      sub: lang === "ta" ? "உங்கள் கிராமத்திற்கே வந்து உழவு மற்றும் விதைப்பு பணிகளை முடிக்க முன்பதிவு செய்க." : "Rent high-performance 4WD tractors, rotavators and cultivators with verified operators."
    },
    {
      image: "hd/farming-drone-hd.jpg",
      tag: lang === "ta" ? "ட்ரோன் சேவை" : "Drone Spraying",
      title: lang === "ta" ? "துல்லிய வேளாண் ட்ரோன் தெளிப்பு சேவைகள்" : "Precision Drone Spraying Booking",
      sub: lang === "ta" ? "10 நிமிடத்தில் 1 ஏக்கர் பயிர்களுக்கு உரம் & பூச்சி மருந்து தெளிக்கும் நவீன முறை." : "Fast, uniform micro-droplet nutrient and biocontrol spraying per acre."
    },
    {
      image: "hd/farming-harvester-hd.jpg",
      tag: lang === "ta" ? "அறுவடை சேவைகள்" : "Harvester Hire",
      title: lang === "ta" ? "நவீன நெல் & தானிய அறுவடை இயந்திரங்கள்" : "Combine Harvester Machine Hire",
      sub: lang === "ta" ? "பயிர்களை சேதமின்றி அறுவடை செய்து சுத்தப்படுத்தி தரும் நவீன இயந்திரங்கள்." : "Multi-crop paddy, maize and pulse harvesters for quick seasonal harvests."
    },
    {
      image: "hd/farming-sowing-hd.jpg",
      tag: lang === "ta" ? "நாற்று நடுவு" : "Transplanting",
      title: lang === "ta" ? "இயந்திர நாற்று நடுவு & பண்ணை பணியாளர்கள்" : "Mechanical Paddy Transplanters & Labor Hire",
      sub: lang === "ta" ? "குறைந்த செலவில் நேர்த்தியான நாற்று நடுவு பணிகளுக்கு முன்பதிவு செய்க." : "Accurate seedling depth and spacing with mechanized riding transplanters."
    }
  ];

  return (
    <>
      <Head title={t("bmsTitle")} lead={t("bmsLead")} crumbs={[{ label: t("bmsTitle") }]} step={0} />
      {/* Slideshow at top of Book My Slot */}
      <WidgetSlideshow slides={bmsSlides} ariaLabel="Book My Slot Slideshow" />
      <div className="bms-search">
        <ISearch size={18} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("bmsSearchCat")} aria-label={t("bmsSearchCat")} />
      </div>
      <p className="bms-count">{t("bmsCatCount", { n: cats.length, s: cats.reduce((n, c) => n + c.services.length, 0), p: cats.reduce((n, c) => n + c.productCount, 0) })}</p>
      <div className="bms-grid bms-grid--cats">
        {list.map((c) => (
          <Link key={c.id} to={`/book-slot/${c.id}`} className="bms-card bms-cat" data-cat={c.id}>
            <span className="bms-card__media"><img src={categoryImage(c)} alt="" loading="lazy" /><span className="bms-cat__icon" aria-hidden="true">{c.icon}</span></span>
            <span className="bms-card__body">
              <strong>{L(c, lang).title}</strong>
              <small>{L(c, lang).description}</small>
              <span className="bms-card__meta">{(c.services.length === 1 ? t("bmsServiceOne") : t("bmsServicesN", { n: c.services.length }))} · {(c.productCount === 1 ? t("bmsProductOne") : t("bmsProductsN", { n: c.productCount }))}<IArrow size={14} /></span>
            </span>
          </Link>
        ))}
        {list.length === 0 && <p className="bms-empty">{t("searchNone")}</p>}
      </div>
    </>
  );
}

function Services({ cat, lang }) {
  const { t } = useI18n();
  const ct = L(cat, lang);
  return (
    <>
      <Head back="/book-slot" title={ct.title} lead={ct.description} icon={cat.icon} image={categoryImage(cat)} step={1}
        crumbs={[{ label: t("bmsTitle"), to: "/book-slot" }, { label: ct.title }]} />
      <h2 className="bms-h2">{t("bmsServicesIn", { name: ct.title })}</h2>
      <div className="bms-grid">
        {cat.services.map((s) => (
          <Link key={s.id} to={`/book-slot/${cat.id}/${s.id}`} className="bms-card bms-svc" data-svc={s.id}>
            <span className="bms-card__media"><img src={serviceImage(s, s.products, lang)} alt="" loading="lazy" /></span>
            <span className="bms-card__body">
              <strong>{L(s, lang).title}</strong>
              {L(s, lang).description || s.en?.description ? <small>{L(s, lang).description || s.en?.description}</small> : null}
              <span className="bms-card__meta">{(s.products.length === 1 ? t("bmsProductOne") : t("bmsProductsN", { n: s.products.length }))}<IArrow size={14} /></span>
            </span>
          </Link>
        ))}
        {cat.services.length === 0 && <p className="bms-empty">{t("bmsNoServices")}</p>}
      </div>
    </>
  );
}

function Products({ cat, svc, lang }) {
  const { t } = useI18n();
  const ct = L(cat, lang);
  const st = L(svc, lang);
  const [req, setReq] = useState(null);
  return (
    <>
      <Head back={`/book-slot/${cat.id}`} title={st.title} lead={st.description || svc.en?.description} image={serviceImage(svc, svc.products, lang)} step={2}
        crumbs={[{ label: t("bmsTitle"), to: "/book-slot" }, { label: ct.title, to: `/book-slot/${cat.id}` }, { label: st.title }]} />
      <h2 className="bms-h2">{t("bmsProductsIn", { name: st.title })}</h2>
      <div className="bms-grid">
        {svc.products.map((p) => {
          const to = `/book-slot/${cat.id}/${svc.id}/${p.id}`;
          const off = isUnavailable(p);
          return (
            <article key={p.id} className="bms-card bms-prod" data-prod={p.id}>
              <Link to={to} className="bms-card__media" tabIndex={-1} aria-hidden="true">
                <img src={productImage(p, svc, lang)} alt="" loading="lazy" />
                <span className={`bms-badge${off ? " is-off" : ""}`}>{off ? t("bmsUnavailableShort") : (tx(p.availability, lang) || t("bmsAvailable"))}</span>
                {p.optionType && <span className="bms-type">{actionOf(p, t)}</span>}
              </Link>
              <div className="bms-card__body">
                <Link to={to} className="bms-card__title"><strong>{ptitle(p, lang)}</strong></Link>
                {p.providerName && <small><IShieldCheck size={13} /> {p.providerName}</small>}
                {p.price ? <span className="bms-price"><b>{p.price}</b> {tx(p.priceUnit, lang)}</span> : <span className="bms-price">{t("bmsPriceOnRequest")}</span>}
                <div className="bms-actions">
                  <Link to={to} className="bms-act bms-act--view"><IEye size={17} /> {t("bmsViewDetails")}</Link>
                  <button type="button" className="bms-act bms-act--req" onClick={() => setReq(p)} disabled={off}><ICalendar size={17} /> {t("bmsRequestShort")}</button>
                </div>
              </div>
            </article>
          );
        })}
        {svc.products.length === 0 && <p className="bms-empty">{t("bmsNoProducts")}</p>}
      </div>
      {req && (
        <BookSlotDialog service={cat} bmsService={svc} products={svc.products} action={actionOf(req, t)}
          initialProduct={{ ...req, name: ptitle(req, lang) }} onClose={() => setReq(null)} />
      )}
    </>
  );
}

function Details({ cat, svc, p, lang }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ct = L(cat, lang);
  const st = L(svc, lang);
  const prices = priceLines(p, t, lang);
  const specs = pfield(p, "specifications", lang);
  const locs = Array.isArray(p.serviceLocations) ? p.serviceLocations.filter(Boolean) : String(p.serviceLocations || "").split(",").map((x) => x.trim()).filter(Boolean);
  const off = isUnavailable(p);
  const action = actionOf(p, t);
  return (
    <>
      <Head back={`/book-slot/${cat.id}/${svc.id}`} title={ptitle(p, lang)} step={3}
        crumbs={[{ label: t("bmsTitle"), to: "/book-slot" }, { label: ct.title, to: `/book-slot/${cat.id}` }, { label: st.title, to: `/book-slot/${cat.id}/${svc.id}` }, { label: ptitle(p, lang) }]} />
      <article className="bms-detail" data-detail={p.id}>
        <figure className="bms-detail__media">
          <img src={productImage(p, svc, lang)} alt={ptitle(p, lang)} />
          {!productHasPhoto(p) && <figcaption>{t("bmsIllustration")}</figcaption>}
        </figure>
        <div className="bms-detail__body">
          <p className="bms-detail__kicker">{ct.title} · {st.title}</p>
          <h2>{ptitle(p, lang)}</h2>
          {p.providerName && <p className="bms-detail__brand"><IShieldCheck size={16} /> {p.providerName}{p.providerInfo ? <small> — {p.providerInfo}</small> : null}</p>}
          <div className="bms-chips">
            <span className="bms-chip">{t("bmsType")}: {tx(p.optionType, lang) || "—"}</span>
            <span className={`bms-chip ${off ? "is-off" : "is-on"}`}>{t("bmsAvailability")}: {off ? t("bmsUnavailableShort") : (tx(p.availability, lang) || t("bmsAvailable"))}</span>
            {p.packSize && <span className="bms-chip">{t("bmsPackSize")}: {p.packSize}</span>}
          </div>
          <section className="bms-prices" aria-label={t("bmsPricing")}>
            <h3>{t("bmsPricing")}</h3>
            {prices.length ? prices.map((r) => (
              <div key={r.label} className="bms-prices__row"><span>{r.label}</span><strong>{r.value}{r.unit && <small> {r.unit}</small>}</strong></div>
            )) : <p className="bms-muted">{t("bmsPriceOnRequest")}</p>}
          </section>
          {pfield(p, "description", lang) && <section><h3>{t("bmsDescription")}</h3><p>{pfield(p, "description", lang)}</p></section>}
          {specs && (
            <section><h3>{t("bmsSpecs")}</h3>
              <ul className="bms-specs">{specs.split(/,\s+(?=[A-Z0-9₹])|;\s*/).filter(Boolean).map((x) => <li key={x}>{x}</li>)}</ul>
            </section>
          )}
          {pfield(p, "bookingRequirements", lang) && <section><h3>{t("bmsRequirements")}</h3><p><IClock size={15} /> {pfield(p, "bookingRequirements", lang)}</p></section>}
          {locs.length > 0 && <section><h3>{t("bmsCoverage")}</h3><p><IPin size={15} /> {locs.join(", ")}</p></section>}

          {/* Request for a Slot sits directly under this product's details. */}
          <div className="bms-request">
            <button type="button" className="btn btn-yellow btn-lg bms-request__btn" onClick={() => setOpen(true)} disabled={off}>
              <ICalendar size={19} /> {t("bmsRequestSlot")} — {action}
            </button>
            {off && <p className="bms-muted">{t("bmsUnavailable")}</p>}
          </div>
        </div>
      </article>
      {open && (
        <BookSlotDialog service={cat} bmsService={svc} products={svc.products} action={action}
          initialProduct={{ ...p, name: ptitle(p, lang) }} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

export default function BookMySlot() {
  const { base } = useI18n();
  const lang = base;
  const { data: viv, loading, error, retry } = useVivasayamState();
  const { catId, svcId, prodId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useI18n();
  const cats = useMemo(() => buildCatalog(viv), [viv]);

  // Older links (menus, search, home) pass { hash: "service/<category>" }.
  useEffect(() => {
    const h = location.state?.hash;
    const m = typeof h === "string" && h.match(/^service\/([^/]+)/);
    if (m && !catId) navigate(`/book-slot/${m[1]}`, { replace: true });
  }, [location.state, catId, navigate]);
  useEffect(() => { window.scrollTo(0, 0); }, [catId, svcId, prodId]);

  if (loading && !viv) {
    return (
      <div className="bms container">
        <p className="bms-muted bms-loading">{t("loading")}</p>
      </div>
    );
  }

  if (error && !viv) {
    return (
      <div className="bms container">
        <div className="bms-missing" style={{ textAlign: "center", padding: "40px 16px" }}>
          <p style={{ color: "#c62828", marginBottom: "16px", fontWeight: "600" }}>{error}</p>
          <button type="button" className="btn btn-green" onClick={retry}>
            {t("retry") || "Retry"}
          </button>
        </div>
      </div>
    );
  }

  if (!viv || !cats || cats.length === 0) {
    return (
      <div className="bms container">
        <div className="bms-missing" style={{ textAlign: "center", padding: "40px 16px" }}>
          <p>{t("bmsNotFound")}</p>
          <button type="button" className="btn btn-green" onClick={retry}>
            {t("retry") || "Retry"}
          </button>
        </div>
      </div>
    );
  }
  const cat = catId && cats.find((c) => c.id === catId);
  const svc = cat && svcId && cat.services.find((s) => s.id === svcId);
  const p = svc && prodId && svc.products.find((x) => x.id === prodId);
  const missing = (catId && !cat) || (svcId && !svc) || (prodId && !p);

  return (
    <div className="bms container">
      {missing ? (
        <div className="bms-missing">
          <p>{t("bmsNotFound")}</p>
          <Link className="btn btn-green" to={cat ? `/book-slot/${cat.id}` : "/book-slot"}>{t("bmsBackToList")}</Link>
        </div>
      ) : p ? <Details cat={cat} svc={svc} p={p} lang={lang} />
        : svc ? <Products cat={cat} svc={svc} lang={lang} />
          : cat ? <Services cat={cat} lang={lang} />
            : <Categories cats={cats} lang={lang} />}
    </div>
  );
}
