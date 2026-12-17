// Farming service icons: rich, authentic multi-color SVG badges for Uzhavar Sevai modules,
// e-Sevai services, and dashboard widgets.

const S = ({ size = 24, w = 1.7, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

// ---------- 12 Core Module Logos ----------

// 1. e-Sevai services (Official Tamil Nadu e-Sevai verification shield & certificate)
export const AServices = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <rect x="5" y="3" width="18" height="22" rx="3" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
    <path d="M9 7h10M9 11h10M9 15h6" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="18" cy="18" r="5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
    <path d="M16 22l-1 4 3-1.5 3 1.5-1-4" fill="#d97706" />
    <path d="M16 18l1.5 1.5 3-3" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// 2. Market prices (Traditional golden balance scales with Indian rupee)
export const APrices = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <path d="M14 4v19M10 23h8" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
    <path d="M5 8h18" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
    <circle cx="14" cy="8" r="2" fill="#fef08a" />
    <path d="M5 8l-2.5 6a5.5 5.5 0 0 0 11 0L11 8" fill="rgba(255,255,255,0.25)" stroke="#ffffff" strokeWidth="1.5" />
    <path d="M17 8l-2.5 6a5.5 5.5 0 0 0 11 0L23 8" fill="rgba(255,255,255,0.25)" stroke="#ffffff" strokeWidth="1.5" />
    <circle cx="14" cy="16" r="4" fill="#fef08a" />
    <path d="M12.5 14.5h3M12.5 16h3M13.5 14.5c.8 0 1.2.5 1.2 1s-.4 1-1.2 1l1.5 1.8" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// 3. My Farm Dashboard (Tech farm tablet with crop analytics curve & field)
export const AFarmDash = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <rect x="3" y="4" width="22" height="16" rx="2.5" fill="#0f172a" stroke="#ffffff" strokeWidth="1.6" />
    <path d="M10 24h8M14 20v4" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
    <path d="M5 16c2-1 4 0 6-1s4 0 6-1 4 0 4 0v3H5v-1z" fill="#22c55e" />
    <path d="M6 13l4-4 4 3 6-5" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="20" cy="7" r="2" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
  </svg>
);

// 4. Livestock care (Friendly dairy cow with bell & veterinary cross)
export const ACow = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <path d="M6 6c1 2 2 3.5 2 5M22 6c-1 2-2 3.5-2 5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
    <path d="M8 9.5c-3 0-5 1.5-5 3 0 2 2 2.5 4 2M20 9.5c3 0 5 1.5 5 3 0 2-2 2.5-4 2" fill="#fed7aa" stroke="#ffffff" strokeWidth="1.3" />
    <path d="M8 10h12c0 5-2 11-6 12s-6-7-6-12z" fill="#ffffff" stroke="#ffffff" strokeWidth="1.5" />
    <path d="M13 10h7c0 3-1 6-4 7-1-1-2-4-3-7z" fill="#9a3412" />
    <ellipse cx="14" cy="18.5" rx="4.5" ry="2.5" fill="#fbcfe8" stroke="#ffffff" strokeWidth="1.2" />
    <circle cx="12" cy="18.5" r="0.8" fill="#78350f" />
    <circle cx="16" cy="18.5" r="0.8" fill="#78350f" />
    <circle cx="11" cy="13.5" r="1.3" fill="#1e293b" />
    <circle cx="17" cy="13.5" r="1.3" fill="#1e293b" />
    <circle cx="14" cy="23.5" r="2.2" fill="#facc15" stroke="#ffffff" strokeWidth="0.8" />
  </svg>
);

// 5. Millets, nuts & sprouts (Golden millet ear with fresh green leaves)
export const AMillet = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <path d="M14 25V6" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
    <ellipse cx="14" cy="9" rx="3.5" ry="6" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
    <path d="M12 5h4M11.5 8h5M11.5 11h5M12.5 14h3" stroke="#854d0e" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M14 16c-4 0-7-2-8-6 0 4 3 8 8 8" fill="#22c55e" stroke="#ffffff" strokeWidth="1.2" />
    <path d="M14 14c4 0 7-2 8-6 0 4-3 8-8 8" fill="#22c55e" stroke="#ffffff" strokeWidth="1.2" />
  </svg>
);

