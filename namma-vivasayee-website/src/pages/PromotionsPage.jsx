import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Edit3, Plus, Tag, Trash2, X } from "lucide-react";
import { promotionsAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";

const CATS = ["seeds", "fertilizer", "machinery", "irrigation", "organic", "services"];

export default function PromotionsPage() {
  const { user, signedIn } = useAuth();
  const [items, setItems] = useState([]);
  const [cat, setCat] = useState("");
  const [copied, setCopied] = useState("");
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const canCreate = signedIn && (user?.role === "manufacturer" || user?.role === "entrepreneur");

  const load = useCallback(() => {
    setLoading(true);
    promotionsAPI.list().then((r) => setItems(r.promotions || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(""), 1500);
    } catch { /* ignore */ }
  };

  const save = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      if (modal.id) await promotionsAPI.update(modal.id, modal);
      else await promotionsAPI.create(modal);
      setModal(null);
      load();
    } catch (e2) {
      setErr(e2?.message || "Could not save promotion");
    }
  };

  const remove = async (id) => {
    await promotionsAPI.remove(id).catch(() => {});
    load();
  };

  const shown = items.filter((p) => !cat || p.category === cat);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-forest flex items-center gap-2">
            <Tag className="h-7 w-7 text-harvest" /> Promotions &amp; Seasonal Offers
          </h1>
          <p className="text-sm text-slate-600 mt-1">Verified discounts on certified seeds, fertilizers, drip irrigation, and farm machinery.</p>
        </div>
        {canCreate && (
          <button type="button" onClick={() => setModal({ title: "", text: "", category: "seeds", discount: 10, validTill: "", code: "" })} className="nv-btn-primary">
            <Plus className="h-4 w-4" /> New Promotion
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setCat("")} className={`rounded-full px-3.5 py-1 text-xs font-bold ${!cat ? "bg-forest text-white" : "bg-white border border-emerald-900/15"}`}>All</button>
        {CATS.map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)} className={`rounded-full px-3.5 py-1 text-xs font-bold capitalize ${cat === c ? "bg-forest text-white" : "bg-white border border-emerald-900/15"}`}>{c}</button>
        ))}
      </div>

      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-emerald-50" />
      ) : shown.length === 0 ? (
        <div className="nv-card p-10 text-center text-sm text-slate-500">No active promotions right now.</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => {
            const own = user?.nvId && p.mfId === user.nvId;
            return (
              <div key={p.id} className="nv-card p-6 flex flex-col justify-between gap-4 border-t-4 border-t-harvest">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-bold uppercase text-forest">{p.category}</span>
                    <span className="rounded-full bg-harvest px-2.5 py-0.5 text-xs font-extrabold text-forest-950">{p.discount}% OFF</span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-forest">{p.title}</h2>
                  <p className="text-xs font-semibold text-emerald-700 mt-0.5">{p.company}</p>
                  <p className="text-sm text-slate-600 mt-2">{p.text}</p>
                </div>
                <div className="space-y-2 pt-3 border-t border-emerald-900/10 text-xs">
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={() => copyCode(p.code || "DIRECT")} className="inline-flex items-center gap-1 font-mono bg-emerald-50 px-2.5 py-1 rounded text-forest font-bold hover:bg-emerald-100">
                      {copied === (p.code || "DIRECT") ? <><Check className="h-3 w-3" /> Copied</> : <><Copy className="h-3 w-3" /> {p.code || "DIRECT"}</>}
                    </button>
                    <span className="text-slate-500">Valid till {p.validTill}</span>
                  </div>
                  {own && (
                    <div className="flex gap-3 pt-1">
                      <button type="button" onClick={() => setModal({ ...p })} className="text-forest font-bold inline-flex items-center gap-1"><Edit3 className="h-3 w-3" /> Edit</button>
                      <button type="button" onClick={() => remove(p.id)} className="text-red-600 font-bold inline-flex items-center gap-1"><Trash2 className="h-3 w-3" /> Delete</button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={save} className="nv-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-forest">{modal.id ? "Edit Promotion" : "New Promotion"}</h2>
              <button type="button" onClick={() => setModal(null)}><X className="h-5 w-5" /></button>
            </div>
            <div><label className="nv-label">Title *</label><input type="text" required value={modal.title} onChange={(e) => setModal((m) => ({ ...m, title: e.target.value }))} className="nv-input" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="nv-label">Category</label><select value={modal.category} onChange={(e) => setModal((m) => ({ ...m, category: e.target.value }))} className="nv-input">{CATS.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
              <div><label className="nv-label">Discount %</label><input type="number" min="1" max="90" required value={modal.discount} onChange={(e) => setModal((m) => ({ ...m, discount: Number(e.target.value) }))} className="nv-input" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="nv-label">Promo Code</label><input type="text" maxLength={12} value={modal.code} onChange={(e) => setModal((m) => ({ ...m, code: e.target.value.toUpperCase() }))} className="nv-input uppercase font-mono" /></div>
              <div><label className="nv-label">Valid Till *</label><input type="date" required value={modal.validTill} onChange={(e) => setModal((m) => ({ ...m, validTill: e.target.value }))} className="nv-input" /></div>
            </div>
            <div><label className="nv-label">Details</label><textarea rows={2} value={modal.text} onChange={(e) => setModal((m) => ({ ...m, text: e.target.value }))} className="nv-input" /></div>
            <div className="flex gap-3"><button type="submit" className="nv-btn-primary">Publish</button><button type="button" onClick={() => setModal(null)} className="nv-btn-outline">Cancel</button></div>
          </form>
        </div>
      )}
    </div>
  );
}
