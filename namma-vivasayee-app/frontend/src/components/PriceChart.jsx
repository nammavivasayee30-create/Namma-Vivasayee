import { useEffect, useMemo, useRef, useState } from "react";

// Multi-line price chart (up to 6 series) for the 7-day comparison.
// Palette: the validated categorical order (blue, orange, aqua, yellow, magenta, green) — always assigned by the
// series' position in the member's list, so a commodity keeps its colour when others are added or removed.
// Three of the hues are below 3:1 on white, so the legend, the tooltip and the table view always carry the values.
export const SERIES_COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300"];

function niceTicks(min, max, count = 4) {
  if (!(max > min)) { const v = max || 1; return [Math.max(0, v - v * 0.5), v, v + v * 0.5]; }
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) || 10 * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const out = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(Number(v.toFixed(6)));
  return out;
}

/**
 * series: [{ key, name, color, values: { [date]: number } }], dates: ["YYYY-MM-DD", …]
 * fmt(value) → "₹24", fmtDate(date, short) → "12 Oct"
 */
export default function PriceChart({ series, dates, fmt, fmtDate, label, height = 260 }) {
  const wrap = useRef(null);
  const [width, setWidth] = useState(640);
  const [hover, setHover] = useState(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const m = { top: 14, right: 18, bottom: 30, left: 52 };
  const w = width - m.left - m.right;
  const h = height - m.top - m.bottom;
  const all = series.flatMap((s) => dates.map((d) => s.values[d]).filter((v) => v != null));
  const ticks = useMemo(() => niceTicks(Math.min(...all), Math.max(...all)), [all.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const y0 = ticks[0];
  const y1 = ticks[ticks.length - 1];
  const x = (i) => (dates.length <= 1 ? w / 2 : (i / (dates.length - 1)) * w);
  const y = (v) => h - ((v - y0) / (y1 - y0 || 1)) * h;

  const path = (s) => {
    let d = "";
    let pen = false;
    dates.forEach((dt, i) => {
      const v = s.values[dt];
      if (v == null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const lastIndex = (s) => { for (let i = dates.length - 1; i >= 0; i--) if (s.values[dates[i]] != null) return i; return -1; };

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = Math.round((px / r.width) * (dates.length - 1));
    setHover(Math.max(0, Math.min(dates.length - 1, i)));
  };
  const onKey = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); setHover((i) => Math.min(dates.length - 1, (i ?? -1) + 1)); }
    if (e.key === "ArrowLeft") { e.preventDefault(); setHover((i) => Math.max(0, (i ?? dates.length) - 1)); }
    if (e.key === "Escape") setHover(null);
  };
  const labelEvery = width < 420 ? 2 : 1;
  const tipLeft = hover == null ? 0 : m.left + x(hover);
  const tipOnLeft = hover != null && x(hover) > w * 0.6;

  if (!dates.length || !all.length) return null;
  return (
    <figure className="pc" ref={wrap}>
      {series.length > 1 && (
        <ul className="pc-legend" aria-label={label}>
          {series.map((s) => <li key={s.key}><span className="pc-key" style={{ background: s.color }} aria-hidden="true" />{s.name}</li>)}
        </ul>
      )}
      <div className="pc-plot">
        <svg width={width} height={height} role="img" aria-label={label}>
          <g transform={`translate(${m.left},${m.top})`}>
            {ticks.map((v) => (
              <g key={v}>
                <line x1={0} x2={w} y1={y(v)} y2={y(v)} className="pc-grid" />
                <text x={-8} y={y(v)} dy="0.32em" textAnchor="end" className="pc-tick">{fmt(v)}</text>
              </g>
            ))}
            {dates.map((d, i) => (i % labelEvery === 0 || i === dates.length - 1) && (
              <text key={d} x={x(i)} y={h + 20} textAnchor={i === 0 ? "start" : i === dates.length - 1 ? "end" : "middle"} className="pc-tick">{fmtDate(d, true)}</text>
            ))}
            {hover != null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={h} className="pc-cross" />}
            {series.map((s) => <path key={s.key} d={path(s)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
            {series.map((s) => {
              const i = hover != null && s.values[dates[hover]] != null ? hover : lastIndex(s);
              if (i < 0) return null;
              return <circle key={s.key} cx={x(i)} cy={y(s.values[dates[i]])} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />;
            })}
            <rect x={0} y={0} width={w} height={h} fill="transparent" tabIndex={0} className="pc-hit" aria-label={label}
              onPointerMove={onMove} onPointerLeave={() => setHover(null)} onFocus={() => setHover(dates.length - 1)} onBlur={() => setHover(null)} onKeyDown={onKey} />
          </g>
        </svg>
        {hover != null && (
          <div className={`pc-tip${tipOnLeft ? " pc-tip--left" : ""}`} style={{ left: tipLeft }} role="status">
            <span className="pc-tip__date">{fmtDate(dates[hover], false)}</span>
            {series.map((s) => (
              <span key={s.key} className="pc-tip__row">
                <span className="pc-tip__key" style={{ background: s.color }} aria-hidden="true" />
                <strong>{s.values[dates[hover]] != null ? fmt(s.values[dates[hover]]) : "—"}</strong>
                <span>{s.name}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </figure>
  );
}
