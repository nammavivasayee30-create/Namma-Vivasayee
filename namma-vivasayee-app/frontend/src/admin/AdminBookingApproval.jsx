import { useCallback, useEffect, useMemo, useState } from "react";
import { adminAPI } from "../api/admin.js";
import { ICalendar, ICheck, IClose } from "../components/Icons.jsx";
import AdminBmsCatalog from "./AdminBmsCatalog.jsx";

const STATUS_TABS = [
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
  { key: "cancelled", label: "Cancelled" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All Requests" },
];

export default function AdminBookingApproval() {
  const [activeView, setActiveView] = useState("bookings"); // "bookings" | "catalog"
  const [tab, setTab] = useState("pending");
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Review modal state
  const [reviewTarget, setReviewTarget] = useState(null); // booking being reviewed
  const [targetStatus, setTargetStatus] = useState("accepted"); // "accepted" | "rejected" | "completed"
  const [reviewNote, setReviewNote] = useState("");
  const [confirmedDate, setConfirmedDate] = useState("");
  const [confirmedTime, setConfirmedTime] = useState("");
  const [meetingLink, setMeetingLink] = useState("");
  const [adminInstructions, setAdminInstructions] = useState("");

  // View detail modal
  const [detailView, setDetailView] = useState(null);

  const load = useCallback(() => {
    adminAPI
      .getBookingRequests(tab)
      .then((r) => {
        setItems(r.items || []);
        setError("");
      })
      .catch((e) => setError(e.message));
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(
    () =>
      items.filter((b) => {
        const hay = `${b.user_name || ""} ${b.nv_id || ""} ${b.user_email || ""} ${b.user_phone || ""} ${b.service_name || ""} ${b.category_name || ""} ${b.bms_service_name || ""} ${b.product_name || ""} ${b.booking_id || b.id || ""}`.toLowerCase();
        return hay.includes(q.toLowerCase());
      }),
    [items, q]
  );

  const openReviewModal = (booking, status) => {
    setReviewTarget(booking);
    setTargetStatus(status);
    setReviewNote("");
    setConfirmedDate(booking.confirmed_date || booking.booking_date || "");
    setConfirmedTime(booking.confirmed_time || booking.booking_time || "");
    setMeetingLink(booking.meeting_link || "");
    setAdminInstructions(booking.admin_instructions || "");
  };

  const closeReviewModal = () => {
    setReviewTarget(null);
  };

  const submitReview = async (e) => {
    if (e) e.preventDefault();
    if (!reviewTarget) return;

    if (targetStatus === "accepted" && reviewTarget.appointment_type === "online_meet" && !meetingLink.trim()) {
      alert("Please provide a Google Meet link for online consultation appointments.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const payload = {
        confirmedDate: confirmedDate || reviewTarget.booking_date || "",
        confirmedTime: confirmedTime || reviewTarget.booking_time || "",
        meetingLink: meetingLink.trim(),
        adminInstructions: adminInstructions.trim(),
      };

      const result = await adminAPI.reviewBooking(
        reviewTarget.booking_id || reviewTarget.id,
        targetStatus,
        reviewNote.trim(),
        payload
      );

      const actionText =
        targetStatus === "accepted"
          ? "Accepted & Confirmed"
          : targetStatus === "completed"
          ? "Marked as Completed"
          : "Rejected";

      if (result.emailSent) {
        setToast(`Booking ${actionText}. Real email notification sent to ${reviewTarget.user_email}.`);
      } else {
        setToast(`Booking ${actionText}. (In-app notification saved; email dispatch attempted).`);
      }

      closeReviewModal();
      setDetailView(null);
      load();
      setTimeout(() => setToast(""), 6000);
    } catch (e) {
      setError(e.message || "Failed to submit review");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-stack">
      <div className="appr-header">
        <div>
          <h2 className="appr-header__title">Book My Slot — Hub Management</h2>
          <p className="appr-header__sub">
            Review slot requests, schedule appointments, assign Google Meet links, and manage verified product & equipment catalog.
          </p>
        </div>
      </div>

      {/* Main Section Navigation */}
      <div style={{ display: "flex", gap: "10px", margin: "0 0 16px 0", borderBottom: "2px solid #e1efe4", paddingBottom: "10px" }}>
        <button
          type="button"
          className={`adm-tab ${activeView === "bookings" ? "adm-tab--active" : ""}`}
          style={{ padding: "8px 18px", fontWeight: "700", borderRadius: "8px", border: "none", cursor: "pointer" }}
          onClick={() => setActiveView("bookings")}
        >
          Slot Requests & Approvals
        </button>
        <button
          type="button"
          className={`adm-tab ${activeView === "catalog" ? "adm-tab--active" : ""}`}
          style={{ padding: "8px 18px", fontWeight: "700", borderRadius: "8px", border: "none", cursor: "pointer" }}
          onClick={() => setActiveView("catalog")}
        >
          Product & Service Catalogue (Add / Update / Rates)
        </button>
      </div>

      {activeView === "catalog" ? (
        <AdminBmsCatalog />
      ) : (
        <>
          {/* Tabs */}
          <div className="adm-tabs" role="tablist">
        {STATUS_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`adm-tab ${tab === t.key ? "adm-tab--active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="adm-toolbar">
        <label className="fld adm-search" style={{ flex: 1, maxWidth: "450px" }}>
          <span className="sr-only">Search bookings</span>
          <input
            id="adm-book-q"
            type="search"
            placeholder="Search by ID, user, email, phone, product..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <span className="adm-count">
          {shown.length} booking{shown.length === 1 ? "" : "s"}
        </span>
      </div>

      {toast && (
        <div className="toast" role="status" style={{ background: "#2e7d32", color: "#fff", padding: "12px 18px", borderRadius: "8px", marginBottom: "16px", fontWeight: "600" }}>
          ✓ {toast}
        </div>
      )}
      {error && (
        <p className="error" role="alert" style={{ background: "#ffebee", color: "#c62828", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
          {error}
        </p>
      )}

      {/* Table */}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Applicant</th>
              <th>Category & Product</th>
              <th>Type</th>
              <th>Date & Time</th>
              <th>Status</th>
              <th>Submitted</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((b) => {
              const isMeet = b.appointment_type === "online_meet";
              return (
                <tr key={b.booking_id || b.id}>
                  <td className="mono" style={{ fontWeight: "700", color: "#1b5e20", whiteSpace: "nowrap" }}>
                    {b.booking_id || b.id}
                  </td>
                  <td>
                    <strong>{b.user_name || "Unknown"}</strong>
                    {b.user_phone && <div className="adm-sub" style={{ fontSize: "0.82rem", color: "#555" }}>{b.user_phone}</div>}
                    {b.user_email && <div className="adm-sub" style={{ fontSize: "0.82rem", color: "#666" }}>{b.user_email}</div>}
                    {b.village && <div className="adm-sub" style={{ fontSize: "0.82rem", color: "#2e7d32" }}>{b.village}</div>}
                  </td>
                  <td>
                    <div style={{ fontWeight: "600", color: "#1e3a1e" }}>{b.product_name || b.service_name || "—"}</div>
                    <div className="adm-sub" style={{ fontSize: "0.78rem", color: "#2e7d32" }}>
                      {b.category_name || b.service_name}{b.bms_service_name ? ` › ${b.bms_service_name}` : ""}
                    </div>
                    {b.provider_name && (
                      <div className="adm-sub" style={{ fontSize: "0.76rem", color: "#007335", fontWeight: "600" }}>
                        {b.provider_name}
                      </div>
                    )}
                  </td>
                  <td>
                    {isMeet ? (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "3px 8px", background: "#e8f0fe", color: "#1967d2", borderRadius: "12px", fontSize: "0.78rem", fontWeight: "600" }}>
                        Google Meet
                      </span>
                    ) : (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "3px 8px", background: "#f1f8e9", color: "#33691e", borderRadius: "12px", fontSize: "0.78rem", fontWeight: "600" }}>
                        Physical
                      </span>
                    )}
                  </td>
                  <td>
                    <div><strong>{b.confirmed_date || b.booking_date ? new Date(b.confirmed_date || b.booking_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}</strong></div>
                    <div className="adm-sub" style={{ fontSize: "0.82rem", color: "#555" }}>{b.confirmed_time || b.booking_time || "—"}</div>
                    {b.meeting_link && (
                      <div style={{ marginTop: "4px" }}>
                        <a href={b.meeting_link} target="_blank" rel="noopener noreferrer" style={{ fontSize: "0.78rem", color: "#1967d2", textDecoration: "underline", display: "inline-flex", alignItems: "center", gap: "3px" }}>
                          Join Meet
                        </a>
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`appr-status appr-status--${b.status}`}>
                      {b.status === "accepted" ? "✓ Accepted" : b.status === "rejected" ? "✕ Rejected" : b.status === "cancelled" ? "Cancelled" : b.status === "completed" ? "★ Completed" : "Pending"}
                    </span>
                  </td>
                  <td style={{ fontSize: "0.82rem", color: "#777", whiteSpace: "nowrap" }}>
                    {b.created_at ? new Date(b.created_at).toLocaleDateString("en-IN") : "—"}
                  </td>
                  <td className="adm-actions" style={{ whiteSpace: "nowrap" }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setDetailView(b)}
                      title="View Details"
                    >
                      View
                    </button>

                    {b.status === "pending" && (
                      <>
                        <button
                          type="button"
                          className="btn btn-green btn-sm"
                          disabled={busy}
                          onClick={() => openReviewModal(b, "accepted")}
                          title="Accept & Schedule"
                        >
                          <ICheck size={13} /> Accept
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busy}
                          onClick={() => openReviewModal(b, "rejected")}
                          title="Reject"
                        >
                          <IClose size={13} /> Reject
                        </button>
                      </>
                    )}

                    {b.status === "accepted" && (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ background: "#0288d1", color: "#fff", borderColor: "#0288d1" }}
                          disabled={busy}
                          onClick={() => openReviewModal(b, "accepted")}
                          title="Update Schedule / Meet Link"
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ background: "#4caf50", color: "#fff", borderColor: "#4caf50" }}
                          disabled={busy}
                          onClick={() => openReviewModal(b, "completed")}
                          title="Mark as Completed"
                        >
                          Complete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
            {shown.length === 0 && (
              <tr>
                <td colSpan={8} className="adm-empty" style={{ textAlign: "center", padding: "40px", color: "#888" }}>
                  No {tab === "all" ? "" : tab} booking requests found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Review / Decision Modal */}
      {reviewTarget && (
        <div className="modal" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div
            className="modal__box"
            role="dialog"
            aria-modal="true"
            style={{ maxWidth: "600px", width: "95%", maxHeight: "90vh", overflowY: "auto" }}
          >
            <div className="modal__top" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e0e0e0", paddingBottom: "12px", marginBottom: "16px" }}>
              <h2 style={{ fontSize: "1.25rem", margin: 0, color: "#1b5e20" }}>
                {targetStatus === "accepted" ? "Confirm & Schedule Slot" : targetStatus === "completed" ? "Mark Appointment Completed" : "Reject Booking Request"}
              </h2>
              <button type="button" className="icon-btn" onClick={closeReviewModal} aria-label="Close">
                <IClose />
              </button>
            </div>

            <form onSubmit={submitReview} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Summary box */}
              <div style={{ background: "#f9fbf9", border: "1px solid #c8e6c9", borderRadius: "8px", padding: "12px 16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <span style={{ fontSize: "0.85rem", fontWeight: "700", color: "#1b5e20" }}>
                    ID: {reviewTarget.booking_id || reviewTarget.id}
                  </span>
                  <span style={{ fontSize: "0.82rem", fontWeight: "600", color: reviewTarget.appointment_type === "online_meet" ? "#1967d2" : "#33691e" }}>
                    {reviewTarget.appointment_type === "online_meet" ? "Online Google Meet" : "In-Person Appointment"}
                  </span>
                </div>
                <div style={{ fontSize: "0.95rem", fontWeight: "700", color: "#222" }}>
                  {reviewTarget.product_name || reviewTarget.service_name}
                </div>
                <div style={{ fontSize: "0.85rem", color: "#555", marginTop: "4px" }}>
                  Requested by: <strong>{reviewTarget.user_name}</strong> ({reviewTarget.user_email || "no email"}) • {reviewTarget.user_phone || "—"}
                </div>
                <div style={{ fontSize: "0.85rem", color: "#666", marginTop: "2px" }}>
                  Requested for: {reviewTarget.booking_date} at {reviewTarget.booking_time}
                </div>
              </div>

              {/* Status Selector */}
              <div>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: "600", marginBottom: "6px", color: "#333" }}>
                  Decision Status:
                </label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                    <input
                      type="radio"
                      name="decisionStatus"
                      value="accepted"
                      checked={targetStatus === "accepted"}
                      onChange={() => setTargetStatus("accepted")}
                    />
                    <span style={{ fontWeight: "600", color: "#2e7d32" }}>Accept & Confirm</span>
                  </label>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                    <input
                      type="radio"
                      name="decisionStatus"
                      value="rejected"
                      checked={targetStatus === "rejected"}
                      onChange={() => setTargetStatus("rejected")}
                    />
                    <span style={{ fontWeight: "600", color: "#c62828" }}>Reject Request</span>
                  </label>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                    <input
                      type="radio"
                      name="decisionStatus"
                      value="completed"
                      checked={targetStatus === "completed"}
                      onChange={() => setTargetStatus("completed")}
                    />
                    <span style={{ fontWeight: "600", color: "#0288d1" }}>Mark Completed</span>
                  </label>
                </div>
              </div>

              {/* Date & Time adjustment when accepting */}
              {targetStatus === "accepted" && (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.82rem", fontWeight: "600", marginBottom: "4px" }}>
                        Confirmed Date:
                      </label>
                      <input
                        type="date"
                        className="fld-input"
                        value={confirmedDate}
                        onChange={(e) => setConfirmedDate(e.target.value)}
                        style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #ccc" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.82rem", fontWeight: "600", marginBottom: "4px" }}>
                        Confirmed Time Slot:
                      </label>
                      <input
                        type="text"
                        className="fld-input"
                        placeholder="e.g. 10:30 AM - 11:30 AM"
                        value={confirmedTime}
                        onChange={(e) => setConfirmedTime(e.target.value)}
                        style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #ccc" }}
                      />
                    </div>
                  </div>

                  {/* Google Meet Link field */}
                  <div>
                    <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.82rem", fontWeight: "600", marginBottom: "4px" }}>
                      <span>Google Meet Link {reviewTarget.appointment_type === "online_meet" ? "(Required for Online Consult)" : "(Optional)"}:</span>
                      {meetingLink && (
                        <a href={meetingLink} target="_blank" rel="noopener noreferrer" style={{ color: "#1967d2", fontSize: "0.78rem", textDecoration: "underline" }}>
                          Test Link
                        </a>
                      )}
                    </label>
                    <input
                      type="url"
                      className="fld-input"
                      placeholder="https://meet.google.com/abc-defg-hij"
                      value={meetingLink}
                      onChange={(e) => setMeetingLink(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #ccc" }}
                    />
                    <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ fontSize: "0.78rem", padding: "3px 8px" }}
                        onClick={() => {
                          const rand = () => Math.random().toString(36).substring(2, 5);
                          setMeetingLink(`https://meet.google.com/${rand()}-${rand()}-${rand()}`);
                        }}
                      >
                        Generate Sample Meet Link
                      </button>
                      <a
                        href="https://meet.google.com/new"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline btn-sm"
                        style={{ fontSize: "0.78rem", padding: "3px 8px", color: "#1967d2" }}
                      >
                        + Create on Google Meet
                      </a>
                    </div>
                  </div>

                  {/* Admin Instructions */}
                  <div>
                    <label style={{ display: "block", fontSize: "0.82rem", fontWeight: "600", marginBottom: "4px" }}>
                      Admin Instructions / Notes for User:
                    </label>
                    <textarea
                      rows={2}
                      className="fld-input"
                      placeholder="e.g. Please keep your soil test sample / land documents ready before the meeting."
                      value={adminInstructions}
                      onChange={(e) => setAdminInstructions(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #ccc" }}
                    />
                  </div>
                </>
              )}

              {/* Review Note / Reason */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: "600", marginBottom: "4px" }}>
                  {targetStatus === "rejected" ? "Rejection Reason (Sent to User in Email): *" : "Internal Review Note (Optional):"}
                </label>
                <textarea
                  rows={2}
                  className="fld-input"
                  placeholder={
                    targetStatus === "rejected"
                      ? "Explain why the slot request cannot be accommodated..."
                      : "Optional note for admin records or email notification..."
                  }
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  required={targetStatus === "rejected"}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #ccc" }}
                />
              </div>

              {/* Email dispatch notice */}
              <div style={{ background: "#e8f5e9", borderLeft: "4px solid #2e7d32", padding: "10px 14px", borderRadius: "4px", fontSize: "0.82rem", color: "#1b5e20" }}>
                <strong>Instant User Notification:</strong> Clicking Submit will update the booking, post an in-app alert to the user's notification feed, and dispatch an official HTML confirmation email to <strong>{reviewTarget.user_email || "user email"}</strong>.
              </div>

              <div className="modal__buttons" style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "12px" }}>
                <button type="button" className="btn btn-outline" onClick={closeReviewModal} disabled={busy}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`btn ${targetStatus === "accepted" ? "btn-green" : targetStatus === "completed" ? "btn-primary" : "btn-danger"}`}
                  disabled={busy}
                >
                  {busy ? "Processing..." : targetStatus === "accepted" ? "Confirm & Send Email" : targetStatus === "completed" ? "Mark Complete" : "Reject & Send Email"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Booking detail modal */}
      {detailView && (
        <div className="modal" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="book-detail" style={{ maxWidth: "650px", width: "95%", maxHeight: "90vh", overflowY: "auto" }}>
            <div className="modal__top" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e0e0e0", paddingBottom: "12px", marginBottom: "16px" }}>
              <h2 id="book-detail" style={{ fontSize: "1.25rem", margin: 0, color: "#1b5e20" }}>
                Slot Request #{detailView.booking_id || detailView.id}
              </h2>
              <button type="button" className="icon-btn" onClick={() => setDetailView(null)} aria-label="Close">
                <IClose />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
              <div style={{ background: "#f8f9fa", padding: "10px 14px", borderRadius: "8px" }}>
                <div style={{ fontSize: "0.75rem", color: "#666", textTransform: "uppercase", fontWeight: "600" }}>Applicant</div>
                <div style={{ fontWeight: "700", fontSize: "1rem", color: "#222" }}>{detailView.user_name || "—"}</div>
                <div style={{ fontSize: "0.85rem", color: "#555" }}>{detailView.user_phone || "—"}</div>
                <div style={{ fontSize: "0.85rem", color: "#555" }}>{detailView.user_email || "—"}</div>
                {detailView.village && <div style={{ fontSize: "0.85rem", color: "#2e7d32", fontWeight: "600" }}>{detailView.village}</div>}
                <div style={{ fontSize: "0.8rem", color: "#888" }}>ID: {detailView.nv_id || "—"}</div>
              </div>

              <div style={{ background: "#f8f9fa", padding: "10px 14px", borderRadius: "8px" }}>
                <div style={{ fontSize: "0.75rem", color: "#666", textTransform: "uppercase", fontWeight: "600" }}>Service / Product</div>
                <div style={{ fontWeight: "700", fontSize: "1rem", color: "#1b5e20" }}>{detailView.product_name || detailView.service_name || "—"}</div>
                <div style={{ fontSize: "0.85rem", color: "#555" }}>Category: {detailView.category_name || detailView.service_name}</div>
                {detailView.bms_service_name && <div style={{ fontSize: "0.85rem", color: "#555" }}>Service: {detailView.bms_service_name}</div>}
                {detailView.provider_name && (
                  <div style={{ fontSize: "0.82rem", color: "#007335", fontWeight: "600", marginTop: "2px" }}>
                    Provider: {detailView.provider_name}
                  </div>
                )}
                <div style={{ fontSize: "0.85rem", color: "#555", marginTop: "4px" }}>
                  Mode:{" "}
                  <strong style={{ color: detailView.appointment_type === "online_meet" ? "#1967d2" : "#2e7d32" }}>
                    {detailView.appointment_type === "online_meet" ? "Online Google Meet" : "Physical In-Person"}
                  </strong>
                </div>
              </div>
            </div>

            <dl className="adm-dl" style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: "8px 16px", fontSize: "0.9rem" }}>
              <dt style={{ fontWeight: "600", color: "#555" }}>Status:</dt>
              <dd>
                <span className={`appr-status appr-status--${detailView.status}`} style={{ display: "inline-block" }}>
                  {detailView.status === "accepted" ? "✓ Accepted" : detailView.status === "rejected" ? "✕ Rejected" : detailView.status === "cancelled" ? "Cancelled" : detailView.status === "completed" ? "★ Completed" : "Pending"}
                </span>
              </dd>

              <dt style={{ fontWeight: "600", color: "#555" }}>Requested Slot:</dt>
              <dd>{detailView.booking_date} ({detailView.booking_time || "Any time"})</dd>

              {detailView.confirmed_date && (
                <>
                  <dt style={{ fontWeight: "600", color: "#1b5e20" }}>Confirmed Slot:</dt>
                  <dd style={{ fontWeight: "700", color: "#1b5e20" }}>{detailView.confirmed_date} ({detailView.confirmed_time || detailView.booking_time})</dd>
                </>
              )}

              {detailView.meeting_link && (
                <>
                  <dt style={{ fontWeight: "600", color: "#1967d2" }}>Google Meet:</dt>
                  <dd>
                    <a
                      href={detailView.meeting_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-sm"
                      style={{ color: "#1967d2", borderColor: "#1967d2", display: "inline-flex", alignItems: "center", gap: "6px" }}
                    >
                      Open Google Meet
                    </a>
                    <div style={{ fontSize: "0.78rem", color: "#666", marginTop: "4px" }}>{detailView.meeting_link}</div>
                  </dd>
                </>
              )}

              <dt style={{ fontWeight: "600", color: "#555" }}>User Notes:</dt>
              <dd style={{ whiteSpace: "pre-wrap", background: "#fafafa", padding: "6px 10px", borderRadius: "4px" }}>
                {detailView.notes || "None provided"}
              </dd>

              {detailView.admin_instructions && (
                <>
                  <dt style={{ fontWeight: "600", color: "#1b5e20" }}>Admin Notes:</dt>
                  <dd style={{ whiteSpace: "pre-wrap", background: "#e8f5e9", padding: "6px 10px", borderRadius: "4px", color: "#1b5e20" }}>
                    {detailView.admin_instructions}
                  </dd>
                </>
              )}

              {detailView.review_note && (
                <>
                  <dt style={{ fontWeight: "600", color: "#c62828" }}>Decision Note:</dt>
                  <dd style={{ whiteSpace: "pre-wrap", background: "#ffebee", padding: "6px 10px", borderRadius: "4px" }}>
                    {detailView.review_note}
                  </dd>
                </>
              )}

              <dt style={{ fontWeight: "600", color: "#555" }}>Submitted At:</dt>
              <dd>{detailView.created_at ? new Date(detailView.created_at).toLocaleString("en-IN") : "—"}</dd>

              {detailView.reviewed_at && (
                <>
                  <dt style={{ fontWeight: "600", color: "#555" }}>Reviewed At:</dt>
                  <dd>{new Date(detailView.reviewed_at).toLocaleString("en-IN")} by {detailView.reviewed_by || "Admin"}</dd>
                </>
              )}
            </dl>

            <div className="modal__buttons" style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
              <button type="button" className="btn btn-outline" onClick={() => setDetailView(null)}>
                Close
              </button>
              {detailView.status === "pending" && (
                <>
                  <button
                    type="button"
                    className="btn btn-green"
                    disabled={busy}
                    onClick={() => {
                      const d = detailView;
                      setDetailView(null);
                      openReviewModal(d, "accepted");
                    }}
                  >
                    <ICheck size={15} /> Accept / Schedule
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={busy}
                    onClick={() => {
                      const d = detailView;
                      setDetailView(null);
                      openReviewModal(d, "rejected");
                    }}
                  >
                    <IClose size={15} /> Reject
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
