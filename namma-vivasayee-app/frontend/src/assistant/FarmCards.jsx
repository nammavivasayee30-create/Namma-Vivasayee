// Chat cards for Uzhavar Mitra's farm tools: fertilizer, irrigation, crop plan, and a scheme application the farmer
// reviews and submits. The numbers come from the calculators (agronomy.go / agronomy.js); every card links its source.
import { useState } from "react";
import { sevaiAPI } from "../api/sevai.js";

const num = (v, lang, d = 1) => Number(v).toLocaleString(lang === "en" ? "en-IN" : lang, { maximumFractionDigits: d });
const Src = ({ src, s }) => (src?.url
  ? <p className="ac-farm__src">{s.source}: <a href={src.url} target="_blank" rel="noopener noreferrer">{src.title} ↗</a>{src.verification ? <small> — {src.verification}</small> : null}</p>
  : src?.title ? <p className="ac-farm__src">{s.source}: {src.title}</p> : null);

export function FertilizerCard({ d, s, lang }) {
  return (
    <section className="ac-card ac-farm" aria-label={s.fertTitle}>
      <span className="ac-card__eyebrow">{s.fertTitle}</span>
      <strong className="ac-farm__head">{d.dose_label}</strong>
      <p className="ac-farm__meta">{num(d.area.acres, lang, 2)} {s.acres} ({num(d.area.hectares, lang, 3)} ha) · N {num(d.nutrients_kg.n, lang)} · P₂O₅ {num(d.nutrients_kg.p2o5, lang)} · K₂O {num(d.nutrients_kg.k2o, lang)} kg</p>
      <table className="ac-farm__table">
        <thead><tr><th>{s.colProduct}</th><th>kg</th><th>{s.colBags}</th></tr></thead>
        <tbody>{d.products.map((p) => (
          <tr key={p.product}><td>{p.product}<small>{p.supplies}</small></td><td>{num(p.kg, lang)}</td><td>{num(p.bags, lang)}<small>{s.buy} {p.bags_to_buy} × {p.bag_kg} kg</small></td></tr>
        ))}</tbody>
      </table>
      {d.gypsum && <p className="ac-farm__note">{s.gypsum}: <b>{num(d.gypsum.kg, lang)} kg</b> — {d.gypsum.when}</p>}
      {d.splits?.length > 0 && (
        <div className="ac-farm__list"><b>{s.whenToApply}</b>
          <ul>{d.splits.map((x) => (
            <li key={x.when}>{x.when}: {[x.n_kg != null && `N ${num(x.n_kg, lang)} kg`, x.p2o5_kg != null && `P₂O₅ ${num(x.p2o5_kg, lang)} kg`, x.k2o_kg != null && `K₂O ${num(x.k2o_kg, lang)} kg`].filter(Boolean).join(", ")}</li>
          ))}</ul>
        </div>
      )}
      {d.warnings?.map((w) => <p key={w} className="ac-farm__warn">{w}</p>)}
      {d.note && <p className="ac-farm__note">{d.note}</p>}
      <Src src={d.source} s={s} />
    </section>
  );
}

export function IrrigationCard({ d, s, lang }) {
  const w = d.season_water;
  const dv = d.drip_vs_surface;
  return (
    <section className="ac-card ac-farm" aria-label={s.irrTitle}>
      <span className="ac-card__eyebrow">{s.irrTitle}</span>
      <strong className="ac-farm__head">{d.label}</strong>
      <p className="ac-farm__meta">{d.method} · {num(d.area.acres, lang, 2)} {s.acres}</p>
      {w && <p className="ac-farm__big">{num(w.litres / 100000, lang, 1)} {s.lakhLitres}<small>{s.seasonWater}: {num(w.total_mm, lang, 0)} mm / {w.duration_days} {s.days} · ≈ {num(w.average_litres_per_day, lang, 0)} {s.litresPerDay}</small></p>}
      {dv && (
        <p className="ac-farm__note"><b>{s.dripVsSurface}:</b> {s.drip} {num(dv.drip_litres / 100000, lang, 1)}{dv.surface_litres != null ? ` · ${dv.surface_method} ${num(dv.surface_litres / 100000, lang, 1)}` : ""} {s.lakhLitres} — {s.saving} {num(dv.water_saving_pct, lang, 0)}%, {s.yieldUp} {num(dv.yield_increase_pct, lang, 0)}%
          <small> ({dv.source.title}. {dv.verification})</small></p>
      )}
      <div className="ac-farm__list"><ul>{d.stages.map((x) => <li key={x.stage}><b>{x.stage}{x.days ? ` (${x.days})` : ""}:</b> {x.advice}</li>)}</ul></div>
      {d.critical_stages && <p className="ac-farm__warn">{s.critical}: {d.critical_stages}</p>}
      {d.dates && (
        <div className="ac-farm__list"><b>{s.irrDates}</b>
          <div className="ac-farm__chips">{d.dates.dates.map((x, i) => <span key={x} title={`${s.day} ${d.dates.days_after_sowing[i]}`}>{x.slice(5)}</span>)}</div>
          <small>{d.dates.basis}</small>
        </div>
      )}
      {d.dates_note && <p className="ac-farm__note">{d.dates_note}</p>}
      {d.drip && <p className="ac-farm__note">{d.drip}</p>}
      <p className="ac-farm__note">{d.note}</p>
      <Src src={d.source} s={s} />
    </section>
  );
}

