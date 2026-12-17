import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Calendar, ChevronLeft, ChevronRight, Phone, Search, Sprout, X } from "lucide-react";
import { useVivasayam } from "../hooks/useVivasayam";
import { useLang } from "../context/LangContext";
import { resolveAssetUrl } from "../utils/assets";

const DEFAULT_SLIDES = [
  {
    image: "hd/farming-sowing-hd.jpg",
    tagEn: "Paddy Guide",
    tagTa: "நெல் சாகுபடி",
    en: { title: "Modern Paddy Cultivation & SRI Technique", sub: "Less water, lower seed rate, higher yield per acre with single sapling planting." },
    ta: { title: "திருந்திய நெல் சாகுபடி (SRI) தொழில் நுட்பம்", sub: "குறைந்த நீர், குறைந்த விதை அளவு, ஏக்கருக்கு அதிக மகசூல் தரும் ஒற்றை நாற்று முறை." },
  },
  {
    image: "hd/farming-flowers-hd.jpg",
    tagEn: "Floriculture",
    tagTa: "மலர் சாகுபடி",
    en: { title: "Floriculture: Madurai Jasmine & Hybrid Roses", sub: "High-value commercial floriculture with daily cash returns and export potential." },
    ta: { title: "பூக்கள் சாகுபடி: மதுரை மல்லி & கலப்பின ரோஜா", sub: "தினசரி தொடர் வருமானம் மற்றும் ஏற்றுமதி வாய்ப்பு தரும் பணப்பயிர் மலர் சாகுபடி." },
  },
  {
    image: "hd/farming-greens-hd.jpg",
    tagEn: "Fresh Greens",
    tagTa: "கீரை வகைகள்",
    en: { title: "Terrace Gardening & Fresh Greens Cultivation", sub: "Fast-harvesting greens in 25-40 days for home nutrition and local markets." },
    ta: { title: "மாடித்தோட்டம் & இயற்கை கீரை வகைகள்", sub: "25 முதல் 40 நாட்களில் அறுவடைக்கு வரும் சத்துமிக்க இயற்கை கீரை சாகுபடி." },
  },
  {
    image: "hd/farming-seeds-hd.jpg",
    tagEn: "Seed Care",
    tagTa: "விதை மேலாண்மை",
    en: { title: "Certified Seeds & Seed Treatment Protocols", sub: "Shield germinating crops against 80% soil-borne diseases with bio-inoculants." },
    ta: { title: "சான்று பெற்ற விதைகள் & விதை நேர்த்தி முறைகள்", sub: "விதை நேர்த்தி செய்வதன் மூலம் 80% பூஞ்சாண மற்றும் வேர் அழுகல் நோய்களைத் தடுக்கலாம்." },
  },
  {
    image: "hd/gallery-fields-hd.jpg",
    tagEn: "Organic Farming",
    tagTa: "இயற்கை விவசாயம்",
    en: { title: "Natural Herbs & Organic Pest Repellents", sub: "Low-water medicinal plants and powerful homemade organic pest sprays." },
    ta: { title: "மூலிகைகள் & இயற்கை பூச்சி விரட்டிகள் (3G கரைசல்)", sub: "குறைந்த நீரில் வளரும் மூலிகைகள் மற்றும் செலவில்லா இயற்கை பூச்சி விரட்டி தயாரிப்பு." },
  },
  {
    image: "hd/farming-market-hd.jpg",
    tagEn: "Vegetables",
    tagTa: "காய்கறிகள்",
    en: { title: "Commercial Vegetable Cultivation & Mulching", sub: "Tomato, Chilli, Brinjal with silver-black mulch sheets for weed suppression." },
    ta: { title: "காய்கறி சாகுபடி & சொட்டுநீர் மல்ச்சிங் தொழில்நுட்பம்", sub: "தக்காளி, மிளகாய், கத்தரி சாகுபடியில் களைகளைக் கட்டுப்படுத்தி இருமடங்கு விளைச்சல்." },
  },
  {
    image: "hd/gallery-terrace-hd.jpg",
    tagEn: "Fruit Orchards",
    tagTa: "பழத்தோட்டங்கள்",
    en: { title: "High-Density Fruit Orchards (Mango & Guava)", sub: "Scientific spacing, micro-fertigation, and pruning for maximum fruit yield." },
    ta: { title: "அடர் நடவு பழத்தோட்டங்கள் (மா, வாழை, கொய்யா)", sub: "குறைந்த நிலத்தில் அடர் நடவு மற்றும் சொட்டுநீர் பாசன முறை மூலம் அதிக வருமானம்." },
  },
  {
    image: "hd/farming-drone-hd.jpg",
    tagEn: "Machinery Hire",
    tagTa: "இயந்திர வாடகை",
    en: { title: "Smart Agricultural Machinery & Drone Spraying", sub: "Rent tractors, harvesters, and book precision drone spraying on demand." },
    ta: { title: "வேளாண் இயந்திரங்கள் & ட்ரோன் தெளிப்பு சேவைகள்", sub: "டிராக்டர், அறுவடை இயந்திரங்கள் வாடகை மற்றும் துல்லிய ட்ரோன் தெளிப்பு முன்பதிவு." },
  },
];

