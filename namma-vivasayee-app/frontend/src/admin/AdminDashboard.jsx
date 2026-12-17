import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminAPI } from "../api/admin.js";
import {
  IFlame, ICalendar, ISprout, IUsers, ITag, IBell
} from "../components/Icons.jsx";

function SignupChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const ticks = [max, Math.round(max / 2), 0].filter((v, i, a) => a.indexOf(v) === i);
  const fmt = (day) => new Date(`${day}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return (
    <figure className="adm-chart">
      <figcaption>New sign-ups, last 14 days</figcaption>
      <div className="adm-chart__plot">
        <div className="adm-chart__axis" aria-hidden="true">{ticks.map((v) => <span key={v}>{v}</span>)}</div>
        <div className="adm-chart__bars" aria-hidden="true">
          {data.map((d) => (
            <div key={d.day} className="adm-chart__col" tabIndex={-1}>
              <span className="adm-chart__bar" style={{ height: `${(d.count / max) * 100}%` }} />
              <span className="adm-chart__tip">{fmt(d.day)} · {d.count} sign-up{d.count === 1 ? "" : "s"}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="adm-chart__x" aria-hidden="true">
        <span>{fmt(data[0].day)}</span><span>{fmt(data[data.length - 1].day)}</span>
      </div>
      <table className="sr-only">
        <caption>New sign-ups per day</caption>
        <thead><tr><th>Day</th><th>Sign-ups</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.day}><td>{d.day}</td><td>{d.count}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}

export default function AdminDashboard() {
  const [s, setS] = useState(null);
  const [pendingVideos, setPendingVideos] = useState([]);
  const [pendingBookings, setPendingBookings] = useState([]);
  const [pendingPromos, setPendingPromos] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    adminAPI.stats().then((r) => setS(r.stats)).catch((e) => setError(e.message));
    adminAPI.getVideoSubmissions("pending").then((r) => setPendingVideos(r.items || [])).catch(() => {});
    adminAPI.getBookingRequests("pending").then((r) => setPendingBookings(r.items || [])).catch(() => {});
    if (adminAPI.getPromotionRequests) {
      adminAPI.getPromotionRequests().then((r) => setPendingPromos((r.items || []).filter((p) => p.status === "pending"))).catch(() => {});
    }
    if (adminAPI.getNotifications) {
      adminAPI.getNotifications().then((r) => setNotifications(r.items || [])).catch(() => {});
    }
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!s) return <p className="muted">Loading…</p>;

  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const coreSections = [
    {
      id: "trending",
      title: "Trending Vivasayee",
      icon: IFlame,
      badge: `${pendingVideos.length} Pending`,
      badgeType: "trending",
      desc: "Review & validate farmer uploads: accepts a post only with at most 2 videos (up to 40 seconds each) and at most 5 photos, with an email to the member.",
      btnText: `Review Submissions (${pendingVideos.length})`,
      link: "/admin/videos"
    },
    {
      id: "farmers",
      title: "Farmers & Role Verification",
      icon: IUsers,
      badge: `${s.farmers} Farmers`,
      badgeType: "farmers",
      desc: "Verify whether users are genuine farmers (Uzhavar Card / Land ID check). Access complete farmer directory with instant Excel (.csv) export.",
      btnText: "Verify & Export Farmers (Excel)",
      link: "/admin/farmers"
    },
    {
      id: "bookings",
      title: "Book My Slot",
      icon: ICalendar,
      badge: `${pendingBookings.length} Requests`,
      badgeType: "slot",
      desc: "Manage and approve farmer service bookings (Soil tests, harvesters, cold storage) with automated status updates sent to farmer email addresses.",
      btnText: `Manage Bookings (${pendingBookings.length})`,
      link: "/admin/bookings"
    },
    {
      id: "promotions",
      title: "Promotions & Ads",
      icon: ITag,
      badge: `${pendingPromos.length} Requests`,
      badgeType: "promo",
      desc: "Upload admin promotional ads and video campaigns, or review incoming commercial offers from agri-businesses with Accept/Reject controls.",
      btnText: `Manage Promotions (${pendingPromos.length} Pending)`,
      link: "/admin/promotions"
    },
    {
      id: "notifications",
      title: "Notifications & Messages",
      icon: IBell,
      badge: `${unreadNotifs} Unread`,
      badgeType: "notif",
      desc: "Live stream of critical system events: newly uploaded farmer videos, verification requests, booking updates, promo pitches, and user enquiries.",
      btnText: `Open Activity Stream (${unreadNotifs} Unread)`,
      link: "/admin/notifications"
    },
    {
      id: "farming",
      title: "Farming Content Management",
      icon: ISprout,
      badge: `${s.categories} Categories`,
      badgeType: "farming",
      desc: "Add, edit, or delete agricultural categories, guide topics, slides, and Thirukkural verses reflected instantly on the user-facing Farming Page.",
      btnText: "Manage Farming Guides",
      link: "/admin/farming"
    }
  ];

  const tiles = [
    { label: "Registered users", value: s.users, note: `${s.newThisWeek} new this week`, to: "/admin/users" },
    { label: "Farmers", value: s.farmers, note: `${s.verifiedFarmers ?? 0} verified`, to: "/admin/farmers" },
    { label: "Manufacturers", value: s.manufacturers, to: "/admin/users" },
    { label: "General users", value: s.general, to: "/admin/users" },
    { label: "Agri entrepreneurs", value: s.entrepreneurs ?? 0, to: "/admin/users" },
    { label: "Accounts waiting for approval", value: s.pendingUsers || 0, warn: (s.pendingUsers || 0) > 0, to: "/admin/users?status=pending" },
    { label: "Blocked accounts", value: s.blocked, warn: s.blocked > 0, to: "/admin/users?status=blocked" },
    { label: "Open e-Sevai requests", value: s.requestsOpen ?? 0, warn: (s.requestsOpen ?? 0) > 0, to: "/admin/requests" },
    { label: "Voice questions waiting", value: s.voiceWaiting ?? 0, warn: (s.voiceWaiting ?? 0) > 0, to: "/admin/feedback" },
    { label: "New feedback", value: s.feedbackNew ?? 0, to: "/admin/feedback" },
    { label: "Mandi prices (7 days)", value: s.mandiRows ?? 0, to: "/admin/sevai" },
    { label: "Animals registered", value: s.animals ?? 0, to: "/admin/sevai" },
    { label: "Active promotions", value: s.promotions, to: "/admin/promotions" },
    { label: "Trending posts", value: s.posts, to: "/admin/videos" },
    { label: "Messages & Enquiries", value: s.messages, to: "/admin/notifications" },
  ];

  const content = [
    { label: "Vivasayam categories", value: s.categories },
    { label: "Guide topics", value: s.topics },
    { label: "Book My Slot services", value: s.services },
    { label: "Service centres", value: s.listings },
  ];

  return (
    <div className="adm-stack">
      {/* 5 Dedicated Requirement Sections (+ Farming) */}
      <div>
        <h2 style={{ fontSize: "19px", fontWeight: "700", marginBottom: "12px", color: "var(--brand-ink)" }}>
          Administrative Control Centers
        </h2>
        <div className="adm-core-grid adm-core-grid--six">
          {coreSections.map((sec) => {
            const Icon = sec.icon;
            return (
              <section key={sec.id} className="adm-core-card">
                <div className="adm-core-card__head">
                  <span className={`adm-core-card__badge adm-core-card__badge--${sec.badgeType}`}>
                    <Icon size={16} /> {sec.title}
                  </span>
                  <span className="adm-core-count">{sec.badge}</span>
                </div>
                <h3 className="adm-core-card__title">{sec.title}</h3>
                <p className="adm-core-card__desc">{sec.desc}</p>
                <div className="adm-core-card__foot">
                  <Link to={sec.link} className="btn btn-green btn-sm btn-block">
                    {sec.btnText}
                  </Link>
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* Analytics Metric Tiles */}
      <div>
        <h2 style={{ fontSize: "18px", fontWeight: "700", margin: "16px 0 10px", color: "var(--brand-ink)" }}>
          Application Metric Overview
        </h2>
        <div className="adm-tiles">
          {tiles.map((x) => (
            <Link key={x.label} to={x.to} className={`adm-tile${x.warn ? " adm-tile--warn" : ""}`}>
              <span className="adm-tile__label">{x.label}</span>
              <strong className="adm-tile__value">{x.value}</strong>
              {x.note && <span className="adm-tile__note">{x.note}</span>}
            </Link>
          ))}
        </div>
      </div>

      <div className="adm-split">
        <section className="adm-card"><SignupChart data={s.signups} /></section>
        <section className="adm-card">
          <h2 className="adm-card__title">System Content & Directory</h2>
          <dl className="adm-dl">{content.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}</dl>
          <div style={{ display: "flex", gap: "8px", marginTop: "12px", flexWrap: "wrap" }}>
            <Link to="/admin/farming" className="btn btn-green btn-sm">Farming Content</Link>
            <Link to="/admin/content" className="btn btn-outline btn-sm">All Services & Centers</Link>
          </div>
          <p className="adm-muted" style={{ marginTop: "12px" }}>Newsletter subscribers: <strong>{s.subscribers}</strong></p>
        </section>
      </div>
    </div>
  );
}
