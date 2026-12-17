import { useCallback, useEffect, useState } from "react";
import { LineChart, Plus, Sprout, Trash2 } from "lucide-react";
import { farmAPI, mandiAPI } from "../services/api";

export default function MyFarmPage() {
  const [dash, setDash] = useState(null);
  const [prices, setPrices] = useState([]);
  const [newCrop, setNewCrop] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    Promise.allSettled([
      farmAPI.dashboard().then(setDash),
      mandiAPI.prices({ limit: 15 }).then((r) => setPrices(r.prices || r.items || [])),
    ]).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const watchlist = dash?.watchlist || [];

  const updateWatch = async (nextList) => {
    try {
      await farmAPI.saveWatch({ commodities: nextList });
      load();
    } catch { /* ignore */ }
  };

  const addCrop = (e) => {
    e.preventDefault();
    const v = newCrop.trim();
    if (!v) return;
    if (!watchlist.includes(v)) updateWatch([...watchlist, v]);
    setNewCrop("");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-forest flex items-center gap-2">
          <Sprout className="h-7 w-7 text-harvest" /> My Farm &amp; Mandi Watchlist
        </h1>
        <p className="text-sm text-slate-600 mt-1">Monitor your farm crops, bookings summary, and live mandi rates.</p>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-emerald-50" />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="nv-card p-5">
            <p className="text-xs font-bold uppercase text-slate-500">Watchlist Crops</p>
            <p className="font-display text-3xl font-extrabold text-forest mt-1">{watchlist.length}</p>
          </div>
          <div className="nv-card p-5">
            <p className="text-xs font-bold uppercase text-slate-500">Active Requests</p>
            <p className="font-display text-3xl font-extrabold text-forest mt-1">{(dash?.requests || []).length}</p>
          </div>
          <div className="nv-card p-5">
            <p className="text-xs font-bold uppercase text-slate-500">Livestock Count</p>
            <p className="font-display text-3xl font-extrabold text-forest mt-1">{(dash?.animals || []).length}</p>
          </div>
        </div>
      )}

      {/* Watchlist Manager */}
      <section className="nv-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-forest">Commodity Watchlist</h2>
          <form onSubmit={addCrop} className="flex gap-2">
            <input type="text" value={newCrop} onChange={(e) => setNewCrop(e.target.value)} placeholder="Add crop (e.g. Paddy, Tomato)" className="nv-input !py-1.5" />
            <button type="submit" className="nv-btn-primary !py-1.5 shrink-0"><Plus className="h-4 w-4" /> Add</button>
          </form>
        </div>
        {watchlist.length === 0 ? (
          <p className="text-xs text-slate-500">No crops in your watchlist yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {watchlist.map((c) => (
              <span key={c} className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-bold text-forest">
                {c}
                <button type="button" onClick={() => updateWatch(watchlist.filter((x) => x !== c))} className="text-red-600 hover:text-red-800"><Trash2 className="h-3 w-3" /></button>
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="nv-card p-6">
        <h2 className="font-display text-xl font-bold text-forest flex items-center gap-2 mb-4">
          <LineChart className="h-5 w-5 text-harvest" /> Latest Mandi Prices
        </h2>
        {prices.length === 0 ? (
          <p className="text-sm text-slate-500">No mandi price rows available right now.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-emerald-50 text-xs uppercase text-forest">
                <tr>
                  <th className="p-3">Commodity</th>
                  <th className="p-3">Market</th>
                  <th className="p-3">District</th>
                  <th className="p-3">Modal Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-900/10">
                {prices.slice(0, 15).map((p, idx) => (
                  <tr key={idx}>
                    <td className="p-3 font-semibold text-forest">{p.commodity || p.en}</td>
                    <td className="p-3">{p.market || p.market_en}</td>
                    <td className="p-3">{p.district}</td>
                    <td className="p-3 font-bold">₹{p.modal_price || p.modalPrice}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