export function CropPlanCard({ d, s, lang }) {
  const plan = d.plan || [];
  return (
    <section className="ac-card ac-farm" aria-label={s.planTitle}>
      <span className="ac-card__eyebrow">{s.planTitle}</span>
      <p className="ac-farm__meta">{num(d.area.acres, lang, 2)} {s.acres} · {d.water === "rainfed" ? s.rainfed : s.irrigated}{d.zones?.length ? ` · ${d.zones.map((z) => z.zone).join(" / ")}` : ""}</p>
      <ol className="ac-farm__plan">
        {plan.map((x, i) => (x.status === "insufficient_evidence"
          ? <li key={i} className="ac-farm__warn">{x.crop}: {x.message}</li>
          : (
            <li key={i}>
              <strong>{x.name}{x.variety ? ` — ${x.variety}` : ""}</strong> <span className="ac-farm__meta">{num(x.acres, lang, 2)} {s.acres}{x.season ? ` · ${x.season}` : ""}</span>
              <div className="ac-farm__dates">{s.sow} {x.sowing} → {s.harvest} {x.harvest_from}{x.harvest_to !== x.harvest_from ? ` – ${x.harvest_to}` : ""}</div>
              {x.season_warning && <p className="ac-farm__warn">{x.season_warning}</p>}
              {x.variety_note && <p className="ac-farm__warn">{x.variety_note}</p>}
              <ul>
                {typeof x.seed === "object" && <li>{s.seed}: {num(x.seed.kg, lang)} kg ({x.seed.rate})</li>}
                {typeof x.fertilizer === "object" && <li>{s.fertShort}: {x.fertilizer.products.map((p) => `${p.product.split(" (")[0]} ${num(p.kg, lang)} kg`).join(", ")} <small>({x.fertilizer.dose_label})</small></li>}
                {typeof x.fertilizer === "string" && <li>{x.fertilizer}</li>}
                {x.season_water && <li>{s.seasonWater}: {num(x.season_water.litres / 100000, lang, 1)} {s.lakhLitres}</li>}
                {x.expected_yield && <li>{s.yieldAvg}: {num(x.expected_yield.total_kg_for_area, lang, 0)} kg <small>({num(x.expected_yield.kg_per_ha, lang, 0)} kg/ha — {x.expected_yield.basis}{x.expected_yield.caution ? `. ${x.expected_yield.caution}` : ""})</small></li>}
              </ul>
            </li>
          )))}
      </ol>
      {d.sequence_checks?.map((c) => <p key={c} className={/overlaps/.test(c) ? "ac-farm__warn" : "ac-farm__note"}>{c}</p>)}
      <p className="ac-farm__note">{d.note}</p>
      {[...new Map(plan.flatMap((x) => [x.duration_source, x.sowing_windows_source, x.fertilizer?.source, x.expected_yield?.source].filter((y) => y?.url)).map((y) => [y.url, y])).values()]
        .map((y) => <Src key={y.url} src={{ title: y.title, url: y.url }} s={s} />)}
    </section>
  );
}

export function ApplicationCard({ d, s, user, onSignIn }) {
  const [f, setF] = useState(() => ({ ...d.fields, land_acres: d.fields.land_acres ?? "" }));
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const ready = String(f.name || "").trim() && /^\d{10}$/.test(String(f.phone || "").trim()) && String(f.district || "").trim();
  const submit = async () => {
    setBusy(true); setError("");
    try {
      const land = String(f.land_acres).trim() === "" ? null : Number(f.land_acres);
      const r = await sevaiAPI.apply(d.scheme_id, { name: f.name.trim(), phone: String(f.phone).trim(), district: f.district.trim(), land_acres: land, crop: f.crop || "", note: f.note || "" });
      setDone(r.application?.id || "");
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const field = (k, label, type = "text") => (
    <label className="ac-farm__field"><span>{label}{["name", "phone", "district"].includes(k) ? " *" : ""}</span>
      <input type={type} inputMode={k === "phone" ? "numeric" : undefined} value={f[k] ?? ""} onChange={set(k)} disabled={!!done} aria-invalid={d.missing?.includes(k) && !String(f[k] || "").trim() ? "true" : undefined} />
    </label>
  );
  return (
    <section className="ac-card ac-farm ac-app" aria-label={s.appTitle}>
      <span className="ac-card__eyebrow">{s.appTitle}</span>
      <strong className="ac-farm__head">{d.scheme_title}</strong>
      {d.benefit && <p className="ac-farm__note">{d.benefit}</p>}
      <div className="ac-farm__form">
        {field("name", s.fName)}{field("phone", s.fPhone, "tel")}{field("district", s.fDistrict)}
        {field("land_acres", s.fLand, "number")}{field("crop", s.fCrop)}{field("note", s.fNote)}
      </div>
      {d.documents && <p className="ac-farm__note"><b>{s.documents}:</b> {d.documents}</p>}
      <p className="ac-farm__note">{s.draftNote}</p>
      {error && <p className="ac-farm__warn" role="alert">{error}</p>}
      {done !== null
        ? <p className="ac-farm__ok" role="status">{s.submitted.replace("{id}", done)}</p>
        : user
          ? <button type="button" className="ac-farm__btn" disabled={!ready || busy} onClick={submit}>{busy ? s.submitting : s.submitApp}</button>
          : <button type="button" className="ac-farm__btn" onClick={onSignIn}>{s.signInToSubmit}</button>}
      {d.official_link && <p className="ac-farm__src">{s.officialSite}: <a href={d.official_link} target="_blank" rel="noopener noreferrer">{d.official_link.replace(/^https?:\/\//, "")} ↗</a></p>}
    </section>
  );
}
