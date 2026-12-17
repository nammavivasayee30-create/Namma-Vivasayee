import { useMemo, useState } from "react";
import { ACalc } from "../../components/AgriIcons.jsx";
import { useI18n } from "../../i18n/I18nContext.jsx";

import { SvPage } from "./common.jsx";
import { useSv } from "./strings.js";
import { pair } from "../../i18n/dict.js";
import { localeOf } from "../../i18n/langs.js";
import AG from "../../../../backend/internal/app/data/agronomy.json";

// Nutrient contents of straight fertilizers (fixed by their grade).
const UREA_N = 0.46; // urea 46% N, 45 kg bag
const DAP_N = 0.18; const DAP_P = 0.46; // DAP 18-46-0, 50 kg bag
const SSP_P = 0.16; // single super phosphate 16% P2O5, 50 kg bag
const MOP_K = 0.60; // muriate of potash 60% K2O, 50 kg bag
const HA_PER_ACRE = 0.4047;

// Starting points (kg N : P2O5 : K2O per hectare): the verified TNAU blanket doses in agronomy.json, each with its
// source (the same doses the assistant uses). Users replace them with their soil-test numbers.
export const PRESETS = [
  { id: "custom", n: 0, p: 0, k: 0 },
  ...AG.fertilizer.map((f) => ({ id: f.id, en: f.label.en, ta: f.label.ta, n: f.n, p: f.p, k: f.k, source: f.source, note: f.note })),
  // Your added crops (from your copy of the app). No source link is stored for these, so the page says so.
  { id: "banana-g9", en: "Banana — Grand Naine / Robusta (per ha)", ta: "வாழை — ஜி9 / ரோபஸ்டா", n: 200, p: 50, k: 400 , unverified: true },
  { id: "banana-poovan", en: "Banana — Poovan / Rasthali (per ha)", ta: "வாழை — பூவன் / ரஸ்தாளி", n: 160, p: 50, k: 390 , unverified: true },
  { id: "turmeric", en: "Turmeric (Erode Local / BSR 2)", ta: "மஞ்சள் (ஈரோடு லோக்கல் / BSR 2)", n: 150, p: 60, k: 108 , unverified: true },
  { id: "tomato", en: "Tomato (hybrid vegetable cluster)", ta: "தக்காளி (வீரிய ஒட்டு)", n: 200, p: 250, k: 250 , unverified: true },
  { id: "small-onion", en: "Small Onion / Shallots (Perambalur type)", ta: "சின்ன வெங்காயம் (பெரம்பலூர்)", n: 60, p: 60, k: 30 , unverified: true },
  { id: "blackgram", en: "Blackgram / Greengram (VBN 8 / VBN 4)", ta: "உளுந்து / பாசிப்பயறு", n: 25, p: 50, k: 25 , unverified: true },
  { id: "ragi", en: "Finger Millet / Ragi (CO 9 / TRY 1)", ta: "கேழ்வரகு / ராகி (பாசனம்)", n: 60, p: 30, k: 30 , unverified: true },
  { id: "chilli", en: "Chilli (hybrid / Mundu / K1)", ta: "மிளகாய் (வீரிய ஒட்டு / குண்டு மிளகாய்)", n: 120, p: 60, k: 30 , unverified: true },
  { id: "tapioca", en: "Tapioca / Cassava (irrigated)", ta: "மரவள்ளிக்கிழங்கு (பாசனம்)", n: 60, p: 60, k: 120 , unverified: true },
];