const CROP_DETAILS = {
  flowers: {
    titleEn: "Flowers & Floriculture (பூக்கள் சாகுபடி)",
    titleTa: "பூக்கள் சாகுபடி வழிகாட்டி (மல்லிகை, ரோஜா, செண்டுமல்லி)",
    overviewTa: "தமிழ்நாட்டில் மல்லிகை (மதுரை மல்லி), ரோஜா, செண்டுமல்லி (Marigold), கனகாம்பரம் ஆகியவை முக்கிய பணப்பயிர்களாக சாகுபடி செய்யப்படுகின்றன. தினசரி சந்தை தேவை மற்றும் ஏற்றுமதி வாய்ப்புகள் அதிகம்.",
    overviewEn: "Floriculture in Tamil Nadu is highly profitable with daily cash flow. Major flowers include Madurai Jasmine, Hybrid Roses, Marigold, and Crossandra with strong domestic and export demand.",
    soilTa: "செம்மண், மணல் கலந்த வண்டல் மண் சிறந்தது. pH அளவு 6.5 - 7.5. நல்ல வடிகால் வசதி அவசியம்.",
    seasonTa: "ஜூன் - நவம்பர் மாதங்கள் நடவுக்கு உகந்தது. மல்லிகைக்கு பங்குனி முதல் புரட்டாசி வரை அதிக பூக்கும் பருவம்.",
    pestTa: "மொட்டுப்புழு, அசுவினி, இலைப்பேன் தாக்குதலுக்கு வேப்பெண்ணெய் கரைசல் (3%) அல்லது 5-இலை கசாயம் தெளிக்கவும்.",
    yieldTa: "மல்லிகை: ஏக்கருக்கு ஆண்டுக்கு 3,000 - 4,000 கிலோ. செண்டுமல்லி: ஏக்கருக்கு 8 - 10 டன்.",
  },
  homeplants: {
    titleEn: "Spinach, Greens & Terrace Gardens (கீரை வகைகள் & மாடித்தோட்டம்)",
    titleTa: "கீரை வகைகள் & மாடித்தோட்டம் சாகுபடி வழிகாட்டி",
    overviewTa: "அரைக்கீரை, சிறுகீரை, முளைக்கீரை, பாலக்கீரை, பொன்னாங்கண்ணி மற்றும் கொத்தமல்லி ஆகியவை 25 முதல் 40 நாட்களில் அறுவடைக்கு வரும் குறுகிய கால பணப்பயிர்கள் ஆகும்.",
    overviewEn: "Greens like Amaranthus, Palak, Ponnanganni, and Coriander are fast-growing 25-40 day harvest crops yielding daily fresh nutrition and quick returns in terrace grow bags and fields.",
    soilTa: "மணல் கலந்த செம்மண் அல்லது மண்புழு உரம் கலந்த தென்னை நார்க்கழிவு கலவை.",
    seasonTa: "ஆண்டு முழுவதும் பயிரிடலாம். மிதமான வெயில் மற்றும் தினசரி தெளிப்பு நீர் பாசனம் சிறந்தது.",
    pestTa: "இலைப்புள்ளி மற்றும் கம்பளிப்பூச்சிகளுக்கு பஞ்சகவ்யா (3%) அல்லது புளித்த மோர் கரைசல் தெளிக்கவும்.",
    yieldTa: "ஏக்கருக்கு 4,000 முதல் 6,000 கீரை கட்டுகள். 30 நாட்களில் முதலீடு கைக்கு வரும்.",
  },
  seeds: {
    titleEn: "Certified Seeds & Nursery Care (தரமான விதைகள் & நாற்றங்கால்)",
    titleTa: "சான்று பெற்ற விதைகள் & நாற்று மேலாண்மை",
    overviewTa: "உயர் விளைச்சலுக்கு 100% தூய சான்று பெற்ற விதைகளைத் தேர்ந்தெடுப்பதும், விதை நேர்த்தி செய்வதும் முதல் படியாகும்.",
    overviewEn: "High yield starts with certified seed selection. Proper seed treatment with bio-inoculants (Azospirillum, Phosphobacteria, Trichoderma) shields germinating crops against 80% of soil-borne pathogens.",
    soilTa: "மேட்டுப்பாத்தி நாற்றங்கால் அல்லது குழித்தட்டு (Pro-tray) முறை சிறந்தது.",
    seasonTa: "பயிர் பருவத்திற்கு ஏற்ற சான்று விதைகளை TNAU விதை மையம் அல்லது உழவர் சேவை மையங்களில் பெறலாம்.",
    pestTa: "விதை நேர்த்தி: 1 கிலோ விதைக்கு 10 கிராம் டிரைக்கோடெர்மா விரிடி அல்லது அசோஸ்பைரில்லம் கொண்டு விதை நேர்த்தி செய்யவும்.",
    yieldTa: "முளைப்புத்திறன் 95% வரை உயரும். பயிர் வளர்ச்சி சீராக அமையும்.",
  },
  herbal: {
    titleEn: "Herbs & Medicinal Crops (மூலிகைகள் & இயற்கை மருத்துவம்)",
    titleTa: "மூலிகைகள் & இயற்கை பயிர் பாதுகாப்பு வழிகாட்டி",
    overviewTa: "துளசி, சோற்றுக்கற்றாழை, அஸ்வகந்தா, சென்னா மற்றும் முருங்கை ஆகியவை குறைந்த நீரில் வளரக்கூடிய மருத்துவப் பயிர்கள்.",
    overviewEn: "Medicinal plants like Tulsi, Aloe Vera, Ashwagandha, and Senna thrive in arid conditions with low water. Natural extracts like 3G (Ginger-Garlic-Green chilli) act as powerful organic pest repellents.",
    soilTa: "வடிகால் வசதியுள்ள அனைத்து மண் வகைகளிலும் வளரும். உவர் நிலத்திலும் கற்றாழை சிறந்து விளங்கும்.",
    seasonTa: "பருவமழை தொடங்கும் போது (ஜூலை - ஆகஸ்ட்) நடவு செய்வது நல்லது.",
    pestTa: "இயற்கை எதிர்ப்புத் திறன் கொண்டவை. கூடுதல் பூச்சிக்கொல்லி தேவையில்லை.",
    yieldTa: "சோற்றுக்கற்றாழை: ஏக்கருக்கு ஆண்டுக்கு 15-20 டன் இலைகள். நிலையான வருவாய் தரும்.",
  },
  farming: {
    titleEn: "Paddy & Traditional Heritage Rice (நெல் & பாரம்பரிய நெல்)",
    titleTa: "நெல் & பாரம்பரிய நெல் சாகுபடி (மாப்பிள்ளை சம்பா, சீரக சம்பா)",
    overviewTa: "தமிழ்நாட்டின் முதன்மை உணவுப் பயிர் நெல். பாரம்பரிய நெல் ரகங்களான மாப்பிள்ளை சம்பா, கருப்பு கவுனி, சீரக சம்பா ஆகியவை அதிக சந்தை மதிப்பும் கொண்டவை.",
    overviewEn: "Rice is the lifeline of Tamil Nadu agriculture. Heritage varieties like Mappillai Samba, Karuppu Kavuni, and Seeraga Samba offer high resistance to pests and premium market prices.",
    soilTa: "களிமண் மற்றும் வண்டல் மண் மிகவும் உகந்தது. நீர் தேங்கி நிற்கும் தன்மை அவசியம்.",
    seasonTa: "குறுவை (ஜூன் - ஜூலை), சம்பா (ஆகஸ்ட் - செப்டம்பர்), நவரை (டிசம்பர் - ஜனவரி).",
    pestTa: "இலைசுருட்டு புழு, தண்டு துளைப்பான் தாக்குதலுக்கு விளக்கு பொறி மற்றும் வேப்பங்கொட்டை சாறு (5%) பயன்படுத்தவும்.",
    yieldTa: "பாரம்பரிய ரகங்கள்: ஏக்கருக்கு 22 - 28 மூட்டைகள். நவீன ரகங்கள்: 35 - 40 மூட்டைகள்.",
  },
  vegetables: {
    titleEn: "Vegetables Cultivation (காய்கறிகள் சாகுபடி)",
    titleTa: "காய்கறி சாகுபடி (தக்காளி, கத்தரி, வெண்டை, மிளகாய், வெங்காயம்)",
    overviewTa: "தக்காளி, கத்தரி, வெண்டை, மிளகாய் மற்றும் சின்ன வெங்காயம் ஆகியவை தினசரி வருமானம் தரும் காய்கறிப் பயிர்கள்.",
    overviewEn: "High-yield vegetable cultivation for Tomato, Brinjal, Bhendi, Chilli, and Small Onions. Adopting drip irrigation and silver-black plastic mulching doubles production while cutting weeding costs.",
    soilTa: "வளமான செம்மண் மற்றும் வடிகால் உள்ள இருமண்பாடு நிலம்.",
    seasonTa: "ஆண்டு முழுவதும் பயிரிடலாம். தை பட்டம், சித்திரை பட்டம் உகந்தது.",
    pestTa: "காய்ப்புழு மற்றும் சாறு உறிஞ்சும் பூச்சிகளுக்கு மஞ்சள் ஒட்டும் பொறி மற்றும் வேப்ப எண்ணெய் மருந்து தெளிக்கவும்.",
    yieldTa: "தக்காளி: ஏக்கருக்கு 15 - 20 டன். வெண்டை: 6 - 8 டன். சின்ன வெங்காயம்: 5 - 6 டன்.",
  },
  fruits: {
    titleEn: "Fruit Orchards (பழத்தோட்டங்கள் - மா, வாழை, கொய்யா)",
    titleTa: "பழத்தோட்ட மேலாண்மை (மா, வாழை, கொய்யா, பப்பாளி)",
    overviewTa: "மாம்பழம், வாழை, தைவான் ரெட் லேடி பப்பாளி மற்றும் லக்னோ-49 கொய்யா சாகுபடி. அடர் நடவு முறை மூலம் அதிக மகசூல் பெறலாம்.",
    overviewEn: "Commercial fruit orchards: Mango (Alphonso, Banganapalli), Banana (Grand Naine, Red Banana), and High-density Guava (L-49) with micro-fertigation schedules.",
    soilTa: "ஆழமான செம்மண் மற்றும் மணல் கலந்த வண்டல் மண்.",
    seasonTa: "ஜூன் - டிசம்பர் வரை பழக்கன்றுகள் நடவு செய்ய ஏற்ற காலம்.",
    pestTa: "மாமர தத்துப்பூச்சி மற்றும் பழ ஈ தாக்குதலுக்கு இனக்கவர்ச்சி பொறிகள் வைக்கவும்.",
    yieldTa: "வாழை: ஏக்கருக்கு 35 - 40 டன். கொய்யா: 2-ம் ஆண்டிலிருந்து ஏக்கருக்கு 10 டன்.",
  },
  plantdiseases: {
    titleEn: "Plant Diseases & Organic Remedies (பயிர் நோய்கள் & தீர்வுகள்)",
    titleTa: "பயிர் நோய்கள் & நேரடி தீர்வுகள் (இலைக்கருகல், சாம்பல் நோய்)",
    overviewTa: "இலைக்கருகல், சாம்பல் நோய், இலைசுருட்டு வைரஸ், மற்றும் வேரழுகல் நோய்களுக்கான துல்லியமான அறிகுறிகள் மற்றும் இயற்கை தீர்வுகள்.",
    overviewEn: "Accurate diagnosis and treatment for Blight, Powdery Mildew, Leaf Curl, and Wilt using biopesticides like Pseudomonas, Trichoderma, and Panchagavya.",
    soilTa: "மண்ணில் உள்ள பூஞ்சாணங்களை அழிக்க சூடோமோனாஸ் புளோரசன்ஸ் இடவும்.",
    seasonTa: "மழைக்காலத்தில் நோய் தாக்கம் அதிகரிக்கும் என்பதால் முன்கூட்டியே தற்காப்பு தெளிப்பு அவசியம்.",
    pestTa: "சாம்பல் நோய்க்கு நனைக்கும் கந்தகம் அல்லது புளித்த மோர் கரைசல் தெளிக்கவும்.",
    yieldTa: "நோய் தாக்குதலை ஆரம்பத்திலேயே கட்டுப்படுத்தினால் 100% மகசூல் பாதுகாக்கப்படும்.",
  },
};

