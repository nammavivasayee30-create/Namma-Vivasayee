import { useEffect, useState } from "react";
import { ASchemes } from "../../components/AgriIcons.jsx";
import { useLocation, useNavigate } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { sevaiAPI } from "../../api/sevai.js";
import { IChevronD, IClose, ISearch } from "../../components/Icons.jsx";
import SpeakButton from "../../components/SpeakButton.jsx";
import { localize, tx } from "../../i18n/dict.js";
import { localeOf } from "../../i18n/langs.js";

// A scheme's text in the app language: its own column for that language when the admin filled it, else the
// English text through the dictionary, else English.
export const schemeText = (sc, lang) => (sc[lang] && sc[lang].title ? { ...localize({ en: sc.en }, lang), ...sc[lang] } : localize({ en: sc.en }, lang));
import { DistrictSelect, SvPage, districtName } from "./common.jsx";
import { useSv } from "./strings.js";
import WidgetSlideshow from "../../components/WidgetSlideshow.jsx";

function ApplyDialog({ scheme, onClose, onDone }) {
  const { base } = useI18n();
  const s = useSv(base);
  const { user } = useAuth();
  const [f, setF] = useState({ name: user.name || "", phone: user.phone || "", district: "", land_acres: "", crop: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const r = await sevaiAPI.apply(scheme.id, { ...f, land_acres: f.land_acres === "" ? null : Number(f.land_acres) });
      onDone(r.application);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="modal">
      <form className="modal__box" role="dialog" aria-modal="true" aria-labelledby="apply-t" onSubmit={submit}>
        <div className="modal__top">
          <h2 id="apply-t">{schemeText(scheme, base).title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={s.cancel}><IClose /></button>
        </div>
        <p className="modal__lead">{s.appHelp}</p>
        <label className="field"><span>{s.appName}</span><input id="ap-name" value={f.name} onChange={set("name")} required /></label>
        <div className="field-row">
          <label className="field"><span>{s.appPhone}</span><input id="ap-phone" inputMode="numeric" maxLength={10} value={f.phone} onChange={set("phone")} required /></label>
          <label className="field"><span>{s.district}</span><DistrictSelect id="ap-d" value={f.district} onChange={(v) => setF((x) => ({ ...x, district: v }))} allLabel="—" required /></label>
        </div>
        <div className="field-row">
          <label className="field"><span>{s.appLand}</span><input id="ap-land" type="number" min="0" step="0.01" value={f.land_acres} onChange={set("land_acres")} /></label>
          <label className="field"><span>{s.appCrop}</span><input id="ap-crop" value={f.crop} onChange={set("crop")} /></label>
        </div>
        <label className="field"><span>{s.appNote}</span><textarea rows={2} value={f.note} onChange={set("note")} maxLength={500} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal__buttons">
          <button type="button" className="btn btn-outline" onClick={onClose}>{s.cancel}</button>
          <button type="submit" className="btn btn-green" disabled={busy}>{s.submit}</button>
        </div>
      </form>
    </div>
  );
}

// Government schemes & subsidies, with apply / register interest and application tracking.
export default function Schemes() {
  const { base, t } = useI18n();
  const s = useSv(base);
  const { signedIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [tab, setTab] = useState(location.state?.mine ? "mine" : "central");
  const [level, setLevel] = useState("central");
  const [q, setQ] = useState("");
  const [schemes, setSchemes] = useState([]);
  const [apps, setApps] = useState([]);
  const [open, setOpen] = useState(null);
  const [applying, setApplying] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => { sevaiAPI.schemes().then((r) => setSchemes(r.schemes || [])).catch(() => {}); }, []);
  const loadApps = () => (signedIn ? sevaiAPI.applications().then((r) => setApps(r.applications || [])).catch(() => {}) : null);
  useEffect(() => { loadApps(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [signedIn]);
  useEffect(() => { if (location.state?.mine) setTab("mine"); }, [location.key, location.state]);

  const apply = (sc) => (signedIn ? setApplying(sc) : navigate("/auth", { state: { from: "/sevai/schemes", gated: true } }));
  const stLabel = (st) => s[`st${st[0].toUpperCase()}${st.slice(1)}`];
  const shown = schemes.filter((sc) => (!level || (sc.level || "central") === level) && (!q.trim() || JSON.stringify(schemeText(sc, base)).toLowerCase().includes(q.trim().toLowerCase())));
  const checked = schemes.find((sc) => sc.checked_on)?.checked_on;

  const schemesSlides = [
    {
      image: "hd/farming-seeds-hd.jpg",
      tag: base === "ta" ? "மத்திய அரசு மானியம்" : "Central Scheme",
      title: base === "ta" ? "பிரதம மந்திரி கிசான் சம்மான் நிதி (PM-KISAN)" : "PM-KISAN Direct Income Support",
      sub: base === "ta" ? "விவசாயிகளுக்கு ஆண்டுதோறும் ₹6,000 நேரடி வங்கி நிதி உதவி திட்டம்." : "Annual direct income support of ₹6,000 for verified landholding agricultural families."
    },
    {
      image: "hd/gallery-farmer-hd.jpg",
      tag: base === "ta" ? "தமிழக அரசு திட்டம்" : "Tamil Nadu Scheme",
      title: base === "ta" ? "கலைஞரின் அனைத்து கிராம ஒருங்கிணைந்த வேளாண் வளர்ச்சி திட்டம்" : "All Village Integrated Agriculture Development",
      sub: base === "ta" ? "தரிசு நிலங்களை விளைநிலமாக மாற்றுதல், நுண்ணீர்ப் பாசனம் & பண்ணைக் குட்டைகள்." : "Fallow land reclamation, micro-irrigation subsidies and farm pond distribution."
    },
    {
      image: "hd/farming-solar-hd.jpg",
      tag: base === "ta" ? "சூரிய சக்தி மானியம்" : "Solar & Power",
      title: base === "ta" ? "முதலமைச்சரின் சூரிய சக்தி பம்புசெட் மானியத் திட்டம்" : "Chief Minister's Solar Powered Pumping System",
      sub: base === "ta" ? "70% அரசு மானியத்தில் விவசாயிகளுக்கு சோலார் மோட்டார் பம்புசெட் வழங்கும் திட்டம்." : "Up to 70% capital subsidy for off-grid stand-alone solar agricultural pumpsets."
    },
    {
      image: "hd/gallery-fields-hd.jpg",
      tag: base === "ta" ? "பயிர் காப்பீடு" : "Crop Insurance",
      title: base === "ta" ? "பிரதம மந்திரி பயிர் காப்பீட்டுத் திட்டம் (PMFBY)" : "Pradhan Mantri Fasal Bima Yojana (Crop Insurance)",
      sub: base === "ta" ? "இயற்கை சீற்றங்களால் ஏற்படும் பயிர் இழப்புகளுக்கு முழுமையான இழப்பீடு." : "Comprehensive risk coverage against non-preventable natural yield losses."
    }
  ];

  return (
    <SvPage icon={ASchemes} image="gallery-farmer.jpg" title={s.mSchemes} lead={s.mSchemesD}>
      {/* Slideshow at top of Schemes page */}
      <WidgetSlideshow slides={schemesSlides} ariaLabel="Schemes Slideshow" />

      {/* ---- Main tabs: Central / State / My Applications ---- */}
      <div className="chips sv-chips" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "central"} className="chip-btn" onClick={() => { setTab("central"); setLevel("central"); }}>
          🏛️ {t("schCentral")}
          <span className="chip-btn__count">{schemes.filter((sc) => (sc.level || "central") === "central").length}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === "state"} className="chip-btn" onClick={() => { setTab("state"); setLevel("state"); }}>
          🏢 {t("schState")}
          <span className="chip-btn__count">{schemes.filter((sc) => sc.level === "state").length}</span>
        </button>
        {signedIn && <button type="button" role="tab" aria-selected={tab === "mine"} className="chip-btn" onClick={() => setTab("mine")}>{s.myApplications} <span className="chip-btn__count">{apps.length}</span></button>}
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}

      {(tab === "central" || tab === "state") && (
        <>
          <div className="sv-filters">
            <label className="sv-search"><ISearch size={18} /><span className="sr-only">{t("schSearch")}</span>
              <input id="sch-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("schSearch")} />
            </label>
          </div>
          {checked && <p className="sv-meta">{t("schUpdated")} · {t("schChecked", { date: new Date(`${String(checked).slice(0, 10)}T00:00:00`).toLocaleDateString(localeOf(base), { day: "numeric", month: "long", year: "numeric" }) })}</p>}

          {/* Section heading */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "16px 0 12px 0" }}>
            <span style={{ fontSize: 24 }}>{tab === "central" ? "🏛️" : "🏢"}</span>
            <h2 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0, color: tab === "central" ? "#1a5276" : "#2e7d32" }}>
              {t(tab === "central" ? "schCentral" : "schState")}
              <span style={{ fontSize: "0.85rem", fontWeight: 400, marginLeft: 8, color: "#666" }}>({shown.length})</span>
            </h2>
          </div>

          <div className="sv-schemes">
            {shown.map((sc) => {
              const x = schemeText(sc, base);
              const isOpen = open === sc.id;
              return (
                <article key={sc.id} className={`sv-card sv-scheme${isOpen ? " is-open" : ""}`}>
                  <button type="button" className="sv-scheme__head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : sc.id)}>
                    <span>
                      <span className="sv-scheme__badges">
                        <span className={`sv-badge sv-badge--${sc.level || "central"}`}>{t(sc.level === "state" ? "schState" : "schCentral")}</span>
                        {sc.verify && <span className="sv-badge sv-badge--warn">{t("schCheck")}</span>}
                      </span>
                      <h3>{x.title}</h3>
                      <p>{x.summary}</p>
                      <small className="sv-muted">{tx(sc.department, base)}</small>
                    </span>
                    <IChevronD size={20} />
                  </button>
                  {isOpen && (
                    <div className="sv-scheme__body">
                      <dl>
                        {x.benefit && <div><dt>{t("schBenefit")}</dt><dd>{x.benefit}</dd></div>}
                        <div><dt>{s.eligibility}</dt><dd>{x.eligibility}</dd></div>
                        <div><dt>{s.documents}</dt><dd>{x.documents}</dd></div>
                        <div><dt>{s.howToApply}</dt><dd>{x.how}</dd></div>
                      </dl>
                      {x.note && <p className={sc.verify ? "sv-scheme__flag" : "sv-muted sv-small"}>{x.note}</p>}
                      {(sc.sources || []).length > 0 && (
                        <p className="sv-small sv-muted sv-scheme__src">{t("schSources")}: {sc.sources.map((u, i) => <a key={u} href={u} target="_blank" rel="noreferrer">[{i + 1}]</a>)}</p>
                      )}
                      <div className="sv-actions">
                        <button type="button" className="btn btn-green btn-sm" onClick={() => apply(sc)}>{s.applyHere}</button>
                        {sc.link && <a className="btn btn-outline btn-sm" href={sc.link} target="_blank" rel="noreferrer">{s.officialSite} ↗</a>}
                        <SpeakButton text={[x.title, x.summary, x.benefit && `${t("schBenefit")}: ${x.benefit}`, `${s.eligibility}: ${x.eligibility}`, `${s.howToApply}: ${x.how}`].filter(Boolean).join(". ")} />
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}

      {tab === "mine" && (apps.length === 0 ? <div className="empty">{s.noApplications}</div> : (
        <div className="sv-grid">
          {apps.map((a) => (
            <article key={a.id} className="sv-card sv-app">
              <div className="sv-app__top"><span className="mono">{a.id}</span><span className={`sv-status sv-status--${a.status}`}>{stLabel(a.status)}</span></div>
              <h3>{base === "ta" && a.scheme_ta ? a.scheme_ta : tx(a.scheme_en, base)}</h3>
              <p className="sv-muted">{a.name} · {districtName(a.district, base)}{a.crop ? ` · ${a.crop}` : ""}</p>
              {a.status_note && <p className="sv-small">{a.status_note}</p>}
              <p className="sv-muted sv-small">{new Date(a.created_at).toLocaleDateString(localeOf(base), { day: "numeric", month: "short", year: "numeric" })}</p>
            </article>
          ))}
        </div>
      ))}

      {applying && <ApplyDialog scheme={applying} onClose={() => setApplying(null)} onDone={(app) => { setApplying(null); setToast(`${s.submitted} ${app.id}`); loadApps(); setTab("mine"); }} />}
    </SvPage>
  );
}