export default function Calculator() {
  const { base } = useI18n();
  const s = useSv(base);
  const [preset, setPreset] = useState("rice-medium-long");
  const [dose, setDose] = useState({ n: 150, p: 50, k: 50 });
  const [area, setArea] = useState(1);
  const [unit, setUnit] = useState("acres");
  const [pSrc, setPSrc] = useState("dap");

  const choose = (id) => {
    setPreset(id);
    const p = PRESETS.find((x) => x.id === id);
    if (id !== "custom") setDose({ n: p.n, p: p.p, k: p.k });
  };

  const r = useMemo(() => {
    const ha = Math.max(0, Number(area) || 0) * (unit === "acres" ? HA_PER_ACRE : 1);
    const N = Math.max(0, Number(dose.n) || 0) * ha;
    const P = Math.max(0, Number(dose.p) || 0) * ha;
    const K = Math.max(0, Number(dose.k) || 0) * ha;
    const pKg = pSrc === "dap" ? P / DAP_P : P / SSP_P;
    const nFromP = pSrc === "dap" ? pKg * DAP_N : 0;
    const urea = Math.max(0, N - nFromP) / UREA_N;
    const mop = K / MOP_K;
    const row = (name, kg, bag, note) => ({ name, kg, bags: kg / bag, bag, note });
    return [
      row("Urea (46% N)", urea, 45, `${s.supplies} ${Math.round(urea * UREA_N)} kg N`),
      pSrc === "dap"
        ? row("DAP (18-46-0)", pKg, 50, `${s.supplies} ${Math.round(P)} kg P₂O₅ + ${Math.round(nFromP)} kg N`)
        : row("SSP (16% P₂O₅)", pKg, 50, `${s.supplies} ${Math.round(P)} kg P₂O₅`),
      row("MOP / Potash (60% K₂O)", mop, 50, `${s.supplies} ${Math.round(K)} kg K₂O`),
    ];
  }, [area, unit, dose, pSrc, s.supplies]);

  const num = (v, d = 0) => Number(v).toLocaleString(localeOf(base), { maximumFractionDigits: d, minimumFractionDigits: d });

  return (
    <SvPage icon={ACalc} image="photo-soil.jpg" title={s.mCalc} lead={s.mCalcD}>
      <div className="sv-calc">
        <form className="sv-card stack" onSubmit={(e) => e.preventDefault()}>
          <p className="sv-muted">{s.calcLead}</p>
          <label className="field"><span>{s.cropPreset}</span>
            <select id="calc-preset" value={preset} onChange={(e) => choose(e.target.value)}>
              {PRESETS.map((p) => <option key={p.id} value={p.id}>{p.id === "custom" ? s.custom : `${pair(p.en, p.ta, base)} — ${p.n}:${p.p}:${p.k}`}</option>)}
            </select>
          </label>
          {preset !== "custom" && (() => {
            const ps = PRESETS.find((x) => x.id === preset);
            if (!ps.source) return <p className="sv-small sv-muted">{s.presetNoSource || "No source is linked for this starting dose — check it against the TNAU Crop Production Guide or your soil-test card."}</p>;
            return <p className="sv-small sv-muted">{s.presetNote}: <a href={ps.source.url} target="_blank" rel="noopener noreferrer">{ps.source.title} ↗</a></p>;
          })()}
          <fieldset className="sv-fieldset">
            <legend>{s.dose}</legend>
            <div className="sv-three">
              {[["n", s.n], ["p", s.p], ["k", s.k]].map(([k, l]) => (
                <label key={k} className="field"><span>{l}</span>
                  <input id={`calc-${k}`} type="number" min="0" step="0.5" value={dose[k]} onChange={(e) => { setPreset("custom"); setDose((d) => ({ ...d, [k]: e.target.value })); }} />
                </label>
              ))}
            </div>
          </fieldset>
          <div className="field-row">
            <label className="field"><span>{s.area}</span><input id="calc-area" type="number" min="0" step="0.1" value={area} onChange={(e) => setArea(e.target.value)} /></label>
            <label className="field"><span>&nbsp;</span>
              <select id="calc-unit" value={unit} onChange={(e) => setUnit(e.target.value)}><option value="acres">{s.acres}</option><option value="hectares">{s.hectares}</option></select>
            </label>
          </div>
          <div className="sv-seg" role="radiogroup" aria-label={s.pSource}>
            <span className="sv-seg__label">{s.pSource}</span>
            {[["dap", "DAP"], ["ssp", "SSP"]].map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={pSrc === v} onClick={() => setPSrc(v)}>{l}</button>)}
          </div>
        </form>
        <section className="sv-card sv-result" aria-live="polite">
          <span className="sv-eyebrow">{s.youNeed}</span>
          <ul>
            {r.map((x) => (
              <li key={x.name}>
                <span><strong>{x.name}</strong><small>{x.note}</small></span>
                <span className="sv-result__n"><strong>{num(x.bags, 1)}</strong> {s.bags} <small>({x.bag} kg)</small><small>{num(x.kg)} {s.kgTotal}</small></span>
              </li>
            ))}
          </ul>
          <p className="sv-small sv-muted">{s.calcNote}</p>
          <div className="tnau-ref" style={{ marginTop: "12px", background: "var(--mist)", padding: "12px 14px", borderRadius: "var(--r-md)", borderLeft: "4px solid #10b981", fontSize: "13px" }}>
            <strong>{base === "ta" ? "அதிகாரப்பூர்வ வேளாண் ஆதாரங்கள்:" : "Official Agriculture References:"}</strong>
            <p style={{ margin: "4px 0 6px" }}>{base === "ta" ? "தமிழ்நாடு வேளாண்மைப் பல்கலைக்கழக (TNAU) பயிர் சாகுபடி வழிகாட்டி (CPG 2024-2026) மற்றும் TNAU அக்ரிடெக் போர்ட்டல் அடிப்படையிலானது." : "Based on Tamil Nadu Agricultural University (TNAU) Crop Production Guide (CPG 2024-2026) & Agritech Portal recommendations."}</p>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <a href="https://agritech.tnau.ac.in" target="_blank" rel="noreferrer" style={{ color: "var(--brand)", fontWeight: "600" }}>agritech.tnau.ac.in ↗</a>
              <a href="https://www.tnauagricart.com" target="_blank" rel="noreferrer" style={{ color: "var(--brand)", fontWeight: "600" }}>tnauagricart.com ↗</a>
            </div>
          </div>
        </section>
      </div>
    </SvPage>
  );
}
