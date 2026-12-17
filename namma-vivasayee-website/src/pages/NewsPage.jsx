import { useEffect, useState } from "react";
import { ExternalLink, Newspaper } from "lucide-react";
import { newsAPI } from "../services/api";
import { useLang } from "../context/LangContext";

export default function NewsPage() {
  const { lang } = useLang();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    newsAPI.list(lang).then((r) => setItems(r.items || [])).catch(() => {}).finally(() => setLoading(false));
  }, [lang]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-forest flex items-center gap-2">
          <Newspaper className="h-7 w-7 text-harvest" /> Agricultural News &amp; Updates
        </h1>
        <p className="text-sm text-slate-600 mt-1">Latest farming headlines, monsoon updates, and policy announcements.</p>
      </div>
      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-emerald-50" />
      ) : items.length === 0 ? (
        <div className="nv-card p-10 text-center text-sm text-slate-500">No news articles loaded right now.</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((n, idx) => (
            <a key={idx} href={n.url || "#"} target="_blank" rel="noreferrer" className="nv-card-hover p-5 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-emerald-700">{n.source || "Agri News"}</p>
                <h2 className="font-display text-base font-bold text-forest mt-1">{n.title}</h2>
                {n.description && <p className="text-xs text-slate-600 mt-2 line-clamp-3">{n.description}</p>}
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-forest">Read article <ExternalLink className="h-3.5 w-3.5" /></span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
