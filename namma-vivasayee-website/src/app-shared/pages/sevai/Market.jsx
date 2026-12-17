import { useCallback, useEffect, useState } from "react";
import { AMarket } from "../../components/AgriIcons.jsx";
import { useLocation, useNavigate } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { sevaiAPI } from "../../api/sevai.js";
import { IClose, IPhone, IPin, ISearch, IStore, IWhatsapp } from "../../components/Icons.jsx";
import { DistrictSelect, SvPage, districtName, photoUrl, rupee, shrinkImage } from "./common.jsx";
import { useSv } from "./strings.js";
import WidgetSlideshow from "../../components/WidgetSlideshow.jsx";

const KINDS = ["sell", "buy", "rent_machine", "lease_land", "cattle"];
const kLabel = (s, k) => s[`k${k[0].toUpperCase()}${k.slice(1)}`];
const UNITS = { sell: ["kg", "quintal", "tonne", "bag", "nut", "piece"], buy: ["kg", "quintal", "tonne"], rent_machine: ["hour", "day", "acre"], lease_land: ["acre / year", "acre / season"], cattle: ["each"] };

export const unitInLang = (u, lang) => {
  if (lang !== "ta") return u;
  const map = {
    kg: "கிலோ",
    quintal: "குவிண்டால்",
    tonne: "டன்",
    bag: "மூட்டை",
    nut: "தேங்காய்",
    piece: "எண்ணிக்கை",
    hour: "மணிநேரம்",
    day: "நாள்",
    acre: "ஏக்கர்",
    "acre / year": "ஏக்கர் / ஆண்டு",
    "acre / season": "ஏக்கர் / பருவம்",
    each: "ஒன்று",
  };
  return map[u] || u;
};

