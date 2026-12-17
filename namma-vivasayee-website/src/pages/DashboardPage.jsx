import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Bell, CalendarCheck, CheckCircle2, Clock, Flame, Grid, Megaphone, PawPrint, ShieldCheck, Sprout, Tractor, User
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LangContext";
import { useVivasayam } from "../hooks/useVivasayam";
import { bookingsAPI, notificationsAPI, sevaiAPI, trendingAPI } from "../services/api";
import { categoryImageUrl } from "../utils/assets";
import { WebKural, WebWidgets, WebSlideshow, WebMarquee } from "../components/AppHighlights";
import FieldLandscape from "../components/FieldLandscape";
import "../styles/field.css";

const STATUS_BADGE = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  accepted: "bg-emerald-50 text-emerald-800 border-emerald-200",
  confirmed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  completed: "bg-sky-50 text-sky-800 border-sky-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { pick } = useLang();
  const { data: viv } = useVivasayam();
  const [bookings, setBookings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      bookingsAPI.mine().then((r) => setBookings(r.bookings || [])),
      notificationsAPI.list().then((r) => setNotifications(r.notifications || r.items || [])),
      sevaiAPI.announcements().then((r) => setAnnouncements(r.announcements || [])),
      trendingAPI.list().then((r) => setPosts((r.posts || []).filter((p) => !p.status || p.status === "accepted").slice(0, 4))),
    ]).finally(() => setLoading(false));
  }, []);

  const categories = (viv?.bookingServices || []).slice(0, 4);
  const unreadCount = notifications.filter((n) => !n.is_read && !n.read).length;


  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Welcome banner: sunrise over the fields, as on the home page */}
      <section className="hero-dawn relative overflow-hidden rounded-[28px] ring-1 ring-emerald-900/10">
        <div className="relative z-10 flex flex-col justify-between gap-6 p-6 pb-24 sm:p-8 sm:pb-28 lg:flex-row lg:items-start">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-forest px-3 py-1 text-sm font-semibold text-harvest">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="capitalize">{user?.role || "member"}</span>
              {user?.nvId && <span className="notranslate" translate="no">· {user.nvId}</span>}
            </div>
            <h1 className="font-display text-3xl font-extrabold text-forest sm:text-4xl">
              <span className="notranslate" translate="no" lang="ta">வணக்கம்</span>, {user?.name || "Farmer"}
            </h1>
            <p className="max-w-2xl text-emerald-900/80">
              Your bookings, alerts and services are all here. Book a machine, check mandi prices or open Uzhavar Sevai below.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link to="/profile" className="inline-flex items-center gap-2 rounded-full bg-white/85 px-4 py-2.5 text-sm font-semibold text-forest ring-1 ring-forest/20 transition hover:bg-white">
              <User className="h-4 w-4" /> My profile
            </Link>
            <Link to="/book-slot" className="nv-btn-primary !rounded-full">
              <CalendarCheck className="h-4 w-4" /> Book a slot
            </Link>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-20 sm:h-24" aria-hidden="true">
          <FieldLandscape variant="strip" />
        </div>
      </section>

      {user?.status === "pending" && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <strong>Account Approval Pending:</strong> Your account is being verified by Namma Vivasayee administrators. You can browse services and book slots, while public community posting unlocks once approved.
        </div>
      )}

      {/* Thirukkural of the day — same card as the app's dashboard */}
      <WebKural />

      {/* Feature widgets and tool shortcuts — same as the app's dashboard; 2–3 columns on phones, more on wide screens */}
      <section aria-label="Feature widgets">
        <WebWidgets />
      </section>

      {/* Photo slideshow and marquee, as in the app */}
      <section className="grid gap-5">
        <WebSlideshow />
        <WebMarquee />
      </section>

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Recent Bookings + Available Services */}
        <div className="lg:col-span-8 space-y-8">
          {/* Recent Bookings */}
          <section className="nv-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-forest">Recent Slot Bookings</h2>
                <p className="text-xs text-slate-500">Live status of your Book My Slot requests</p>
              </div>
              <Link to="/my-bookings" className="text-sm font-bold text-forest hover:underline inline-flex items-center gap-1">
                View All <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {loading ? (
              <div className="h-28 animate-pulse rounded-xl bg-emerald-50" />
            ) : bookings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-emerald-900/20 bg-cream/60 p-8 text-center">
                <CalendarCheck className="h-8 w-8 text-emerald-700 mx-auto mb-2" />
                <p className="text-sm font-semibold text-charcoal">No slot bookings yet</p>
                <p className="text-xs text-slate-500 mt-1">Book tractors, soil tests, or cold storage in seconds.</p>
                <Link to="/book-slot" className="nv-btn-primary mt-4 !py-2">Book My Slot</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {bookings.slice(0, 4).map((b) => (
                  <div key={b.id} className="rounded-xl border border-emerald-900/10 bg-cream/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-display text-sm font-bold text-forest">{b.productName || b.categoryName || b.serviceId}</p>
                      <p className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {b.date} • {b.time}</span>
                        {b.village && <span>• {b.village}</span>}
                      </p>
                    </div>
                    <span className={`self-start sm:self-center rounded-full border px-3 py-1 text-xs font-bold capitalize ${STATUS_BADGE[b.status] || STATUS_BADGE.pending}`}>
                      {b.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Available Agricultural Services */}
          <section className="nv-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-forest">Available Agricultural Services</h2>
                <p className="text-xs text-slate-500">Top categories from our 14-service catalog</p>
              </div>
              <Link to="/services" className="text-sm font-bold text-forest hover:underline inline-flex items-center gap-1">
                All 14 Categories <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {categories.map((c) => {
                const info = pick(c);
                return (
                  <Link key={c.id} to={`/book-slot/${c.id}`} className="flex items-center gap-3.5 rounded-xl border border-emerald-900/10 p-3 hover:bg-emerald-50/70 transition">
                    <img src={categoryImageUrl(c)} alt={info.title} className="h-16 w-16 rounded-xl object-cover shrink-0" />
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-forest truncate">{info.title}</p>
                      <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{info.description}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Notifications, Announcements, Trending */}
        <div className="lg:col-span-4 space-y-6">
          {/* Notifications */}
          <section className="nv-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-bold text-forest flex items-center gap-2">
                <Bell className="h-4 w-4 text-harvest" /> Notifications
                {unreadCount > 0 && <span className="rounded-full bg-harvest px-2 py-0.5 text-[11px] font-extrabold text-forest-950">{unreadCount}</span>}
              </h2>
              <Link to="/notifications" className="text-xs font-bold text-forest hover:underline">See all</Link>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">You are all caught up.</p>
            ) : (
              <div className="space-y-2.5">
                {notifications.slice(0, 4).map((n) => (
                  <div key={n.id} className="rounded-xl bg-cream/70 border border-emerald-900/10 p-3">
                    <p className="text-xs font-bold text-forest">{n.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Important Updates / Announcements */}
          <section className="nv-card p-5">
            <h2 className="font-display text-base font-bold text-forest flex items-center gap-2 mb-3">
              <Megaphone className="h-4 w-4 text-emerald-700" /> Important Updates
            </h2>
            {announcements.length === 0 ? (
              <p className="text-xs text-slate-500">No active announcements right now.</p>
            ) : (
              <div className="space-y-2.5">
                {announcements.slice(0, 3).map((a) => {
                  const txt = pick(a);
                  return (
                    <div key={a.id} className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3">
                      <p className="text-xs font-bold text-forest">{txt.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{txt.body}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Trending Vivasayee */}
          <section className="nv-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-bold text-forest flex items-center gap-2">
                <Flame className="h-4 w-4 text-orange-500" /> Trending Vivasayee
              </h2>
              <Link to="/trending" className="text-xs font-bold text-forest hover:underline">Open Feed</Link>
            </div>
            {posts.length === 0 ? (
              <p className="text-xs text-slate-500">Explore videos &amp; photos from fellow farmers.</p>
            ) : (
              <div className="space-y-2.5">
                {posts.map((p) => (
                  <Link key={p.key} to="/trending" className="block rounded-xl border border-emerald-900/10 p-3 hover:bg-emerald-50/60 transition">
                    <p className="text-xs font-bold text-forest line-clamp-1">{p.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" /> {p.name} • {p.views || 0} views
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
