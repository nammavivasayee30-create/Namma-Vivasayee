import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, Search, Sprout, Tag } from "lucide-react";
import { useVivasayam } from "../hooks/useVivasayam";
import { useLang } from "../context/LangContext";
import { useAuth } from "../context/AuthContext";
import { BMS_PRODUCTS } from "../data/bookMySlotProducts";
import { categoryImageUrl } from "../utils/assets";

export default function ServicesPage() {
  const { data, loading, error, reload } = useVivasayam();
  const { pick } = useLang();
  const { signedIn } = useAuth();
  const [q, setQ] = useState("");

  const categories = useMemo(() => {
    const raw = data?.bookingServices || [];
    const products = data?.bmsProducts?.length ? data.bmsProducts : BMS_PRODUCTS;
    return raw.map((cat) => {
      const catProds = products.filter((p) => p.categoryId === cat.id);
      const samplePrice = catProds.find((p) => p.price)?.price || "";
      return { ...cat, productCount: catProds.length, samplePrice };
    });
  }, [data]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return categories;
    return categories.filter((c) => {
      const info = pick(c);
      return (
        (info.title || "").toLowerCase().includes(s) ||
        (info.description || "").toLowerCase().includes(s) ||
        (c.en?.title || "").toLowerCase().includes(s)
      );
    });
  }, [categories, q, pick]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Complete Agri Directory
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-forest sm:text-4xl">
            All {categories.length || 14} Agricultural Service Categories
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600 text-sm sm:text-base">
            Select any category to view specialized services, transparent pricing, and book your preferred time slot.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search categories or services..."
            className="nv-input !pl-10"
          />
        </div>
      </div>

      {!signedIn && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sprout className="h-5 w-5 text-forest shrink-0 mt-0.5" />
            <div>
              <p className="font-display text-sm font-bold text-forest">Login to Explore &amp; Book Full Services</p>
              <p className="text-xs text-slate-600 mt-0.5">
                Every thriving crop needs the right tool at the right hour — sign in to reserve slots, compare providers, and track live status.
              </p>
            </div>
          </div>
          <Link to="/login" state={{ from: "/services", gated: true }} className="nv-btn-primary !py-2 shrink-0">
            Sign In to Continue
          </Link>
        </div>
      )}

      {error && (
        <div className="nv-card p-6 border-red-200 bg-red-50 flex items-center justify-between">
          <p className="text-sm text-red-700">{error}</p>
          <button type="button" onClick={reload} className="nv-btn-outline !py-1.5">Retry</button>
        </div>
      )}

      {loading && categories.length === 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="nv-card h-80 animate-pulse bg-emerald-50/60" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => {
            const info = pick(c);
            return (
              <div key={c.id} className="nv-card-hover overflow-hidden flex flex-col">
                <div className="relative h-48 bg-emerald-50 overflow-hidden">
                  <img
                    src={categoryImageUrl(c)}
                    alt={info.title || c.id}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-forest shadow-sm">
                      {(c.services || []).length} Services
                    </span>
                    {c.productCount > 0 && (
                      <span className="rounded-full bg-harvest px-2.5 py-1 text-xs font-bold text-forest-950 shadow-sm">
                        {c.productCount} Options
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h2 className="font-display text-lg font-bold text-forest">
                    {info.title || c.en?.title || c.id}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-3 flex-1">
                    {info.description || c.en?.description}
                  </p>

                  {c.samplePrice && (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg self-start">
                      <Tag className="h-3.5 w-3.5" /> Starting from {c.samplePrice}
                    </p>
                  )}

                  <div className="mt-4 pt-4 border-t border-emerald-900/10 flex items-center justify-between gap-2">
                    <Link to={`/book-slot/${c.id}`} className="nv-btn-primary w-full !py-2.5">
                      <CalendarCheck className="h-4 w-4" /> Explore &amp; Book
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
