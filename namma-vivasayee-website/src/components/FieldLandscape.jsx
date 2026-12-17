// Terraced paddy fields at sunrise — the home page's hero artwork.
// One orchestrated entrance (sun rises, terraces settle in from far to near), then only the
// paddy gently sways. Everything stops for people who prefer reduced motion (see styles/field.css).
import { useMemo } from "react";

const W = 1440;
const H = 560;

// A terrace band: a soft, uneven contour line across the width, filled down to the bottom.
function band(y, a, b, c) {
  return `M0 ${y} C ${W * 0.22} ${y - a}, ${W * 0.42} ${y + b}, ${W * 0.62} ${y - c} S ${W * 0.9} ${y + a * 0.6}, ${W} ${y - b * 0.4} L ${W} ${H} L 0 ${H} Z`;
}
// The same contour as a single line, used for furrows on the near terraces.
function contour(y, a, b, c) {
  return `M0 ${y} C ${W * 0.22} ${y - a}, ${W * 0.42} ${y + b}, ${W * 0.62} ${y - c} S ${W * 0.9} ${y + a * 0.6}, ${W} ${y - b * 0.4}`;
}

const TERRACES = [
  { y: 300, a: 26, b: 14, c: 18, fill: "#DCEBC8" },
  { y: 340, a: 18, b: 22, c: 12, fill: "#C2DEA2" },
  { y: 382, a: 24, b: 12, c: 20, fill: "#9FCB78" },
  { y: 428, a: 14, b: 24, c: 10, fill: "#77B055", furrows: 2 },
  { y: 476, a: 22, b: 10, c: 16, fill: "#4F9142", furrows: 3 },
  { y: 522, a: 12, b: 18, c: 8, fill: "#2F6E34", furrows: 2 },
];

// One palm on the horizon: a curved trunk and a crown of fronds.
function Palm({ x, y, s = 1, lean = 6 }) {
  const top = { x: x + lean * s, y: y - 70 * s };
  const fronds = [-150, -120, -95, -70, -40, -15].map((deg, i) => {
    const r = (deg * Math.PI) / 180;
    const len = (34 + (i % 2) * 8) * s;
    const ex = top.x + Math.cos(r) * len;
    const ey = top.y + Math.sin(r) * len * 0.55 + 10 * s;
    const cx = top.x + Math.cos(r) * len * 0.5;
    const cy = top.y + Math.sin(r) * len * 0.5 - 8 * s;
    return <path key={deg} d={`M${top.x} ${top.y} Q ${cx} ${cy} ${ex} ${ey}`} />;
  });
  return (
    <g className="fl-palm" stroke="#5E8F4B" strokeWidth={3.2 * s} strokeLinecap="round" fill="none">
      <path d={`M${x} ${y} Q ${x + lean * 0.2 * s} ${y - 40 * s} ${top.x} ${top.y}`} stroke="#7C6A4C" strokeWidth={3 * s} />
      {fronds}
    </g>
  );
}

// A clump of paddy: five blades from one root, with ripening tips.
function Clump({ x, y, h, delay, tint }) {
  const blades = [-16, -8, 0, 8, 16].map((dx, i) => {
    const tip = { x: x + dx * 1.1 + (i - 2) * 3, y: y - h + Math.abs(dx) * 0.7 };
    return (
      <path key={dx} d={`M${x} ${y} Q ${x + dx * 0.3} ${y - h * 0.55} ${tip.x} ${tip.y}`} stroke={i === 2 ? tint : "#8CC152"} />
    );
  });
  return (
    <g className="fl-clump" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${delay}s` }} strokeWidth="2.6" strokeLinecap="round" fill="none">
      {blades}
    </g>
  );
}

// variant "strip": only the near terraces and paddy (no sun, birds or palms), for short banners.
export default function FieldLandscape({ className = "", variant = "full" }) {
  const strip = variant === "strip";
  // Paddy clumps along the nearest terrace, at fixed (not random) spacing so the picture is the same on every visit.
  const clumps = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const x = 18 + i * 49 + (i % 3) * 6;
        const t = x / W;
        const y = 548 - Math.sin(t * Math.PI * 2.2) * 6;
        return { x, y, h: 30 + ((i * 7) % 11), delay: -((i * 0.37) % 3.2), tint: i % 4 === 0 ? "#E9C24A" : "#A6D46A" };
      }),
    []
  );

  return (
    <svg className={`fl ${className}`} viewBox={strip ? `0 360 ${W} 200` : `0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" role="img" aria-label="Terraced paddy fields at sunrise">
      <defs>
        <radialGradient id="fl-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE9A3" />
          <stop offset="60%" stopColor="#F5C84B" />
          <stop offset="100%" stopColor="#EAB308" />
        </radialGradient>
        <radialGradient id="fl-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE9A3" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#FFE9A3" stopOpacity="0" />
        </radialGradient>
      </defs>

      {!strip && <g className="fl-sun">
        <circle cx="1090" cy="250" r="190" fill="url(#fl-glow)" />
        <circle cx="1090" cy="250" r="62" fill="url(#fl-sun)" />
      </g>}

      {/* Birds heading home */}
      {!strip && <g className="fl-birds" stroke="#3F5F44" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M880 150 q 8 -7 16 0 q 8 -7 16 0" />
        <path d="M925 128 q 6 -5 12 0 q 6 -5 12 0" />
        <path d="M955 160 q 5 -4 10 0 q 5 -4 10 0" />
      </g>}

      {TERRACES.filter((t) => !strip || t.y >= 382).map((t, i) => (
        <g key={t.y} className="fl-terrace" style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
          <path d={band(t.y, t.a, t.b, t.c)} fill={t.fill} />
          {Array.from({ length: t.furrows || 0 }, (_, k) => (
            <path key={k} d={contour(t.y + 12 + k * 11, t.a, t.b, t.c)} stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1.5" fill="none" />
          ))}
          {!strip && i === 1 && (
            <>
              <Palm x={170} y={338} s={0.8} lean={-5} />
              <Palm x={205} y={340} s={1} lean={7} />
              <Palm x={1290} y={332} s={0.9} lean={5} />
            </>
          )}
        </g>
      ))}

      <g className="fl-terrace" style={{ animationDelay: "0.9s" }}>
        {clumps.map((c) => (
          <Clump key={c.x} {...c} />
        ))}
      </g>
    </svg>
  );
}