const DEFAULT_CATEGORIES = [
  { id: "farming", image: "hd/farming-sowing-hd.jpg", en: { title: "Paddy & Field Crops", description: "Comprehensive guide on paddy, traditional heritage rice, millets, sugarcane, cotton, and groundnut cultivation." }, ta: { title: "வேளாண்மை & நெல் சாகுபடி", description: "நெல், பாரம்பரிய நெல் ரகங்கள், சிறுதானியங்கள், கரும்பு, நிலக்கடலை, பருத்தி சாகுபடி நுணுக்கங்கள்." } },
  { id: "flowers", image: "hd/farming-flowers-hd.jpg", en: { title: "Flowers & Floriculture", description: "Madurai Jasmine, Hybrid Roses, Marigold, and Crossandra cultivation with daily returns." }, ta: { title: "பூக்கள் சாகுபடி", description: "மதுரை மல்லி, கலப்பின ரோஜா, செண்டுமல்லி, கனகாம்பரம் சாகுபடி வழிகாட்டி." } },
  { id: "homeplants", image: "hd/farming-greens-hd.jpg", en: { title: "Greens & Terrace Garden", description: "Fast-harvesting greens in 25-40 days for home nutrition, grow bags and balcony garden." }, ta: { title: "கீரை & மாடித்தோட்டம்", description: "25 முதல் 40 நாட்களில் அறுவடைக்கு வரும் இயற்கை கீரை சாகுபடி & வீட்டுத் தோட்டம்." } },
  { id: "seeds", image: "hd/farming-seeds-hd.jpg", en: { title: "Certified Seeds & Care", description: "Shield germinating crops against 80% soil-borne diseases with certified seed treatment." }, ta: { title: "சான்று பெற்ற விதைகள்", description: "விதை நேர்த்தி செய்வதன் மூலம் 80% பூஞ்சாண மற்றும் வேர் அழுகல் நோய்களைத் தடுக்கலாம்." } },
  { id: "herbal", image: "hd/gallery-fields-hd.jpg", en: { title: "Herbs & Bio-repellents", description: "Low-water medicinal plants and powerful homemade organic 3G pest repellents." }, ta: { title: "மூலிகைகள் & இயற்கை பூச்சி விரட்டி", description: "குறைந்த நீரில் வளரும் மூலிகைகள் மற்றும் செலவில்லா 3G இயற்கை பூச்சி விரட்டி தயாரிப்பு." } },
  { id: "vegetables", image: "hd/farming-market-hd.jpg", en: { title: "Vegetables Cultivation", description: "Tomato, Chilli, Brinjal with silver-black mulch sheets for weed suppression." }, ta: { title: "காய்கறி சாகுபடி", description: "தக்காளி, மிளகாய், கத்தரி சாகுபடியில் களைகளைக் கட்டுப்படுத்தி இருமடங்கு விளைச்சல்." } },
  { id: "fruits", image: "hd/gallery-terrace-hd.jpg", en: { title: "Fruit Orchards", description: "Scientific spacing, micro-fertigation, and pruning for maximum fruit yield." }, ta: { title: "பழத்தோட்டங்கள்", description: "குறைந்த நிலத்தில் அடர் நடவு மற்றும் சொட்டுநீர் பாசன முறை மூலம் அதிக வருமானம்." } },
  { id: "plantdiseases", image: "hd/farming-drone-hd.jpg", en: { title: "Plant Protection & Remedies", description: "Accurate diagnosis and treatment for Blight, Powdery Mildew, Leaf Curl, and Wilt." }, ta: { title: "பயிர் பாதுகாப்பு & தீர்வுகள்", description: "இலைக்கருகல், சாம்பல் நோய், இலைசுருட்டு வைரஸ் மற்றும் வேரழுகல் நோய் தீர்வுகள்." } },
];

