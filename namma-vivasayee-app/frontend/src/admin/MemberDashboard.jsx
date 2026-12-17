// Admin view of one member's dashboard: what the farmer, manufacturer, Agri Entrepreneur or general user
// sees in their own app — profile, Book My Slot requests, Trending posts, e-Sevai requests, schemes, animals,
// Buy & Sell listings, questions and promotions. Read-only; changes are made in each admin section.
import { useEffect, useState } from "react";
import { adminAPI } from "../api/admin.js";
import { IClose } from "../components/Icons.jsx";

const ROLE = { farmer: "Farmer", manufacturer: "Manufacturer", entrepreneur: "Agri Entrepreneur", general: "General user" };
const fmt = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
const Chip = ({ s }) => <span className={`mdash__chip mdash__chip--${String(s || "").toLowerCase()}`}>{s || "—"}</span>;

function Section({ title, rows, empty, cols }) {
  return (
    <section className="mdash__sec">
      <h3>{title} <span className="mdash__count">{rows.length}</span></h3>
      {rows.length === 0 ? <p className="mdash__empty">{empty}</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr>{cols.map(([h]) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => <tr key={r.id || r.key || i}>{cols.map(([h, f]) => <td key={h}>{f(r)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function MemberDashboard({ nvId, onClose }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    adminAPI.userDashboard(nvId).then((r) => alive && setD(r)).catch((e) => alive && setError(e.message || "Could not load the dashboard"));
    return () => { alive = false; };
  }, [nvId]);
  const u = d?.user || {};
  return (
    <div className="modal" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal__box mdash" role="dialog" aria-modal="true" aria-labelledby="mdash-title">
        <div className="modal__top">
          <h2 id="mdash-title">{u.name || nvId}'s dashboard</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><IClose /></button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {!d && !error && <p className="adm-empty">Loading…</p>}
        {d && (
          <>
            <div className="mdash__head">
              {(u.avatarUrl || u.logoUrl) && <img src={u.avatarUrl || u.logoUrl} alt="" className="mdash__avatar" />}
              <div className="mdash__who">
                <strong className="mono">{u.nvId}</strong>
                <span>{ROLE[u.role] || u.role} · <Chip s={u.status} /></span>
                <span>{u.email} · {u.phone}</span>
                {(u.companyName || u.location || u.district) && <span>{[u.companyName, u.location, u.district, u.state].filter(Boolean).join(" · ")}</span>}
                <span className="mdash__muted">Joined {fmt(u.createdAt)}</span>
              </div>
            </div>
            <div className="mdash__stats">
              {[["Slot requests", d.bookings], ["Trending posts", d.posts], ["e-Sevai requests", d.requests], ["Listings", d.listings]].map(([l, a]) => (
                <div key={l}><b>{(a || []).length}</b><span>{l}</span></div>
              ))}
            </div>
            <Section title="Book My Slot requests" rows={d.bookings || []} empty="No slot requests yet." cols={[
              ["Item", (r) => r.product_name || r.bms_service_name || r.service_name || r.category_name],
              ["Category", (r) => r.category_name], ["Date", (r) => `${r.booking_date || "—"} ${r.time_slot || ""}`],
              ["Status", (r) => <Chip s={r.status} />], ["Requested", (r) => fmt(r.created_at)]]} />
            <Section title="Trending Vivasayee posts" rows={d.posts || []} empty="No posts yet." cols={[
              ["Title", (r) => r.title], ["Media", (r) => `${(r.media || []).filter((m) => m.kind === "video").length} videos, ${(r.media || []).filter((m) => m.kind === "photo").length} photos`],
              ["Views", (r) => r.views ?? 0], ["Status", (r) => <Chip s={r.status} />], ["Posted", (r) => fmt(r.created_at)]]} />
            <Section title="e-Sevai requests" rows={d.requests || []} empty="No e-Sevai requests." cols={[
              ["Service", (r) => r.service], ["Status", (r) => <Chip s={r.status} />], ["Sent", (r) => fmt(r.created_at)]]} />
            <Section title="Scheme applications" rows={d.applications || []} empty="No scheme applications." cols={[
              ["Scheme", (r) => r.scheme || r.scheme_en], ["Status", (r) => <Chip s={r.status} />], ["Applied", (r) => fmt(r.created_at)]]} />
            <Section title="Animals" rows={d.animals || []} empty="No animals added." cols={[
              ["Animal", (r) => r.name || r.tag || r.species], ["Kind", (r) => r.species], ["Breed", (r) => r.breed || "—"], ["Count", (r) => r.head_count || 1]]} />
            <Section title="Buy & Sell listings" rows={d.listings || []} empty="No listings." cols={[
              ["Title", (r) => r.title], ["Type", (r) => r.kind], ["Price", (r) => (r.price ? `₹${r.price} ${r.price_unit || ""}` : "—")], ["Status", (r) => <Chip s={r.status} />]]} />
            <Section title="Questions to experts" rows={d.questions || []} empty="No questions." cols={[
              ["Question", (r) => r.title], ["Crop", (r) => r.crop || "—"], ["Asked", (r) => fmt(r.created_at)]]} />
            {(u.role === "manufacturer" || (d.promotions || []).length > 0) && (
              <Section title="Promotions" rows={d.promotions || []} empty="No promotions." cols={[
                ["Offer", (r) => r.title], ["Discount", (r) => `${r.discount}%`], ["Valid till", (r) => r.valid_till || "—"], ["Status", (r) => <Chip s={r.status} />]]} />
            )}
          </>
        )}
        <div className="modal__buttons"><button type="button" className="btn btn-outline" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}
