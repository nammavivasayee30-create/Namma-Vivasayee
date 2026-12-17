// Stroke icons used across the app (decorative; every button carries its own text label).
const S = ({ size = 20, w = 2, className, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{children}</svg>
);

export const IHome = (p) => <S {...p}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" /></S>;
export const IFlame = (p) => <S {...p}><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.4 1.2-3.8 2.3-5 .3 1.6 1 2.6 2.2 3C11 8.5 11 5.5 12 3z" /></S>;
export const ISprout = (p) => <S {...p}><path d="M12 21v-9" /><path d="M12 12C12 7 8.5 5 4 5c0 4.5 3 7 8 7z" /><path d="M12 12c0-4 3-6.5 8-6.5 0 4.5-3.2 6.5-8 6.5z" /></S>;
export const ICalendar = (p) => <S {...p}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /><path d="M8 14h3v3H8z" /></S>;
export const ITag = (p) => <S {...p}><path d="M3 12V4h8l10 10-8 8L3 12z" /><circle cx="7.5" cy="8.5" r="1.5" /></S>;
export const IInfo = (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></S>;
export const IPhone = (p) => <S {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></S>;
export const IMail = (p) => <S {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></S>;
export const IUser = (p) => <S {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></S>;
export const ILock = (p) => <S {...p}><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></S>;
export const ILogout = (p) => <S {...p}><path d="M15 4h4v16h-4" /><path d="M10 8l-4 4 4 4M6 12h10" /></S>;
export const IGlobe = (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18" /></S>;
export const IMenu = (p) => <S {...p}><path d="M4 7h16M4 12h16M4 17h16" /></S>;
export const IClose = (p) => <S {...p}><path d="M6 6l12 12M18 6L6 18" /></S>;
export const ICopy = (p) => <S {...p}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></S>;
export const IEdit = (p) => <S {...p}><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></S>;
export const ICheck = (p) => <S {...p}><path d="M5 12l5 5 9-10" /></S>;
export const IShield = (p) => <S {...p}><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></S>;
export const ICamera = (p) => <S {...p}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></S>;
export const IPin = (p) => <S {...p}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></S>;
export const IClock = (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></S>;
export const IArrow = (p) => <S {...p}><path d="M5 12h14M13 6l6 6-6 6" /></S>;
export const IChevronL = (p) => <S {...p}><path d="M15 6l-6 6 6 6" /></S>;
export const IChevronR = (p) => <S {...p}><path d="M9 6l6 6-6 6" /></S>;
export const IBuilding = (p) => <S {...p}><path d="M4 21V5l8-2v18M12 8h8v13M8 8v.01M8 12v.01M8 16v.01M16 12v.01M16 16v.01M2 21h20" /></S>;
export const IId = (p) => <S {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2.2" /><path d="M5.5 16c.6-1.6 2-2.4 3.5-2.4s2.9.8 3.5 2.4M15 10h3M15 13h3" /></S>;
export const ISend = (p) => <S {...p}><path d="M4 12l16-8-6 17-3-7-7-2z" /></S>;
export const IWhatsapp = (p) => <S {...p}><path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z" /><path d="M9 9c0 3 2.5 6 6 6l1-1.5-2-1-1 1c-1-.4-2-1.4-2.5-2.5l1-1-1-2L9 9z" /></S>;
export const IChevronD = (p) => <S {...p}><path d="M6 9l6 6 6-6" /></S>;
export const IFacebook = (p) => <S {...p}><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" /></S>;
export const IInstagram = (p) => <S {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5v.01" /></S>;
export const IYoutube = (p) => <S {...p}><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10 9.5v5l4.5-2.5z" /></S>;
export const IStar = (p) => <S {...p}><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" /></S>;
export const IHeart = (p) => <S {...p}><path d="M12 20s-7-4.4-9.3-8.8A5.2 5.2 0 0 1 12 6.3a5.2 5.2 0 0 1 9.3 4.9C19 15.6 12 20 12 20z" /></S>;
export const IEye = (p) => <S {...p}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></S>;
export const IPlay = (p) => <S {...p}><path d="M8 5v14l11-7z" /></S>;
export const IBook = (p) => <S {...p}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z" /><path d="M4 19a2 2 0 0 0 2 2h13" /></S>;
export const IUsers = (p) => <S {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.2.6 3.5 2.8 3.5 6" /></S>;
export const ITractor = (p) => <S {...p}><circle cx="7" cy="16" r="4" /><circle cx="18" cy="17.5" r="2.5" /><path d="M7 12V6h6l2 6h4v3M13 6v6H7" /></S>;
export const IMapPin = IPin;
export const IScale = (p) => <S {...p}><path d="M12 4v16M7 20h10M5 7h14" /><path d="M5 7l-3 6a3 3 0 0 0 6 0L5 7zM19 7l-3 6a3 3 0 0 0 6 0l-3-6z" /></S>;
export const IRefresh = (p) => <S {...p}><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></S>;
export const IGrid = (p) => <S {...p}><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></S>;
export const IBell = (p) => <S {...p}><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z" /><path d="M10 20a2 2 0 0 0 4 0" /></S>;
export const ITrend = (p) => <S {...p}><path d="M3 17l6-6 4 4 8-8M15 7h6v6" /></S>;
export const ICalc = (p) => <S {...p}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" /></S>;
export const IQuestion = (p) => <S {...p}><path d="M4 5h16v11H9l-5 4V5z" /><path d="M10 9a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2M12 13.5v.01" /></S>;
export const IBag = (p) => <S {...p}><path d="M6 8h12l-1 12H7L6 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></S>;
export const IStore = (p) => <S {...p}><path d="M4 9l1.5-5h13L20 9M4 9h16v11H4V9zM9 20v-6h6v6" /></S>;
export const IFilter = (p) => <S {...p}><path d="M4 5h16l-6 7.5V19l-4 2v-8.5L4 5z" /></S>;
export const ISearch = (p) => <S {...p}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></S>;
// Added with the uploaded admin console (Farmers & Verification, dashboard).
export const IFileSpreadsheet = (p) => <S {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><path d="M8 13h8M8 17h8M12 13v8" /></S>;
export const IShieldCheck = (p) => <S {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><polyline points="9 12 11 14 15 10" /></S>;
export const IShieldAlert = (p) => <S {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></S>;
