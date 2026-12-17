// Feed posts used in in-browser mode. In live mode posts come from Supabase (posts + post_media) through the Go/Gin API.

const base = import.meta.env.BASE_URL;
const media = (file) => `${base}media/${file}`;
const video = (file) => ({ kind: "video", src: media(file), poster: media(file.replace(".mp4", "-poster.jpg")) });
const photo = (file) => ({ kind: "photo", src: media(file) });

export const EMOJIS = ["👍", "❤️", "😍", "👏", "🌾", "😮"];

export const LOGO_SRC = media("logo-en.jpg");
export const SPLASH_SRC = media("field.jpg");

export const FEED_POSTS = [
  { key: "s1", place: "Kumbakonam, Thanjavur", type: "farmer", id: "NV-020010", title: { en: "Our cultivation", ta: "எங்கள் சாகுபடி" }, name: 'Murugan Selvam', desc: 'Transplanted last week. Water level kept at 2–3 cm.', media: [video("clip1.mp4")] },
  { key: "m1", place: "Erode", type: "manufacturer", id: "MF-005010", title: { en: "Power tiller demo", ta: "பவர் டில்லர் செயல்விளக்கம்" }, name: 'Kaveri Agro Implements', desc: 'Watch our 9 HP power tiller work clay soil after the first rain.', media: [video("clip3.mp4")] },
  { key: "p1", place: "Pollachi, Coimbatore", type: "farmer", id: "NV-020012", title: { en: "Our field at sunset", ta: "சூரிய அஸ்தமனத்தில் எங்கள் வயல்" }, name: 'Lakshmi Devi', desc: '', media: [photo("field.jpg")] },
  { key: "s2", place: "Mannargudi, Tiruvarur", type: "farmer", id: "NV-020014", title: { en: "Paddy transplanting", ta: "நெல் நடவு" }, name: 'Ganesan P', desc: 'Our family transplanting the samba crop together.', media: [video("clip2.mp4")] },
  { key: "s3", place: "Theni", type: "farmer", id: "NV-020017", title: { en: "Drip irrigation setup", ta: "சொட்டு நீர்ப் பாசன அமைப்பு" }, name: 'Selvi Raman', desc: 'New drip lines for the banana field. Saves almost half the water we used before.', media: [video("clip3.mp4"), video("clip1.mp4")] },
  { key: "m2", place: "Tiruppur", type: "manufacturer", id: "MF-005012", title: { en: "Drip kit installation guide", ta: "சொட்டு நீர்க் கருவி பொருத்தும் வழிகாட்டி" }, name: 'Bhavani Drip Systems', desc: 'Step-by-step drip kit fitting for one acre.', media: [video("clip1.mp4")] },
  { key: "s4", place: "Melur, Madurai", type: "farmer", id: "NV-020021", title: { en: "Preparing organic manure", ta: "இயற்கை உரம் தயாரித்தல்" }, name: 'Arul Murugan', desc: 'Panchagavya and compost mix — ready in 21 days.', media: [video("clip2.mp4")] },
  { key: "m3", place: "Tirunelveli", type: "manufacturer", id: "MF-005014", title: { en: "Seed drill in the field", ta: "வயலில் விதை விதைப்பான்" }, name: 'Thamira Fertilisers', desc: 'Seed drill trial with our partner farmers.', media: [video("clip2.mp4")] },
  { key: "s5", place: "Lalgudi, Tiruchirappalli", type: "farmer", id: "NV-020025", title: { en: "Harvest day", ta: "அறுவடை நாள்" }, name: 'Karthik V', desc: 'Harvest day! Good yield this season.', media: [video("clip1.mp4")] },
];

// Starting counts for the in-browser feed (live mode receives real counts from the server).
export function seedCounts(posts) {
  const h = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const stats = {};
  const followers = {};
  for (const p of posts) {
    const n = h(p.key);
    stats[p.key] = { views: 120 + (n % 900), likes: 14 + (n % 160), reacts: { [EMOJIS[n % EMOJIS.length]]: 3 + (n % 25), "🌾": 2 + (n % 11) } };
    followers[p.id] = 20 + (h(p.id) % 400);
  }
  return { stats, followers };
}