const getFallbackCatImage = (cat) => {
  if (!cat) return "/media/hd/farming-sowing-hd.jpg";
  const id = (cat.id || "").toLowerCase();
  if (id === "flowers") return "/media/hd/farming-flowers-hd.jpg";
  if (id === "homeplants" || id.includes("garden")) return "/media/hd/farming-greens-hd.jpg";
  if (id === "seeds" || id === "eatingseeds") return "/media/hd/farming-seeds-hd.jpg";
  if (id === "herbal" || id === "biopesticide") return "/media/hd/gallery-fields-hd.jpg";
  if (id === "vegetables") return "/media/hd/farming-market-hd.jpg";
  if (id === "fruits") return "/media/hd/gallery-terrace-hd.jpg";
  if (id === "animalfeed" || id.includes("feed") || id.includes("livestock")) return "/media/hd/gallery-dairy-hd.jpg";
  if (id === "plantdiseases" || id === "soildisease") return "/media/hd/farming-drone-hd.jpg";
  if (id === "farming" || id.includes("crop")) return "/media/hd/farming-sowing-hd.jpg";
  if (id.includes("mushroom")) return "/media/hd/gallery-terrace-hd.jpg";
  if (id.includes("bee") || id.includes("honey")) return "/media/hd/farming-flowers-hd.jpg";
  if (id.includes("machinery") || id.includes("tractor")) return "/media/hd/farming-tractor-hd.jpg";
  if (id.includes("drone") || id.includes("tech")) return "/media/hd/farming-drone-hd.jpg";
  if (id.includes("weather") || id.includes("dam")) return "/media/hd/farming-solar-hd.jpg";
  if (id.includes("scheme") || id.includes("subsid")) return "/media/hd/gallery-fields-hd.jpg";
  return "/media/hd/farming-sowing-hd.jpg";
};

