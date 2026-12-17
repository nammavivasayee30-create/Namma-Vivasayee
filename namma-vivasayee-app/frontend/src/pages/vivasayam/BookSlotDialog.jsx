import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { bookingsAPI } from "../../api/index.js";
import { IClose, ICalendar, ICheck } from "../../components/Icons.jsx";
import { BMS_PRODUCTS } from "../../data/bookMySlotProducts.js";

export const BOOKING_SLOTS = [
  "09:00–11:00",
  "11:00–13:00",
  "14:00–16:00",
  "16:00–18:00",
];

const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const pick = (o, base) => (o ? o[base] || o.en : null);

const safeFormatDate = (dStr) => {
  if (!dStr) return "";
  try {
    const d = new Date(dStr.includes("T") ? dStr : `${dStr}T00:00:00`);
    if (isNaN(d.getTime())) return dStr;
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return dStr;
  }
};

// Opened from a product's details page (Category → Service → Product): the category, service, product and action
// arrive filled in and are shown as fixed values. Opened from elsewhere, the product can be chosen from the category.
export default function BookSlotDialog({ service, initialProduct, bmsService, products, action, onClose }) {
  const { t, base } = useI18n();
  const { user } = useAuth();
  const today = iso(new Date());
  const last = iso(new Date(Date.now() + 90 * 86400000));

  const serviceId = service?.id || "";
  const categoryTitle = pick(service, base)?.title || service?.en?.title || serviceId;

  // Filter products for this category
  const categoryProducts = useMemo(() => {
    if (Array.isArray(products) && products.length) return products;
    return BMS_PRODUCTS.filter((p) => p.categoryId === serviceId);
  }, [serviceId, products]);
  const fixed = !!(initialProduct && bmsService);
  const serviceTitle = bmsService ? (pick(bmsService, base)?.title || bmsService.en?.title || bmsService.id) : "";

  const defaultProductId = initialProduct?.id || (categoryProducts[0]?.id || "");
  const defaultProductName = initialProduct?.name ||
    (base === "ta" ? (categoryProducts[0]?.titleTa || categoryProducts[0]?.title) : categoryProducts[0]?.title) || "";

  const [formData, setFormData] = useState({
    userName: user?.name || "",
    userEmail: user?.email || "",
    userPhone: user?.phone || "",
    village: "",
    categoryId: serviceId,
    categoryName: categoryTitle,
    productId: defaultProductId,
    productName: defaultProductName,
    date: "",
    time: "",
    appointmentType: "physical", // "physical" or "online_meet"
    notes: "",
  });

  const selectedProduct = useMemo(() => {
    return categoryProducts.find((p) => p.id === formData.productId) || initialProduct || categoryProducts[0] || null;
  }, [categoryProducts, formData.productId, initialProduct]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [done, setDone] = useState(null);
  const [mine, setMine] = useState([]);

  // Load user's recent bookings safely
  useEffect(() => {
    bookingsAPI.mine().then((r) => setMine(r.bookings || [])).catch(() => {});
  }, [done]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const setField = (k) => (e) => {
    const val = e.target.value;
    setFormData((prev) => {
      const next = { ...prev, [k]: val };
      if (k === "productId") {
        const found = categoryProducts.find((p) => p.id === val);
        if (found) {
          next.productName = base === "ta" ? (found.titleTa || found.title) : found.title;
        }
      }
      return next;
    });
  };

  const handleApptTypeChange = (type) => {
    setFormData((prev) => ({ ...prev, appointmentType: type }));
  };

  const send = async (e) => {
    e.preventDefault();
    if (!formData.date || !formData.time) {
      setError(base === "ta" ? "தயவுசெய்து தேதி மற்றும் நேரத்தை தேர்ந்தெடுக்கவும்" : "Please pick both a date and time slot.");
      return;
    }
    if (!formData.userName.trim() || !formData.userEmail.trim()) {
      setError(base === "ta" ? "பெயர் மற்றும் மின்னஞ்சல் அவசியம்" : "User name and email address are required.");
      return;
    }
    if (!formData.village.trim()) {
      setError(base === "ta" ? "கிராமம் / வட்டாரம் / இடம் அவசியம்" : "Village / Location / Taluk is required.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const payload = {
        serviceId: serviceId,
        categoryId: serviceId,
        categoryName: categoryTitle,
        productId: formData.productId || defaultProductId,
        productName: formData.productName || defaultProductName || categoryTitle,
        bmsServiceId: bmsService?.id || selectedProduct?.serviceId || "",
        bmsServiceName: serviceTitle,
        date: formData.date,
        time: formData.time,
        appointmentType: formData.appointmentType,
        village: formData.village.trim(),
        location: formData.village.trim(),
        providerName: selectedProduct?.providerName || "",
        notes: formData.notes,
        userName: formData.userName.trim(),
        userEmail: formData.userEmail.trim(),
        userPhone: formData.userPhone.trim(),
      };

      const res = await bookingsAPI.create(payload);
      // Only the server's saved request counts as a confirmation (no request ID is made up here).
      if (!res?.booking?.id) throw new Error(base === "ta" ? "கோரிக்கை சேமிக்கப்படவில்லை. மீண்டும் முயற்சிக்கவும்." : "The request was not saved. Please try again.");
      const bookingData = res.booking;

      // Show top toast notification
      const successMsg = base === "ta" ? "கோரிக்கை வெற்றிகரமாக அனுப்பப்பட்டது!" : "Request sent successfully!";
      setToast(successMsg);
      setDone(bookingData);
    } catch (err) {
      const msg = err?.message || "";
      if (msg.includes("already booked") || msg.includes("conflict")) {
        setError(
          base === "ta"
            ? "இந்த நேரத்தில் இந்த கருவி / சேவை வழங்குநர் ஏற்கனவே முன்பதிவு செய்யப்பட்டுள்ளார். தயவுசெய்து மாற்று தேதி அல்லது நேரத்தைத் தேர்ந்தெடுக்கவும்."
            : "This provider / equipment is already booked for the selected date and time slot. Please choose another date or time slot."
        );
      } else {
        setError(msg || (base === "ta" ? "முன்பதிவு சமர்ப்பிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்." : "Failed to submit booking request. Please check your network and try again."));
      }
    } finally {
      setBusy(false);
    }
  };

  const recent = mine.slice(0, 3);

  return (
    <div className="modal" style={{ zIndex: 9999 }}>
      {/* Prominent Top Toast Notification */}
      {toast && (
        <div
          role="status"
          style={{
            position: "fixed",
            top: "24px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "#1b5e20",
            color: "#ffffff",
            padding: "12px 28px",
            borderRadius: "30px",
            boxShadow: "0 6px 20px rgba(0,0,0,0.35)",
            zIndex: 10001,
            fontWeight: "700",
            fontSize: "0.98rem",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            letterSpacing: "0.3px",
            border: "1.5px solid #81c784",
          }}
        >
          <span style={{ fontSize: "1.2rem", color: "#a5d6a7" }}>✓</span>
          <span>{toast}</span>
        </div>
      )}

      <form
        className="modal__box bk"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bk-title"
        onSubmit={send}
        style={{ maxWidth: "580px", maxHeight: "90vh", overflowY: "auto", position: "relative" }}
      >
        <div className="modal__top">
          <h2 id="bk-title" style={{ fontSize: "1.25rem", display: "flex", alignItems: "center", gap: "8px" }}>
            <ICalendar size={22} style={{ color: "#009E4F" }} />
            <span>{base === "ta" ? "முன்பதிவு கோரிக்கை" : "Request a Slot"} — {categoryTitle}</span>
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t("close")}>
            <IClose />
          </button>
        </div>

        {done ? (
          <div className="bk__success" style={{ textAlign: "center", padding: "16px 8px" }}>
            <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "#e8f4ec", color: "#009E4F", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px auto" }}>
              <ICheck size={32} />
            </div>
            <h3 style={{ color: "#009E4F", margin: "0 0 8px 0" }}>
              {base === "ta" ? "கோரிக்கை வெற்றிகரமாக அனுப்பப்பட்டது!" : "Request sent successfully!"}
            </h3>
            <p style={{ fontSize: "0.92rem", color: "#444", marginBottom: "16px" }}>
              {base === "ta"
                ? `உங்கள் கோரிக்கை எண்: ${done.id || done.bookingId}. நிர்வாகி ஆய்வு செய்து ${formData.userEmail} முகவரிக்கு மின்னஞ்சல் அனுப்புவார்.`
                : `Your Request ID is ${done.id || done.bookingId}. Our administrators have been notified. An email confirmation will be sent to ${formData.userEmail} once reviewed.`}
            </p>

            <dl className="bk__dl" style={{ textAlign: "left", background: "#f9fbf9", border: "1px solid #e1efe4", borderRadius: "8px", padding: "14px" }}>
              <div><dt>{base === "ta" ? "கோரிக்கை எண்" : "Request ID"}</dt><dd className="mono" style={{ fontWeight: "700", color: "#009E4F" }}>{done.id || done.bookingId}</dd></div>
              <div><dt>{base === "ta" ? "பிரிவு" : "Category"}</dt><dd>{categoryTitle}</dd></div>
              {(done.bmsServiceName || serviceTitle) && <div><dt>{base === "ta" ? "சேவை" : "Service"}</dt><dd>{done.bmsServiceName || serviceTitle}</dd></div>}
              <div><dt>{base === "ta" ? "பொருள் / சேவை" : "Product / Service"}</dt><dd><strong>{formData.productName}</strong></dd></div>
              {selectedProduct?.providerName && (
                <div><dt>{base === "ta" ? "வழங்குநர்" : "Service Provider"}</dt><dd style={{ color: "#007335", fontWeight: "600" }}>🛡️ {selectedProduct.providerName}</dd></div>
              )}
              {formData.village && (
                <div><dt>{base === "ta" ? "இடம் / கிராமம்" : "Village / Location"}</dt><dd>📍 {formData.village}</dd></div>
              )}
              <div><dt>{base === "ta" ? "தேதி" : "Date"}</dt><dd>{safeFormatDate(done.date)}</dd></div>
              <div><dt>{base === "ta" ? "நேரம்" : "Time"}</dt><dd>{done.time}</dd></div>
              <div>
                <dt>{base === "ta" ? "சந்திப்பு முறை" : "Appointment Type"}</dt>
                <dd>
                  {formData.appointmentType === "online_meet"
                    ? "📹 " + (base === "ta" ? "ஆன்லைன் ஆலோசனை (Google Meet)" : "Online Consultation (Google Meet)")
                    : "🏢 " + (base === "ta" ? "நேரடி வருகை (Service Centre)" : "Physical Appointment (On-Site)")}
                </dd>
              </div>
            </dl>

            <div className="modal__buttons" style={{ marginTop: "20px", display: "flex", gap: "12px", justifyContent: "center" }}>
              <Link to="/my-bookings" className="btn btn-outline" onClick={onClose}>
                {base === "ta" ? "எனது முன்பதிவுகள்" : "View My Bookings"}
              </Link>
              <button type="button" className="btn btn-green" onClick={onClose}>
                {t("close")}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="modal__lead" style={{ margin: "0 0 16px 0", fontSize: "0.9rem", color: "#485E52" }}>
              {base === "ta"
                ? "விவரங்களைப் பூர்த்தி செய்து அனுப்பவும். நிர்வாகி ஆய்வு செய்து மின்னஞ்சல் மூலம் உறுதிப்படுத்துவார்."
                : "Complete the details below to request your slot. Administrators will review and confirm via email notification."}
            </p>

            {fixed && (
              <dl className="bk__chosen" aria-label={base === "ta" ? "தேர்வு" : "Your selection"}>
                <div><dt>{base === "ta" ? "பிரிவு" : "Category"}</dt><dd>{categoryTitle}</dd></div>
                <div><dt>{base === "ta" ? "சேவை" : "Service"}</dt><dd>{serviceTitle}</dd></div>
                <div><dt>{base === "ta" ? "பொருள்" : "Product"}</dt><dd><strong>{formData.productName}</strong></dd></div>
                {action && <div><dt>{base === "ta" ? "செயல்" : "Action"}</dt><dd>{action}</dd></div>}
                {(selectedProduct?.price) && <div><dt>{base === "ta" ? "விலை" : "Price"}</dt><dd>{selectedProduct.price} {selectedProduct.priceUnit}</dd></div>}
              </dl>
            )}
            {/* Selected Product / Service (chosen here only when the form is opened without a product) */}
            {!fixed && <label className="fld">
              <span>{base === "ta" ? "தேர்ந்தெடுக்கப்பட்ட பொருள் / சேவை" : "Selected Product / Service"} *</span>
              {categoryProducts.length > 0 ? (
                <select id="bk-product" value={formData.productId} onChange={setField("productId")} required>
                  {categoryProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {base === "ta" ? (p.titleTa || p.title) : p.title} ({p.price} {p.priceUnit})
                    </option>
                  ))}
                </select>
              ) : (
                <input id="bk-product-text" type="text" value={formData.productName || categoryTitle} onChange={setField("productName")} required />
              )}
            </label>}

            {/* Verified Provider Badge if available */}
            {selectedProduct?.providerName && (
              <div style={{ background: "#f0f8f3", border: "1px solid #c2e2cc", borderRadius: "8px", padding: "10px 14px", margin: "-6px 0 14px 0", fontSize: "0.84rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <strong style={{ color: "#165a2d" }}>🛡️ {base === "ta" ? "சரிபார்க்கப்பட்ட சேவை வழங்குநர்" : "Verified Provider"}</strong>
                  <span style={{ fontSize: "0.76rem", background: "#dff0e4", color: "#1b5e20", padding: "2px 7px", borderRadius: "4px", fontWeight: "700" }}>Active & Verified</span>
                </div>
                <div style={{ marginTop: "4px", color: "#1a3824", fontWeight: "700", fontSize: "0.92rem" }}>{selectedProduct.providerName}</div>
                {selectedProduct.providerInfo && (
                  <div style={{ fontSize: "0.8rem", color: "#486653", marginTop: "2px" }}>{selectedProduct.providerInfo}</div>
                )}
                {selectedProduct.serviceLocations && selectedProduct.serviceLocations.length > 0 && (
                  <div style={{ fontSize: "0.78rem", color: "#007335", marginTop: "4px" }}>
                    📍 <strong>{base === "ta" ? "சேவை பகுதிகள்: " : "Coverage: "}</strong>
                    {selectedProduct.serviceLocations.join(", ")}
                  </div>
                )}
              </div>
            )}

            {/* User Details Pre-populated */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <label className="fld">
                <span>{base === "ta" ? "பெயர்" : "Your Name"} *</span>
                <input id="bk-user-name" type="text" value={formData.userName} onChange={setField("userName")} required placeholder="Full name" />
              </label>
              <label className="fld">
                <span>{base === "ta" ? "தொலைபேசி எண்" : "Phone Number"} *</span>
                <input id="bk-user-phone" type="tel" value={formData.userPhone} onChange={setField("userPhone")} required placeholder="+91 9876543210" />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <label className="fld">
                <span>{base === "ta" ? "மின்னஞ்சல் முகவரி" : "Email Address (for confirmation)"} *</span>
                <input id="bk-user-email" type="email" value={formData.userEmail} onChange={setField("userEmail")} required placeholder="you@example.com" />
              </label>
              <label className="fld">
                <span>{base === "ta" ? "கிராமம் / வட்டாரம் / இடம்" : "Village / Location / Taluk"} *</span>
                <input id="bk-village" type="text" value={formData.village} onChange={setField("village")} required placeholder={base === "ta" ? "எ.கா. பொள்ளாச்சி" : "e.g., Pollachi, Coimbatore"} />
              </label>
            </div>

            {/* Appointment Type Toggle (Physical vs Google Meet) */}
            <div className="fld" style={{ marginBottom: "14px" }}>
              <span style={{ display: "block", marginBottom: "8px", fontWeight: "600", fontSize: "0.88rem" }}>
                {base === "ta" ? "சந்திப்பு முறை (Appointment Type)" : "Appointment Type"} *
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => handleApptTypeChange("physical")}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: formData.appointmentType === "physical" ? "2px solid #009E4F" : "1.5px solid #d0d7d2",
                    background: formData.appointmentType === "physical" ? "#e8f4ec" : "#ffffff",
                    color: formData.appointmentType === "physical" ? "#00863f" : "#444444",
                    fontWeight: formData.appointmentType === "physical" ? "700" : "500",
                    fontSize: "0.86rem",
                    cursor: "pointer",
                    textAlign: "center",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <span>🏢</span>
                  <span>{base === "ta" ? "நேரடி வருகை" : "Physical Visit"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleApptTypeChange("online_meet")}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: formData.appointmentType === "online_meet" ? "2px solid #009E4F" : "1.5px solid #d0d7d2",
                    background: formData.appointmentType === "online_meet" ? "#e8f4ec" : "#ffffff",
                    color: formData.appointmentType === "online_meet" ? "#00863f" : "#444444",
                    fontWeight: formData.appointmentType === "online_meet" ? "700" : "500",
                    fontSize: "0.86rem",
                    cursor: "pointer",
                    textAlign: "center",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <span>📹</span>
                  <span>{base === "ta" ? "Google Meet ஆன்லைன்" : "Google Meet Call"}</span>
                </button>
              </div>
              {formData.appointmentType === "online_meet" && (
                <p style={{ margin: "6px 0 0 0", fontSize: "0.8rem", color: "#00863f" }}>
                  💡 {base === "ta" ? "நிர்வாகி ஒப்புதலுக்குப் பின் அதிகாரப்பூர்வ Google Meet இணைப்பு மின்னஞ்சல் மற்றும் முன்பதிவுகள் பக்கத்தில் வழங்கப்படும்." : "An authorized Google Meet link will be provided in your confirmation email and in-app bookings."}
                </p>
              )}
            </div>

            {/* Date and Time Row */}
            <div className="bk__row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <label className="fld">
                <span>{base === "ta" ? "தேதி" : "Requested Date"} *</span>
                <input id="bk-date" type="date" min={today} max={last} value={formData.date} onChange={setField("date")} required />
              </label>
              <label className="fld">
                <span>{base === "ta" ? "நேரம்" : "Preferred Time"} *</span>
                <select id="bk-time" value={formData.time} onChange={setField("time")} required>
                  <option value="" disabled>{t("bkChooseTime")}</option>
                  {BOOKING_SLOTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>

            {/* Additional Requirements */}
            <label className="fld">
              <span>{base === "ta" ? "கூடுதல் தேவைகள் / விவரங்கள்" : "Additional Requirements / Message"}</span>
              <textarea
                id="bk-notes"
                rows={3}
                maxLength={500}
                placeholder={base === "ta" ? "அளவுகள், ஏக்கர், ரகம் அல்லது குறிப்பிட்ட தேவைகள்..." : "e.g., Acreage, specific seed variety, machinery operator needed, or crop disease symptoms..."}
                value={formData.notes}
                onChange={setField("notes")}
              />
            </label>

            {error && (
              <p className="error" role="alert" style={{ margin: "10px 0", background: "#ffebee", padding: "10px", borderRadius: "6px", color: "#c62828" }}>
                ⚠ {error}
              </p>
            )}

            {recent.length > 0 && (
              <div className="bk__mine" style={{ marginTop: "12px", fontSize: "0.84rem" }}>
                <strong style={{ color: "#222" }}>{base === "ta" ? "உங்கள் சமீபத்திய முன்பதிவுகள்:" : "Your Recent Bookings:"}</strong>
                <ul style={{ margin: "4px 0 0 0", paddingLeft: "18px" }}>
                  {recent.map((b) => (
                    <li key={b.id || b.bookingId} style={{ margin: "2px 0" }}>
                      <span className="mono" style={{ fontWeight: "600" }}>{b.id || b.bookingId}</span> · {b.productName || b.serviceName} · {b.date} ·{" "}
                      <span className={`bk__st bk__st--${b.status}`}>{b.status}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="modal__buttons" style={{ marginTop: "16px", display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>
                {t("cancel")}
              </button>
              <button
                type="submit"
                className="btn btn-green"
                disabled={busy}
                style={{ minWidth: "150px", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
              >
                {busy && (
                  <span
                    style={{
                      display: "inline-block",
                      width: "14px",
                      height: "14px",
                      border: "2px solid #ffffff",
                      borderTopColor: "transparent",
                      borderRadius: "50%",
                      animation: "spin 0.8s linear infinite",
                    }}
                  />
                )}
                {busy ? (base === "ta" ? "அனுப்பப்படுகிறது…" : "Sending Request…") : (base === "ta" ? "கோரிக்கை அனுப்பு" : "Send Request")}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
