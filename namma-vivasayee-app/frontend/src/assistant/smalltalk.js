// Greetings and off-topic questions for the chat assistants (farming assistant and the admin assistant).
// A greeting gets a greeting back; a question that is not about farming or this app gets one fixed sentence.
// The Go server applies the same greeting rule and its prompt (assistant_prompt.md) uses the same sentence.

const GREET = [
  "hi", "hii", "hiii", "hello", "helo", "hey", "hai", "hlo", "yo", "good morning", "good afternoon", "good evening", "good night",
  "gm", "namaste", "namaskar", "namaskara", "namaskaram", "vanakkam", "vanakam", "thanks", "thank you", "thank u", "thx", "bye", "goodbye", "ok bye",
  "வணக்கம்", "ஹாய்", "ஹலோ", "காலை வணக்கம்", "மாலை வணக்கம்", "நன்றி",
  "नमस्ते", "नमस्कार", "हैलो", "हेलो", "धन्यवाद", "शुभ प्रभात",
  "ನಮಸ್ಕಾರ", "ನಮಸ್ತೆ", "ಹಲೋ", "ಧನ್ಯವಾದ", "ಶುಭೋದಯ",
  "നമസ്കാരം", "ഹലോ", "നന്ദി", "സുപ്രഭാതം",
  "how are you", "how r u", "how are u", "what's up", "whats up", "sup",
];
const THANKS = /^(thanks|thank you|thank u|thx|நன்றி|धन्यवाद|ಧನ್ಯವಾದ|നന്ദി)/;
const BYE = /^(bye|goodbye|ok bye)/;

const norm = (s) => String(s || "").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{M}\p{N}'\s]/gu, " ").replace(/\s+/g, " ").trim();

/** True when the whole message is a greeting (with at most a name or "there"/"sir" after it). */
export function isGreeting(text) {
  const t = norm(text);
  if (!t || t.split(" ").length > 5) return false;
  return GREET.some((g) => t === g || t.startsWith(`${g} `)) && !/\?|how (do|to|can|much|many)|what is|price|crop/.test(t.replace(/^how are (you|u)/, ""));
}

const G = {
  en: { hi: "Vanakkam{name}! 🙏 I'm doing well, thank you. How can I help with your farming today? You can ask about crops, soil, pests, weather, schemes, market prices or Book My Slot.",
    thanks: "You're welcome{name}! 🙏 Ask me anytime about your farm.", bye: "Goodbye{name}! 🙏 Wishing you a good harvest." },
  ta: { hi: "வணக்கம்{name}! 🙏 நலமாக இருக்கிறேன், நன்றி. இன்று உங்கள் விவசாயத்திற்கு எப்படி உதவலாம்? பயிர், மண், பூச்சி, வானிலை, திட்டங்கள், சந்தை விலை அல்லது Book My Slot பற்றிக் கேளுங்கள்.",
    thanks: "மகிழ்ச்சி{name}! 🙏 உங்கள் விவசாயம் பற்றி எப்போது வேண்டுமானாலும் கேளுங்கள்.", bye: "சென்று வாருங்கள்{name}! 🙏 நல்ல விளைச்சல் கிடைக்க வாழ்த்துகள்." },
  hi: { hi: "नमस्ते{name}! 🙏 मैं ठीक हूँ, धन्यवाद। आज खेती में मैं आपकी कैसे मदद करूँ? फसल, मिट्टी, कीट, मौसम, योजनाएँ, मंडी भाव या Book My Slot के बारे में पूछें।",
    thanks: "आपका स्वागत है{name}! 🙏 खेती के बारे में कभी भी पूछें।", bye: "अलविदा{name}! 🙏 अच्छी फसल की शुभकामनाएँ।" },
  kn: { hi: "ನಮಸ್ಕಾರ{name}! 🙏 ನಾನು ಚೆನ್ನಾಗಿದ್ದೇನೆ, ಧನ್ಯವಾದ. ಇಂದು ನಿಮ್ಮ ಕೃಷಿಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ? ಬೆಳೆ, ಮಣ್ಣು, ಕೀಟ, ಹವಾಮಾನ, ಯೋಜನೆಗಳು, ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಅಥವಾ Book My Slot ಬಗ್ಗೆ ಕೇಳಿ.",
    thanks: "ಸ್ವಾಗತ{name}! 🙏 ನಿಮ್ಮ ಕೃಷಿಯ ಬಗ್ಗೆ ಯಾವಾಗ ಬೇಕಾದರೂ ಕೇಳಿ.", bye: "ಹೋಗಿ ಬನ್ನಿ{name}! 🙏 ಉತ್ತಮ ಫಸಲಿಗೆ ಶುಭಾಶಯಗಳು." },
  ml: { hi: "നമസ്കാരം{name}! 🙏 എനിക്ക് സുഖമാണ്, നന്ദി. ഇന്ന് നിങ്ങളുടെ കൃഷിക്ക് എങ്ങനെ സഹായിക്കാം? വിള, മണ്ണ്, കീടം, കാലാവസ്ഥ, പദ്ധതികൾ, വിപണി വില അല്ലെങ്കിൽ Book My Slot എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ.",
    thanks: "സ്വാഗതം{name}! 🙏 നിങ്ങളുടെ കൃഷിയെക്കുറിച്ച് എപ്പോൾ വേണമെങ്കിലും ചോദിക്കൂ.", bye: "വീണ്ടും കാണാം{name}! 🙏 നല്ല വിളവ് ആശംസിക്കുന്നു." },
};

