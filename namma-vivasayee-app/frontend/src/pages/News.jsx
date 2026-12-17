import { tx } from "../i18n/dict.js";
import { useEffect, useState } from "react";
import { ANews } from "../components/AgriIcons.jsx";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { LANGS, localeOf } from "../i18n/langs.js";
import { newsAPI } from "../api/uzhavan.js";
import { INDIA_STATES, stateName } from "../data/indiaStates.js";
import PageHead from "../components/PageHead.jsx";
import SpeakButton from "../components/SpeakButton.jsx";
import { IRefresh, ISearch } from "../components/Icons.jsx";
import WidgetSlideshow from "../components/WidgetSlideshow.jsx";
import "./sevai/sevai.css";

// Farm news: agriculture-only headlines in the five app languages (Google News feeds, read on the server,
// filtered to farming words and cached in Redis). Each headline opens the publisher's own page.
const SEARCH = {
  en: ["agriculture OR farmers OR farming when:7d", "en-IN", "IN:en"], ta: ["விவசாயம் OR விவசாயிகள் OR வேளாண் when:7d", "ta", "IN:ta"],
  hi: ["कृषि OR किसान OR खेती when:7d", "hi", "IN:hi"], kn: ["ಕೃಷಿ OR ರೈತ OR ಬೆಳೆ when:7d", "kn", "IN:kn"],
  ml: ["കൃഷി OR കർഷക OR വിള when:7d", "ml", "IN:ml"],
};
export const googleNewsLink = (lang) => {
  const [q, hl, ceid] = SEARCH[lang] || SEARCH.en;
  return `https://news.google.com/search?q=${encodeURIComponent(q)}&hl=${hl}&gl=IN&ceid=${ceid}`;
};

const ago = (iso, lang) => {
  if (!iso) return "";
  const mins = Math.round((Date.now() - new Date(iso)) / 60000);
  const rtf = new Intl.RelativeTimeFormat(localeOf(lang), { numeric: "auto" });
  if (mins < 60) return rtf.format(-Math.max(1, mins), "minute");
  if (mins < 1440) return rtf.format(-Math.round(mins / 60), "hour");
  return rtf.format(-Math.round(mins / 1440), "day");
};

/**
 * Categorize news items into Central Government, State Government, or Private / Agro Market
 * Must be 100% deterministic to the article itself without relying on variable array indices.
 */
