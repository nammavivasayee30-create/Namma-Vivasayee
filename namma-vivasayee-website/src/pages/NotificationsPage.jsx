import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, Megaphone } from "lucide-react";
import { notificationsAPI, sevaiAPI } from "../services/api";
import { useLang } from "../context/LangContext";

export default function NotificationsPage() {
  const { pick } = useLang();
  const [items, setItems] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    Promise.allSettled([
      notificationsAPI.list().then((r) => setItems(r.notifications || r.items || [])),
      sevaiAPI.announcements().then((r) => setAnnouncements(r.announcements || [])),
    ]).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const markRead = async (id) => {
    await notificationsAPI.markRead(id).catch(() => {});
    load();
  };

  const markAll = async () => {
    await notificationsAPI.markAllRead().catch(() => {});
    load();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-forest">Notifications &amp; Updates</h1>
          <p className="text-sm text-slate-600 mt-1">Booking confirmations, account updates, and agricultural advisories.</p>
        </div>
        {items.some((n) => !n.is_read && !n.read) && (
          <button type="button" onClick={markAll} className="nv-btn-outline">
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-lg font-bold text-forest flex items-center gap-2">
            <Bell className="h-5 w-5 text-harvest" /> Your Alerts
          </h2>
          {loading ? (
            <div className="h-32 animate-pulse rounded-2xl bg-emerald-50" />
          ) : items.length === 0 ? (
            <div className="nv-card p-8 text-center text-sm text-slate-500">No personal notifications yet.</div>
          ) : (
            items.map((n) => {
              const isRead = n.is_read || n.read;
              return (
                <div key={n.id} className={`nv-card p-4 flex items-start justify-between gap-4 ${!isRead ? "border-l-4 border-l-forest bg-emerald-50/40" : ""}`}>
                  <div>
                    <p className="font-display text-sm font-bold text-forest">{n.title}</p>
                    <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                  </div>
                  {!isRead && (
                    <button type="button" onClick={() => markRead(n.id)} className="text-xs font-bold text-forest hover:underline shrink-0">
                      Mark read
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="lg:col-span-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-forest flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-emerald-700" /> Agricultural Announcements
          </h2>
          {announcements.length === 0 ? (
            <div className="nv-card p-6 text-sm text-slate-500">No active announcements.</div>
          ) : (
            announcements.map((a) => {
              const txt = pick(a);
              return (
                <div key={a.id} className="nv-card p-4 bg-emerald-50/50 border-emerald-200/70">
                  <p className="font-display text-sm font-bold text-forest">{txt.title}</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{txt.body}</p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