/** Greeting back in the chat language, with the person's first name when known. */
export function greetingReply(text, lang = "en", name = "") {
  const t = norm(text);
  const S = G[lang] || G.en;
  const n = name ? ` ${String(name).split(" ")[0]}` : "";
  const key = THANKS.test(t) ? "thanks" : BYE.test(t) ? "bye" : "hi";
  return S[key].replace("{name}", n);
}

/** The one sentence for questions that are not about farming (the wording the product owner asked for). */
export const OFF_TOPIC = {
  en: "I am not well-versed in these things. Could you ask something relevant to farming activities?",
  ta: "இவை பற்றி எனக்கு நன்றாகத் தெரியாது. விவசாயம் தொடர்பான ஏதாவது கேட்க முடியுமா?",
  hi: "मुझे इन बातों की अच्छी जानकारी नहीं है। क्या आप खेती से जुड़ा कुछ पूछ सकते हैं?",
  kn: "ಇವುಗಳ ಬಗ್ಗೆ ನನಗೆ ಚೆನ್ನಾಗಿ ತಿಳಿದಿಲ್ಲ. ಕೃಷಿಗೆ ಸಂಬಂಧಿಸಿದ ಏನಾದರೂ ಕೇಳಬಹುದೇ?",
  ml: "ഇവയെക്കുറിച്ച് എനിക്ക് നന്നായി അറിയില്ല. കൃഷിയുമായി ബന്ധപ്പെട്ട എന്തെങ്കിലും ചോദിക്കാമോ?",
};
export const offTopicReply = (lang = "en") => OFF_TOPIC[lang] || OFF_TOPIC.en;

