import { CheckCircle2, Sprout } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="rounded-3xl bg-forest p-8 sm:p-10 text-white shadow-lg">
        <span className="text-xs font-bold uppercase tracking-wider text-harvest">About Namma Vivasayee</span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold mt-2">
          Digital Infrastructure for Modern Indian Agriculture
        </h1>
        <p className="mt-3 text-emerald-100/90 max-w-2xl leading-relaxed">
          Namma Vivasayee bridges the gap between farmers, equipment providers, soil laboratories, agricultural manufacturers, and government e-Sevai schemes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="nv-card p-6 space-y-3">
          <Sprout className="h-7 w-7 text-forest" />
          <h2 className="font-display text-xl font-bold text-forest">Our Mission</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            To empower every farmer with transparent service pricing, instant slot booking, scientific crop guidance, and direct market access across Tamil Nadu and India.
          </p>
        </div>
        <div className="nv-card p-6 space-y-3">
          <h2 className="font-display text-xl font-bold text-forest">What We Deliver</h2>
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-fresh" /> 14 Book My Slot agricultural categories</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-fresh" /> Uzhavar Sevai: Mandi prices, stock, schemes &amp; e-Sevai</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-fresh" /> Bilingual Tamil &amp; English AI farming assistant</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