// 6. Buy & sell (Farmers market stall with awning and produce)
export const AMarket = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <path d="M4 11h20l-2-6H6L4 11z" fill="#ffffff" stroke="#ffffff" strokeWidth="1.2" />
    <path d="M8 5l-1 6M12 5l-.5 6M16 5l.5 6M20 5l1 6" stroke="#ef4444" strokeWidth="2.2" />
    <path d="M4 11c1 1.5 3 1.5 4 0s3-1.5 4 0 3 1.5 4 0 3-1.5 4 0 3 1.5 4 0" fill="#ffffff" />
    <rect x="5" y="13" width="18" height="11" rx="1.5" fill="#f8fafc" stroke="#ffffff" strokeWidth="1.4" />
    <rect x="8" y="15" width="4" height="9" fill="#94a3b8" />
    <path d="M14 18h7v5h-7z" fill="#d97706" rx="1" />
    <circle cx="16" cy="17" r="1.8" fill="#ef4444" />
    <circle cx="19" cy="17" r="1.8" fill="#22c55e" />
  </svg>
);

// 7. Seed & fertilizer stock (Burlap seed sack with green certification badge)
export const ASack = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <path d="M9 7h10l-2 3c4 1.5 6 4.5 6 9.5 0 4.5-3.5 6.5-9 6.5s-9-2-9-6.5c0-5 2-8 6-9.5L9 7z" fill="#fef08a" stroke="#ffffff" strokeWidth="1.6" />
    <path d="M10 9.5h8" stroke="#ca8a04" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="14" cy="17" r="4" fill="#22c55e" stroke="#ffffff" strokeWidth="1.2" />
    <path d="M14 19v-3.5M14 16.5c-1-1-2.5 0-2.5 0s0-1.5 2.5-1M14 16.5c1-1 2.5 0 2.5 0s0-1.5-2.5-1" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// 8. Schemes & subsidies (Secretariat government building with golden subsidy coins)
export const ASchemes = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <path d="M3 10L14 3l11 7H3z" fill="#ffffff" stroke="#ffffff" strokeWidth="1.5" />
    <circle cx="14" cy="7.5" r="1.5" fill="#f59e0b" />
    <rect x="5.5" y="11" width="2.5" height="9" fill="#f8fafc" stroke="#ffffff" strokeWidth="0.8" />
    <rect x="10.5" y="11" width="2.5" height="9" fill="#f8fafc" stroke="#ffffff" strokeWidth="0.8" />
    <rect x="15" y="11" width="2.5" height="9" fill="#f8fafc" stroke="#ffffff" strokeWidth="0.8" />
    <rect x="20" y="11" width="2.5" height="9" fill="#f8fafc" stroke="#ffffff" strokeWidth="0.8" />
    <path d="M3 20h22v3H3z" fill="#ffffff" stroke="#ffffff" strokeWidth="1.2" />
    <circle cx="14" cy="22" r="3" fill="#facc15" stroke="#ca8a04" strokeWidth="0.8" />
    <path d="M13 21h2M13 22.5h2M14 21v2.5" stroke="#78350f" strokeWidth="0.8" strokeLinecap="round" />
  </svg>
);

// 9. Ask an expert (Consultation bubble with agri specialist & healing leaf)
export const AExpert = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <path d="M4 5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-6l-4 4v-4H6a2 2 0 0 1-2-2V5z" fill="#ffffff" stroke="#ffffff" strokeWidth="1.5" />
    <circle cx="12" cy="10" r="2.8" fill="#0284c7" />
    <path d="M7.5 17c.5-2.5 2.5-3.5 4.5-3.5s4 1 4.5 3.5" fill="#0284c7" />
    <path d="M10 13v2a2 2 0 0 0 4 0v-2" stroke="#64748b" strokeWidth="1.2" fill="none" />
    <path d="M18.5 7.5a1.8 1.8 0 0 1 2.2 1.5c-.3.5-.8.8-1 1.2v.5M19.7 12.5h.01" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