// Word stems that mark a message as being about farming, rural life or this app (five languages).
const FARM = [
  // farming
  "farm", "agri", "crop", "seed", "sow", "plant", "soil", "fertil", "manure", "compost", "urea", "dap", "potash", "npk", "organic", "pest", "insect",
  "disease", "fung", "weed", "spray", "harvest", "yield", "irrigat", "drip", "sprinkler", "water", "rain", "monsoon", "weather", "drought", "flood",
  "paddy", "rice", "wheat", "maize", "corn", "millet", "ragi", "bajra", "jowar", "sorghum", "pulse", "dal", "gram", "groundnut", "peanut", "sugarcane",
  "cotton", "banana", "coconut", "mango", "tomato", "onion", "chilli", "brinjal", "vegetable", "fruit", "flower", "turmeric", "tea", "coffee", "spice",
  "cow", "cattle", "buffalo", "goat", "sheep", "poultry", "chicken", "hen", "fish", "dairy", "milk", "fodder", "feed", "veterinar", "livestock", "bee",
  "tractor", "tiller", "harvester", "implement", "pump", "solar", "borewell", "well", "pond", "canal", "dam", "reservoir", "greenhouse",
  "polyhouse", "nursery", "graft", "prun", "mulch", "land", "acre", "hectare", "field", "kvk", "tnau", "icar", "mandi", "msp",
  "subsidy", "scheme", "pm kisan", "pmkisan", "kisan", "kcc", "godown", "warehouse", "cold storage", "crop loan", "crop insurance", "market price", "farm machine", "trending post", "trending video", "my post", "promotion", "season", "kuruvai", "zone",
  "kharif", "rabi", "kuruvai", "samba", "thaladi", "village", "district", "taluk", "farmer", "vivasay", "uzhav", "agronom",
  // this app
  "namma", "app", "book", "slot", "booking", "centre", "center", "id", "login", "log in", "sign", "register", "otp", "captcha",
  "profile", "account", "password", "trending", "admin", "rental", "rent",
  // Tamil
  "விவசா", "பயிர்", "விதை", "மண்", "உர", "பூச்சி", "நோய்", "களை", "நீர்", "பாசன", "மழை", "வானிலை", "நெல்", "அரிசி", "கரும்பு", "வாழை", "தென்னை",
  "மாடு", "பசு", "ஆடு", "கோழி", "பால்", "தீவன", "டிராக்டர்", "இயந்திர", "சந்தை", "விலை", "மானிய", "திட்ட", "அறுவடை", "நிலம்", "ஏக்கர்", "தோட்ட",
  "காய்கறி", "பழ", "மலர்", "சாகுபடி", "உழவ", "ஸ்லாட்", "பதிவு", "கணக்கு", "அணை", "கிணறு", "குளம்",
  // Hindi
  "खेत", "किसान", "फसल", "बीज", "मिट्टी", "खाद", "उर्वरक", "कीट", "रोग", "सिंचाई", "पानी", "बारिश", "मौसम", "धान", "गेहूं", "गेहूँ", "गन्ना",
  "गाय", "भैंस", "बकरी", "दूध", "चारा", "ट्रैक्टर", "मंडी", "भाव", "योजना", "सब्सिडी", "कटाई", "जमीन", "ज़मीन", "एकड़", "सब्जी", "फल",
  // Kannada
  "ಕೃಷಿ", "ರೈತ", "ಬೆಳೆ", "ಬೀಜ", "ಮಣ್ಣು", "ಗೊಬ್ಬರ", "ಕೀಟ", "ರೋಗ", "ನೀರಾವರಿ", "ನೀರು", "ಮಳೆ", "ಹವಾಮಾನ", "ಭತ್ತ", "ಕಬ್ಬು", "ಹಸು", "ಹಾಲು", "ಮೇವು",
  "ಟ್ರ್ಯಾಕ್ಟರ್", "ಮಾರುಕಟ್ಟೆ", "ಬೆಲೆ", "ಯೋಜನೆ", "ಕೊಯ್ಲು", "ಜಮೀನು", "ಎಕರೆ", "ತರಕಾರಿ", "ಹಣ್ಣು",
  // Malayalam
  "കൃഷി", "കർഷ", "വിള", "വിത്ത്", "മണ്ണ്", "വളം", "കീട", "രോഗ", "ജലസേചന", "വെള്ളം", "മഴ", "കാലാവസ്ഥ", "നെല്ല്", "കരിമ്പ്", "പശു", "പാൽ",
  "തീറ്റ", "ട്രാക്ടർ", "വിപണി", "വില", "പദ്ധതി", "വിളവെടുപ്പ്", "ഭൂമി", "ഏക്കർ", "പച്ചക്കറി", "പഴ",
];
// Short stems that must match a whole word (so "id" does not match "idea", "tea" not "team").
const WHOLE = new Set(["id", "rice", "ragi", "acre", "pea", "oil", "otp", "gm", "dap", "npk", "dal", "tea", "bee", "hen", "app", "kcc", "msp", "kvk", "dam", "well", "pond", "rent", "sign", "book", "slot", "land", "cow", "corn", "gram", "fish", "feed", "milk", "zone", "rain", "sow", "fruit", "spice"]);

/** True when a message mentions farming, rural life or this app — anything else gets the off-topic sentence. */
export function isFarmingRelated(text) {
  const t = ` ${norm(text)} `;
  if (!t.trim()) return true;
  return FARM.some((w) => (WHOLE.has(w) ? new RegExp(`\\s${w}(s|es)?\\s`).test(t) : t.includes(w)));
}
