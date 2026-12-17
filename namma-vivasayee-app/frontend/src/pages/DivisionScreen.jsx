import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { logoFor } from "../data/content.js";
import WidgetSlideshow from "../components/WidgetSlideshow.jsx";
import {
  AServices,
  APrices,
  AFarmDash,
  ACow,
  AMillet,
  AMarket,
  ASack,
  ASchemes,
  AExpert,
  ACalc,
  ADirectory,
} from "../components/AgriIcons.jsx";
import { IArrow, IChevronD, ISearch, IShieldCheck, IPhone, ICalendar } from "../components/Icons.jsx";

export default function DivisionScreen() {
  const { t, base } = useI18n();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const isTa = base === "ta";

  const divisions = [
    {
      id: "horticulture",
      title: isTa ? "தோட்டக்கலைத் துறை" : "Horticulture Division",
      subtitle: isTa ? "பழங்கள், காய்கறிகள் & மலர்கள்" : "Fruits, Vegetables & Flowers Cultivation",
      desc: isTa
        ? "தோட்டக்கலை பயிர் சாகுபடி முறைகள், நடவுப் பொருட்கள் மற்றும் வழிகாட்டல்கள்."
        : "Production technologies, saplings, micro-irrigation guidance, and orchard management.",
      icon: AServices,
      color: "emerald",
      badge: isTa ? "வழிகாட்டல்" : "Advisory",
      to: "/farming",
      category: "farming",
      quickLinks: [
        { label: isTa ? "பயிர் வழிகாட்டி" : "Crop Guide", to: "/farming" },
        { label: isTa ? "விதைப்பு முறைகள்" : "Sowing Methods", to: "/farming" },
      ],
    },
    {
      id: "engineering",
      title: isTa ? "வேளாண் பொறியியல் பிரிவு" : "Agricultural Engineering & Machinery",
      subtitle: isTa ? "டிராக்டர், அறுவடை இயந்திரங்கள் வாடகை" : "Tractor, Harvester & Drone Rentals",
      desc: isTa
        ? "விவசாய கருவிகள், பவர் டில்லர்கள், டிராக்டர்கள் மற்றும் வாடகை முன்பதிவு சேவைகள்."
        : "Custom hiring centers, farm machinery booking, drone spraying, and post-harvest equipment.",
      icon: AFarmDash,
      color: "blue",
      badge: isTa ? "முன்பதிவு" : "Bookings",
      to: "/book-slot",
      category: "machinery",
      quickLinks: [
        { label: isTa ? "ஸ்லாட் முன்பதிவு" : "Book Slot", to: "/book-slot" },
        { label: isTa ? "எனது முன்பதிவுகள்" : "My Bookings", to: "/my-bookings" },
      ],
    },
    {
      id: "marketing",
      title: isTa ? "வேளாண் வணிகம் & சந்தைப்படுத்தல்" : "Agri Marketing & Market Yard",
      subtitle: isTa ? "உழவர் சந்தை & நேரடி விலை விபரம்" : "Mandi Prices, Direct Trading & Enquiries",
      desc: isTa
        ? "தமிழக ஒழுங்குமுறை விற்பனைக்கூடங்கள் மற்றும் தினசரி காய்கறி, தானிய விலை நிலவரங்கள்."
        : "Daily live mandi prices, commodity trends, direct buyers and trading yard connections.",
      icon: APrices,
      color: "amber",
      badge: isTa ? "நேரடி விலை" : "Live Mandi",
      to: "/sevai/prices",
      category: "market",
      quickLinks: [
        { label: isTa ? "சந்தை விலை" : "Live Prices", to: "/sevai/prices" },
        { label: isTa ? "விவசாய சந்தை" : "Marketplace", to: "/sevai/market" },
      ],
    },
    {
      id: "livestock",
      title: isTa ? "கால்நடை பராமரிப்பு & பால்வளம்" : "Animal Husbandry & Dairy Division",
      subtitle: isTa ? "கறவை மாடுகள், ஆடு & நாட்டுக்கோழி வளர்ப்பு" : "Cattle, Goat & Country Chicken Care",
      desc: isTa
        ? "கால்நடை பராமரிப்பு ஆலோசனைகள், தீவன மேலாண்மை, தடுப்பூசி அட்டவணை மற்றும் பண்ணை தீர்வுகள்."
        : "Veterinary practices, fodder production, breed improvement, and disease prevention.",
      icon: ACow,
      color: "teal",
      badge: isTa ? "பராமரிப்பு" : "Livestock",
      to: "/sevai/livestock",
      category: "allied",
      quickLinks: [
        { label: isTa ? "கால்நடை தகவல்கள்" : "Livestock Guide", to: "/sevai/livestock" },
        { label: isTa ? "மருத்துவ உதவி" : "Vet Assistance", to: "/sevai/ask" },
      ],
    },
    {
      id: "food_proc",
      title: isTa ? "உணவு பதப்படுத்துதல் & சிறுதானியங்கள்" : "Food Processing & Millets Wing",
      subtitle: isTa ? "பாரம்பரிய உணவுப் பொருட்கள் & மதிப்புக்கூட்டல்" : "Value Addition & Traditional Millets",
      desc: isTa
        ? "சிறுதானிய உற்பத்தி, பாரம்பரிய உணவு வகைகள், மதிப்புக்கூட்டல் தொழினுட்பங்கள் மற்றும் விற்பனை."
        : "Millet cultivation, preservation, cottage processing machines, and farmer-producer value products.",
      icon: AMillet,
      color: "orange",
      badge: isTa ? "மதிப்புக்கூட்டல்" : "Value Add",
      to: "/sevai/foods",
      category: "allied",
      quickLinks: [
        { label: isTa ? "உணவு வகைகள்" : "Millet Products", to: "/sevai/foods" },
        { label: isTa ? "சந்தை" : "Food Market", to: "/sevai/market" },
      ],
    },
    {
      id: "schemes",
      title: isTa ? "அரசு நலத்திட்டங்கள் பிரிவு" : "Government Schemes & Welfare",
      subtitle: isTa ? "மானியம், பயிர் காப்பீடு & கிசான் உதவி" : "Subsidies, PM-KISAN & Crop Insurance",
      desc: isTa
        ? "மத்திய, மாநில அரசுகளின் விவசாய மானிய திட்டங்கள், தகுதி வரம்புகள் மற்றும் விண்ணப்பிக்கும் முறைகள்."
        : "Central and Tamil Nadu State agriculture schemes, subsidies, solar pumps, and eligibility steps.",
      icon: ASchemes,
      color: "purple",
      badge: isTa ? "அரசு நிதி" : "Govt Aid",
      to: "/sevai/schemes",
      category: "welfare",
      quickLinks: [
        { label: isTa ? "அனைத்து திட்டங்கள்" : "All Schemes", to: "/sevai/schemes" },
        { label: isTa ? "நிபுணரிடம் கேளுங்கள்" : "Ask Details", to: "/sevai/ask" },
      ],
    },
    {
      id: "seeds_warehouse",
      title: isTa ? "விதை, உரம் & சேமிப்பு கிடங்கு" : "Seed, Fertilizer & Warehousing",
      subtitle: isTa ? "உர இருப்பு, சான்றளிக்கப்பட்ட விதைகள்" : "Fertilizer Stock, Cold Storage & Warehouses",
      desc: isTa
        ? "தொடக்க வேளாண் கூட்டுறவு கடன் சங்கங்கள், விதை இருப்புகள் மற்றும் அரசு சேமிப்பு கிடங்குகள்."
        : "Fertilizer availability tracker, certified seed stores, and cold storage warehouse locator.",
      icon: ASack,
      color: "green",
      badge: isTa ? "இருப்பு நிலை" : "Stock Tracker",
      to: "/sevai/stock",
      category: "supplies",
      quickLinks: [
        { label: isTa ? "இருப்பு பார்க்க" : "View Stocks", to: "/sevai/stock" },
        { label: isTa ? "விதை விவரம்" : "Seeds Guide", to: "/farming" },
      ],
    },
    {
      id: "extension_clinic",
      title: isTa ? "பயிர் மருத்துவம் & வேளாண் நிபுணர்கள்" : "Plant Clinic & Expert Consultation",
      subtitle: isTa ? "நோய் கண்டறிதல் & அறிவியல் பூர்வ தீர்வுகள்" : "Pest Diagnosis, Remedies & Agri Scientists",
      desc: isTa
        ? "பயிர் தாக்கும் நோய்கள், பூச்சி மேலாண்மை மற்றும் வேளாண் விஞ்ஞானிகளின் உடனடி ஆலோசனைகள்."
        : "Direct Q&A with agricultural extension scientists, crop disease doctor, and photo consultation.",
      icon: AExpert,
      color: "rose",
      badge: isTa ? "ஆலோசனை" : "Consultation",
      to: "/sevai/ask",
      category: "advisory",
      quickLinks: [
        { label: isTa ? "கேள்வி கேளுங்கள்" : "Ask Question", to: "/sevai/ask" },
        { label: isTa ? "பயிர் பாதுகாப்பு" : "Crop Protection", to: "/farming" },
      ],
    },
    {
      id: "calculators",
      title: isTa ? "வேளாண் கணக்கீட்டு பிரிவு" : "Agri Calculators & Planning Tools",
      subtitle: isTa ? "விதை, உரம், நீர் & மகசூல் கணிப்பான்" : "Fertilizer Doses, Seed Rate & Yield Calculator",
      desc: isTa
        ? "நிலப்பரப்பிற்கு தேவையான யூரியா, டி.ஏ.பி, பொட்டாஷ் அளவுகள் மற்றும் விதை அளவு கணக்கீட்டு கருவிகள்."
        : "Scientific dosage calculators for fertilizers, seed requirements, micro-nutrients, and harvest estimation.",
      icon: ACalc,
      color: "indigo",
      badge: isTa ? "கருவிகள்" : "Smart Tools",
      to: "/sevai/calculator",
      category: "tools",
      quickLinks: [
        { label: isTa ? "உர கணிப்பான்" : "Fertilizer Calc", to: "/sevai/calculator" },
        { label: isTa ? "விதை கணிப்பான்" : "Seed Rate Calc", to: "/sevai/calculator" },
      ],
    },
    {
      id: "directory",
      title: isTa ? "துறை அலுவலர்கள் & தொடர்பு விபரம்" : "Agri Directory & Extension Officers",
      subtitle: isTa ? "மாவட்ட, வட்டார அலுவலர்களின் எண்கள்" : "ADA, AO, KVK & Agri University Contacts",
      desc: isTa
        ? "மாவட்ட வேளாண்மை இணை இயக்குநர், வட்டார வேளாண் அலுவலர்கள் மற்றும் கே.வி.கே தொடர்பு முகவரிகள்."
        : "Directory of district joint directors, block agricultural officers, and Krishi Vigyan Kendra helpdesks.",
      icon: ADirectory,
      color: "cyan",
      badge: isTa ? "தொடர்பு" : "Directory",
      to: "/sevai/directory",
      category: "contacts",
      quickLinks: [
        { label: isTa ? "அலுவலர்கள் எண்" : "Officer Directory", to: "/sevai/directory" },
        { label: isTa ? "உதவி மையம்" : "Support", to: "/contact" },
      ],
    },
  ];

  const filterTabs = [
    { id: "all", label: isTa ? "அனைத்தும்" : "All Divisions" },
    { id: "farming", label: isTa ? "சாகுபடி" : "Cultivation" },
    { id: "machinery", label: isTa ? "இயந்திரங்கள்" : "Machinery" },
    { id: "market", label: isTa ? "சந்தை" : "Marketing" },
    { id: "allied", label: isTa ? "துணைத்தொழில்" : "Allied" },
    { id: "welfare", label: isTa ? "மானியம்" : "Subsidies" },
  ];

  const filtered = useMemo(() => {
    return divisions.filter((div) => {
      const matchCat = selectedCategory === "all" || div.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchQuery =
        !q ||
        div.title.toLowerCase().includes(q) ||
        div.subtitle.toLowerCase().includes(q) ||
        div.desc.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [divisions, selectedCategory, search]);

  const divisionSlides = [
    {
      image: "hd/gallery-fields-hd.jpg",
      tag: isTa ? "வேளாண் துறை" : "Agri Directorate",
      title: isTa ? "தமிழ்நாடு வேளாண்மை & தோட்டக்கலை இயக்ககம்" : "Directorate of Agriculture & Horticulture",
      sub: isTa ? "அனைத்து மாவட்ட, வட்டார வேளாண் மற்றும் தோட்டக்கலை விரிவாக்க சேவைகள்." : "Statewide extension offices, crop cultivation schemes, and horticulture guidance."
    },
    {
      image: "hd/farming-tractor-hd.jpg",
      tag: isTa ? "பொறியியல் பிரிவு" : "Agri Engineering",
      title: isTa ? "வேளாண் பொறியியல் & இயந்திரமயமாக்கல் பிரிவு" : "Agricultural Engineering & Custom Hiring",
      sub: isTa ? "டிராக்டர் வாடகை, அறுவடை இயந்திரங்கள் & பண்ணை உபகரணங்கள் சேவை." : "Machinery hiring, soil conservation, and post-harvest engineering units."
    },
    {
      image: "hd/gallery-dairy-hd.jpg",
      tag: isTa ? "கால்நடை பராமரிப்பு" : "Animal Husbandry",
      title: isTa ? "கால்நடை பராமரிப்பு & பால்வள மேம்பாட்டுப் பிரிவு" : "Animal Husbandry & Veterinary Care Division",
      sub: isTa ? "கறவை மாடுகள், ஆடு, நாட்டுக்கோழி பராமரிப்பு மற்றும் மருத்துவ உதவிகள்." : "Veterinary hospital clinics, vaccination schedules, and livestock advisory."
    },
    {
      image: "hd/farming-market-hd.jpg",
      tag: isTa ? "உணவு பதப்படுத்துதல்" : "Food Processing",
      title: isTa ? "உணவு பதப்படுத்துதல் & சிறுதானிய மேம்பாட்டுப் பிரிவு" : "Food Processing & Traditional Millets Division",
      sub: isTa ? "மதிப்புக் கூட்டும் தொழினுட்பங்கள், சிறுதானிய தயாரிப்பு & உழவர் சந்தை." : "Value addition technologies, cottage food machinery, and producer markets."
    }
  ];

  return (
    <div className="mobile-division-screen">
      {/* Slideshow at top of Division Screen */}
      <WidgetSlideshow slides={divisionSlides} ariaLabel="Division Slideshow" />

      {/* Hero Banner */}
      <div className="division-hero">
        <div className="division-hero__content">
          <span className="division-hero__pill">🌿 {isTa ? "தமிழ்நாடு வேளாண்மை" : "Agri Directorate"}</span>
          <h2>{isTa ? "உழவர்களுக்கான முதன்மைப் பிரிவுகள்" : "Key Agricultural Divisions"}</h2>
          <p>
            {isTa
              ? "விவசாய உற்பத்தி, இயந்திர வாடகை, சந்தைப்படுத்தல், மானியங்கள் மற்றும் தொழில்நுட்ப ஆலோசனைகளை ஒருங்கே பெறுங்கள்."
              : "Access cultivation guidance, machine hire, mandi prices, welfare subsidies, and expert clinics."}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="division-search-bar">
        <ISearch size={18} className="division-search-bar__icon" />
        <input
          type="search"
          placeholder={isTa ? "துறை அல்லது சேவையை தேடுக..." : "Search division or service..."}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="division-search-bar__input"
        />
        {search && (
          <button
            type="button"
            className="division-search-bar__clear"
            onClick={() => setSearch("")}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="division-tabs" role="tablist">
        {filterTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selectedCategory === tab.id}
            className={`division-tab ${selectedCategory === tab.id ? "is-active" : ""}`}
            onClick={() => setSelectedCategory(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Division Cards List */}
      <div className="division-grid">
        {filtered.map((div) => {
          const IconComponent = div.icon;
          return (
            <article key={div.id} className="division-card">
              <div className="division-card__header">
                <div className={`division-card__icon-box division-card__icon-box--${div.color}`}>
                  <IconComponent size={26} />
                </div>
                <div className="division-card__title-wrap">
                  <span className="division-card__badge">{div.badge}</span>
                  <h3 className="division-card__title">{div.title}</h3>
                  <small className="division-card__subtitle">{div.subtitle}</small>
                </div>
              </div>

              <p className="division-card__desc">{div.desc}</p>

              <div className="division-card__quick-links">
                {div.quickLinks.map((link, idx) => (
                  <Link key={idx} to={link.to} className="division-card__chip">
                    {link.label} →
                  </Link>
                ))}
              </div>

              <div className="division-card__footer">
                <Link to={div.to} className="division-card__cta">
                  <span>{isTa ? "பிரிவை பார்வையிடவும்" : "Open Division"}</span>
                  <IArrow size={14} />
                </Link>
              </div>
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="division-empty">
            <p>🔍 {isTa ? "துறைகள் எதுவும் பொருந்தவில்லை." : "No divisions found matching your search."}</p>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setSearch("");
                setSelectedCategory("all");
              }}
            >
              {isTa ? "மீட்டமைக்க" : "Reset Filters"}
            </button>
          </div>
        )}
      </div>

      {/* Bottom info banner */}
      <div className="division-bottom-banner">
        <div>
          <h4>{isTa ? "உதவி மையத்தை தொடர்பு கொள்ள வேண்டுமா?" : "Need Direct Assistance?"}</h4>
          <p>{isTa ? "வேளாண் துறை கட்டணமில்லா உதவி எண்: 1800-180-1551" : "Kisan Call Centre Toll-Free: 1800-180-1551"}</p>
        </div>
        <Link to="/contact" className="btn btn-yellow btn-sm">
          {isTa ? "தொடர்புக்கு" : "Contact"}
        </Link>
      </div>
    </div>
  );
}
