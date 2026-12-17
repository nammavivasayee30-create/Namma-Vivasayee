import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, CalendarCheck, CheckCircle2, Clock, Lock, MapPin, Search, ShieldCheck, Sprout, Tag
} from "lucide-react";
import { useVivasayam } from "../hooks/useVivasayam";
import { useLang } from "../context/LangContext";
import { useAuth } from "../context/AuthContext";
import { bookingsAPI } from "../services/api";
import { BMS_PRODUCTS } from "../data/bookMySlotProducts";
import { BOOKING_SLOTS, categoryImageUrl, resolveAssetUrl } from "../utils/assets";

const isoToday = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function BookMySlotPage() {
  const { catId, svcId, prodId } = useParams();
  const navigate = useNavigate();
  const { data, loading } = useVivasayam();
  const { pick, isTa } = useLang();
  const { user, signedIn } = useAuth();

  const [q, setQ] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [date, setDate] = useState(isoToday());
  const [time, setTime] = useState(BOOKING_SLOTS[0]);
  const [appointmentType, setAppointmentType] = useState("physical");
  const [village, setVillage] = useState(user?.location || "");
  const [userName, setUserName] = useState(user?.name || "");
  const [userPhone, setUserPhone] = useState(user?.phone || "");
  const [userEmail, setUserEmail] = useState(user?.email || "");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(null);

  const categories = useMemo(() => data?.bookingServices || [], [data]);
  const allProducts = useMemo(() => (data?.bmsProducts?.length ? data.bmsProducts : BMS_PRODUCTS), [data]);

  const activeCat = categories.find((c) => c.id === catId);
  const catProducts = useMemo(() => {
    if (!activeCat) return [];
    return allProducts.filter((p) => p.categoryId === activeCat.id);
  }, [allProducts, activeCat]);

  const activeProd = catProducts.find((p) => p.id === (prodId || svcId));
  const activeSvc = activeCat?.services?.find((s) => s.id === svcId);
  const svcProducts = useMemo(() => {
    if (!activeCat) return [];
    if (activeSvc) {
      const byService = catProducts.filter((p) => p.serviceId === activeSvc.id);
      if (byService.length > 0) return byService;
    }
    return catProducts;
  }, [catProducts, activeCat, activeSvc]);

  const serviceCentres = useMemo(() => {
    const all = data?.listings || [];
    return all.filter((l) => {
      if (svcId && l.serviceId !== svcId && l.service_id !== svcId) return false;
      if (cityFilter && Array.isArray(l.cities) && l.cities.length > 0 && !l.cities.includes(cityFilter)) return false;
      return true;
    });
  }, [data, svcId, cityFilter]);

  const allCities = useMemo(() => {
    const set = new Set();
    (data?.listings || []).forEach((l) => (l.cities || []).forEach((c) => set.add(c)));
    return Array.from(set).sort();
  }, [data]);

  const submitBooking = async (e) => {
    e.preventDefault();
    if (!signedIn) {
      navigate("/login", { state: { from: window.location.pathname, gated: true } });
      return;
    }
    setError("");
    if (!date || !time) return setError("Please choose a date and time slot.");
    if (!village.trim()) return setError("Please enter your village or city.");
    if (!/^\d{10}$/.test((userPhone || user?.phone || "").trim())) {
      return setError("Please enter a valid 10-digit mobile number.");
    }

    setBusy(true);
    try {
      const payload = {
        serviceId: activeSvc?.id || activeCat?.id,
        categoryId: activeCat?.id || "",
        categoryName: pick(activeCat).title || activeCat?.id || "",
        productId: activeProd?.id || "",
        productName: activeProd ? (isTa && activeProd.titleTa ? activeProd.titleTa : activeProd.title) : "",
        userName: userName.trim() || user?.name || "",
        userEmail: userEmail.trim() || user?.email || "",
        userPhone: (userPhone || user?.phone || "").trim(),
        village: village.trim(),
        date,
        time,
        appointmentType,
        notes: notes.trim(),
      };
      const res = await bookingsAPI.create(payload);
      setConfirmed(res.booking || payload);
    } catch (err) {
      setError(err?.message || "Could not submit booking.");
    } finally {
      setBusy(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-3xl bg-emerald-50" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header & Breadcrumbs */}
      <div className="rounded-3xl bg-forest p-6 sm:p-8 text-white shadow-md">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-200 mb-3">
          <Link to="/book-slot" className="hover:text-white">Book My Slot</Link>
          {activeCat && <><span>/</span><Link to={`/book-slot/${activeCat.id}`} className="hover:text-white">{pick(activeCat).title}</Link></>}
          {activeSvc && <><span>/</span><Link to={`/book-slot/${activeCat.id}/${activeSvc.id}`} className="hover:text-white">{pick(activeSvc).title}</Link></>}
          {activeProd && <><span>/</span><span className="text-harvest">{isTa && activeProd.titleTa ? activeProd.titleTa : activeProd.title}</span></>}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl">
              {activeCat?.icon || ""}
            </span>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold">
                {activeProd
                  ? (isTa && activeProd.titleTa ? activeProd.titleTa : activeProd.title)
                  : activeCat
                    ? pick(activeCat).title
                    : (isTa ? "BOOK MY SLOT - உழவர் சேவை & உபகரண முன்பதிவு" : "BOOK MY SLOT - Farmer Service & Equipment Hub")}
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/90 mt-1">
                {activeCat
                  ? pick(activeCat).description
                  : (isTa
                    ? "வேளாண் உபகரண வாடகை, பாசனம், ட்ரோன் தெளிப்பு, பயிர் போக்குவரத்து, வல்லுநர் ஆலோசனை, பரிசோதனை & அறுவடை பின்செய் சேவைகள்"
                    : "Equipment rentals, irrigation, drone spraying, transport logistics, expert advisories, labs & post-harvest processing")}
              </p>
            </div>
          </div>
          <div className="flex gap-2.5 shrink-0">
            {catId && (
              <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20 transition">
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
            )}
            <Link to="/my-bookings" className="nv-btn-accent !py-2">My Bookings</Link>
          </div>
        </div>
      </div>

      {/* Step 1: Categories (Matched to App renderBookMySlot) */}
      {!catId && (
        <div className="space-y-6">
          {/* Quick Stats Banner */}
          <div className="grid grid-cols-3 divide-x divide-emerald-900/10 rounded-2xl border border-emerald-900/10 bg-white p-4 text-center shadow-sm">
            <div>
              <p className="font-display text-2xl font-extrabold text-forest">{categories.length}</p>
              <p className="text-xs font-semibold text-slate-500">{isTa ? "முக்கிய பிரிவுகள்" : "Categories"}</p>
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold text-forest">{allProducts.length}</p>
              <p className="text-xs font-semibold text-slate-500">{isTa ? "உபகரணங்கள் / சேவைகள்" : "Services & Equipment"}</p>
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold text-forest"></p>
              <p className="text-xs font-semibold text-slate-500">{isTa ? "உறுதி செய்யப்பட்டவை" : "Verified Hubs"}</p>
            </div>
          </div>

          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={isTa ? "பிரிவுகள், பாசனம், ட்ரோன், போக்குவரத்து, ஆலோசனை தேடுங்கள்..." : "Search categories, irrigation, drones, transport, testing..."}
              className="nv-input !pl-10"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-emerald-900/10" />
                        <div className="h-px flex-1 bg-emerald-900/10" />
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories
              .filter((c) => !q.trim() || `${pick(c).title} ${pick(c).description} ${c.id}`.toLowerCase().includes(q.toLowerCase()))
              .map((c) => {
                const info = pick(c);
                const prodCount = allProducts.filter((p) => p.categoryId === c.id).length || (c.services || []).length;
                return (
                  <Link key={c.id} to={`/book-slot/${c.id}`} className="nv-card-hover overflow-hidden flex flex-col">
                    <div className="relative h-44 bg-emerald-50">
                      <img
                        src={categoryImageUrl(c)}
                        alt={info.title}
                        onError={(e) => { e.currentTarget.src = "/media/hd/gallery-fields-hd.jpg"; }}
                        className="h-full w-full object-cover"
                      />
                      {c.icon && (
                        <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 text-lg shadow">
                          {c.icon}
                        </span>
                      )}
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <h2 className="font-display text-lg font-bold text-forest">{info.title}</h2>
                      <p className="mt-1 text-sm text-slate-600 line-clamp-2 flex-1">{info.description}</p>
                      <span className="mt-4 inline-flex items-center justify-between text-sm font-bold text-forest">
                        <span>{prodCount} {isTa ? "கிடைக்கும் சேவைகள்" : "Verified Services"}</span>
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                );
              })}
          </div>

          <div className="rounded-2xl border border-emerald-900/10 bg-emerald-50/60 p-4 text-xs sm:text-sm text-forest flex items-center gap-2.5">
                        <span>
              {isTa
                ? "குறிப்பு: மேலே உள்ள ஒவ்வொரு பிரிவையும் தட்டி சரிபார்க்கப்பட்ட வழங்குநர்கள், உபகரணங்கள் மற்றும் கட்டணங்களை பார்த்து அதிகாரப்பூர்வ முன்பதிவு செய்யுங்கள்."
                : "Tip: Tap any category above to view verified providers, pricing, coverage areas, and submit an official Request for Slot."}
            </span>
          </div>
        </div>
      )}

      {/* Step 2: Products & Service Centres directly inside Category (Matched to App #service/:id) */}
      {catId && !activeProd && activeCat && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {svcProducts.map((p) => (
              <Link key={p.id} to={`/book-slot/${catId}/${p.id}`} className="nv-card-hover overflow-hidden flex flex-col">
                <img src={resolveAssetUrl(p.image)} alt={p.title} className="h-44 w-full object-cover bg-emerald-50" onError={(e) => { e.currentTarget.src = categoryImageUrl(activeCat); }} />
                <div className="p-5 flex-1 flex flex-col">
                  <h2 className="font-display text-base font-bold text-forest">{isTa && p.titleTa ? p.titleTa : p.title}</h2>
                  <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 flex-1">{isTa && p.descriptionTa ? p.descriptionTa : p.description}</p>
                  {p.price && (
                    <p className="mt-3 text-sm font-extrabold text-forest inline-flex items-center gap-1">
                      <Tag className="h-3.5 w-3.5 text-harvest" /> {p.price} <span className="font-normal text-xs text-slate-500">{p.priceUnit}</span>
                    </p>
                  )}
                  <span className="mt-4 nv-btn-primary w-full !py-2">Request for Slot <ArrowRight className="h-4 w-4" /></span>
                </div>
              </Link>
            ))}
          </div>

          {serviceCentres.length > 0 && (
            <div className="nv-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-forest">Service Centres &amp; Providers</h2>
                {allCities.length > 0 && (
                  <select value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} className="nv-input !w-auto">
                    <option value="">All Cities</option>
                    {allCities.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {serviceCentres.map((sc) => {
                  const info = pick(sc);
                  return (
                    <div key={sc.id} className="rounded-xl border border-emerald-900/10 bg-cream/60 p-4 space-y-1">
                      <p className="font-display text-sm font-bold text-forest">{info.name}</p>
                      {info.address && <p className="text-xs text-slate-600">{info.address}</p>}
                      {info.timing && <p className="text-xs text-slate-500">Timing: {info.timing}</p>}
                      {info.phone && <p className="text-xs font-bold text-forest">{info.phone}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 3: Product Details + Booking Form */}
      {activeProd && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Details */}
          <div className="lg:col-span-6 nv-card overflow-hidden">
            <img
              src={resolveAssetUrl(activeProd.image)}
              alt={activeProd.title}
              className="h-64 w-full object-cover bg-emerald-50"
              onError={(e) => { e.currentTarget.src = categoryImageUrl(activeCat); }}
            />
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap gap-2">
                {activeProd.optionType && <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-forest">{activeProd.optionType}</span>}
                {activeProd.availability && <span className="rounded-full bg-harvest/20 px-3 py-1 text-xs font-bold text-forest-950">{activeProd.availability}</span>}
              </div>
              <h2 className="font-display text-2xl font-extrabold text-forest">
                {isTa && activeProd.titleTa ? activeProd.titleTa : activeProd.title}
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                {isTa && activeProd.descriptionTa ? activeProd.descriptionTa : activeProd.description}
              </p>

              {/* Pricing box */}
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Pricing</p>
                {activeProd.price && <p className="text-lg font-extrabold text-forest">{activeProd.price} <span className="text-xs font-medium text-slate-600">{activeProd.priceUnit}</span></p>}
                {activeProd.pricePerDay && <p className="text-xs text-slate-700">Daily Rate: <strong>{activeProd.pricePerDay}</strong></p>}
                {activeProd.pricePerAcre && <p className="text-xs text-slate-700">Per Acre: <strong>{activeProd.pricePerAcre}</strong></p>}
                {activeProd.purchasePrice && <p className="text-xs text-slate-700">Purchase: <strong>{activeProd.purchasePrice}</strong></p>}
              </div>

              {activeProd.providerName && (
                <p className="text-xs text-slate-600 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-forest" /> Provider: <strong>{activeProd.providerName}</strong>
                </p>
              )}
              {activeProd.serviceLocations?.length > 0 && (
                <p className="text-xs text-slate-600 flex items-start gap-1.5">
                  <MapPin className="h-4 w-4 text-forest shrink-0 mt-0.5" /> Locations: {activeProd.serviceLocations.join(", ")}
                </p>
              )}
            </div>
          </div>

          {/* Booking Form or Agri-Themed Login Prompt */}
          <div className="lg:col-span-6 nv-card p-6 sm:p-8 shadow-md">
            {!signedIn ? (
              <div className="py-6 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-forest border border-emerald-200">
                  <Sprout className="h-8 w-8 text-emerald-700" />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-harvest/20 px-3 py-1 text-xs font-bold text-forest-950">
                  <Lock className="h-3.5 w-3.5" /> Login to Explore &amp; Book Services
                </span>
                <h2 className="font-display text-2xl font-extrabold text-forest">
                  Ready to Schedule This Service?
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  “Healthy soil, timely machinery, and trusted guidance grow every harvest.” Sign in with your Namma Vivasayee account to reserve your slot, lock transparent pricing, and track live confirmations.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link
                    to="/login"
                    state={{ from: window.location.pathname, gated: true }}
                    className="nv-btn-primary !px-6 !py-3"
                  >
                    Sign In to Book Slot <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link to="/register" className="nv-btn-outline !px-6 !py-3">
                    New Farmer? Register
                  </Link>
                </div>
              </div>
            ) : confirmed ? (
              <div className="text-center py-6 space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-forest">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
                <h2 className="font-display text-2xl font-extrabold text-forest">Booking Request Confirmed!</h2>
                <p className="text-sm text-slate-600">
                  Your slot request for <strong>{confirmed.productName || confirmed.categoryName}</strong> on <strong>{confirmed.date}</strong> ({confirmed.time}) has been submitted.
                </p>
                {confirmed.id && <p className="font-mono text-xs bg-emerald-50 inline-block px-3 py-1 rounded-lg text-forest font-bold">Ref: {confirmed.id}</p>}
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link to="/my-bookings" className="nv-btn-primary">Track My Bookings</Link>
                  <button type="button" onClick={() => setConfirmed(null)} className="nv-btn-outline">Book Another</button>
                </div>
              </div>
            ) : (
              <form onSubmit={submitBooking} className="space-y-4">
                <h2 className="font-display text-xl font-extrabold text-forest flex items-center gap-2">
                  <CalendarCheck className="h-5 w-5 text-harvest" /> Request a Slot
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="nv-label">Preferred Date *</label>
                    <input type="date" min={isoToday()} required value={date} onChange={(e) => setDate(e.target.value)} className="nv-input" />
                  </div>
                  <div>
                    <label className="nv-label">Time Slot *</label>
                    <select value={time} onChange={(e) => setTime(e.target.value)} className="nv-input">
                      {BOOKING_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="nv-label">Appointment Type</label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { v: "physical", l: "On-Site / Centre Visit" },
                      { v: "online_meet", l: "Online Google Meet" },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setAppointmentType(opt.v)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                          appointmentType === opt.v ? "border-forest bg-forest text-white" : "border-emerald-900/15 bg-cream/60 text-charcoal"
                        }`}
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="nv-label">Your Name *</label>
                    <input type="text" required value={userName} onChange={(e) => setUserName(e.target.value)} className="nv-input" />
                  </div>
                  <div>
                    <label className="nv-label">Mobile Number *</label>
                    <input type="tel" maxLength={10} required value={userPhone} onChange={(e) => setUserPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} className="nv-input" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="nv-label">Email</label>
                    <input type="email" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} className="nv-input" />
                  </div>
                  <div>
                    <label className="nv-label">Village / City *</label>
                    <input type="text" required value={village} onChange={(e) => setVillage(e.target.value)} placeholder="e.g. Melur, Madurai" className="nv-input" />
                  </div>
                </div>

                <div>
                  <label className="nv-label">Additional Notes</label>
                  <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Acreage, crop type, or special instructions..." className="nv-input" />
                </div>

                {error && <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</div>}

                <button type="submit" disabled={busy} className="nv-btn-primary w-full !py-3">
                  <Clock className="h-4 w-4" />
                  {busy ? "Confirming Booking..." : signedIn ? "Confirm Slot Booking" : "Sign In to Book Slot"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