// 10. Fertilizer calculator (Digital calculator with NPK display & measurement)
export const ACalc = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <rect x="5" y="3" width="18" height="22" rx="3" fill="#ffffff" stroke="#ffffff" strokeWidth="1.6" />
    <rect x="8" y="6" width="12" height="4.5" rx="1" fill="#15803d" />
    <path d="M9.5 8.2v-1.4l2 1.4v-1.4M13.5 6.8h1.2c.5 0 .8.3.8.7s-.3.7-.8.7h-1.2v-1.4M17.5 6.8v1.4M19 6.8l-1.5.8 1.5.6" stroke="#86efac" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="9.5" cy="14" r="1.3" fill="#f59e0b" />
    <circle cx="14" cy="14" r="1.3" fill="#f59e0b" />
    <circle cx="18.5" cy="14" r="1.3" fill="#f59e0b" />
    <circle cx="9.5" cy="18" r="1.3" fill="#64748b" />
    <circle cx="14" cy="18" r="1.3" fill="#64748b" />
    <circle cx="18.5" cy="18" r="1.3" fill="#64748b" />
    <rect x="8.5" y="21" width="11" height="2" rx="1" fill="#22c55e" />
  </svg>
);

// 11. Farm news (Newspaper with headline, photo and live broadcast beacon)
export const ANews = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <path d="M4 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6z" fill="#ffffff" stroke="#ffffff" strokeWidth="1.5" />
    <rect x="6" y="6" width="16" height="3.5" rx="1" fill="#e11d48" />
    <path d="M8 7.8h6" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
    <rect x="6" y="11.5" width="6.5" height="5.5" rx="1" fill="#94a3b8" />
    <circle cx="8" cy="13" r="1" fill="#fef08a" />
    <path d="M14.5 12h7.5M14.5 14.5h7.5M14.5 17h5M6 19.5h16" stroke="#475569" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="21" cy="4" r="2.2" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
  </svg>
);

// 12. Contacts & information (Officer ID directory book with direct call & WhatsApp indicators)
export const ADirectory = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <rect x="5" y="3" width="18" height="22" rx="2.5" fill="#ffffff" stroke="#ffffff" strokeWidth="1.5" />
    <path d="M3 7h3M3 12h3M3 17h3M3 22h3" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
    <circle cx="14" cy="9.5" r="3" fill="#3b82f6" />
    <path d="M9.5 17c.6-2.5 2.5-3.5 4.5-3.5s3.9 1 4.5 3.5" fill="#3b82f6" />
    <circle cx="11" cy="20.5" r="2" fill="#10b981" />
    <path d="M10 20.5c.5.5 1.5 1.5 2 .5" stroke="#ffffff" strokeWidth="0.8" strokeLinecap="round" />
    <circle cx="17" cy="20.5" r="2" fill="#2563eb" />
  </svg>
);

