import { useState, useMemo, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useI18n, pick } from "../i18n/I18nContext.jsx";
import { useVivasayam } from "../api/vivasayam.js";
import { IChevronL, ISearch, IClose, ISprout, IArrow, ICalendar, IPhone } from "../components/Icons.jsx";
import { logoFor, vivImg, media } from "../data/content.js";
import VivasayamHost from "./VivasayamHost.jsx";
import "../styles/mobile-app.css";

// Interactive Farming Slideshow Component (At the Top of Farming Screen)
function FarmingSlideshow({ slides, base }) {
  const [current, setCurrent] = useState(0);

  const resolveImg = (src) => {
    if (!src) return media("hd/gallery-fields-hd.jpg");
    if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("/")) return src;
    if (src.startsWith("hd/")) return media(src);
    if (src.startsWith("images/")) return vivImg(src);
    return media(src);
  };

  const defaultSlides = [
    {
      titleEn: "Modern Paddy Cultivation & SRI Technique",
      titleTa: "திருந்திய நெல் சாகுபடி (SRI) தொழில் நுட்பம்",
      subEn: "Less water, lower seed rate, higher yield per acre with single sapling planting.",
      subTa: "குறைந்த நீர், குறைந்த விதை அளவு, ஏக்கருக்கு அதிக மகசூல் தரும் ஒற்றை நாற்று முறை.",
      image: "hd/farming-sowing-hd.jpg",
      tag: base === "ta" ? "நெல் சாகுபடி" : "Paddy Guide"
    },
    {
      titleEn: "Floriculture: Madurai Jasmine & Hybrid Roses",
      titleTa: "பூக்கள் சாகுபடி: மதுரை மல்லி & கலப்பின ரோஜா",
      subEn: "High-value commercial floriculture with daily cash returns and export potential.",
      subTa: "தினசரி தொடர் வருமானம் மற்றும் ஏற்றுமதி வாய்ப்பு தரும் பணப்பயிர் மலர் சாகுபடி.",
      image: "hd/farming-flowers-hd.jpg",
      tag: base === "ta" ? "மலர் சாகுபடி" : "Floriculture"
    },
    {
      titleEn: "Terrace Gardening & Fresh Greens Cultivation",
      titleTa: "மாடித்தோட்டம் & இயற்கை கீரை வகைகள்",
      subEn: "Fast-harvesting greens in 25-40 days for home nutrition and local markets.",
      subTa: "25 முதல் 40 நாட்களில் அறுவடைக்கு வரும் சத்துமிக்க இயற்கை கீரை சாகுபடி.",
      image: "hd/farming-greens-hd.jpg",
      tag: base === "ta" ? "கீரை வகைகள்" : "Fresh Greens"
    },
    {
      titleEn: "Certified Seeds & Seed Treatment Protocols",
      titleTa: "சான்று பெற்ற விதைகள் & விதை நேர்த்தி முறைகள்",
      subEn: "Shield germinating crops against 80% soil-borne diseases with bio-inoculants.",
      subTa: "விதை நேர்த்தி செய்வதன் மூலம் 80% பூஞ்சாண மற்றும் வேர் அழுகல் நோய்களைத் தடுக்கலாம்.",
      image: "hd/farming-seeds-hd.jpg",
      tag: base === "ta" ? "விதை மேலாண்மை" : "Seed Care"
    },
    {
      titleEn: "Natural Herbs & Organic Pest Repellents",
      titleTa: "மூலிகைகள் & இயற்கை பூச்சி விரட்டிகள் (3G கரைசல்)",
      subEn: "Low-water medicinal plants and powerful homemade organic pest sprays.",
      subTa: "குறைந்த நீரில் வளரும் மூலிகைகள் மற்றும் செலவில்லா இயற்கை பூச்சி விரட்டி தயாரிப்பு.",
      image: "hd/gallery-fields-hd.jpg",
      tag: base === "ta" ? "இயற்கை விவசாயம்" : "Organic Farming"
    },
    {
      titleEn: "Commercial Vegetable Cultivation & Mulching",
      titleTa: "காய்கறி சாகுபடி & சொட்டுநீர் மல்ச்சிங் தொழில்நுட்பம்",
      subEn: "Tomato, Chilli, Brinjal with silver-black mulch sheets for weed suppression.",
      subTa: "தக்காளி, மிளகாய், கத்தரி சாகுபடியில் களைகளைக் கட்டுப்படுத்தி இருமடங்கு விளைச்சல்.",
      image: "hd/farming-market-hd.jpg",
      tag: base === "ta" ? "காய்கறிகள்" : "Vegetables"
    },
    {
      titleEn: "High-Density Fruit Orchards (Mango & Guava)",
      titleTa: "அடர் நடவு பழத்தோட்டங்கள் (மா, வாழை, கொய்யா)",
      subEn: "Scientific spacing, micro-fertigation, and pruning for maximum fruit yield.",
      subTa: "குறைந்த நிலத்தில் அடர் நடவு மற்றும் சொட்டுநீர் பாசன முறை மூலம் அதிக வருமானம்.",
      image: "hd/gallery-terrace-hd.jpg",
      tag: base === "ta" ? "பழத்தோட்டங்கள்" : "Fruit Orchards"
    },
    {
      titleEn: "Smart Agricultural Machinery & Drone Spraying",
      titleTa: "வேளாண் இயந்திரங்கள் & ட்ரோன் தெளிப்பு சேவைகள்",
      subEn: "Rent tractors, harvesters, and book precision drone spraying on demand.",
      subTa: "டிராக்டர், அறுவடை இயந்திரங்கள் வாடகை மற்றும் துல்லிய ட்ரோன் தெளிப்பு முன்பதிவு.",
      image: "hd/farming-drone-hd.jpg",
      tag: base === "ta" ? "இயந்திர வாடகை" : "Machinery Hire"
    }
  ];

  // Always use the curated 8-slide HD carousel with crystal-clear 1200x675 images, or database slides if available
  const activeList = (slides && Array.isArray(slides) && slides.length > 0) ? slides : defaultSlides;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % activeList.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [activeList.length]);

  const prevSlide = (e) => {
    e.stopPropagation();
    setCurrent((prev) => (prev === 0 ? activeList.length - 1 : prev - 1));
  };

  const nextSlide = (e) => {
    e.stopPropagation();
    setCurrent((prev) => (prev + 1) % activeList.length);
  };

  return (
    <div className="farming-slideshow" aria-label="Farming Slideshow">
      {activeList.map((slide, idx) => {
        const isActive = idx === current;
        const title = (base === "ta" ? slide.titleTa : slide.titleEn) || slide[base]?.title || slide.en?.title || slide.title || slide.tag || "";
        const sub = (base === "ta" ? slide.subTa : slide.subEn) || slide[base]?.sub || slide.en?.sub || slide.sub || "";
        const imgUrl = resolveImg(slide.image);

        return (
          <div key={idx} className={`farming-slideshow__slide${isActive ? " is-active" : ""}`}>
            <img src={imgUrl} alt={title} className="farming-slideshow__img" loading={idx === 0 ? "eager" : "lazy"} />
            <div className="farming-slideshow__overlay">
              <span className="farming-slideshow__tag">
                {slide.tag || (base === "ta" ? "வேளாண் வழிகாட்டி" : "Farming Guide")}
              </span>
              <h3 className="farming-slideshow__title">{title}</h3>
              {sub && <p className="farming-slideshow__sub">{sub}</p>}
            </div>
          </div>
        );
      })}

      {/* Prev / Next controls */}
      <button type="button" className="farming-slideshow__arrow farming-slideshow__arrow--prev" onClick={prevSlide} aria-label="Previous Slide">
        ‹
      </button>
      <button type="button" className="farming-slideshow__arrow farming-slideshow__arrow--next" onClick={nextSlide} aria-label="Next Slide">
        ›
      </button>

      {/* Indicator dots */}
      <div className="farming-slideshow__dots">
        {activeList.map((_, idx) => (
          <button
            key={idx}
            type="button"
            className={`farming-slideshow__dot${idx === current ? " is-active" : ""}`}
            onClick={() => setCurrent(idx)}
            aria-label={`Slide ${idx + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

// Rich crop detail knowledge for each featured category
const CROP_DETAILS = {
  flowers: {
    titleEn: "Flowers & Floriculture (பூக்கள் சாகுபடி)",
    titleTa: "பூக்கள் சாகுபடி வழிகாட்டி (மல்லிகை, ரோஜா, செண்டுமல்லி)",
    overviewTa: "தமிழ்நாட்டில் மல்லிகை (மதுரை மல்லி), ரோஜா, செண்டுமல்லி (Marigold), கனகாம்பரம் ஆகியவை முக்கிய பணப்பயிர்களாக சாகுபடி செய்யப்படுகின்றன. தினசரி சந்தை தேவை மற்றும் ஏற்றுமதி வாய்ப்புகள் அதிகம்.",
    overviewEn: "Floriculture in Tamil Nadu is highly profitable with daily cash flow. Major flowers include Madurai Jasmine, Hybrid Roses, Marigold, and Crossandra with strong domestic and export demand.",
    soilTa: "செம்மண், மணல் கலந்த வண்டல் மண் சிறந்தது. pH அளவு 6.5 - 7.5. நல்ல வடிகால் வசதி அவசியம்.",
    seasonTa: "ஜூன் - நவம்பர் மாதங்கள் நடவுக்கு உகந்தது. மல்லிகைக்கு பங்குனி முதல் புரட்டாசி வரை அதிக பூக்கும் பருவம்.",
    pestTa: "மொட்டுப்புழு, அசுவினி, இலைப்பேன் தாக்குதலுக்கு வேப்பெண்ணெய் கரைசல் (3%) அல்லது 5-இலை கசாயம் தெளிக்கவும்.",
    yieldTa: "மல்லிகை: ஏக்கருக்கு ஆண்டுக்கு 3,000 - 4,000 கிலோ. செண்டுமல்லி: ஏக்கருக்கு 8 - 10 டன்."
  },
  homeplants: {
    titleEn: "Spinach, Greens & Terrace Gardens (கீரை வகைகள் & மாடித்தோட்டம்)",
    titleTa: "கீரை வகைகள் & மாடித்தோட்டம் சாகுபடி வழிகாட்டி",
    overviewTa: "அரைக்கீரை, சிறுகீரை, முளைக்கீரை, பாலக்கீரை, பொன்னாங்கண்ணி மற்றும் கொத்தமல்லி ஆகியவை 25 முதல் 40 நாட்களில் அறுவடைக்கு வரும் குறுகிய கால பணப்பயிர்கள் ஆகும். மாடித்தோட்டம் க்ரோ பேக்குகளிலும் எளிதாக வளர்க்கலாம்.",
    overviewEn: "Greens like Amaranthus (Arai Keerai, Siru Keerai), Palak, Ponnanganni, and Coriander are fast-growing 25-40 day harvest crops yielding daily fresh nutrition and quick returns in terrace grow bags and fields.",
    soilTa: "மணல் கலந்த செம்மண் அல்லது மண்புழு உரம் கலந்த தென்னை நார்க்கழிவு கலவை.",
    seasonTa: "ஆண்டு முழுவதும் பயிரிடலாம். மிதமான வெயில் மற்றும் தினசரி தெளிப்பு நீர் பாசனம் சிறந்தது.",
    pestTa: "இலைப்புள்ளி மற்றும் கம்பளிப்பூச்சிகளுக்கு பஞ்சகவ்யா (3%) அல்லது புளித்த மோர் கரைசல் தெளிக்கவும்.",
    yieldTa: "ஏக்கருக்கு 4,000 முதல் 6,000 கீரை கட்டுகள். 30 நாட்களில் முதலீடு கைக்கு வரும்."
  },
  seeds: {
    titleEn: "Certified Seeds & Nursery Care (தரமான விதைகள் & நாற்றங்கால்)",
    titleTa: "சான்று பெற்ற விதைகள் & நாற்று மேலாண்மை",
    overviewTa: "உயர் விளைச்சலுக்கு 100% தூய சான்று பெற்ற விதைகளைத் தேர்ந்தெடுப்பதும், விதை நேர்த்தி செய்வதும் முதல் படியாகும். பூஞ்சாண மற்றும் பாக்டீரியா நோய் தாக்குதலை இது 80% தடுக்கிறது.",
    overviewEn: "High yield starts with certified seed selection. Proper seed treatment with bio-inoculants (Azospirillum, Phosphobacteria, Trichoderma) shields germinating crops against 80% of soil-borne pathogens.",
    soilTa: "மேட்டுப்பாத்தி நாற்றங்கால் அல்லது குழித்தட்டு (Pro-tray) முறை சிறந்தது.",
    seasonTa: "பயிர் பருவத்திற்கு ஏற்ற சான்று விதைகளை TNAU விதை மையம் அல்லது உழவர் சேவை மையங்களில் பெறலாம்.",
    pestTa: "விதை நேர்த்தி: 1 கிலோ விதைக்கு 10 கிராம் டிரைக்கோடெர்மா விரிடி அல்லது அசோஸ்பைரில்லம் கொண்டு விதை நேர்த்தி செய்யவும்.",
    yieldTa: "முளைப்புத்திறன் 95% வரை உயரும். பயிர் வளர்ச்சி சீராக அமையும்."
  },
  herbal: {
    titleEn: "Herbs & Medicinal Crops (மூலிகைகள் & இயற்கை மருத்துவம்)",
    titleTa: "மூலிகைகள் & இயற்கை பயிர் பாதுகாப்பு வழிகாட்டி",
    overviewTa: "துளசி, சோற்றுக்கற்றாழை (Aloe Vera), அஸ்வகந்தா, சென்னா மற்றும் முருங்கை ஆகியவை குறைந்த நீரில் வளரக்கூடிய மருத்துவப் பயிர்கள். மேலும் 3G கரைசல் (இஞ்சி-பூண்டு-பச்சைமிளகாய்) பயிர்களுக்கு சிறந்த பூச்சி விரட்டியாகும்.",
    overviewEn: "Medicinal plants like Tulsi, Aloe Vera, Ashwagandha, and Senna thrive in arid conditions with low water. Natural extracts like 3G (Ginger-Garlic-Green chilli) act as powerful organic pest repellents.",
    soilTa: "வடிகால் வசதியுள்ள அனைத்து மண் வகைகளிலும் வளரும். உவர் நிலத்திலும் கற்றாழை சிறந்து விளங்கும்.",
    seasonTa: "பருவமழை தொடங்கும் போது (ஜூலை - ஆகஸ்ட்) நடவு செய்வது நல்லது.",
    pestTa: "இயற்கை எதிர்ப்புத் திறன் கொண்டவை. கூடுதல் பூச்சிக்கொல்லி தேவையில்லை.",
    yieldTa: "சோற்றுக்கற்றாழை: ஏக்கருக்கு ஆண்டுக்கு 15-20 டன் இலைகள். நிலையான வருவாய் தரும்."
  },
  farming: {
    titleEn: "Paddy & Traditional Heritage Rice (நெல் & பாரம்பரிய நெல்)",
    titleTa: "நெல் & பாரம்பரிய நெல் சாகுபடி (மாப்பிள்ளை சம்பா, சீரக சம்பா)",
    overviewTa: "தமிழ்நாட்டின் முதன்மை உணவுப் பயிர் நெல். பாரம்பரிய நெல் ரகங்களான மாப்பிள்ளை சம்பா, கருப்பு கவுனி, சீரக சம்பா ஆகியவை பூச்சி எதிர்ப்புத்திறனும், மருத்துவக் குணங்களும், அதிக சந்தை மதிப்பும் கொண்டவை.",
    overviewEn: "Rice is the lifeline of Tamil Nadu agriculture. Heritage varieties like Mappillai Samba, Karuppu Kavuni, and Seeraga Samba offer high resistance to pests, extraordinary glycemic index benefits, and premium prices.",
    soilTa: "களிமண் மற்றும் வண்டல் மண் மிகவும் உகந்தது. நீர் தேங்கி நிற்கும் தன்மை அவசியம்.",
    seasonTa: "குறுவை (ஜூன் - ஜூலை), சம்பா (ஆகஸ்ட் - செப்டம்பர்), நவரை (டிசம்பர் - ஜனவரி).",
    pestTa: "இலைசுருட்டு புழு, தண்டு துளைப்பான் தாக்குதலுக்கு விளக்கு பொறி மற்றும் வேப்பங்கொட்டை சாறு (5%) பயன்படுத்தவும்.",
    yieldTa: "பாரம்பரிய ரகங்கள்: ஏக்கருக்கு 22 - 28 மூட்டைகள் (75 கிலோ மூட்டை). நவீன ரகங்கள்: 35 - 40 மூட்டைகள்."
  },
  vegetables: {
    titleEn: "Vegetables Cultivation (காய்கறிகள் சாகுபடி)",
    titleTa: "காய்கறி சாகுபடி (தக்காளி, கத்தரி, வெண்டை, மிளகாய், வெங்காயம்)",
    overviewTa: "தக்காளி, கத்தரி, வெண்டை, மிளகாய் மற்றும் சின்ன வெங்காயம் ஆகியவை தினசரி வருமானம் தரும் காய்கறிப் பயிர்கள். சொட்டுநீர் பாசனம் மற்றும் மல்ச்சிங் தாள் மூலம் விளைச்சலை இரட்டிப்பாக்கலாம்.",
    overviewEn: "High-yield vegetable cultivation for Tomato, Brinjal, Bhendi, Chilli, and Small Onions. Adopting drip irrigation and silver-black plastic mulching doubles production while cutting weeding costs.",
    soilTa: "வளமான செம்மண் மற்றும் வடிகால் உள்ள இருமண்பாடு நிலம்.",
    seasonTa: "ஆண்டு முழுவதும் பயிரிடலாம். தை பட்டம், சித்திரை பட்டம் உகந்தது.",
    pestTa: "காய்ப்புழு மற்றும் சாறு உறிஞ்சும் பூச்சிகளுக்கு மஞ்சள் ஒட்டும் பொறி மற்றும் வேப்ப எண்ணெய் மருந்து தெளிக்கவும்.",
    yieldTa: "தக்காளி: ஏக்கருக்கு 15 - 20 டன். வெண்டை: 6 - 8 டன். சின்ன வெங்காயம்: 5 - 6 டன்."
  },
  fruits: {
    titleEn: "Fruit Orchards (பழத்தோட்டங்கள் - மா, வாழை, கொய்யா)",
    titleTa: "பழத்தோட்ட மேலாண்மை (மா, வாழை, கொய்யா, பப்பாளி)",
    overviewTa: "மாம்பழம், வாழை (நேந்திரன், செவ்வாழை, கதலி), தைவான் ரெட் லேடி பப்பாளி மற்றும் லக்னோ-49 கொய்யா சாகுபடி. அடர் நடவு முறை மூலம் குறைந்த இடத்தில் அதிக மகசூல் பெறலாம்.",
    overviewEn: "Commercial fruit orchards: Mango (Alphonso, Banganapalli), Banana (Grand Naine, Red Banana), and High-density Guava (L-49) with micro-fertigation schedules.",
    soilTa: "ஆழமான செம்மண் மற்றும் மணல் கலந்த வண்டல் மண்.",
    seasonTa: "ஜூன் - டிசம்பர் வரை பழக்கன்றுகள் நடவு செய்ய ஏற்ற காலம்.",
    pestTa: "மாமர தத்துப்பூச்சி மற்றும் பழ ஈ தாக்குதலுக்கு இனக்கவர்ச்சி பொறிகள் வைக்கவும்.",
    yieldTa: "வாழை: ஏக்கருக்கு 35 - 40 டன். கொய்யா: 2-ம் ஆண்டிலிருந்து ஏக்கருக்கு 10 டன்."
  },
  plantdiseases: {
    titleEn: "Plant Diseases & Organic Remedies (பயிர் நோய்கள் & தீர்வுகள்)",
    titleTa: "பயிர் நோய்கள் & நேரடி தீர்வுகள் (இலைக்கருகல், சாம்பல் நோய்)",
    overviewTa: "இலைக்கருகல், சாம்பல் நோய், இலைசுருட்டு வைரஸ், மற்றும் வேரழுகல் நோய்களுக்கான துல்லியமான அறிகுறிகள் மற்றும் இயற்கை தீர்வுகள்.",
    overviewEn: "Accurate diagnosis and treatment for Blight, Powdery Mildew, Leaf Curl, and Wilt using biopesticides like Pseudomonas, Trichoderma, and Panchagavya.",
    soilTa: "மண்ணில் உள்ள பூஞ்சாணங்களை அழிக்க சூடோமோனாஸ் புளோரசன்ஸ் இடவும்.",
    seasonTa: "மழைக்காலத்தில் நோய் தாக்கம் அதிகரிக்கும் என்பதால் முன்கூட்டியே தற்காப்பு தெளிப்பு அவசியம்.",
    pestTa: "சாம்பல் நோய்க்கு நனைக்கும் கந்தகம் அல்லது புளித்த மோர் கரைசல் தெளிக்கவும்.",
    yieldTa: "நோய் தாக்குதலை ஆரம்பத்திலேயே கட்டுப்படுத்தினால் 100% மகசூல் பாதுகாக்கப்படும்."
  }
};

export default function FarmingScreen() {
  const { t, base } = useI18n();
  const navigate = useNavigate();
  const viv = useVivasayam();
  const slides = viv?.gallerySlides || [];
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [activeCrop, setActiveCrop] = useState(null);
  const [useClassic, setUseClassic] = useState(false);

  // Built-in fallback categories if viv is loading or offline
  const defaultCategories = [
    { id: "farming", image: "images/farming.webp", en: { title: "Paddy & Field Crops", description: "Comprehensive guide on paddy, traditional heritage rice, millets, sugarcane, cotton, and groundnut cultivation." }, ta: { title: "வேளாண்மை & நெல் சாகுபடி", description: "நெல், பாரம்பரிய நெல் ரகங்கள், சிறுதானியங்கள், கரும்பு, நிலக்கடலை, பருத்தி சாகுபடி நுணுக்கங்கள்." } },
    { id: "flowers", image: "images/flowers.jpg", en: { title: "Flowers & Floriculture", description: "Madurai Jasmine, Hybrid Roses, Marigold, and Crossandra cultivation with daily returns." }, ta: { title: "பூக்கள் சாகுபடி", description: "மதுரை மல்லி, கலப்பின ரோஜா, செண்டுமல்லி, கனகாம்பரம் சாகுபடி வழிகாட்டி." } },
    { id: "homeplants", image: "images/homeplants.jpg", en: { title: "Greens & Terrace Garden", description: "Fast-harvesting greens in 25-40 days for home nutrition, grow bags and balcony garden." }, ta: { title: "கீரை & மாடித்தோட்டம்", description: "25 முதல் 40 நாட்களில் அறுவடைக்கு வரும் இயற்கை கீரை சாகுபடி & வீட்டுத் தோட்டம்." } },
    { id: "seeds", image: "images/seeds.jpg", en: { title: "Certified Seeds & Care", description: "Shield germinating crops against 80% soil-borne diseases with certified seed treatment." }, ta: { title: "சான்று பெற்ற விதைகள்", description: "விதை நேர்த்தி செய்வதன் மூலம் 80% பூஞ்சாண மற்றும் வேர் அழுகல் நோய்களைத் தடுக்கலாம்." } },
    { id: "herbal", image: "images/herbal.jpg", en: { title: "Herbs & Bio-repellents", description: "Low-water medicinal plants and powerful homemade organic 3G pest repellents." }, ta: { title: "மூலிகைகள் & இயற்கை பூச்சி விரட்டி", description: "குறைந்த நீரில் வளரும் மூலிகைகள் மற்றும் செலவில்லா 3G இயற்கை பூச்சி விரட்டி தயாரிப்பு." } },
    { id: "vegetables", image: "images/vegetables.jpg", en: { title: "Vegetables Cultivation", description: "Tomato, Chilli, Brinjal with silver-black mulch sheets for weed suppression." }, ta: { title: "காய்கறி சாகுபடி", description: "தக்காளி, மிளகாய், கத்தரி சாகுபடியில் களைகளைக் கட்டுப்படுத்தி இருமடங்கு விளைச்சல்." } },
    { id: "fruits", image: "images/fruits.jpg", en: { title: "Fruit Orchards", description: "Scientific spacing, micro-fertigation, and pruning for maximum fruit yield." }, ta: { title: "பழத்தோட்டங்கள்", description: "குறைந்த நிலத்தில் அடர் நடவு மற்றும் சொட்டுநீர் பாசன முறை மூலம் அதிக வருமானம்." } },
    { id: "plantdiseases", image: "images/plantdiseases.jpg", en: { title: "Plant Protection & Remedies", description: "Accurate diagnosis and treatment for Blight, Powdery Mildew, Leaf Curl, and Wilt." }, ta: { title: "பயிர் பாதுகாப்பு & தீர்வுகள்", description: "இலைக்கருகல், சாம்பல் நோய், இலைசுருட்டு வைரஸ் மற்றும் வேரழுகல் நோய் தீர்வுகள்." } }
  ];

  // Categories from database or instant fallback
  const categories = (viv?.categories && viv.categories.length > 0) ? viv.categories : defaultCategories;

  // Filter categories based on search and selected filter chip
  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      const title = (pick(c, base)?.title || c[base]?.title || c.en?.title || c.title || "").toLowerCase();
      const desc = (pick(c, base)?.description || c[base]?.description || c.en?.description || c.description || "").toLowerCase();
      const q = search.trim().toLowerCase();
      const matchesSearch = !q || title.includes(q) || desc.includes(q);

      if (!matchesSearch) return false;

      if (selectedFilter === "all") return true;
      if (selectedFilter === "flowers") return c.id === "flowers";
      if (selectedFilter === "homeplants") return c.id === "homeplants";
      if (selectedFilter === "seeds") return c.id === "seeds" || c.id === "eatingseeds";
      if (selectedFilter === "herbal") return c.id === "herbal" || c.id === "biopesticide";
      if (selectedFilter === "crops") return c.id === "farming";
      if (selectedFilter === "fruits") return c.id === "fruits";
      if (selectedFilter === "vegetables") return c.id === "vegetables";
      if (selectedFilter === "protection") return c.id === "plantdiseases" || c.id === "soildisease";
      return true;
    });
  }, [categories, search, selectedFilter, base]);

  // If user chooses classic view, render the original VivasayamHost
  if (useClassic) {
    return (
      <div style={{ position: "relative" }}>
        <div style={{ padding: "8px 16px", background: "var(--app-green)", display: "flex", justifyContent: "space-between", alignItems: "center", color: "#fff" }}>
          <button type="button" className="btn btn-sm classic-back-btn" onClick={() => setUseClassic(false)}>
            ← {base === "ta" ? "நவீன மொபைல் பார்வைக்குத் திரும்பு" : "Back to Modern Mobile View"}
          </button>
        </div>
        <VivasayamHost />
      </div>
    );
  }

  const getCatImage = (cat) => {
    if (!cat) return media("hd/farming-sowing-hd.jpg");
    const id = (cat.id || "").toLowerCase();
    if (id === "flowers") return media("hd/farming-flowers-hd.jpg");
    if (id === "homeplants" || id.includes("garden")) return media("hd/farming-greens-hd.jpg");
    if (id === "seeds" || id === "eatingseeds") return media("hd/farming-seeds-hd.jpg");
    if (id === "herbal" || id === "biopesticide") return media("hd/gallery-fields-hd.jpg");
    if (id === "vegetables") return media("hd/farming-market-hd.jpg");
    if (id === "fruits") return media("hd/gallery-terrace-hd.jpg");
    if (id === "animalfeed" || id.includes("feed") || id.includes("livestock")) return media("hd/gallery-dairy-hd.jpg");
    if (id === "plantdiseases" || id === "soildisease") return media("hd/farming-drone-hd.jpg");
    if (id === "farming" || id.includes("crop")) return media("hd/farming-sowing-hd.jpg");
    if (cat.image) return vivImg(cat.image);
    return media("hd/farming-sowing-hd.jpg");
  };

  const openCropModal = (cat) => {
    const details = CROP_DETAILS[cat.id] || {
      titleEn: cat.en?.title,
      titleTa: cat.ta?.title || cat.en?.title,
      overviewTa: cat.ta?.description || cat.en?.description,
      overviewEn: cat.en?.description,
      soilTa: "நல்ல வடிகால் வசதியுள்ள வளமான நிலம் மற்றும் இயற்கை உரம் சிறந்தது.",
      seasonTa: "பருவமழை காலங்கள் மற்றும் மிதமான தட்பவெப்ப நிலை உகந்தது.",
      pestTa: "இயற்கை வேப்ப எண்ணெய் கரைசல் மற்றும் பஞ்சகவ்யா தெளிப்பு பரிந்துரைக்கப்படுகிறது.",
      yieldTa: "சரியான பராமரிப்பில் நல்ல லாபகரமான மகசூல் கிடைக்கும்."
    };
    setActiveCrop({ ...cat, ...details });
  };

  return (
    <div className="nv-mobile-shell farming-screen">
      {/* Subheader with section title and view switcher */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "4px 0 12px" }}>
        <h2 style={{ fontSize: "1.15rem", fontWeight: 700, margin: 0, color: "var(--app-green)" }}>
          {base === "ta" ? "விவசாய வழிகாட்டி" : "Farming Guides"}
        </h2>
        <button
          type="button"
          className="btn btn-sm btn-outline"
          style={{ fontSize: "11.5px", padding: "4px 10px" }}
          onClick={() => setUseClassic(true)}
          title="Switch to original interactive table view"
        >
          {base === "ta" ? "கிளாசிக் பார்வை" : "Classic View"}
        </button>
      </div>

      {/* Farming Slideshow at the top (As requested: mela farming related slide show varanu) */}
      <section aria-label="Farming Slideshow">
        <FarmingSlideshow slides={slides} base={base} />
      </section>

      {/* Search Input */}
      <div style={{ position: "relative", margin: "4px 0" }}>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={base === "ta" ? "பூக்கள், கீரை, விதைகள், மூலிகைகள் தேடுக..." : "Search Flowers, Spinach, Seeds, Herbs..."}
          style={{
            width: "100%",
            height: "44px",
            borderRadius: "14px",
            border: "1px solid var(--app-border-subtle)",
            background: "#fff",
            padding: "0 14px 0 40px",
            fontSize: "14.5px",
            outline: "none",
            boxShadow: "var(--app-shadow-sm)"
          }}
        />
        <span style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--app-text-muted)", pointerEvents: "none" }}>
          <ISearch size={18} />
        </span>
      </div>

      {/* Category Filter Chips (Flowers, Spinach, Seeds, Herbs prominent as sketched) */}
      <div className="farming-chips-row" role="tablist">
        {[
          { id: "all", label: base === "ta" ? "அனைத்தும்" : "All Crops" },
          { id: "flowers", label: base === "ta" ? "🌸 பூக்கள்" : "🌸 Flowers" },
          { id: "homeplants", label: base === "ta" ? "🥬 கீரை & தோட்டம்" : "🥬 Spinach & Greens" },
          { id: "seeds", label: base === "ta" ? "🌱 விதைகள்" : "🌱 Seeds" },
          { id: "herbal", label: base === "ta" ? "🌿 மூலிகைகள்" : "🌿 Herbs" },
          { id: "vegetables", label: base === "ta" ? "🍅 காய்கறிகள்" : "🍅 Vegetables" },
          { id: "fruits", label: base === "ta" ? "🥭 பழங்கள்" : "🥭 Fruits" },
          { id: "crops", label: base === "ta" ? "🌾 நெல் & தானியம்" : "🌾 Paddy & Grains" },
          { id: "protection", label: base === "ta" ? "🛡️ பயிர் பாதுகாப்பு" : "🛡️ Pest & Disease" }
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            className={`farming-chip${selectedFilter === f.id ? " is-active" : ""}`}
            onClick={() => setSelectedFilter(f.id)}
            role="tab"
            aria-selected={selectedFilter === f.id}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* 2-Column Responsive Card Grid (As sketched) */}
      <section>
        <div className="nv-sec-header">
          <h2>
            <ISprout size={20} color="var(--app-green)" />
            {base === "ta" ? "பயிர் சாகுபடி வழிகாட்டிகள்" : "Cultivation Categories"} ({filteredCategories.length})
          </h2>
        </div>

        <div className="farming-cats-grid">
          {filteredCategories.map((cat) => {
            const title = pick(cat, base)?.title || cat[base]?.title || cat.en?.title || cat.title || "";
            const desc = pick(cat, base)?.description || cat[base]?.description || cat.en?.description || cat.description || "";
            const imgUrl = getCatImage(cat);

            return (
              <div
                key={cat.id}
                className="farming-cat-card"
                onClick={() => openCropModal(cat)}
                role="button"
                tabIndex={0}
                aria-label={`Open ${title} guide`}
              >
                <div className="farming-cat-card__media">
                  <img src={imgUrl} alt={title} loading="lazy" />
                  <span className="farming-cat-card__badge">
                    {cat.id === "flowers" ? "🌸 Floriculture" :
                     cat.id === "homeplants" ? "🥬 Greens & Garden" :
                     cat.id === "seeds" ? "🌱 Certified Seeds" :
                     cat.id === "herbal" ? "🌿 Herbs & Extract" : "🌾 Agriculture"}
                  </span>
                </div>
                <div className="farming-cat-card__body">
                  <h3 className="farming-cat-card__title">{title}</h3>
                  <p className="farming-cat-card__desc">{desc}</p>
                  <span className="farming-cat-card__action">
                    {base === "ta" ? "வழிகாட்டி வாசிக்க" : "Read Guide"} <IArrow size={13} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Crop Detail Modal */}
      {activeCrop && (
        <div className="crop-modal-backdrop" onClick={() => setActiveCrop(null)}>
          <div className="crop-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="crop-modal-hero">
              <img src={getCatImage(activeCrop)} alt="" />
              <button type="button" className="crop-modal-close" onClick={() => setActiveCrop(null)} aria-label="Close">
                <IClose size={20} />
              </button>
            </div>

            <div className="crop-modal-content">
              <span className="crop-modal-pill">
                🌿 {base === "ta" ? "முழுமையான சாகுபடி வழிகாட்டி" : "Complete Cultivation Guide"}
              </span>

              <h3 className="crop-modal-title">
                {base === "ta" ? activeCrop.titleTa : activeCrop.titleEn}
              </h3>

              <div className="crop-modal-section">
                <h4>📖 {base === "ta" ? "அறிமுகம் & முக்கியத்துவம்" : "Overview & Importance"}</h4>
                <p>{base === "ta" ? activeCrop.overviewTa : activeCrop.overviewEn}</p>
              </div>

              <div className="crop-modal-section">
                <h4>🌱 {base === "ta" ? "மண் & தட்பவெப்ப நிலை" : "Soil & Climate"}</h4>
                <p>{activeCrop.soilTa}</p>
              </div>

              <div className="crop-modal-section">
                <h4>📅 {base === "ta" ? "பருவம் & நடவு காலம்" : "Season & Planting"}</h4>
                <p>{activeCrop.seasonTa}</p>
              </div>

              <div className="crop-modal-section">
                <h4>🛡️ {base === "ta" ? "இயற்கை பூச்சி & நோய் மேலாண்மை" : "Pest & Disease Management"}</h4>
                <p>{activeCrop.pestTa}</p>
              </div>

              <div className="crop-modal-section">
                <h4>💰 {base === "ta" ? "மகசூல் & வருவாய் எதிர்பார்ப்பு" : "Yield & Revenue"}</h4>
                <p>{activeCrop.yieldTa}</p>
              </div>

              <div className="crop-modal-actions">
                <Link to="/book-slot" className="crop-modal-btn crop-modal-btn--primary" onClick={() => setActiveCrop(null)}>
                  <ICalendar size={16} /> {base === "ta" ? "இயந்திர முன்பதிவு" : "Book Machinery"}
                </Link>
                <Link to="/sevai/ask" className="crop-modal-btn crop-modal-btn--secondary" onClick={() => setActiveCrop(null)}>
                  <IPhone size={16} /> {base === "ta" ? "நிபுணர் ஆலோசனை" : "Ask Expert"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