const getCatImage = (cat) => {
  if (cat?.image) return resolveAssetUrl(cat.image);
  return getFallbackCatImage(cat);
};

const getCatBadge = (id, isTa) => {
  if (id === "flowers") return isTa ? "மலர் சாகுபடி" : "Floriculture";
  if (id === "homeplants") return isTa ? "கீரை & தோட்டம்" : "Greens & Garden";
  if (id === "seeds" || id === "eatingseeds") return isTa ? "சான்று விதைகள்" : "Certified Seeds";
  if (id === "herbal" || id === "biopesticide") return isTa ? "மூலிகைகள்" : "Herbs & Extract";
  if (id === "vegetables") return isTa ? "காய்கறிகள்" : "Vegetables";
  if (id === "fruits") return isTa ? "பழத்தோட்டம்" : "Fruit Orchards";
  if (id === "plantdiseases" || id === "soildisease") return isTa ? "பயிர் பாதுகாப்பு" : "Plant Care";
  return isTa ? "வேளாண்மை" : "Agriculture";
};

export default function FarmingGuidePage() {
  const { data, loading } = useVivasayam();
  const { lang, pick } = useLang();
  const isTa = lang === "ta";

  const [selectedFilter, setSelectedFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeCrop, setActiveCrop] = useState(null);
  const [useClassic, setUseClassic] = useState(false);

  // Classic view state
  const [classicCat, setClassicCat] = useState("");
  const [activeTopic, setActiveTopic] = useState(null);

  const categories = (data?.categories && data.categories.length > 0) ? data.categories : DEFAULT_CATEGORIES;
  const topics = data?.topics || [];
  const kurals = data?.thirukkurals || [];
  const slides = (data?.gallerySlides && data.gallerySlides.length > 0) ? data.gallerySlides : DEFAULT_SLIDES;

  useEffect(() => {
    const t = setInterval(() => setSlideIdx((i) => (i + 1) % slides.length), 4000);
    return () => clearInterval(t);
  }, [slides.length]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => {
      const info = pick(c);
      const hay = `${info.title || ""} ${info.description || ""}`.toLowerCase();
      if (q && !hay.includes(q)) return false;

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
  }, [categories, search, selectedFilter, pick]);

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return topics.filter((t) => {
      if (classicCat && t.categoryId !== classicCat && t.category_id !== classicCat) return false;
      if (!q) return true;
      const info = pick(t);
      return `${info.title} ${info.content}`.toLowerCase().includes(q);
    });
  }, [topics, classicCat, search, pick]);

  const openCropModal = (cat) => {
    const info = pick(cat);
    const details = CROP_DETAILS[cat.id] || {
      titleEn: cat.en?.title || info.title,
      titleTa: cat.ta?.title || info.title,
      overviewTa: cat.ta?.description || info.description,
      overviewEn: cat.en?.description || info.description,
      soilTa: "நல்ல வடிகால் வசதியுள்ள வளமான நிலம் மற்றும் இயற்கை உரம் சிறந்தது.",
      seasonTa: "பருவமழை காலங்கள் மற்றும் மிதமான தட்பவெப்ப நிலை உகந்தது.",
      pestTa: "இயற்கை வேப்ப எண்ணெய் கரைசல் மற்றும் பஞ்சகவ்யா தெளிப்பு பரிந்துரைக்கப்படுகிறது.",
      yieldTa: "சரியான பராமரிப்பில் நல்ல லாபகரமான மகசூல் கிடைக்கும்.",
    };
    const relatedTopics = topics.filter((t) => (t.categoryId || t.category_id) === cat.id);
    setActiveCrop({ ...cat, ...details, relatedTopics });
  };

  const curSlide = slides[slideIdx % slides.length] || DEFAULT_SLIDES[0];
  const slideInfo = pick(curSlide);
  const slideTag = (isTa ? curSlide.tagTa : curSlide.tagEn) || curSlide.tag || (isTa ? "வேளாண் வழிகாட்டி" : "Farming Guide");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Subheader matching App FarmingScreen */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Sprout className="h-6 w-6 text-forest" />
          <h1 className="font-display text-2xl font-extrabold text-forest">
            {isTa ? "விவசாய வழிகாட்டி" : "Farming Guides"}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setUseClassic((v) => !v)}
          className="nv-btn-outline !py-2 !px-3.5 text-xs font-bold"
        >
          {useClassic
            ? (isTa ? "நவீன பார்வைக்குத் திரும்பு" : "Back to Modern View")
            : (isTa ? "கிளாசிக் பார்வை (அனைத்து கட்டுரைகள்)" : "Classic View (All Articles)")}
        </button>
      </div>

      {/* HD Slideshow Hero (Same as App FarmingScreen) */}
      <div className="relative h-64 sm:h-80 rounded-3xl overflow-hidden shadow-lg bg-forest-950 text-white">
        <img
          src={resolveAssetUrl(curSlide.image)}
          alt={slideInfo.title || "Farming"}
          onError={(e) => { e.currentTarget.src = "/media/hd/gallery-fields-hd.jpg"; }}
          className="absolute inset-0 h-full w-full object-cover opacity-60 transition-opacity duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950/95 via-forest-950/45 to-transparent" />
        <div className="relative h-full p-5 sm:p-8 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-harvest px-3 py-1 text-xs font-extrabold text-forest-950">
              {slideTag}
            </span>
            {kurals[0] && (
              <span className="hidden md:inline-block rounded-xl bg-black/45 px-3 py-1.5 text-xs text-emerald-100">
                Thirukkural #{kurals[0].kuralNo}: {kurals[0].ta?.line1}
              </span>
            )}
          </div>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-xl sm:text-3xl font-extrabold">{slideInfo.title}</h2>
              {slideInfo.sub && <p className="text-xs sm:text-sm text-emerald-100 mt-1 max-w-2xl">{slideInfo.sub}</p>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
                className="rounded-full bg-white/20 p-2 hover:bg-white/30 transition"
                aria-label="Previous slide"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
                className="rounded-full bg-white/20 p-2 hover:bg-white/30 transition"
                aria-label="Next slide"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
        {/* Slide Dots */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSlideIdx(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${idx === slideIdx % slides.length ? "w-5 bg-harvest" : "w-2 bg-white/50"}`}
            />
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isTa ? "பூக்கள், கீரை, விதைகள், மூலிகைகள் தேடுக..." : "Search Flowers, Spinach, Seeds, Herbs..."}
          className="nv-input !pl-10"
        />
      </div>

      {!useClassic ? (
        <>
          {/* Filter Chips matching App FarmingScreen */}
          <div className="flex flex-wrap gap-2" role="tablist">
            {[
              { id: "all", label: isTa ? "அனைத்தும்" : "All Crops" },
              { id: "flowers", label: isTa ? "பூக்கள்" : "Flowers" },
              { id: "homeplants", label: isTa ? "கீரை & தோட்டம்" : "Spinach & Greens" },
              { id: "seeds", label: isTa ? "விதைகள்" : "Seeds" },
              { id: "herbal", label: isTa ? "மூலிகைகள்" : "Herbs" },
              { id: "vegetables", label: isTa ? "காய்கறிகள்" : "Vegetables" },
              { id: "fruits", label: isTa ? "பழங்கள்" : "Fruits" },
              { id: "crops", label: isTa ? "நெல் & தானியம்" : "Paddy & Grains" },
              { id: "protection", label: isTa ? "பயிர் பாதுகாப்பு" : "Pest & Disease" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={selectedFilter === f.id}
                onClick={() => setSelectedFilter(f.id)}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  selectedFilter === f.id
                    ? "bg-forest text-white shadow-sm"
                    : "border border-emerald-900/15 bg-white text-slate-700 hover:bg-emerald-50"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Section Heading */}
          <div className="flex items-center gap-2 pt-1">
            <Sprout className="h-5 w-5 text-forest" />
            <h2 className="font-display text-lg font-extrabold text-forest">
              {isTa ? "பயிர் சாகுபடி வழிகாட்டிகள்" : "Cultivation Categories"} ({filteredCategories.length})
            </h2>
          </div>

          {loading && categories.length === 0 ? (
            <div className="h-48 animate-pulse rounded-2xl bg-emerald-50" />
          ) : filteredCategories.length === 0 ? (
            <div className="nv-card p-10 text-center text-slate-500">
              {isTa ? "பொருந்தும் வழிகாட்டிகள் இல்லை." : "No matching cultivation categories found."}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredCategories.map((cat) => {
                const info = pick(cat);
                const title = info.title || cat.id;
                const desc = info.description || "";
                const imgUrl = getCatImage(cat);
                return (
                  <div
                    key={cat.id}
                    onClick={() => openCropModal(cat)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") openCropModal(cat); }}
                    className="nv-card-hover overflow-hidden flex flex-col cursor-pointer text-left group"
                  >
                    <div className="relative h-44 bg-emerald-50 overflow-hidden">
                      <img
                        src={imgUrl}
                        alt={title}
                        loading="lazy"
                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = getFallbackCatImage(cat); }}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-extrabold text-forest shadow-sm">
                        {getCatBadge(cat.id, isTa)}
                      </span>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-extrabold text-forest line-clamp-2">{title}</h3>
                        <p className="mt-1.5 text-xs text-slate-600 line-clamp-3">{desc}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 group-hover:text-forest">
                        {isTa ? "வழிகாட்டி வாசிக்க" : "Read Guide"} <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Classic View: All Articles / Topics by Category */
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setClassicCat("")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${!classicCat ? "bg-forest text-white" : "border border-emerald-900/15 bg-white text-slate-700 hover:bg-emerald-50"}`}
            >
              All ({topics.length})
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setClassicCat(c.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${classicCat === c.id ? "bg-forest text-white" : "border border-emerald-900/15 bg-white text-slate-700 hover:bg-emerald-50"}`}
              >
                {pick(c).title || c.id}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTopics.map((tp) => {
              const info = pick(tp);
              const cat = categories.find((c) => c.id === (tp.categoryId || tp.category_id));
              return (
                <div key={tp.id} className="nv-card-hover p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 mb-2">
                      <Sprout className="h-4 w-4" />
                      <span>{cat ? pick(cat).title : "Farming Guide"}</span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-forest">{info.title}</h2>
                    <p className="mt-2 text-xs text-slate-600 line-clamp-3">
                      {String(info.content || "").replace(/<[^>]+>/g, " ")}
                    </p>
                  </div>
                  <button type="button" onClick={() => setActiveTopic(tp)} className="nv-btn-outline !py-2 self-start">
                    <BookOpen className="h-4 w-4" /> {isTa ? "முழு வழிகாட்டி" : "Read Full Guide"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Crop Detail Modal (Matches App FarmingScreen Modal) */}
      {activeCrop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => setActiveCrop(null)}>
          <div className="nv-card max-w-2xl w-full max-h-[88vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="relative h-52 bg-emerald-950">
              <img
                src={getCatImage(activeCrop)}
                alt=""
                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = getFallbackCatImage(activeCrop); }}
                className="h-full w-full object-cover opacity-85"
              />
              <button
                type="button"
                onClick={() => setActiveCrop(null)}
                aria-label="Close"
                className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-forest shadow hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-forest">
                {isTa ? "முழுமையான சாகுபடி வழிகாட்டி" : "Complete Cultivation Guide"}
              </span>

              <h3 className="font-display text-2xl font-extrabold text-forest">
                {isTa ? activeCrop.titleTa : activeCrop.titleEn}
              </h3>

              <div className="rounded-xl bg-emerald-50/50 p-4 space-y-1">
                <h4 className="font-display text-sm font-bold text-forest">
                  {isTa ? "அறிமுகம் & முக்கியத்துவம்" : "Overview & Importance"}
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {isTa ? activeCrop.overviewTa : activeCrop.overviewEn}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-900/10 p-3.5 space-y-1">
                  <h4 className="font-display text-xs font-bold text-forest">{isTa ? "மண் & தட்பவெப்ப நிலை" : "Soil & Climate"}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{activeCrop.soilTa}</p>
                </div>
                <div className="rounded-xl border border-emerald-900/10 p-3.5 space-y-1">
                  <h4 className="font-display text-xs font-bold text-forest">{isTa ? "பருவம் & நடவு காலம்" : "Season & Planting"}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{activeCrop.seasonTa}</p>
                </div>
                <div className="rounded-xl border border-emerald-900/10 p-3.5 space-y-1">
                  <h4 className="font-display text-xs font-bold text-forest">{isTa ? "இயற்கை பூச்சி & நோய் மேலாண்மை" : "Pest & Disease Management"}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{activeCrop.pestTa}</p>
                </div>
                <div className="rounded-xl border border-emerald-900/10 p-3.5 space-y-1">
                  <h4 className="font-display text-xs font-bold text-forest">{isTa ? "மகசூல் & வருவாய் எதிர்பார்ப்பு" : "Yield & Revenue"}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{activeCrop.yieldTa}</p>
                </div>
              </div>

              {activeCrop.relatedTopics?.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-emerald-900/10">
                  <h4 className="font-display text-sm font-bold text-forest">
                    {isTa ? "தொடர்புடைய கட்டுரைகள்" : "Related Guides"} ({activeCrop.relatedTopics.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {activeCrop.relatedTopics.map((tp) => (
                      <button
                        key={tp.id}
                        type="button"
                        onClick={() => { setActiveCrop(null); setActiveTopic(tp); }}
                        className="rounded-lg border border-emerald-900/15 bg-white px-3 py-1.5 text-xs font-semibold text-forest hover:bg-emerald-50"
                      >
                        {pick(tp).title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/book-slot" className="nv-btn-primary !py-2.5 !px-4" onClick={() => setActiveCrop(null)}>
                  <Calendar className="h-4 w-4" /> {isTa ? "இயந்திர முன்பதிவு" : "Book Machinery"}
                </Link>
                <Link to="/sevai" className="nv-btn-outline !py-2.5 !px-4" onClick={() => setActiveCrop(null)}>
                  <Phone className="h-4 w-4" /> {isTa ? "நிபுணர் ஆலோசனை" : "Ask Expert"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Article Modal (Classic View / Related Guides) */}
      {activeTopic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setActiveTopic(null)}>
          <div className="nv-card max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-display text-2xl font-extrabold text-forest">{pick(activeTopic).title}</h2>
              <button type="button" onClick={() => setActiveTopic(null)} className="rounded-lg p-1.5 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-line">
              {String(pick(activeTopic).content || "").replace(/<[^>]+>/g, "")}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
