import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext.jsx";
import { tx } from "../i18n/dict.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { bookingsAPI } from "../api/index.js";
import { ICalendar, ISearch, IClose, IClock } from "../components/Icons.jsx";
import { OFFICIAL_CONTACT } from "../data/bookMySlotProducts.js";
import "../styles/my-bookings.css";

const STATUS_TABS = [
  { key: "all", labelEn: "All Bookings", labelTa: "அனைத்தும்", icon: "📋" },
  { key: "pending", labelEn: "Pending", labelTa: "நிலுவையில்", icon: "⏳" },
  { key: "accepted", labelEn: "Accepted", labelTa: "ஏற்கப்பட்டது", icon: "✓" },
  { key: "completed", labelEn: "Completed", labelTa: "நிறைவடைந்தது", icon: "★" },
  { key: "rejected", labelEn: "Rejected", labelTa: "நிராகரிக்கப்பட்டது", icon: "✕" },
  { key: "cancelled", labelEn: "Cancelled", labelTa: "ரத்து", icon: "🚫" },
];

export default function MyBookings() {
  const { t, base } = useI18n();
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    bookingsAPI
      .mine()
      .then((r) => {
        setBookings(r.bookings || []);
      })
      .catch((e) => setError(e.message || "Could not load your bookings."))
      .finally(() => setLoading(false));
  };

  const handleCancelBooking = async (b) => {
    const id = b.bookingId || b.id;
    const confirmPrompt = base === "ta"
      ? `முன்பதிவு #${id}-ஐ ரத்து செய்ய விரும்புகிறீர்களா?`
      : `Are you sure you want to cancel booking #${id}?`;
    if (!window.confirm(confirmPrompt)) return;
    try {
      await bookingsAPI.cancel(id, "Cancelled by user");
      load();
    } catch (e) {
      alert(e.message || "Failed to cancel booking");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(() => {
    const c = { all: bookings.length, pending: 0, accepted: 0, rejected: 0, cancelled: 0, completed: 0 };
    bookings.forEach((b) => {
      if (c[b.status] !== undefined) c[b.status]++;
    });
    return c;
  }, [bookings]);

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (tab !== "all" && b.status !== tab) return false;
      if (!q.trim()) return true;
      const hay = `${b.bookingId || b.id} ${b.categoryName || ""} ${b.productName || b.serviceName || ""} ${b.village || ""} ${b.providerName || ""} ${b.appointmentType || ""}`.toLowerCase();
      return hay.includes(q.toLowerCase());
    });
  }, [bookings, tab, q]);

  const renderStatusBadge = (status) => {
    switch (status) {
      case "accepted":
        return <span className="mb-status mb-status--accepted">✓ {base === "ta" ? "ஏற்கப்பட்டது" : "Accepted"}</span>;
      case "rejected":
        return <span className="mb-status mb-status--rejected">✕ {base === "ta" ? "நிராகரிக்கப்பட்டது" : "Rejected"}</span>;
      case "cancelled":
        return <span className="mb-status mb-status--cancelled">🚫 {base === "ta" ? "ரத்து செய்யப்பட்டது" : "Cancelled"}</span>;
      case "completed":
        return <span className="mb-status mb-status--completed">★ {base === "ta" ? "நிறைவடைந்தது" : "Completed"}</span>;
      default:
        return <span className="mb-status mb-status--pending">⏳ {base === "ta" ? "பரிசீலனையில்" : "Pending Approval"}</span>;
    }
  };

  return (
    <div className="mb-shell">
      {/* Page Header */}
      <div className="mb-header">
        <div>
          <h1 className="mb-header__title">
            <span className="mb-header__icon"><ICalendar size={28} /></span>
            <span>{base === "ta" ? "எனது முன்பதிவு கோரிக்கைகள்" : tx("My Slot Requests & Bookings", base)}</span>
          </h1>
          <p className="mb-header__sub">
            {base === "ta"
              ? "உங்கள் கருவி வாடகை, மண் பரிசோதனை, விதை மற்றும் வேளாண் ஆலோசனைகளின் நேரடி நிலை."
              : "Track the live status of your equipment rentals, soil tests, seeds, and agronomist consultations."}
          </p>
        </div>

        <Link to="/book-slot" className="mb-header__cta">
          <span>+</span>
          <span>{base === "ta" ? "புதிய முன்பதிவு" : "Book New Slot"}</span>
        </Link>
      </div>

      {/* Tabs */}
      <div className="mb-tabs" role="tablist">
        {STATUS_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`mb-tab ${tab === t.key ? "is-active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            <span>{t.icon}</span>
            <span>{base === "ta" ? t.labelTa : t.labelEn}</span>
            <span className="mb-tab__count">{counts[t.key] || 0}</span>
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="mb-search">
        <span className="mb-search__icon"><ISearch size={18} /></span>
        <input
          type="search"
          placeholder={base === "ta" ? "கோரிக்கை எண், சேவை அல்லது பொருள் தேடுக..." : "Search by Request ID, category, or product..."}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {loading && (
        <div style={{ textAlign: "center", padding: "50px 20px", color: "#486653" }}>
          <p style={{ fontSize: "1rem", fontWeight: 600 }}>
            {base === "ta" ? "முன்பதிவுகள் ஏற்றப்படுகின்றன..." : "Loading your bookings…"}
          </p>
        </div>
      )}

      {error && (
        <div className="mb-callout mb-callout--danger" role="alert" style={{ marginBottom: "20px" }}>
          {error}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="mb-empty">
          <span className="mb-empty__icon">📋</span>
          <h3 className="mb-empty__title">
            {base === "ta" ? "முன்பதிவுகள் எதுவும் இல்லை" : "No Bookings Found"}
          </h3>
          <p className="mb-empty__text">
            {tab !== "all"
              ? (base === "ta" ? `இந்த நிலையில் எந்த முன்பதிவும் இல்லை.` : `There are no ${tab} bookings matching your filter.`)
              : (base === "ta" ? `நீங்கள் இதுவரை எந்த முன்பதிவு கோரிக்கையும் சமர்ப்பிக்கவில்லை.` : `You haven't submitted any slot requests yet.`)}
          </p>
          <Link to="/book-slot" className="mb-header__cta">
            {base === "ta" ? "இப்போது முன்பதிவு செய்க" : "Explore & Book a Slot"}
          </Link>
        </div>
      )}

      {/* Bookings List Cards */}
      <div className="mb-list">
        {filtered.map((b) => {
          const reqId = b.bookingId || b.id;
          const isOnline = b.appointmentType === "online_meet";
          const hasConfirmed = b.confirmedDate || b.date;

          return (
            <div key={reqId} className="mb-card">
              {/* Card Header Row */}
              <div className="mb-card__header">
                <div>
                  <div className="mb-card__id-row">
                    <span className="mb-card__id">{reqId}</span>
                    <span className="mb-card__date">
                      {b.createdAt ? new Date(b.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""}
                    </span>
                  </div>
                  <h3 className="mb-card__title">
                    {b.productName || b.serviceName}
                  </h3>
                  <div className="mb-card__meta-tags">
                    <span className="mb-card__cat">
                      📂 {b.categoryName || b.serviceName}
                    </span>
                    {b.providerName && (
                      <span className="mb-card__provider">
                        🛡️ {b.providerName}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mb-card__badges">
                  <span className={`mb-mode-badge ${isOnline ? "mb-mode-badge--online" : "mb-mode-badge--site"}`}>
                    {isOnline ? "📹 Online Video Meet" : "🏢 On-Site Service"}
                  </span>
                  {renderStatusBadge(b.status)}
                </div>
              </div>

              {/* Schedule Info Grid */}
              <div className="mb-grid">
                <div>
                  <span className="mb-grid__item-label">
                    {b.status === "accepted" ? (base === "ta" ? "உறுதிப்படுத்தப்பட்ட தேதி" : "Confirmed Date") : (base === "ta" ? "கோரப்பட்ட தேதி" : "Requested Date")}
                  </span>
                  <span className="mb-grid__item-val">
                    📅 {hasConfirmed ? new Date(`${b.confirmedDate || b.date}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—"}
                  </span>
                </div>

                <div>
                  <span className="mb-grid__item-label">
                    {b.status === "accepted" ? (base === "ta" ? "உறுதிப்படுத்தப்பட்ட நேரம்" : "Confirmed Time") : (base === "ta" ? "கோரப்பட்ட நேரம்" : "Preferred Time")}
                  </span>
                  <span className="mb-grid__item-val">
                    ⏰ {b.confirmedTime || b.time || "—"}
                  </span>
                </div>

                <div>
                  <span className="mb-grid__item-label">
                    {base === "ta" ? "இடம் / கிராமம்" : "Location / Village"}
                  </span>
                  <span className="mb-grid__item-val">
                    📍 {isOnline ? "Google Meet Video Call" : (b.village || b.location || "Namma Vivasayee Hub")}
                  </span>
                </div>
              </div>

              {/* Google Meet Callout Box if online & accepted */}
              {isOnline && b.status === "accepted" && b.meetingLink && (
                <div className="mb-meet">
                  <div>
                    <h4 className="mb-meet__title">
                      <span>📹</span>
                      <span>{base === "ta" ? "Google Meet ஆன்லைன் சந்திப்பு தயார்" : "Google Meet Video Consultation is Ready"}</span>
                    </h4>
                    <p className="mb-meet__sub">
                      {base === "ta" ? "குறிப்பிட்ட நேரத்தில் கீழே உள்ள இணைப்பை அழுத்தி நிபுணருடன் இணையவும்." : "Click below to join the verified consultation at your scheduled appointment time."}
                    </p>
                  </div>
                  <a
                    href={b.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mb-meet__btn"
                  >
                    <span>📹</span>
                    <span>{base === "ta" ? "Google Meet-ல் இணையவும்" : "Join Google Meet"}</span>
                  </a>
                </div>
              )}

              {/* Admin Instructions or Notes */}
              {b.adminInstructions && (
                <div className="mb-callout mb-callout--warn">
                  <strong>{base === "ta" ? "நிர்வாகி அறிவுறுத்தல்:" : "Admin Instructions:"}</strong> {b.adminInstructions}
                </div>
              )}

              {/* Rejection / Cancellation Note */}
              {(b.status === "rejected" || b.status === "cancelled") && b.reviewNote && (
                <div className="mb-callout mb-callout--danger">
                  <strong>{b.status === "cancelled" ? (base === "ta" ? "ரத்து காரணம்:" : "Cancellation Reason:") : (base === "ta" ? "நிராகரிப்பு காரணம்:" : "Decline Reason:")}</strong> {b.reviewNote}
                </div>
              )}

              {/* User's Original Notes */}
              {b.notes && (
                <div className="mb-callout mb-callout--note">
                  <em>{base === "ta" ? "உங்கள் குறிப்பு:" : "Your note:"}</em> {b.notes}
                </div>
              )}

              {/* Cancel Button for Pending or Accepted Bookings */}
              {(b.status === "pending" || b.status === "accepted") && (
                <div className="mb-card__footer">
                  <button
                    type="button"
                    onClick={() => handleCancelBooking(b)}
                    className="mb-cancel-btn"
                  >
                    ✕ {base === "ta" ? "முன்பதிவை ரத்து செய்" : "Cancel Booking"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Official Help & Contact Section */}
      <div className="mb-help">
        <div>
          <h4 className="mb-help__title">
            {base === "ta" ? "முன்பதிவு தொடர்பான சந்தேகங்கள் உள்ளதா?" : "Have questions about your booking?"}
          </h4>
          <p className="mb-help__sub">
            {base === "ta"
              ? "நேரத்தை மாற்றியமைக்க அல்லது உதவிக்கு எங்களின் அதிகாரப்பூர்வ உதவி மையத்தை அழைக்கவும்."
              : "Contact the official Namma Vivasayee support desk for assistance or rescheduling."}
          </p>
        </div>
        <div className="mb-help__actions">
          <a href={OFFICIAL_CONTACT.tel} className="mb-help__btn mb-help__btn--primary">
            <span>📞</span> {OFFICIAL_CONTACT.phone}
          </a>
          <a href={OFFICIAL_CONTACT.mailto} className="mb-help__btn mb-help__btn--outline">
            <span>✉️</span> {OFFICIAL_CONTACT.email}
          </a>
        </div>
      </div>
    </div>
  );
}
