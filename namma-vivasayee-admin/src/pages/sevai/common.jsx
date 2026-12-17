import { Link } from "react-router-dom";
import { useI18n } from "../../i18n/I18nContext.jsx";
import PageHead from "../../components/PageHead.jsx";
import { IChevronL } from "../../components/Icons.jsx";
import { useSv } from "./strings.js";
import "./sevai.css";
import { pair } from "../../i18n/dict.js";
import { localeOf } from "../../i18n/langs.js";

// Tamil Nadu districts (English / Tamil) for filters and forms.
export const DISTRICTS = [
  ["Ariyalur", "அரியலூர்"], ["Chengalpattu", "செங்கல்பட்டு"], ["Chennai", "சென்னை"], ["Coimbatore", "கோயம்புத்தூர்"], ["Cuddalore", "கடலூர்"],
  ["Dharmapuri", "தருமபுரி"], ["Dindigul", "திண்டுக்கல்"], ["Erode", "ஈரோடு"], ["Kallakurichi", "கள்ளக்குறிச்சி"], ["Kancheepuram", "காஞ்சிபுரம்"],
  ["Kanniyakumari", "கன்னியாகுமரி"], ["Karur", "கரூர்"], ["Krishnagiri", "கிருஷ்ணகிரி"], ["Madurai", "மதுரை"], ["Mayiladuthurai", "மயிலாடுதுறை"],
  ["Nagapattinam", "நாகப்பட்டினம்"], ["Namakkal", "நாமக்கல்"], ["Nilgiris", "நீலகிரி"], ["Perambalur", "பெரம்பலூர்"], ["Pudukkottai", "புதுக்கோட்டை"],
  ["Ramanathapuram", "இராமநாதபுரம்"], ["Ranipet", "இராணிப்பேட்டை"], ["Salem", "சேலம்"], ["Sivaganga", "சிவகங்கை"], ["Tenkasi", "தென்காசி"],
  ["Thanjavur", "தஞ்சாவூர்"], ["Theni", "தேனி"], ["Thoothukudi", "தூத்துக்குடி"], ["Tiruchirappalli", "திருச்சிராப்பள்ளி"], ["Tirunelveli", "திருநெல்வேலி"],
  ["Tirupathur", "திருப்பத்தூர்"], ["Tiruppur", "திருப்பூர்"], ["Tiruvallur", "திருவள்ளூர்"], ["Tiruvannamalai", "திருவண்ணாமலை"], ["Tiruvarur", "திருவாரூர்"],
  ["Vellore", "வேலூர்"], ["Villupuram", "விழுப்புரம்"], ["Virudhunagar", "விருதுநகர்"],
];
export const districtName = (en, base) => (base === "en" ? en : pair(en, DISTRICTS.find(([e]) => e === en)?.[1], base));

export function DistrictSelect({ id, value, onChange, allLabel, required = false }) {
  const { base } = useI18n();
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} required={required}>
      {allLabel !== undefined && <option value="">{allLabel}</option>}
      {DISTRICTS.map(([en, ta]) => <option key={en} value={en}>{base === "en" ? en : `${pair(en, ta, base)} (${en})`}</option>)}
    </select>
  );
}

const base = import.meta.env.BASE_URL;
export const photoUrl = (p = "") => (!p ? "" : /^(https?:|data:|blob:)/.test(p) ? p : `${base}${p.replace(/^\//, "")}`);
export const rupee = (n, lang) => (n === null || n === undefined || n === "" ? "" : `₹${Number(n).toLocaleString(localeOf(lang), { maximumFractionDigits: 2 })}`);

// Page shell: banner + "back to Uzhavar Sevai" link.
export function SvPage({ icon, image, title, lead, actions, children, hub = false }) {
  const { base: lang } = useI18n();
  const s = useSv(lang);
  return (
    <div className="page sv">
      <PageHead image={image} icon={icon} title={title} lead={lead}>{actions}</PageHead>
      <div className="container page-body stack-lg">
        {!hub && <Link to="/sevai" className="sv-back"><IChevronL size={16} /> {s.back}</Link>}
        {children}
      </div>
    </div>
  );
}

/** Shrinks a photo before upload (max 1280 px, JPEG) so listings stay light on mobile data. */
export async function shrinkImage(file, max = 1280) {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}