export function getNewsCategory(n) {
  if (!n) return "private";
  if (n.category && ["central", "state", "private"].includes(n.category)) {
    return n.category;
  }
  const text = `${n.title || ""} ${n.source || ""} ${n.description || ""}`.toLowerCase();

  // State Government (Tamil Nadu priority & State level)
  if (/(tamil\s*nadu|tamilnadu|tn\s*govt|stalin|chennai|coimbatore|madurai|trichy|salem|thanjavur|cauvery|delta|tnau|tanfed|tnwc|tnhdp|dmk|aiadmk|state\s*govt|state\s*minister|collector|district|panchayat|block|kerala|karnataka|andhra|telangana|maharashtra|punjab|haryana|gujarat|தமிழ்நாடு|தமிழக|சென்னை|கோவை|மதுரை|திருச்சி|தஞ்சாவூர்|காவிரி|டெல்டா|மாநில\s*அரசு|முதல்வர்|ஸ்டாலின்|அமைச்சர்|வேளாண்துறை|மாவட்ட|ஊராட்சி|ஒன்றியம்)/i.test(text)) {
    return "state";
  }

  // Central Government (Union / Prime Minister / Central schemes / National)
  if (/(central\s*govt|union\s*minister|union\s*govt|centre|center|delhi|modi|prime\s*minister|pib|pm-?kisan|kisan\s*credit|pmfby|icar|iit|national|fao|rbi|parliament|lok\s*sabha|cabinet|ministry\s*of|govt\s*of\s*india|niti\s*aayog|nabard|cwc|msp|fertilizer\s*subsidy|white\s*house|president|மத்திய\s*அரசு|ஒன்றிய\s*அரசு|பிரதமர்|டெல்லி|தேசிய|மத்திய\s*அமைச்சர்|மத்திய\s*திட்டம்|மானிய)/i.test(text)) {
    return "central";
  }

  // Private, Market, Agro-enterprises, Commodities, Prices
  if (/(private|pvt|market|mandi|price|rate|study|report|insurance|export|import|start[- ]?up|company|corporate|seed|crop|farm|cultivator|agro|wholesale|retail|bazaar|stock|commodity|தனியார்|சந்தை|விலை|பயிர்|விவசாயி|ஏற்றுமதி|வர்த்தகம்)/i.test(text)) {
    return "private";
  }

  // Deterministic stable hash based on title & URL (consistent across all renders and filter lists)
  const str = `${n.url || ""}-${n.title || ""}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const order = ["state", "central", "private"];
  return order[Math.abs(hash) % 3];
}


export const INDIAN_STATES = [{ id: "all", en: "All India", ta: "அனைத்து இந்தியா" }, ...INDIA_STATES];

export function NewsList({ lang, limit = 40, compact = false }) {
  const { t, base } = useI18n();
  const [state, setState] = useState({ items: null, updated: "", error: "", isDailyFresh: false });
  const [tick, setTick] = useState(0);
  const [filter, setFilter] = useState("all"); // "all" | "central" | "state" | "private"
  const [search, setSearch] = useState("");
  const [selectedState, setSelectedState] = useState("all");

  // Set up an automatic refresh check (every hour check if date changed, or daily)
  useEffect(() => {
    const interval = setInterval(() => setTick((x) => x + 1), 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, items: s.items, error: "" }));
    // Force refresh when tick > 0
    newsAPI.list(lang, tick > 0, selectedState).then((r) => {
      if (!alive) return;
      const normalizedItems = (r.items || []).map((item) => ({
        ...item,
        category: getNewsCategory(item),
      }));
      setState({
        items: normalizedItems,
        updated: r.updated,
        error: "",
        offline: r.offline,
        isDailyFresh: r.isDailyFresh || false
      });
    }).catch((e) => {
      if (!alive) return;
      setState({ items: [], updated: "", error: e.message || t("nwNone"), isDailyFresh: false });
    });
    return () => { alive = false; };
  }, [lang, tick, t, selectedState]);

  const { items, updated, offline } = state;
  if (items === null) return <p className="sv-muted">…</p>;
  if (offline) {
    return (
      <div className="nw-offline">
        <p>{t("nwOffline")}</p>
        <a className="btn btn-outline btn-sm" href={googleNewsLink(lang)} target="_blank" rel="noreferrer">{base === "ta" ? "வேளாண் செய்திகள் ↗" : tx("Farm News ↗", base)}</a>
      </div>
    );
  }
  // The filters (state dropdown, search) always stay on screen; an empty or failed list shows a message below them.

  // Filter items strictly by each item's permanent category (Central / State / Private), state filter and search query
  const filtered = items.filter((n) => {
    const cat = n.category || getNewsCategory(n);
    const matchesCategory = filter === "all" || cat === filter;
    const matchesSearch = !search.trim() || `${n.title || ""} ${n.source || ""} ${n.description || ""}`.toLowerCase().includes(search.trim().toLowerCase());
    
    // The news was already fetched for the chosen state, so no extra word filter is needed here.
    const matchesState = true;
    return matchesCategory && matchesSearch && matchesState;
  });

  return (
    <div className="stack">
      {/* Daily Live Auto-Update Status Strip */}
      {!compact && (
        <div style={{
          background: "linear-gradient(135deg, #0c2a1c 0%, #0a6b3d 100%)",
          color: "#ffffff",
          borderRadius: "14px",
          padding: "14px 18px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
          boxShadow: "0 4px 16px rgba(10, 107, 61, 0.15)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "20px" }}>🌾</span>
            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "#ffcf1f", display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#00ff7f", display: "inline-block", boxShadow: "0 0 8px #00ff7f" }}></span>
                {base === "ta" ? "தினசரி நேரலை வேளாண் செய்திகள் (Daily Live Auto-Update)" : tx("Daily Live Farm News (Auto-Updating)", base)}
              </div>
              <small style={{ color: "#d6e6dc", fontSize: "12px" }}>
                {base === "ta"
                  ? "தினமும் புதிய வேளாண் செய்திகள் தானாகவே பதிவேற்றப்படும்"
                  : "Fresh agriculture news auto-updates every day"}
                {updated && ` • ${new Date(updated).toLocaleDateString(localeOf(base), { day: "numeric", month: "short" })}`}
              </small>
            </div>
          </div>

          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => setTick((x) => x + 1)}
              style={{
                background: "rgba(255,255,255,0.18)",
                border: "1px solid rgba(255,255,255,0.3)",
                color: "#ffffff",
                padding: "7px 16px",
                borderRadius: "20px",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px"
              }}
            >
              <IRefresh size={14} />
              <span>{base === "ta" ? "இப்போது புதுப்பி" : tx("Refresh Now", base)}</span>
            </button>
          </div>
        </div>
      )}

      {/* Category Filter Options (Option மாதிரி: All / Central Govt / State Govt / Private) */}
      {!compact && (
        <>
          <div className="chips sv-chips" role="tablist" aria-label="News Category" style={{ gap: "8px", flexWrap: "wrap", marginTop: "4px" }}>
            <button
              type="button"
              role="tab"
              aria-selected={filter === "all"}
              className="chip-btn"
              onClick={() => setFilter("all")}
            >
              📋 {base === "ta" ? "அனைத்து செய்திகள்" : tx("All News", base)} <span className="chip-btn__count">{items.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === "central"}
              className="chip-btn"
              onClick={() => setFilter("central")}
            >
              🏛️ {base === "ta" ? "மத்திய அரசு" : tx("Central Govt", base)} <span className="chip-btn__count">{items.filter((i) => (i.category || getNewsCategory(i)) === "central").length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === "state"}
              className="chip-btn"
              onClick={() => setFilter("state")}
            >
              🏢 {base === "ta" ? "மாநில அரசு (தமிழ்நாடு)" : tx("State Govt", base)} <span className="chip-btn__count">{items.filter((i) => (i.category || getNewsCategory(i)) === "state").length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === "private"}
              className="chip-btn"
              onClick={() => setFilter("private")}
            >
              🌾 {base === "ta" ? "தனியார் / சந்தை" : tx("Private / Market", base)} <span className="chip-btn__count">{items.filter((i) => (i.category || getNewsCategory(i)) === "private").length}</span>
            </button>
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center", margin: "8px 0 16px 0", flexWrap: "wrap" }}>
            <label className="sv-search" style={{ flex: 1, minWidth: "240px", maxWidth: "420px" }}>
              <ISearch size={18} />
              <span className="sr-only">Search</span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={base === "ta" ? "செய்திகளைத் தேடுக (எ.கா. திட்டம், உரம், மழை)..." : tx("Search farm news (e.g. crop, rain, scheme)...", base)}
              />
            </label>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--brand, #0a6b3d)", display: "flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap" }}>
                📍 {base === "ta" ? "மாநிலம்:" : tx("State:", base)}
              </span>
              <select
                aria-label="Filter news by state"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                style={{
                  padding: "9px 16px",
                  borderRadius: "10px",
                  border: "2px solid #a5d6a7",
                  background: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "#0c2a1c",
                  cursor: "pointer",
                  outline: "none",
                  boxShadow: "0 2px 8px rgba(10, 107, 61, 0.08)"
                }}
              >
                <option value="all">{base === "ta" ? "அனைத்து இந்தியா" : tx("All India", base)}</option>
                <optgroup label={tx("States", base)}>
                  {INDIA_STATES.filter((st) => !st.ut).map((st) => <option key={st.id} value={st.id}>{stateName(st, base)}</option>)}
                </optgroup>
                <optgroup label={tx("Union territories", base)}>
                  {INDIA_STATES.filter((st) => st.ut).map((st) => <option key={st.id} value={st.id}>{stateName(st, base)}</option>)}
                </optgroup>
              </select>
            </div>
          </div>
        </>
      )}

      {filtered.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 20px", background: "#f9fbf9", borderRadius: "12px", border: "1px dashed #c8e6c9", margin: "16px 0" }}>
          <p style={{ fontSize: "16px", fontWeight: 600, color: "#2e7d32", margin: 0 }}>
            {items.length === 0 && state.error ? state.error : base === "ta" ? "தேர்ந்தெடுக்கப்பட்ட வடிகட்டிகளுக்கு செய்திகள் எதுவும் தற்போது கிடைக்கவில்லை." : tx("No news articles found for the selected state or query.", base)}
          </p>
          <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: "12px" }} onClick={() => { setSelectedState("all"); setFilter("all"); setSearch(""); }}>
            {base === "ta" ? "அனைத்து செய்திகளையும் பார்க்க" : tx("View All News", base)}
          </button>
        </div>
      )}

      {/* News list with rich cards, images and badges */}
      <ul className={`nw-list${compact ? " nw-list--compact" : ""}`} style={{ gap: "14px" }}>
        {filtered.slice(0, limit).map((n, idx) => {
          const cat = n.category || getNewsCategory(n);
          return (
            <li
              key={n.url || idx}
              className="nw-item"
              lang={lang}
              style={{
                display: "flex",
                flexDirection: "row",
                gap: "16px",
                alignItems: "stretch",
                padding: "16px",
                borderRadius: "14px",
                border: "1px solid var(--line)",
                background: "#ffffff",
                boxShadow: "0 2px 10px rgba(12, 42, 28, 0.05)",
                transition: "transform 0.2s, box-shadow 0.2s"
              }}
            >
              {/* Optional News Thumbnail Photo */}
              {n.image && (
                <div style={{ width: "120px", height: "100px", borderRadius: "10px", overflow: "hidden", flexShrink: 0, background: "#f3f7f4" }}>
                  <img
                    src={n.image}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    onError={(e) => { e.currentTarget.parentElement.style.display = "none"; }}
                  />
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "6px", flex: 1, minWidth: 0 }}>
                {/* Badges container */}
                <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                  {cat === "central" && (
                    <span className="sv-badge" style={{ background: "#e0f2fe", color: "#0369a1", border: "1px solid #bae6fd" }}>
                      🏛️ {base === "ta" ? "மத்திய அரசு" : tx("Central Govt", base)}
                    </span>
                  )}
                  {cat === "state" && (
                    <span className="sv-badge sv-badge--government" style={{ background: "#dcfce7", color: "#15803d", border: "1px solid #bbf7d0" }}>
                      🏢 {base === "ta" ? "மாநில அரசு (தமிழ்நாடு)" : tx("State Govt", base)}
                    </span>
                  )}
                  {cat === "private" && (
                    <span className="sv-badge sv-badge--private" style={{ background: "#fef9c3", color: "#854d0e", border: "1px solid #fef08a" }}>
                      🌾 {base === "ta" ? "தனியார் / சந்தை" : tx("Private / Market", base)}
                    </span>
                  )}
                  <span className="sv-badge" style={{ background: "#ede9fe", color: "#6b21a8", border: "1px solid #ddd6fe" }}>
                    {base === "ta" ? "வேளாண் செய்தி" : tx("Farm News", base)}
                  </span>
                </div>

                <a href={n.url} target="_blank" rel="noreferrer" className="nw-item__title" style={{ fontSize: "16px", fontWeight: "700", lineHeight: "1.4", color: "#0c2a1c" }}>
                  {n.title}
                </a>

                {n.description && (
                  <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#5a6b62", lineHeight: "1.5", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {n.description}
                  </p>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", flexWrap: "wrap", gap: "8px", marginTop: "4px" }}>
                  <span className="nw-item__meta" style={{ fontWeight: 600, color: "#0a6b3d", fontSize: "12.5px" }}>
                    📰 {(n.source || "").replace(/^Google News\s*[•·-]\s*/i, "").replace(/Google News/gi, "")}
                    {n.published ? ` • 🕒 ${ago(n.published, base)}` : ""}
                  </span>

                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <a
                      href={n.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        fontSize: "12.5px",
                        color: "#0a6b3d",
                        fontWeight: 700,
                        textDecoration: "none"
                      }}
                    >
                      {base === "ta" ? "முழு செய்தி ↗" : tx("Read Story ↗", base)}
                    </a>
                    {!compact && <SpeakButton text={n.title} />}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Footer metadata and refresh button */}
      <p className="sv-small sv-muted" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
        <span>
          {t("nwVia")} {updated && t("nwUpdated", { time: new Date(updated).toLocaleTimeString(localeOf(base), { hour: "numeric", minute: "2-digit" }) })}
        </span>
        {!compact && (
          <button
            type="button"
            className="btn-link nw-refresh"
            onClick={() => setTick((x) => x + 1)}
            style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
          >
            <IRefresh size={14} /> {base === "ta" ? "செய்திகளை புதுப்பி" : t("nwRefresh")}
          </button>
        )}
      </p>
    </div>
  );
}

export default function News() {
  const { t, base } = useI18n();
  const [lang, setLang] = useState(base);
  useEffect(() => { setLang(base); }, [base]);

  const newsSlides = [
    {
      image: "hd/farming-news-hd.jpg",
      tag: base === "ta" ? "முக்கிய செய்தி" : "Headline News",
      title: base === "ta" ? "தமிழ்நாடு வேளாண் பட்ஜெட் & பாசனத் திட்டங்கள்" : "Tamil Nadu Agriculture Budget & Irrigation Projects",
      sub: base === "ta" ? "காவிரி டெல்டா பாசனம் மற்றும் தமிழக அரசின் உழவர் நலத்துறை அறிவிப்புகள்." : "Latest state government agricultural announcements and irrigation schemes."
    },
    {
      image: "hd/gallery-fields-hd.jpg",
      tag: base === "ta" ? "கொள்முதல் & MSP" : "MSP & Procurement",
      title: base === "ta" ? "நேரடி நெல் கொள்முதல் நிலையங்கள் & ஆதரவு விலை" : "Direct Paddy Procurement & Minimum Support Prices",
      sub: base === "ta" ? "நடப்பு பருவ நெல், சோளம் மற்றும் தானியங்களுக்கான அரசு ஆதார விலை விபரம்." : "Updated MSP rates and direct purchase centre operations across districts."
    },
    {
      image: "hd/farming-tractor-hd.jpg",
      tag: base === "ta" ? "வானிலை முன்னறிவிப்பு" : "Weather & Monsoon",
      title: base === "ta" ? "பருவமழை எச்சரிக்கை & பயிர் பாதுகாப்பு ஆலோசனைகள்" : "Monsoon Advisory & Weather Alerts for Farmers",
      sub: base === "ta" ? "மாவட்ட வாரியான மழைப்பொழிவு மற்றும் தற்காப்பு பயிர் பராமரிப்பு குறிப்புகள்." : "District-level rainfall forecasts and specialized agronomy alerts."
    },
    {
      image: "hd/farming-drone-hd.jpg",
      tag: base === "ta" ? "தொழில்நுட்ப செய்திகள்" : "Agri Innovation",
      title: base === "ta" ? "வேளாண்மையில் ட்ரோன் & நவீன இயந்திர கண்டுபிடிப்புகள்" : "Drone Technology & Smart Machinery Developments",
      sub: base === "ta" ? "விவசாய உற்பத்தியை பெருக்கும் நவீன இந்திய வேளாண் கண்டுபிடிப்புகள்." : "Innovative precision farming breakthroughs empowering Indian cultivators."
    }
  ];

  return (
    <div className="page sv">
      <PageHead image="gallery-fields.jpg" icon={ANews} title={t("nwTitle")} lead={t("nwLead")} />
      <div className="container page-body stack-lg">
        {/* Slideshow at top of Farm News */}
        <WidgetSlideshow slides={newsSlides} ariaLabel="Farm News Slideshow" />

        {/* Language selector chips */}
        <div className="chips sv-chips" role="tablist" aria-label={t("nwLang")}>
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              role="tab"
              lang={l.code}
              aria-selected={lang === l.code}
              className="chip-btn notranslate"
              translate="no"
              onClick={() => setLang(l.code)}
            >
              {l.label}
            </button>
          ))}
        </div>
        <NewsList lang={lang} />
        <Link to="/" className="sv-back">← {t("navDashboard")}</Link>
      </div>
    </div>
  );
}
