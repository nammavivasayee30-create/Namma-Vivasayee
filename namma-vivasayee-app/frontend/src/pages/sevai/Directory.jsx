import { useEffect, useState } from "react";
import { ADirectory, AOfficer, ACow, AMarket, ASprout } from "../../components/AgriIcons.jsx";
import { useLocation } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { tx } from "../../i18n/dict.js";
import { localeOf } from "../../i18n/langs.js";
import { directoryAPI } from "../../api/uzhavan.js";
import SpeakButton from "../../components/SpeakButton.jsx";
import { IMapPin, IPhone, IWhatsapp } from "../../components/Icons.jsx";
import { DistrictSelect, SvPage, districtName } from "./common.jsx";
import VillageOfficerLive from "./VillageOfficerLive.jsx";

// Contacts & information (Uzhavan: officer contact and visit schedule, veterinary doctors, FPO products,
// reservoir levels, organic sellers). Entries are kept by the admin team; starting entries are marked "Sample".
const KINDS = [["officer", "drOfficers"], ["vet", "drVets"], ["fpo", "drFpo"], ["reservoir", "drReservoirs"], ["organic", "drOrganic"]];

export default function Directory() {
  const { t, base } = useI18n();
  const location = useLocation();
  const [kind, setKind] = useState(location.state?.kind || "officer");
  const [district, setDistrict] = useState("");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    setRows(null);
    directoryAPI.list({ kind, district }).then((r) => alive && setRows(r.entries || [])).catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [kind, district]);
  const anySample = (rows || []).some((r) => r.sample);
  const day = (d) => (d ? new Date(d).toLocaleDateString(localeOf(base), { day: "numeric", month: "short", year: "numeric" }) : "");

  return (
    <SvPage icon={ADirectory} image="gallery-tribal.jpg" title={t("drTitle")} lead={t("drLead")}>
      {kind !== "officer" && (
        <div className="chips sv-chips" role="tablist">
          {KINDS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={kind === k} className="chip-btn" onClick={() => setKind(k)}>{t(l)}</button>)}
        </div>
      )}

      {/* Official Government Uzhavan Web (TN Agrisnet / UATT 2.0) Live Village Officer Finder */}
      {kind === "officer" && <VillageOfficerLive selectedDistrictName={district} />}

      {kind !== "reservoir" && kind !== "officer" && (
        <div className="sv-filters" style={{ margin: "4px 0" }}>
          <label className="field sv-select" style={{ maxWidth: 360, width: "100%", margin: 0 }}>
            <span>{t("mdDistrict")}</span>
            <DistrictSelect id="dr-d" value={district} onChange={setDistrict} allLabel={t("mdAllDistricts")} />
          </label>
        </div>
      )}
      {kind === "vet" && <a className="sv-card lv-helpline" href="tel:1962"><IPhone size={22} /><strong>{t("lvHelpline")}</strong></a>}
      {kind !== "officer" && anySample && <p className="es-note">{t("drSampleNote")}</p>}
      {kind !== "officer" && error && <p className="error">{error}</p>}
      {kind !== "officer" && rows && rows.length === 0 && <div className="empty">{t("drNone")}</div>}
      {kind !== "officer" && <div className="sv-grid dr-grid">
        {(rows || []).map((r) => {
          const d = r.data || {};
          const say = [d.name, d.role && tx(d.role, base), d.place, d.visit_days && `${t("drVisits")}: ${d.visit_days}`].filter(Boolean).join(". ");
          return (
            <article key={r.id} className="sv-card dr-card">
              <div className="dr-card__top">
                <div className="dr-card__header">
                  <div className="dr-avatar-wrapper" style={{ position: "relative", width: "52px", height: "52px", flexShrink: 0 }}>
                    {d.photo && (
                      <img
                        src={d.photo}
                        alt={d.name}
                        className="dr-avatar"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", zIndex: 2 }}
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    )}
                    <div className="dr-avatar dr-avatar--icon" style={{ width: "100%", height: "100%" }}>
                      {kind === "officer" && <AOfficer size={26} />}
                      {kind === "vet" && <ACow size={26} />}
                      {kind === "fpo" && <AMarket size={26} />}
                      {kind === "organic" && <ASprout size={26} />}
                      {kind === "reservoir" && <span style={{ fontSize: "22px" }}>💧</span>}
                    </div>
                  </div>
                  <div className="dr-card__titles">
                    <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap", marginBottom: "4px" }}>
                      {kind === "officer" && <span className="sv-badge sv-badge--government">🏛️ {base === "ta" ? "வேளாண் அலுவலர்" : "Agri Officer"}</span>}
                      {kind === "vet" && <span className="sv-badge sv-badge--government">🩺 {base === "ta" ? "கால்நடை மருத்துவர்" : "Vet Doctor"}</span>}
                      {kind === "fpo" && <span className="sv-badge sv-badge--cooperative">🛒 {base === "ta" ? "உழவர் சந்தை / FPO" : "Farmers Market"}</span>}
                      {kind === "organic" && <span className="sv-badge sv-badge--private" style={{ background: "#ecfdf5", color: "#047857", border: "1px solid #a7f3d0" }}>🌿 {base === "ta" ? "இயற்கை அங்காடி" : "Organic Store"}</span>}
                      {kind === "reservoir" && <span className="sv-badge" style={{ background: "#e0f2fe", color: "#0369a1", border: "1px solid #bae6fd" }}>💧 {base === "ta" ? "அணை" : "Dam"}</span>}
                      {r.district && <span className="sv-badge" style={{ background: "#f3f4f6", color: "#374151" }}>📍 {districtName(r.district, base)}</span>}
                    </div>
                    <h3>{d.name}</h3>
                    {d.role && <p className="dr-role">{tx(d.role, base)}</p>}
                  </div>
                </div>
                {r.sample && <span className="sv-badge sv-badge--sample">{t("drSample")}</span>}
              </div>
              {(d.place || r.district) && (
                <p className="sv-muted">
                  <a
                    href={d.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${d.place || d.name}, ${r.district ? r.district + ", " : ""}Tamil Nadu`)}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: "var(--muted)", textDecoration: "none", display: "inline-flex", alignItems: "flex-start", gap: "4px" }}
                    title={base === "ta" ? "Google Maps-ல் பார்க்க" : "Open in Google Maps"}
                  >
                    <IMapPin size={14} style={{ marginTop: "3px", flexShrink: 0, color: "#0284c7" }} />
                    <span>{[d.place, r.district && districtName(r.district, base)].filter(Boolean).join(", ")}</span>
                  </a>
                </p>
              )}
              
              {/* Prominent phone and WhatsApp contact info */}
              <div style={{ display: "flex", flexDirection: "column", gap: "3px", margin: "4px 0", fontSize: "13.5px" }}>
                {d.phone && (
                  <p style={{ margin: 0 }}>
                    <strong>📞 {base === "ta" ? "அலைபேசி" : "Mobile / Phone"}:</strong>{" "}
                    <a href={`tel:${String(d.phone).replace(/\s/g, "")}`} style={{ color: "var(--brand)", textDecoration: "none", fontWeight: 600 }}>
                      {d.phone}
                    </a>
                  </p>
                )}
                {d.whatsapp && (
                  <p style={{ margin: 0 }}>
                    <strong style={{ color: "#128c7e" }}>💬 WhatsApp:</strong>{" "}
                    <a href={`https://wa.me/91${String(d.whatsapp).replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`வணக்கம் ${d.name}, வேளாண் ஆலோசனை தேவைப்படுகிறது.`)}`} target="_blank" rel="noreferrer" style={{ color: "#128c7e", textDecoration: "none", fontWeight: 600 }}>
                      +91 {d.whatsapp}
                    </a>
                  </p>
                )}
              </div>

              {d.visit_days && <p><strong>{t("drVisits")}:</strong> {d.visit_days}</p>}
              {d.products && <p><strong>{t("drProducts")}:</strong> {d.products}</p>}
              {kind === "reservoir" && (
                <dl className="dr-levels">
                  {d.level && <div><dt>{t("drLevel")}</dt><dd>{d.level}</dd></div>}
                  {d.storage && <div><dt>{t("drStorage")}</dt><dd>{d.storage}</dd></div>}
                  {d.inflow && <div><dt>{t("drInflow")}</dt><dd>{d.inflow}</dd></div>}
                  {d.outflow && <div><dt>{t("drOutflow")}</dt><dd>{d.outflow}</dd></div>}
                </dl>
              )}
              {d.note && <p className="sv-small sv-muted">{tx(d.note, base)}</p>}
              <div className="sv-actions">
                {d.phone && <a className="btn btn-green btn-sm" href={`tel:${String(d.phone).replace(/\s/g, "")}`}><IPhone size={15} /> {t("drCall")}</a>}
                {(d.whatsapp || d.phone) && (
                  <a className="btn btn-outline btn-sm btn-whatsapp" href={`https://wa.me/91${String(d.whatsapp || d.phone).replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`வணக்கம் ${d.name}, வேளாண் ஆலோசனை தேவைப்படுகிறது.`)}`} target="_blank" rel="noreferrer">
                    <IWhatsapp size={15} /> WhatsApp
                  </a>
                )}
                {(d.place || r.district || d.name) && (
                  <a
                    className="btn btn-outline btn-sm btn-maps"
                    href={d.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${d.place || d.name}, ${r.district ? r.district + ", " : ""}Tamil Nadu`)}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ borderColor: "#0284c7", color: "#0369a1", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "4px" }}
                  >
                    <IMapPin size={14} /> {base === "ta" ? "வரைபடம் (Maps) ↗" : "Maps Location ↗"}
                  </a>
                )}
                <SpeakButton text={say} />
              </div>
              {(d.as_on || r.updated_at) && kind === "reservoir" && <p className="sv-small sv-muted">{t("drAsOn", { date: day(d.as_on || r.updated_at) })}</p>}
            </article>
          );
        })}
      </div>}
    </SvPage>
  );
}
