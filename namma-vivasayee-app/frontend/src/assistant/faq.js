// Uzhavar Mitra — default questions and answers (English / Tamil).
// They answer instantly, with no server or AI call: the suggested questions, and close matches typed by the user.
// In the installed app, questions that need live data (weather) still go to the server.
export const FAQ = [
  {
    id: "weather", live: true, keys: ["weather", "rain", "forecast", "monsoon", "வானிலை", "மழை"],
    q: { en: "Weather for my area this week", ta: "இந்த வாரம் என் பகுதியின் வானிலை" },
    a: {
      en: "Live Google Weather for your village appears here in the installed Namma Vivasayee app — tap the **location pin** below and ask again.\n\nFor this season in Tamil Nadu (October–December, the **north-east monsoon**):\n- Keep field drains open so water does not stand in paddy fields.\n- Do not spray pesticides or fertilizer if rain is expected within 24 hours.\n- Keep harvested grain covered and off the floor.\n- Watch for leaf blast and sheath blight in paddy after continuous cloudy, wet days.",
      ta: "உங்கள் ஊருக்கான நேரலை Google வானிலை நம்ம விவசாயி செயலியில் இங்கே தெரியும் — கீழே உள்ள **இருப்பிடக் குறியைத்** தட்டி மீண்டும் கேளுங்கள்.\n\nதமிழ்நாட்டில் இந்தப் பருவத்தில் (அக்டோபர்–டிசம்பர், **வடகிழக்குப் பருவமழை**):\n- நெல் வயலில் நீர் தேங்காமல் வடிகால்களைத் திறந்து வையுங்கள்.\n- 24 மணி நேரத்தில் மழை எதிர்பார்த்தால் பூச்சிக்கொல்லி, உரம் தெளிக்க வேண்டாம்.\n- அறுவடை தானியத்தைத் தரையில் படாமல் மூடி வையுங்கள்.\n- தொடர் மேகமூட்டம், ஈரத்திற்குப் பின் நெல்லில் குலைநோய், இலையுறை கருகல் வருகிறதா எனக் கவனியுங்கள்.",
    },
  },
  {
    id: "soil", keys: ["soil", "test", "testing", "sample", "health card", "மண்", "பரிசோதனை"],
    q: { en: "How do I get my soil tested?", ta: "மண் பரிசோதனை செய்வது எப்படி?" },
    a: {
      en: "1. Take soil from **8–10 spots** in the field: scrape off the top litter and dig a V-shaped pit **15 cm** deep (22–30 cm for sugarcane, banana and trees).\n2. Take a thin slice from the side of each pit, mix all of them on a clean sheet and keep about **½ kg**.\n3. Dry it in the shade, put it in a clean cloth bag and write your name, survey number and crop on a label.\n4. Give it to the nearest soil testing lab or Agricultural Extension Centre — see **Book My Slot → Soil Testing Labs**.\n\nUnder the Soil Health Card scheme the test is free, and the card tells you how much fertilizer your crop needs. Test once every 2–3 years.",
      ta: "1. வயலில் **8–10 இடங்களில்** மேல் குப்பையை நீக்கி **15 செ.மீ** ஆழத்தில் V வடிவக் குழி தோண்டுங்கள் (கரும்பு, வாழை, மரங்களுக்கு 22–30 செ.மீ).\n2. ஒவ்வொரு குழியின் பக்கவாட்டில் மெல்லிய அடுக்கை எடுத்து, சுத்தமான துணியில் கலந்து சுமார் **½ கிலோ** வைத்துக்கொள்ளுங்கள்.\n3. நிழலில் உலர்த்தி, சுத்தமான துணிப் பையில் இட்டு பெயர், சர்வே எண், பயிர் எழுதுங்கள்.\n4. அருகிலுள்ள மண் பரிசோதனை நிலையம் அல்லது வேளாண் விரிவாக்க மையத்தில் கொடுங்கள் — **Book My Slot → மண் பரிசோதனை** பாருங்கள்.\n\nமண் வள அட்டைத் திட்டத்தில் பரிசோதனை இலவசம்; உங்கள் பயிருக்கு எவ்வளவு உரம் தேவை என அட்டை சொல்லும். 2–3 ஆண்டுக்கு ஒருமுறை பரிசோதியுங்கள்.",
    },
  },
  {
    id: "paddy-spots", keys: ["paddy", "yellow", "brown", "spot", "spots", "leaves", "நெல்", "மஞ்சள்", "பழுப்பு", "புள்ளி"],
    q: { en: "Yellow leaves and brown spots on paddy — what to do?", ta: "நெல்லில் மஞ்சள் இலை, பழுப்புப் புள்ளி — என்ன செய்வது?" },
    a: {
      en: "Oval brown spots with yellowing often point to **brown spot**, a fungal disease that is worse when the soil is short of potash or the crop is stressed. Yellowing without spots can also be nitrogen or zinc deficiency.\n\nWhat you can do:\n- Apply potash as per your soil test, and zinc sulphate if the field is zinc-deficient.\n- Avoid water stress; keep a thin layer of water.\n- Remove weeds and stubble that carry the fungus; next season, treat seed before sowing.\n- If spots keep spreading, a fungicide can be sprayed **only as per the label** after confirmation.\n\nPost a clear photo in **Uzhavar Sevai → Ask an expert**, or show the leaves to your Agricultural Officer before spraying.",
      ta: "மஞ்சளுடன் கூடிய முட்டை வடிவப் பழுப்புப் புள்ளிகள் பெரும்பாலும் **பழுப்புப் புள்ளி நோய்** (பூஞ்சை) — மண்ணில் சாம்பல்சத்துக் குறைவு அல்லது பயிர் அழுத்தத்தில் அதிகமாகும். புள்ளியில்லாத மஞ்சள் தழைச்சத்து அல்லது துத்தநாகக் குறைவாகவும் இருக்கலாம்.\n\nசெய்யக்கூடியவை:\n- மண் பரிசோதனைப்படி சாம்பல்சத்து இடுங்கள்; துத்தநாகக் குறைவு இருந்தால் துத்தநாக சல்பேட்.\n- நீர்ப் பற்றாக்குறை வராமல் மெல்லிய நீர் அடுக்கு வைத்திருங்கள்.\n- பூஞ்சையைச் சுமக்கும் களைகள், அடிக்கட்டைகளை அகற்றுங்கள்; அடுத்த பருவம் விதை நேர்த்தி செய்யுங்கள்.\n- புள்ளிகள் பரவினால், உறுதி செய்த பின் **லேபிளில் உள்ளபடி மட்டும்** பூஞ்சைக்கொல்லி தெளிக்கலாம்.\n\nதெளிவான புகைப்படத்தை **உழவர் சேவை → நிபுணரிடம் கேளுங்கள்**-இல் இடுங்கள், அல்லது தெளிக்கும் முன் வேளாண் அலுவலரிடம் காட்டுங்கள்.",
    },
  },
  {
    id: "drip-banana", keys: ["drip", "irrigation", "banana", "sprinkler", "சொட்டு", "வாழை", "பாசன"],
    q: { en: "Drip irrigation for 1 acre of banana", ta: "1 ஏக்கர் வாழைக்குச் சொட்டு நீர்ப் பாசனம்" },
    a: {
      en: "For banana, drip with **fertigation** saves water and gives even growth.\n\n- One lateral pipe per row, with **2 drippers per plant** placed about 30 cm from the stem.\n- Run it daily in summer and on alternate days in cooler months; the hours depend on your dripper size and the season — the installer will set a schedule.\n- Give soluble fertilizers through the drip in small weekly doses instead of a few large doses.\n- Flush the laterals and clean the filter every week.\n\n**Subsidy:** in Tamil Nadu, small and marginal farmers have been eligible for up to 100% and others up to 75% of the unit cost. See **Uzhavar Sevai → Schemes → Drip & sprinkler subsidy** to apply.",
      ta: "வாழைக்கு **உரப்பாசனத்துடன்** சொட்டு நீர் நீரைச் சேமித்து சீரான வளர்ச்சி தரும்.\n\n- ஒரு வரிசைக்கு ஒரு பக்கக் குழாய்; தண்டிலிருந்து சுமார் 30 செ.மீ தூரத்தில் **ஒரு செடிக்கு 2 சொட்டிகள்**.\n- கோடையில் தினமும், குளிர் மாதங்களில் ஒன்றுவிட்ட நாள்; நேரம் சொட்டி அளவும் பருவமும் பொறுத்து — அமைப்பவர் அட்டவணை தருவார்.\n- கரையும் உரங்களை சொட்டு நீர் வழியாக வாரந்தோறும் சிறு அளவுகளில் கொடுங்கள்.\n- வாரம் ஒருமுறை குழாய்களைச் சுத்தப்படுத்தி வடிகட்டியைக் கழுவுங்கள்.\n\n**மானியம்:** தமிழ்நாட்டில் சிறு, குறு விவசாயிகளுக்கு 100% வரை, பிறருக்கு 75% வரை வழங்கப்பட்டு வருகிறது. **உழவர் சேவை → திட்டங்கள் → சொட்டு நீர் மானியம்** மூலம் விண்ணப்பியுங்கள்.",
    },
  },
  {
    id: "fodder", keys: ["fodder", "green", "cow", "cows", "dairy", "napier", "azolla", "தீவனம்", "மாடு", "பசுந்தீவனம்", "அசோலா"],
    q: { en: "Cheap green fodder for dairy cows", ta: "கறவை மாடுகளுக்கு மலிவான பசுந்தீவனம்" },
    a: {
      en: "Grow your own fodder on a small plot — it cuts feed cost and raises milk.\n\n- **Bajra-Napier hybrid grass (for example CO 5):** perennial, cut every 45–60 days for years.\n- **Multi-cut fodder sorghum (CoFS 29 / CoFS 31):** several cuts a year from one sowing.\n- **Legumes** such as hedge lucerne (Desmanthus), lucerne or cowpea add protein — mix them with grass.\n- **Azolla:** grown in a shallow pit with shade; feed about 1–2 kg a day per cow mixed with other feed.\n\nA common guide is about 1 cent of fodder grass per adult cow for year-round green feed. Read more in **Vivasayam → Livestock Feeds & Azolla**.",
      ta: "சிறு பரப்பில் சொந்தத் தீவனம் வளர்த்தால் செலவு குறைந்து பால் கூடும்.\n\n- **கம்பு-நேப்பியர் ஒட்டுப் புல் (உதா. CO 5):** பல ஆண்டு; 45–60 நாளுக்கு ஒருமுறை அறுவடை.\n- **பல அறுவடைத் தீவனச் சோளம் (CoFS 29 / CoFS 31):** ஒரு விதைப்பில் ஆண்டுக்குப் பல அறுவடை.\n- வேலிமசால் (டெஸ்மாந்தஸ்), குதிரைமசால், தட்டைப்பயறு போன்ற **பயறு வகைத் தீவனம்** புரதம் தரும் — புல்லுடன் கலந்து கொடுங்கள்.\n- **அசோலா:** நிழலில் ஆழமற்ற குழியில் வளர்க்கலாம்; ஒரு மாட்டுக்கு நாளுக்கு 1–2 கிலோ மற்ற தீவனத்துடன் கலந்து.\n\nஒரு பெரிய மாட்டுக்கு சுமார் 1 சென்ட் தீவனப் புல் ஆண்டு முழுதும் பசுந்தீவனம் தரும். மேலும் **விவசாயம் → கால்நடைத் தீவனம் & அசோலா** பாருங்கள்.",
    },
  },
  {
    id: "tractor-thanjavur", centres: { service: "equipment rental", city: "Thanjavur" }, keys: ["tractor", "rental", "rent", "thanjavur", "டிராக்டர்", "வாடகை", "தஞ்சாவூர்"],
    q: { en: "Tractor rental centres in Thanjavur", ta: "தஞ்சாவூரில் டிராக்டர் வாடகை மையங்கள்" },
    a: {
      en: "Here are the equipment rental centres listed for the Thanjavur area in **Book My Slot**. Call the centre to book a slot — the app shows their hours and phone; prices are per hour or per day as listed.\n\nYou can also see machines that farmers and manufacturers rent out in **Uzhavar Sevai → Buy & sell → Machines for rent**.",
      ta: "தஞ்சாவூர் பகுதிக்கு **Book My Slot**-இல் உள்ள இயந்திர வாடகை மையங்கள் கீழே. நேரம் பதிவு செய்ய மையத்தை அழையுங்கள் — நேரம், தொலைபேசி செயலியில் உள்ளன; கட்டணம் பட்டியலில் உள்ளபடி மணிக்கு அல்லது நாளுக்கு.\n\nவிவசாயிகளும் உற்பத்தியாளர்களும் வாடகைக்கு விடும் இயந்திரங்களை **உழவர் சேவை → வாங்க / விற்க → இயந்திர வாடகை**-இல் பார்க்கலாம்.",
    },
  },
  {
    id: "nv-id", keys: ["namma vivasayee id", "nv id", "nv-id", "register", "sign up", "signup", "ஐடி", "பதிவு"],
    q: { en: "How do I get my Namma Vivasayee ID?", ta: "நம்ம விவசாயி ID எப்படிப் பெறுவது?" },
    a: {
      en: "1. Tap **Login / Sign up → New user? Register**.\n2. Choose your type — **Farmer**, **Manufacturer** or **General user** — and fill in the form.\n3. Enter the 6-digit code sent to your **email and mobile number**.\n\nYour ID is created straight away and shown on **My Profile**: farmers get **NV-XXXXXX**, manufacturers **MF-XXXXXX** and Agri Entrepreneurs **AE-XXXXXX**. It is permanent. New farmer, manufacturer and entrepreneur accounts are checked by Namma Vivasayee before you can post. **General users do not need an ID** — they sign in with their email and a one-time code.\n\nForgot it? On the login page tap **Forgot your Namma Vivasayee ID?** — after a captcha and a code to your email, the ID is shown and emailed to you.",
      ta: "1. **உள்நுழை / பதிவு → புதிய பயனர்? பதிவு செய்** தட்டுங்கள்.\n2. **விவசாயி**, **உற்பத்தியாளர்** அல்லது **பொதுப் பயனர்** தேர்ந்து படிவத்தை நிரப்புங்கள்.\n3. **மின்னஞ்சலுக்கும் மொபைலுக்கும்** வரும் 6 இலக்கக் குறியீட்டை உள்ளிடுங்கள்.\n\nஉங்கள் ID உடனே உருவாகி **என் சுயவிவரம்**-இல் தெரியும்: விவசாயிகளுக்கு **NV-XXXXXX**, உற்பத்தியாளர்களுக்கு **MF-XXXXXX**, வேளாண் தொழில்முனைவோருக்கு **AE-XXXXXX**. இது நிரந்தரம். புதிய விவசாயி, உற்பத்தியாளர், தொழில்முனைவோர் கணக்குகளை நம்ம விவசாயி சரிபார்த்த பிறகே பதிவிட முடியும். **பொதுப் பயனர்களுக்கு ID தேவையில்லை** — மின்னஞ்சலும் ஒருமுறைக் குறியீடும் கொண்டு உள்நுழையலாம்.\n\nமறந்துவிட்டீர்களா? உள்நுழைவுப் பக்கத்தில் **நம்ம விவசாயி ID மறந்துவிட்டதா?** தட்டுங்கள் — கேப்ட்சா, மின்னஞ்சல் குறியீட்டிற்குப் பின் ID காட்டப்பட்டு மின்னஞ்சலிலும் அனுப்பப்படும்.",
    },
  },
  {
    id: "sell", keys: ["sell", "produce", "buyer", "buy", "listing", "விற்க", "விற்பனை", "வாங்க"],
    q: { en: "How can I sell my produce on the app?", ta: "செயலியில் என் விளைபொருளை எப்படி விற்பது?" },
    a: {
      en: "Go to **Uzhavar Sevai → Buy & sell → Post a listing**. Choose *For sale*, add a title, quantity, price, district, your phone number and up to 5 photos. Buyers call or WhatsApp you directly — the app takes no commission.\n\nYou can edit the listing, mark it **sold**, or delete it any time from **My listings**. Check **Market prices** first so you know the going rate.",
      ta: "**உழவர் சேவை → வாங்க / விற்க → விளம்பரம் இடு** செல்லுங்கள். *விற்பனைக்கு* தேர்ந்து தலைப்பு, அளவு, விலை, மாவட்டம், தொலைபேசி எண், 5 வரை புகைப்படங்கள் சேருங்கள். வாங்குபவர்கள் நேரடியாக அழைப்பார்கள் அல்லது வாட்ஸ்அப் செய்வார்கள் — செயலி கமிஷன் எடுப்பதில்லை.\n\n**என் விளம்பரங்கள்**-இல் எப்போது வேண்டுமானாலும் திருத்தலாம், **விற்றது** எனக் குறிக்கலாம் அல்லது நீக்கலாம். முதலில் **சந்தை விலை** பாருங்கள்.",
    },
  },
  {
    id: "prices", keys: ["price", "prices", "market", "rate", "mandi", "விலை", "சந்தை"],
    q: { en: "Where can I see today's market prices?", ta: "இன்றைய சந்தை விலையை எங்கே பார்ப்பது?" },
    a: {
      en: "Open **Uzhavar Sevai → Market prices**. It shows the minimum, maximum and modal (most common) price at major markets such as Koyambedu, Oddanchatram, Mattuthavani and Erode, with the change from the previous day. Filter by district or category, or search a crop in English or Tamil.",
      ta: "**உழவர் சேவை → சந்தை விலை** திறங்கள். கோயம்பேடு, ஒட்டன்சத்திரம், மாட்டுத்தாவணி, ஈரோடு போன்ற முக்கியச் சந்தைகளின் குறைந்த, அதிக, பொது விலையும் முந்தைய நாளிலிருந்து மாற்றமும் தெரியும். மாவட்டம், வகை வாரியாக வடிகட்டலாம் அல்லது பயிர்ப் பெயரைத் தமிழிலும் தேடலாம்.",
    },
  },
  {
    id: "schemes", keys: ["scheme", "schemes", "subsidy", "pm kisan", "insurance", "loan", "திட்டம்", "மானியம்", "காப்பீடு"],
    q: { en: "Which government schemes can I apply for?", ta: "எந்த அரசுத் திட்டங்களுக்கு விண்ணப்பிக்கலாம்?" },
    a: {
      en: "**Uzhavar Sevai → Schemes & subsidies** lists the main ones with who can apply, documents and how to apply:\n- PM-KISAN — ₹6,000 a year in three instalments\n- Crop insurance (PMFBY)\n- Drip & sprinkler subsidy\n- Soil Health Card\n- Kisan Credit Card\n- Solar pumps (PM-KUSUM), farm machinery subsidy, organic farming clusters\n\nTap **Apply / register interest** to send your details to the Namma Vivasayee desk and track the status under **My applications**. Rules change — always confirm with your Agricultural Officer.",
      ta: "**உழவர் சேவை → திட்டங்கள் & மானியங்கள்**-இல் யார் விண்ணப்பிக்கலாம், ஆவணங்கள், முறை உடன் முக்கியத் திட்டங்கள்:\n- பிஎம்-கிசான் — ஆண்டுக்கு ₹6,000, மூன்று தவணைகளில்\n- பயிர்க் காப்பீடு (PMFBY)\n- சொட்டு / தெளிப்பு நீர் மானியம்\n- மண் வள அட்டை\n- கிசான் கடன் அட்டை\n- சூரிய ஒளி பம்ப் (PM-KUSUM), பண்ணை இயந்திர மானியம், இயற்கை வேளாண் குழுமங்கள்\n\n**விண்ணப்பி / ஆர்வம் பதிவு** தட்டி விவரங்களை நம்ம விவசாயி மையத்திற்கு அனுப்பி **என் விண்ணப்பங்கள்**-இல் நிலையைப் பாருங்கள். விதிகள் மாறலாம் — வேளாண் அலுவலரிடம் உறுதி செய்யுங்கள்.",
    },
  },
  {
    id: "weeds", keys: ["weed", "weeds", "weeding", "herbicide", "களை", "களைக்கொல்லி"],
    q: { en: "How do I control weeds in transplanted paddy?", ta: "நடவு நெல்லில் களையை எப்படிக் கட்டுப்படுத்துவது?" },
    a: {
      en: "- Level the field well and keep 2–5 cm of water after transplanting — standing water stops many weeds.\n- **Hand weeding** or a **rotary / cono weeder** at about 20 and 40 days after transplanting (the weeder also aerates the soil, as in SRI).\n- A **pre-emergence herbicide** can be applied within about 3 days of transplanting, mixed with sand and broadcast in standing water — use only a product and dose on the label and keep water in the field for 2–3 days.\n- Keep bunds clean so weed seeds do not spread.\n\nConfirm the herbicide and dose with your Agricultural Officer.",
      ta: "- வயலை நன்கு சமன் செய்து நடவுக்குப் பின் 2–5 செ.மீ நீர் வைத்திருங்கள் — தேங்கிய நீர் பல களைகளைத் தடுக்கும்.\n- நடவுக்குப் பின் சுமார் 20, 40 நாட்களில் **கைக்களை** அல்லது **ரோட்டரி / கோனோ களைக்கருவி** (SRI போல மண்ணுக்கு காற்றோட்டமும் தரும்).\n- நடவுக்குப் பின் சுமார் 3 நாட்களுக்குள் **முளைப்பதற்கு முந்தைய களைக்கொல்லியை** மணலுடன் கலந்து தேங்கிய நீரில் தூவலாம் — லேபிளில் உள்ள பொருள், அளவு மட்டும்; 2–3 நாள் நீர் வடிக்க வேண்டாம்.\n- களை விதைகள் பரவாமல் வரப்புகளைச் சுத்தமாக வைத்திருங்கள்.\n\nகளைக்கொல்லியையும் அளவையும் வேளாண் அலுவலரிடம் உறுதி செய்யுங்கள்.",
    },
  },
  {
    id: "organic-pest", keys: ["organic", "neem", "natural", "pest", "spray", "இயற்கை", "வேப்ப", "பூச்சி"],
    q: { en: "Natural ways to control pests", ta: "பூச்சிகளை இயற்கை முறையில் கட்டுப்படுத்துவது எப்படி?" },
    a: {
      en: "- **Neem seed kernel extract (NSKE 5%)** or neem oil sprays deter many sucking and leaf-eating insects — spray in the evening and repeat after 7–10 days.\n- **Yellow sticky traps** for whiteflies and aphids; **light traps** for moths; **pheromone traps** for specific pests.\n- Grow **border crops** (maize, sorghum) and **trap crops** (marigold in tomato) and keep the field free of weeds.\n- Protect natural enemies — ladybird beetles, spiders, parasitic wasps — by avoiding unnecessary chemical sprays.\n\nRecipes for panchagavya and other sprays are in **Vivasayam → Organic Sprays & Growth Boosters**.",
      ta: "- **வேப்பங்கொட்டைச் சாறு (NSKE 5%)** அல்லது வேப்ப எண்ணெய் தெளிப்பு பல சாறு உறிஞ்சும், இலை உண்ணும் பூச்சிகளை விரட்டும் — மாலையில் தெளித்து 7–10 நாளில் மீண்டும்.\n- வெள்ளை ஈ, அசுவினிக்கு **மஞ்சள் ஒட்டுப்பொறி**; அந்துப்பூச்சிக்கு **விளக்குப்பொறி**; குறிப்பிட்ட பூச்சிகளுக்கு **இனக்கவர்ச்சிப் பொறி**.\n- **வரப்புப் பயிர்** (மக்காச்சோளம், சோளம்), **கவர்ச்சிப் பயிர்** (தக்காளியில் சாமந்தி) வளர்த்து, களையின்றி வைத்திருங்கள்.\n- தேவையற்ற ரசாயனத் தெளிப்பைத் தவிர்த்து பொறிவண்டு, சிலந்தி, ஒட்டுண்ணிக் குளவி போன்ற நன்மை செய்யும் உயிரினங்களைக் காத்திடுங்கள்.\n\nபஞ்சகவ்யா போன்ற தயாரிப்புகள் **விவசாயம் → இயற்கைத் தெளிப்புகள்** பகுதியில் உள்ளன.",
    },
  },
  {
    id: "edit-profile", keys: ["change", "edit", "profile", "phone number", "pan", "aadhaar", "மாற்ற", "திருத்த"],
    q: { en: "How do I change my phone number or other details?", ta: "என் தொலைபேசி எண் அல்லது விவரங்களை எப்படி மாற்றுவது?" },
    a: {
      en: "Open **My Profile → Edit details**. For your safety a one-time code is sent to your mobile number or email first; after you enter it you have 10 minutes to save changes.\n\n**PAN, Aadhaar and your Namma Vivasayee ID are permanent** and cannot be changed. If one of them is wrong, contact us from the **Contact Us** page.",
      ta: "**என் சுயவிவரம் → விவரங்களைத் திருத்து** திறங்கள். பாதுகாப்பிற்காக முதலில் மொபைல் அல்லது மின்னஞ்சலுக்கு ஒருமுறைக் குறியீடு அனுப்பப்படும்; அதை உள்ளிட்ட பின் 10 நிமிடங்களில் மாற்றங்களைச் சேமிக்கலாம்.\n\n**PAN, ஆதார், நம்ம விவசாயி ID நிரந்தரமானவை** — மாற்ற முடியாது. அவற்றில் பிழை இருந்தால் **தொடர்பு கொள்ள** பக்கம் மூலம் எங்களைத் தொடர்புகொள்ளுங்கள்.",
    },
  },
  {
    id: "trending-post", keys: ["video", "post", "upload", "trending", "photo", "வீடியோ", "பதிவேற்ற"],
    q: { en: "How do I post a video on Trending Vivasayee?", ta: "டிரெண்டிங் விவசாயியில் வீடியோ எப்படிப் பதிவிடுவது?" },
    a: {
      en: "Farmers and manufacturers can post from **Trending Vivasayee → Add video or photos**: confirm your Namma Vivasayee ID and the captcha, then add **up to 2 videos of 40 seconds** or **up to 5 photos**, a title and a short description.\n\nYou can **edit the title and description or delete the post** later from **My posts** (the ⋯ menu on your post).",
      ta: "விவசாயிகளும் உற்பத்தியாளர்களும் **டிரெண்டிங் விவசாயி → வீடியோ / புகைப்படம் சேர்** மூலம் பதிவிடலாம்: நம்ம விவசாயி ID, கேப்ட்சா உறுதி செய்து **40 வினாடி வரை 2 வீடியோக்கள்** அல்லது **5 வரை புகைப்படங்கள்**, தலைப்பு, சிறு விவரம் சேருங்கள்.\n\nபின்னர் **என் பதிவுகள்**-இல் (உங்கள் பதிவின் ⋯ மெனு) **தலைப்பு, விவரத்தைத் திருத்தலாம் அல்லது பதிவை நீக்கலாம்**.",
    },
  },
  {
    id: "dam", keys: ["dam", "reservoir", "water level", "mettur", "அணை", "நீர்மட்டம்", "மேட்டூர்"],
    q: { en: "Where can I see dam water levels?", ta: "அணை நீர்மட்டத்தை எங்கே பார்ப்பது?" },
    a: {
      en: "**Vivasayam → Dam Water Level** explains the major reservoirs — Mettur, Vaigai, Bhavanisagar, Amaravathi — their storage and canal release schedules. Daily live levels are published by the Tamil Nadu Water Resources Department; check those before planning a sowing that depends on canal water.",
      ta: "**விவசாயம் → அணை நீர்மட்டம்** பகுதியில் மேட்டூர், வைகை, பவானிசாகர், அமராவதி அணைகளின் கொள்ளளவு, கால்வாய் நீர் திறப்பு விவரங்கள் உள்ளன. தினசரி நேரலை நீர்மட்டத்தைத் தமிழ்நாடு நீர்வளத் துறை வெளியிடுகிறது; கால்வாய் நீரைச் சார்ந்த விதைப்புக்கு முன் அதைப் பாருங்கள்.",
    },
  },
  {
    id: "vaccination", keys: ["vaccine", "vaccination", "cattle", "foot", "mouth", "disease", "தடுப்பூசி", "கோமாரி", "கால்நடை"],
    q: { en: "When should I vaccinate my cattle?", ta: "கால்நடைகளுக்கு எப்போது தடுப்பூசி போடுவது?" },
    a: {
      en: "- **Foot-and-mouth disease (FMD):** every 6 months; the Animal Husbandry Department runs free campaigns — vaccinate before the monsoon.\n- **Haemorrhagic septicaemia (HS)** and **black quarter (BQ):** once a year, before the rains, in areas where they occur.\n- Deworm calves regularly and adult animals 2–3 times a year.\n\nYour nearest veterinary dispensary gives the exact schedule for your area and breed.",
      ta: "- **கோமாரி (கால் வாய் நோய்):** 6 மாதத்திற்கு ஒருமுறை; கால்நடைப் பராமரிப்புத் துறை இலவச முகாம் நடத்துகிறது — பருவமழைக்கு முன் போடுங்கள்.\n- **தொண்டை அடைப்பான் (HS)**, **சப்பை நோய் (BQ):** இவை வரும் பகுதிகளில் மழைக்கு முன் ஆண்டுக்கு ஒருமுறை.\n- கன்றுகளுக்குத் தொடர்ந்து, பெரிய மாடுகளுக்கு ஆண்டுக்கு 2–3 முறை குடற்புழு நீக்கம்.\n\nஉங்கள் பகுதி, இனத்திற்கான சரியான அட்டவணையை அருகிலுள்ள கால்நடை மருந்தகம் தரும்.",
    },
  },
];

import { LANG_CODES } from "../i18n/langs.js";
import { pick } from "../i18n/dict.js";

const norm = (s) => String(s || "").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

/** Finds the default answer for a question: an exact suggested question, or a close keyword match (2+ keywords). */
/** exactOnly: farm-tool requests (subsidies, fertilizer or water for an area, crop plans) only take a ready answer
 *  when the text is exactly one of the suggested questions — otherwise they go to the tools. */
export function matchFaq(text, exactOnly = false) {
  const t = norm(text);
  if (!t) return null;
  const exact = FAQ.find((f) => LANG_CODES.some((l) => norm(pick(f.q, l)) === t));
  if (exact) return exact;
  if (exactOnly) return null;
  let best = null;
  let bestScore = 0;
  for (const f of FAQ) {
    const score = f.keys.reduce((n, k) => n + (t.includes(norm(k)) ? 1 : 0), 0);
    if (score > bestScore) { best = f; bestScore = score; }
  }
  return bestScore >= 2 ? best : null;
}
