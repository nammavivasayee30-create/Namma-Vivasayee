// Content shown across the app. In live mode the same shapes come from the Go/Gin API (Supabase tables).
const base = import.meta.env.BASE_URL;
export const media = (file) => `${base}media/${file}`;

// Unified official application logo across all widgets, sections and pages
export const LOGO_SRC = `${base}logo.png`;
export const logoFor = (_lang) => `${base}logo.png`;

// Dashboard slides: photo, small eyebrow, headline, caption.
export const GALLERY = [
  { src: media("hd/gallery-fields-hd.jpg"), eyebrow: { en: "Every way of farming", ta: "எல்லா விவசாய முறைகளும்" }, title: { en: "Hand, machine and soil", ta: "கை, இயந்திரம், மண்" }, caption: { en: "Hand, machine and soil — every way of farming", ta: "கை, இயந்திரம், மண் — எல்லா விவசாய முறைகளும்" } },
  { src: media("hd/gallery-farmer-hd.jpg"), eyebrow: { en: "Harvest season", ta: "அறுவடைக் காலம்" }, title: { en: "A good harvest, a proud farmer", ta: "நல்ல அறுவடை, பெருமையான விவசாயி" }, caption: { en: "A good harvest, a proud farmer", ta: "நல்ல அறுவடை, பெருமையான விவசாயி" } },
  { src: media("hd/gallery-dairy-hd.jpg"), eyebrow: { en: "Livestock & dairy", ta: "கால்நடை & பால்" }, title: { en: "Dairy farming done right", ta: "முறையான பால் பண்ணை" }, caption: { en: "Dairy farming done right", ta: "முறையான பால் பண்ணை" } },
  { src: media("hd/gallery-terrace-hd.jpg"), eyebrow: { en: "Hills & terraces", ta: "மலைகள் & படிநிலை வயல்கள்" }, title: { en: "Farming together, in every landscape", ta: "எல்லா நிலத்திலும் இணைந்து விவசாயம்" }, caption: { en: "Hills, terraces and community farming", ta: "மலைகள், படிநிலை வயல்கள், கூட்டு விவசாயம்" } },
  { src: media("hd/gallery-sunset-hd.jpg"), eyebrow: { en: "Sunrise to sunset", ta: "காலை முதல் மாலை வரை" }, title: { en: "The plough leads the world", ta: "ஏரின் பின்னே உலகம்" }, caption: { en: "From sunrise to sunset, the plough leads", ta: "காலை முதல் மாலை வரை, ஏர் முன்செல்கிறது" } },
];

// Images inside the Vivasayam pages are relative to public/vivasayam/; uploaded ones are absolute URLs.
// Files uploaded to the server (kept on its computer when Supabase Storage is not set up) are served from /api/files/…
const API_ROOT = (import.meta.env.VITE_API_MODE === "live" && import.meta.env.VITE_API_BASE) || "";
export const apiAsset = (path = "") => (typeof path === "string" && path.startsWith("/api/") ? `${API_ROOT}${path}` : path);
export const vivImg = (path = "") => (/^(https?:|data:|blob:)/.test(path) ? path : path.startsWith("/api/") ? apiAsset(path) : path.startsWith("/") ? path : `${base}vivasayam/${path}`);

// ---------- Promotions ----------
export const PROMO_CATEGORIES = [
  { id: "all", label: { en: "All", ta: "அனைத்தும்" } },
  { id: "seeds", label: { en: "Seeds", ta: "விதைகள்" } },
  { id: "fertilizer", label: { en: "Fertilizers", ta: "உரங்கள்" } },
  { id: "machinery", label: { en: "Machinery", ta: "இயந்திரங்கள்" } },
  { id: "irrigation", label: { en: "Irrigation", ta: "பாசனம்" } },
  { id: "organic", label: { en: "Organic", ta: "இயற்கை" } },
  { id: "services", label: { en: "Farm services", ta: "பண்ணைச் சேவைகள்" } },
];

export const PROMO_ICONS = { seeds: "🌱", fertilizer: "🧴", machinery: "🚜", irrigation: "💧", organic: "🍃", services: "🛠️" };

export const PROMOTIONS = [
  { id: "PR-1001", mfId: "MF-005010", company: "Kaveri Agro Implements", category: "machinery", discount: 12, title: { en: "Power tiller — season offer", ta: "பவர் டில்லர் — பருவச் சலுகை" }, text: { en: "Free first service and delivery within 50 km.", ta: "முதல் சர்வீஸ் இலவசம், 50 கி.மீ. வரை இலவச டெலிவரி." }, validTill: "2026-11-30", code: "TILLER12" },
  { id: "PR-1002", mfId: "MF-005011", company: "Vaigai Seeds Co.", category: "seeds", discount: 15, title: { en: "Hybrid paddy seed packs", ta: "கலப்பின நெல் விதைப் பைகள்" }, text: { en: "On orders of 10 packs or more.", ta: "10 பைகள் அல்லது அதற்கு மேல் வாங்கினால்." }, validTill: "2026-10-31", code: "SAMBA15" },
  { id: "PR-1003", mfId: "MF-005012", company: "Bhavani Drip Systems", category: "irrigation", discount: 20, title: { en: "Drip kit for one acre", ta: "ஒரு ஏக்கருக்கான சொட்டு நீர்க் கருவி" }, text: { en: "Includes free layout planning by our field team.", ta: "எங்கள் குழுவின் இலவச வடிவமைப்புத் திட்டமிடலுடன்." }, validTill: "2026-12-15", code: "DRIP20" },
  { id: "PR-1004", mfId: "MF-005013", company: "Mann Vasanai Organics", category: "organic", discount: 10, title: { en: "Vermicompost 50 kg bags", ta: "மண்புழு உரம் 50 கிலோ பைகள்" }, text: { en: "Buy 5 bags, get doorstep delivery free.", ta: "5 பைகள் வாங்கினால் வீட்டு வாசல் டெலிவரி இலவசம்." }, validTill: "2026-11-15", code: "VERMI10" },
  { id: "PR-1005", mfId: "MF-005014", company: "Thamira Fertilisers", category: "fertilizer", discount: 8, title: { en: "Micronutrient mix for banana", ta: "வாழைக்கான நுண்ணூட்டக் கலவை" }, text: { en: "Soil test report gets an extra 2% off.", ta: "மண் பரிசோதனை அறிக்கை காட்டினால் கூடுதல் 2% தள்ளுபடி." }, validTill: "2026-10-25", code: "VAZHAI8" },
  { id: "PR-1006", mfId: "MF-005010", company: "Kaveri Agro Implements", category: "machinery", discount: 5, title: { en: "Battery sprayer 16 L", ta: "பேட்டரி தெளிப்பான் 16 லி" }, text: { en: "One-year replacement warranty.", ta: "ஒரு வருட மாற்று உத்தரவாதம்." }, validTill: "2026-12-31", code: "SPRAY5" },
];

// ---------- Contact ----------
export const CONTACT = {
  phone: "+91 81484 02208",
  whatsapp: "+91 81484 02208",
  email: "nammavivasayee30@gmail.com",
  address: { en: "No. 12, Uzhavar Salai, Teynampet, Chennai – 600018, Tamil Nadu", ta: "எண் 12, உழவர் சாலை, தேனாம்பேட்டை, சென்னை – 600018, தமிழ்நாடு" },
  hours: { en: "Monday to Saturday, 8:00 AM – 7:00 PM", ta: "திங்கள் முதல் சனி, காலை 8:00 – இரவு 7:00" },
};
