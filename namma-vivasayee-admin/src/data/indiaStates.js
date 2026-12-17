// All 28 states and 8 union territories of India, with their names in the app's five languages.
// Used by the Farm News state filter (the server keeps the same list in backend/internal/app/h_news.go).
export const INDIA_STATES = [
  { id: "andhra-pradesh", en: "Andhra Pradesh", ta: "ஆந்திரப் பிரதேசம்", hi: "आंध्र प्रदेश", kn: "ಆಂಧ್ರ ಪ್ರದೇಶ", ml: "ആന്ധ്രാപ്രദേശ്" },
  { id: "arunachal-pradesh", en: "Arunachal Pradesh", ta: "அருணாச்சலப் பிரதேசம்", hi: "अरुणाचल प्रदेश", kn: "ಅರುಣಾಚಲ ಪ್ರದೇಶ", ml: "അരുണാചൽ പ്രദേശ്" },
  { id: "assam", en: "Assam", ta: "அசாம்", hi: "असम", kn: "ಅಸ್ಸಾಂ", ml: "അസം" },
  { id: "bihar", en: "Bihar", ta: "பீகார்", hi: "बिहार", kn: "ಬಿಹಾರ", ml: "ബിഹാർ" },
  { id: "chhattisgarh", en: "Chhattisgarh", ta: "சத்தீஸ்கர்", hi: "छत्तीसगढ़", kn: "ಛತ್ತೀಸ್‌ಗಢ", ml: "ഛത്തീസ്ഗഢ്" },
  { id: "goa", en: "Goa", ta: "கோவா", hi: "गोवा", kn: "ಗೋವಾ", ml: "ഗോവ" },
  { id: "gujarat", en: "Gujarat", ta: "குஜராத்", hi: "गुजरात", kn: "ಗುಜರಾತ್", ml: "ഗുജറാത്ത്" },
  { id: "haryana", en: "Haryana", ta: "ஹரியானா", hi: "हरियाणा", kn: "ಹರಿಯಾಣ", ml: "ഹരിയാന" },
  { id: "himachal-pradesh", en: "Himachal Pradesh", ta: "இமாச்சலப் பிரதேசம்", hi: "हिमाचल प्रदेश", kn: "ಹಿಮಾಚಲ ಪ್ರದೇಶ", ml: "ഹിമാചൽ പ്രദേശ്" },
  { id: "jharkhand", en: "Jharkhand", ta: "ஜார்க்கண்ட்", hi: "झारखंड", kn: "ಜಾರ್ಖಂಡ್", ml: "ഝാർഖണ്ഡ്" },
  { id: "karnataka", en: "Karnataka", ta: "கர்நாடகா", hi: "कर्नाटक", kn: "ಕರ್ನಾಟಕ", ml: "കർണാടക" },
  { id: "kerala", en: "Kerala", ta: "கேரளா", hi: "केरल", kn: "ಕೇರಳ", ml: "കേരളം" },
  { id: "madhya-pradesh", en: "Madhya Pradesh", ta: "மத்தியப் பிரதேசம்", hi: "मध्य प्रदेश", kn: "ಮಧ್ಯ ಪ್ರದೇಶ", ml: "മധ്യപ്രദേശ്" },
  { id: "maharashtra", en: "Maharashtra", ta: "மகாராஷ்டிரா", hi: "महाराष्ट्र", kn: "ಮಹಾರಾಷ್ಟ್ರ", ml: "മഹാരാഷ്ട്ര" },
  { id: "manipur", en: "Manipur", ta: "மணிப்பூர்", hi: "मणिपुर", kn: "ಮಣಿಪುರ", ml: "മണിപ്പൂർ" },
  { id: "meghalaya", en: "Meghalaya", ta: "மேகாலயா", hi: "मेघालय", kn: "ಮೇಘಾಲಯ", ml: "മേഘാലയ" },
  { id: "mizoram", en: "Mizoram", ta: "மிசோரம்", hi: "मिज़ोरम", kn: "ಮಿಜೋರಾಂ", ml: "മിസോറം" },
  { id: "nagaland", en: "Nagaland", ta: "நாகாலாந்து", hi: "नागालैंड", kn: "ನಾಗಾಲ್ಯಾಂಡ್", ml: "നാഗാലാൻഡ്" },
  { id: "odisha", en: "Odisha", ta: "ஒடிசா", hi: "ओडिशा", kn: "ಒಡಿಶಾ", ml: "ഒഡീഷ" },
  { id: "punjab", en: "Punjab", ta: "பஞ்சாப்", hi: "पंजाब", kn: "ಪಂಜಾಬ್", ml: "പഞ്ചാബ്" },
  { id: "rajasthan", en: "Rajasthan", ta: "ராஜஸ்தான்", hi: "राजस्थान", kn: "ರಾಜಸ್ಥಾನ", ml: "രാജസ്ഥാൻ" },
  { id: "sikkim", en: "Sikkim", ta: "சிக்கிம்", hi: "सिक्किम", kn: "ಸಿಕ್ಕಿಂ", ml: "സിക്കിം" },
  { id: "tamil-nadu", en: "Tamil Nadu", ta: "தமிழ்நாடு", hi: "तमिलनाडु", kn: "ತಮಿಳುನಾಡು", ml: "തമിഴ്നാട്" },
  { id: "telangana", en: "Telangana", ta: "தெலங்கானா", hi: "तेलंगाना", kn: "ತೆಲಂಗಾಣ", ml: "തെലങ്കാന" },
  { id: "tripura", en: "Tripura", ta: "திரிபுரா", hi: "त्रिपुरा", kn: "ತ್ರಿಪುರ", ml: "ത്രിപുര" },
  { id: "uttar-pradesh", en: "Uttar Pradesh", ta: "உத்தரப் பிரதேசம்", hi: "उत्तर प्रदेश", kn: "ಉತ್ತರ ಪ್ರದೇಶ", ml: "ഉത്തർപ്രദേശ്" },
  { id: "uttarakhand", en: "Uttarakhand", ta: "உத்தராகண்ட்", hi: "उत्तराखंड", kn: "ಉತ್ತರಾಖಂಡ", ml: "ഉത്തരാഖണ്ഡ്" },
  { id: "west-bengal", en: "West Bengal", ta: "மேற்கு வங்காளம்", hi: "पश्चिम बंगाल", kn: "ಪಶ್ಚಿಮ ಬಂಗಾಳ", ml: "പശ്ചിമ ബംഗാൾ" },
  // Union territories
  { id: "andaman-nicobar", en: "Andaman and Nicobar Islands", ta: "அந்தமான் நிக்கோபார் தீவுகள்", hi: "अंडमान और निकोबार द्वीप समूह", kn: "ಅಂಡಮಾನ್ ಮತ್ತು ನಿಕೋಬಾರ್ ದ್ವೀಪಗಳು", ml: "ആൻഡമാൻ നിക്കോബാർ ദ്വീപുകൾ", ut: true },
  { id: "chandigarh", en: "Chandigarh", ta: "சண்டிகர்", hi: "चंडीगढ़", kn: "ಚಂಡೀಗಢ", ml: "ചണ്ഡീഗഢ്", ut: true },
  { id: "dadra-nagar-haveli-daman-diu", en: "Dadra and Nagar Haveli and Daman and Diu", ta: "தாத்ரா நகர் ஹவேலி மற்றும் டாமன் டையூ", hi: "दादरा और नगर हवेली और दमन और दीव", kn: "ದಾದ್ರಾ ಮತ್ತು ನಗರ ಹವೇಲಿ ಮತ್ತು ದಮನ್ ಮತ್ತು ದಿಯು", ml: "ദാദ്ര നഗർ ഹവേലി, ദമൻ ദിയു", ut: true },
  { id: "delhi", en: "Delhi", ta: "டெல்லி", hi: "दिल्ली", kn: "ದೆಹಲಿ", ml: "ഡൽഹി", ut: true },
  { id: "jammu-kashmir", en: "Jammu and Kashmir", ta: "ஜம்மு காஷ்மீர்", hi: "जम्मू और कश्मीर", kn: "ಜಮ್ಮು ಮತ್ತು ಕಾಶ್ಮೀರ", ml: "ജമ്മു കശ്മീർ", ut: true },
  { id: "ladakh", en: "Ladakh", ta: "லடாக்", hi: "लद्दाख", kn: "ಲಡಾಖ್", ml: "ലഡാക്ക്", ut: true },
  { id: "lakshadweep", en: "Lakshadweep", ta: "இலட்சத்தீவு", hi: "लक्षद्वीप", kn: "ಲಕ್ಷದ್ವೀಪ", ml: "ലക്ഷദ്വീപ്", ut: true },
  { id: "puducherry", en: "Puducherry", ta: "புதுச்சேரி", hi: "पुदुचेरी", kn: "ಪುದುಚೇರಿ", ml: "പുതുച്ചേരി", ut: true },
];

export const stateById = (id) => INDIA_STATES.find((s) => s.id === id) || null;
/** The state's name in the app language (English when the language has no entry). */
export const stateName = (s, lang) => (s ? s[lang] || s.en : "");