function ListingForm({ initial, onClose, onSaved }) {
  const { base } = useI18n();
  const s = useSv(base);
  const { user } = useAuth();
  const [f, setF] = useState(() => initial ? { ...initial, price: initial.price ?? "" } : {
    kind: "sell", category: "", title: "", description: "", price: "", price_unit: "kg", quantity: "", district: "", village: "", phone: user.phone || "", photos: [], status: "active",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const addPhotos = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 5 - f.photos.length);
    e.target.value = "";
    if (!files.length) return;
    setBusy(true); setError("");
    try {
      const urls = [];
      for (const file of files) urls.push((await sevaiAPI.uploadPhoto("listing", await shrinkImage(file))).url);
      setF((x) => ({ ...x, photos: [...x.photos, ...urls].slice(0, 5) }));
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const body = { ...f, price: f.price === "" ? null : Number(f.price) };
      const r = await sevaiAPI.saveListing(initial?.id, body);
      onSaved(r.listing);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="modal">
      <form className="modal__box modal__box--wide" role="dialog" aria-modal="true" aria-labelledby="lf-t" onSubmit={submit}>
        <div className="modal__top">
          <h2 id="lf-t">{initial ? s.edit : s.postAd}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={s.cancel}><IClose /></button>
        </div>
        <div className="sv-seg" role="radiogroup" aria-label={s.kind}>
          {KINDS.map((k) => (
            <button key={k} type="button" role="radio" aria-checked={f.kind === k} onClick={() => setF((x) => ({ ...x, kind: k, price_unit: UNITS[k][0] }))}>{kLabel(s, k)}</button>
          ))}
        </div>
        <label className="field"><span>{s.title}</span><input id="lf-title" value={f.title} onChange={set("title")} maxLength={120} required /></label>
        <label className="field"><span>{s.description}</span><textarea id="lf-desc" rows={3} value={f.description} onChange={set("description")} maxLength={2000} /></label>
        <div className="field-row">
          <label className="field"><span>{s.price}</span><input id="lf-price" type="number" min="0" step="0.01" value={f.price} onChange={set("price")} placeholder={s.negotiable} /></label>
          <label className="field"><span>{s.priceUnit}</span>
            <select id="lf-unit" value={f.price_unit} onChange={set("price_unit")}>{UNITS[f.kind].map((u) => <option key={u} value={u}>{unitInLang(u, base)}</option>)}</select>
          </label>
        </div>
        <div className="field-row">
          <label className="field"><span>{s.quantity}</span><input id="lf-qty" value={f.quantity} onChange={set("quantity")} maxLength={60} /></label>
          <label className="field"><span>{s.phone}</span><input id="lf-phone" inputMode="numeric" maxLength={10} value={f.phone} onChange={set("phone")} required /></label>
        </div>
        <div className="field-row">
          <label className="field"><span>{s.district}</span><DistrictSelect id="lf-d" value={f.district} onChange={(v) => setF((x) => ({ ...x, district: v }))} allLabel="—" required /></label>
          <label className="field"><span>{s.village}</span><input id="lf-v" value={f.village} onChange={set("village")} maxLength={60} /></label>
        </div>
        <div className="field">
          <span>{s.photos}</span>
          <div className="sv-photos">
            {f.photos.map((p, i) => (
              <span key={p + i} className="sv-photo">
                <img src={photoUrl(p)} alt="" />
                <button type="button" onClick={() => setF((x) => ({ ...x, photos: x.photos.filter((_, j) => j !== i) }))} aria-label={s.del}><IClose size={14} /></button>
              </span>
            ))}
            {f.photos.length < 5 && (
              <label className="sv-photo sv-photo--add">+ {s.addPhotos}<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={addPhotos} /></label>
            )}
          </div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal__buttons">
          <button type="button" className="btn btn-outline" onClick={onClose}>{s.cancel}</button>
          <button type="submit" className="btn btn-green" disabled={busy}>{s.save}</button>
        </div>
      </form>
    </div>
  );
}

// Buy & sell — produce, machines for rent, land for lease, cattle and "wanted" posts (Nithra-style marketplace).
export default function Market() {
  const { base } = useI18n();
  const s = useSv(base);
  const { user, signedIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mine, setMine] = useState(!!location.state?.mine);
  const [kind, setKind] = useState("");
  const [district, setDistrict] = useState("");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState(null); // {} new, listing to edit
  const [confirmDel, setConfirmDel] = useState(null);
  const [toast, setToast] = useState("");
  useEffect(() => { if (location.state?.mine) setMine(true); }, [location.key, location.state]);

  const load = useCallback(() => sevaiAPI.listings(mine ? { mine: 1 } : { kind, district, q }).then((r) => setRows(r.listings || [])).catch(() => setRows([])), [mine, kind, district, q]);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);

  const needLogin = () => navigate("/auth", { state: { from: "/sevai/market", gated: true } });
  const flash = (m) => { setToast(m); setTimeout(() => setToast(""), 2500); };
  const setStatus = async (l, status) => {
    try { await sevaiAPI.saveListing(l.id, { ...l, status }); load(); flash(s.saved); } catch (e) { flash(e.message); }
  };
  const del = async () => {
    try { await sevaiAPI.deleteListing(confirmDel.id); setConfirmDel(null); load(); flash(s.deleted); } catch (e) { setConfirmDel(null); flash(e.message); }
  };
  const statusLabel = { active: s.active, sold: s.sold, closed: s.closed };

  const marketSlides = [
    {
      image: "hd/farming-market-hd.jpg",
      tag: base === "ta" ? "நேரடி சந்தை" : "Direct Trade",
      title: base === "ta" ? "விவசாயிகள் - மொத்த வியாபாரிகள் நேரடி வர்த்தகம்" : "Direct Farmer-to-Buyer Trade",
      sub: base === "ta" ? "இடைத்தரகர் இன்றி உங்கள் விளைபொருட்களுக்கு நியாயமான விலை பெறுங்கள்." : "Sell harvest yields directly to bulk buyers, wholesalers and retail consumers."
    },
    {
      image: "hd/gallery-dairy-hd.jpg",
      tag: base === "ta" ? "கால்நடை சந்தை" : "Livestock Market",
      title: base === "ta" ? "நாட்டு மாடுகள், கறவை பசு & ஆடுகள் நேரடி விற்பனை" : "Cattle, Dairy Cows & Country Livestock Trade",
      sub: base === "ta" ? "சான்று பெற்ற காங்கேயம் மாடுகள், ஆடுகள் மற்றும் நாட்டுக்கோழிகள் விற்பனைக்கு." : "Trade healthy indigenous cattle breeds, breeding goats and poultry."
    },
    {
      image: "hd/farming-seeds-hd.jpg",
      tag: base === "ta" ? "விளைபொருட்கள்" : "Farm Produce",
      title: base === "ta" ? "பாரம்பரிய நாட்டுச்சர்க்கரை & மதிப்புக்கூட்டப்பட்ட பொருட்கள்" : "Organic Country Sugar & Farm Value-Add Products",
      sub: base === "ta" ? "இயற்கை முறையில் விளைவிக்கப்பட்ட தானியங்கள், வெல்லம் மற்றும் எண்ணெய் வித்துக்கள்." : "Cold-pressed oils, organic millets, pulses and pure sugarcane jaggery."
    },
    {
      image: "hd/farming-tractor-hd.jpg",
      tag: base === "ta" ? "இயந்திரங்கள் & நிலம்" : "Machinery & Land",
      title: base === "ta" ? "பயன்படுத்திய டிராக்டர்கள் & குத்தகை நிலங்கள்" : "Pre-owned Farm Machinery & Agricultural Land Lease",
      sub: base === "ta" ? "விவசாய நிலங்கள் குத்தகைக்கு விடுதல் மற்றும் பண்ணை உபகரணங்கள் வாங்குதல்." : "Explore trusted tractor resale listings, land leases and equipment exchanges."
    }
  ];

  return (
    <SvPage icon={AMarket} image="gallery-dairy.jpg" title={s.mMarket} lead={s.mMarketD}
      actions={<button type="button" className="btn btn-yellow" onClick={() => (signedIn ? setForm({}) : needLogin())}>+ {signedIn ? s.postAd : s.loginToPost}</button>}>
      {/* Slideshow at top of Marketplace */}
      <WidgetSlideshow slides={marketSlides} ariaLabel="Marketplace Slideshow" />

      <div className="chips sv-chips" role="tablist">
        <button type="button" role="tab" aria-selected={!mine} className="chip-btn" onClick={() => setMine(false)}>{s.browse}</button>
        {signedIn && <button type="button" role="tab" aria-selected={mine} className="chip-btn" onClick={() => setMine(true)}>{s.myListings}</button>}
      </div>
      {!mine && (
        <>
          <div className="sv-filters">
            <label className="sv-search"><ISearch size={18} /><span className="sr-only">{s.search}</span>
              <input id="mk-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={s.search} />
            </label>
            <label className="field sv-select"><span className="sr-only">{s.district}</span>
              <DistrictSelect id="mk-d" value={district} onChange={setDistrict} allLabel={s.allDistricts} />
            </label>
          </div>
          <div className="chips sv-chips" role="tablist" aria-label={s.kind}>
            <button type="button" role="tab" aria-selected={kind === ""} className="chip-btn" onClick={() => setKind("")}>{s.all}</button>
            {KINDS.map((k) => <button key={k} type="button" role="tab" aria-selected={kind === k} className="chip-btn" onClick={() => setKind(k)}>{kLabel(s, k)}</button>)}
          </div>
        </>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
      {rows && rows.length === 0 && <div className="empty">{s.noListings}</div>}
      <div className="sv-grid sv-grid--cards">
        {(rows || []).map((l) => {
          const own = user && l.nv_id === user.nvId;
          return (
            <article key={l.id} className={`sv-card sv-listing${l.status !== "active" ? " is-inactive" : ""}`}>
              <div className="sv-listing__media">
                {l.photos?.[0] ? (
                  <img
                    src={photoUrl(l.photos[0])}
                    alt=""
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      const fallbackByKind = {
                        rent_machine: "/media/hd/farming-tractor-hd.jpg",
                        cattle: "/media/hd/gallery-dairy-hd.jpg",
                        lease_land: "/media/hd/gallery-fields-hd.jpg",
                      };
                      e.currentTarget.src = fallbackByKind[l.kind] || "/media/hd/farming-market-hd.jpg";
                    }}
                  />
                ) : (
                  <span className="sv-listing__noimg"><IStore size={28} /></span>
                )}
                <span className={`sv-kind sv-kind--${l.kind}`}>{kLabel(s, l.kind)}</span>
                {l.status !== "active" && <span className="sv-kind sv-kind--status">{statusLabel[l.status]}</span>}
                {l.photos?.length > 1 && <span className="sv-count">1 / {l.photos.length}</span>}
              </div>
              <div className="sv-listing__body">
                <h3>{base === "ta" && l.title_ta ? l.title_ta : l.title}</h3>
                <p className="sv-listing__price">
                  {l.price !== null && l.price !== undefined && l.price !== "" ? (
                    <>{rupee(l.price, base)} <small>/ {unitInLang(l.price_unit, base)}</small></>
                  ) : (
                    <small>{s.negotiable}</small>
                  )}
                </p>
                {l.quantity && (
                  <p className="sv-muted sv-small">
                    {s.quantity}: {base === "ta" && l.quantity_ta ? l.quantity_ta : l.quantity}
                  </p>
                )}
                {l.description && (
                  <p className="sv-listing__desc">
                    {base === "ta" && l.description_ta ? l.description_ta : l.description}
                  </p>
                )}
                <p className="sv-muted sv-small"><IPin size={13} /> {l.village ? `${l.village}, ` : ""}{districtName(l.district, base)}</p>
                <p className="sv-muted sv-small">{s.postedBy}: {l.seller === "Namma Vivasayee member" ? (base === "ta" ? "நம்ம விவசாயி உறுப்பினர்" : l.seller) : l.seller} · <span className="mono">{l.nv_id}</span></p>
              </div>
              {own && (
                <div className="sv-actions">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setForm(l)}>{s.edit}</button>
                  {l.status === "active"
                    ? <button type="button" className="btn btn-outline btn-sm" onClick={() => setStatus(l, "sold")}>{s.markSold}</button>
                    : <button type="button" className="btn btn-outline btn-sm" onClick={() => setStatus(l, "active")}>{s.reopen}</button>}
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmDel(l)}>{s.del}</button>
                </div>
              )}
            </article>
          );
        })}
      </div>
      {form && <ListingForm initial={form.id ? form : null} onClose={() => setForm(null)} onSaved={() => { setForm(null); if (mine) load(); else setMine(true); flash(s.saved); }} />}
      {confirmDel && (
        <div className="modal">
          <div className="modal__box" role="alertdialog" aria-modal="true" aria-labelledby="ld-t">
            <h2 id="ld-t">{s.del}: {confirmDel.title}</h2>
            <p className="modal__lead">{s.confirmDelete}</p>
            <div className="modal__buttons">
              <button type="button" className="btn btn-outline" onClick={() => setConfirmDel(null)}>{s.cancel}</button>
              <button type="button" className="btn btn-danger" onClick={del}>{s.del}</button>
            </div>
          </div>
        </div>
      )}
    </SvPage>
  );
}
