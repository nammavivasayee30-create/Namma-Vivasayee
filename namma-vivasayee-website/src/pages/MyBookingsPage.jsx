import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, Clock, MapPin, Video, XCircle } from "lucide-react";
import { bookingsAPI } from "../services/api";

const TABS = ["all", "pending", "accepted", "completed", "cancelled", "rejected"];

export default function MyBookingsPage() {
  const [rows, setRows] = useState([]);
  const [tab, setTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    bookingsAPI
      .mine()
      .then((r) => { setRows(r.bookings || []); setError(""); })
      .catch((e) => setError(e?.message || "Could not load bookings"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const cancel = async (id) => {
    try {
      await bookingsAPI.cancel(id, "Cancelled by member");
      load();
    } catch (e) {
      setError(e?.message || "Could not cancel booking");
    }
  };

  const shown = rows.filter((b) => tab === "all" || b.status === tab);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-forest">My Slot Bookings</h1>
          <p className="text-sm text-slate-600 mt-1">Track your Book My Slot requests, Google Meet links, and approvals.</p>
        </div>
        <Link to="/book-slot" className="nv-btn-primary">
          <CalendarCheck className="h-4 w-4" /> New Booking
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition ${
              tab === t ? "bg-forest text-white shadow-sm" : "bg-white border border-emerald-900/15 text-slate-700 hover:bg-emerald-50"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-emerald-50" />
      ) : shown.length === 0 ? (
        <div className="nv-card p-12 text-center">
          <CalendarCheck className="h-10 w-10 text-emerald-600 mx-auto mb-3" />
          <p className="font-display text-lg font-bold text-forest">No bookings in this view</p>
          <p className="text-sm text-slate-600 mt-1">Explore 14 agricultural service categories and reserve a slot.</p>
          <Link to="/book-slot" className="nv-btn-primary mt-4">Book My Slot</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {shown.map((b) => (
            <div key={b.id} className="nv-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono text-slate-500">{b.id}</p>
                    <h2 className="font-display text-lg font-bold text-forest">{b.productName || b.categoryName || b.serviceId}</h2>
                  </div>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold capitalize text-forest">
                    {b.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600 flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-forest" /> {b.date} • {b.time}</p>
                {b.village && <p className="text-xs text-slate-600 flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-forest" /> {b.village}</p>}
                {b.meetLink && (
                  <a href={b.meetLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100">
                    <Video className="h-3.5 w-3.5" /> Join Google Meet
                  </a>
                )}
                {b.reviewNote && <p className="text-xs bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-amber-900">Admin Note: {b.reviewNote}</p>}
              </div>

              {b.status === "pending" && (
                <button type="button" onClick={() => cancel(b.id)} className="nv-btn-outline !text-red-700 !border-red-200 !py-2 self-start">
                  <XCircle className="h-4 w-4" /> Cancel Request
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