// ---------- Other Sevai / Widget Icons (Preserved for compatibility) ----------
export const AIdCard = (p) => <S {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.8" cy="10.8" r="2" /><path d="M5.8 16c.5-1.4 1.6-2.2 3-2.2s2.5.8 3 2.2" /><path d="M14 10h4.2M14 13.5h3" /></S>;
export const ATractor = (p) => <S {...p}><circle cx="7" cy="16.5" r="3.5" /><circle cx="7" cy="16.5" r=".8" /><circle cx="18" cy="17.5" r="2.5" /><path d="M10.5 16.5h5" /><path d="M3.5 13V8h6.5l1.4 5H20.5v2.4" /><path d="M14.5 13V9h2.8l1.2 4" /><path d="M6 8V5" /></S>;
export const ASoilTest = (p) => <S {...p}><path d="M9 3h6M10 3v6.2L5.2 17.6A2.3 2.3 0 0 0 7.2 21h9.6a2.3 2.3 0 0 0 2-3.4L14 9.2V3" /><path d="M7.4 15h9.2" /><path d="M10 18h.01M13.5 17.8h.01" /></S>;
export const ASprout = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <path d="M14 25v-11" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="14" cy="22" r="3.5" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
    <path d="M14 14c-4.5 0-7.5-2.5-7.5-7 0 4.5 3 7 7.5 7z" fill="#4ade80" stroke="#ffffff" strokeWidth="1.2" />
    <path d="M14 11.5c4.5 0 7.5-2.5 7.5-7 0 4.5-3 7-7.5 7z" fill="#22c55e" stroke="#ffffff" strokeWidth="1.2" />
    <path d="M8 25h12" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
export const APest = (p) => <S {...p}><path d="M9 7.5a3 3 0 0 1 6 0" /><path d="M9.5 5L8 3.5M14.5 5L16 3.5" /><rect x="8" y="7" width="8" height="12.5" rx="4" /><path d="M12 11v8.5M8 12H4.5M16 12h3.5M8 16H5M16 16h3" /></S>;
export const AInsure = (p) => <S {...p}><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" /><path d="M12 16.5v-5M12 13c-1.8 0-3-1.1-3-3 1.8 0 3 1.1 3 3zM12 13c1.8 0 3-1.1 3-3-1.8 0-3 1.1-3 3z" /></S>;
export const ATraining = (p) => <S {...p}><rect x="3" y="4" width="18" height="11" rx="1.5" /><path d="M12 15v3M8.5 21l3.5-3 3.5 3" /><path d="M7 11.5l3-3 2 2 4-4" /></S>;
export const AOfficer = ({ size = 26, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 26 26" fill="none" aria-hidden="true" {...p}>
    <circle cx="13" cy="8.5" r="4" fill="#3b82f6" stroke="#ffffff" strokeWidth="1.5" />
    <path d="M6 21c.8-4 4-5.5 7-5.5s6.2 1.5 7 5.5" fill="#3b82f6" stroke="#ffffff" strokeWidth="1.5" />
    <circle cx="18.5" cy="18.5" r="3.5" fill="#10b981" stroke="#ffffff" strokeWidth="1" />
    <path d="M17.5 18.5l1 1 2-2" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const ASapling = (p) => <S {...p}><path d="M7.5 15h9l-1.2 6H8.7z" /><path d="M12 15V9.5" /><path d="M12 11.5c0-3-2-5-5-5 0 3 2 5 5 5zM12 9.5c0-2.6 1.7-4.5 4.5-4.5 0 2.6-1.7 4.5-4.5 4.5z" /></S>;
export const APalm = (p) => <S {...p}><path d="M12.5 21c0-4.5.3-8.5 1-12" /><path d="M13.5 9c-1-2.8-3.8-4.3-7-3.4 2 .4 3.5 1.8 4 3.4M13.5 9c1.4-2.4 4.3-3.3 7-2.4-2 .5-3.4 1.5-4 3M13.5 9C10.6 8 7.6 9 6 11.4M13.5 9c3 .3 5.4 2 6 4.5" /><path d="M8 21h9" /></S>;
export const ANut = ({ size = 28, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" {...p}>
    <path d="M10 4.5c3-1.8 7 .3 7.2 3.8.1 1.8-.8 3-.8 5s1.4 3 1.2 5.3c-.3 3.5-4.2 5.4-7.4 3.8-2.7-1.4-3.3-4.2-2.2-6.4.7-1.6.5-2.6-.5-4.2C6.2 9.7 7.4 6 10 4.5z" fill="#fde047" stroke="#ffffff" strokeWidth="1.5" />
    <path d="M11 9.5h.01M13.5 12.5h.01M12 17h.01M14.5 19.5h.01" stroke="#a16207" strokeWidth="2.5" strokeLinecap="round" />
    <ellipse cx="19" cy="19" rx="4" ry="5" transform="rotate(25 19 19)" fill="#dc2626" stroke="#ffffff" strokeWidth="1.2" />
    <ellipse cx="18" cy="18" rx="1.5" ry="3" transform="rotate(25 18 18)" fill="#fef08a" />
  </svg>
);
