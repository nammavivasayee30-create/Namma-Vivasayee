const defaultData = {
  thirukkurals: [
    {
      kuralNo: 1031,
      ta: {
        line1: "சுழன்றும்ஏர்ப் பின்னது உலகம் அதனால்",
        line2: "உழந்தும் உழவே தலை.",
        porul: "பல தொழில்களால் உலகம் சுழன்று இயங்கினாலும், அது உழவுத் தொழிலின் பின்னால்தான் இயங்க வேண்டும்; அதனால் எத்துணை வருந்தினாலும் உழவுத் தொழிலே தலையாயது."
      },
      en: {
        verse: "Though moving round, the world follows the plow; thus, despite all hardships, farming is supreme.",
        meaning: "Agriculture is the foundation that sustains the entire world."
      }
    },
    {
      kuralNo: 1032,
      ta: {
        line1: "உழுவார் உலகத்தார்க்கு ஆணிஅஃது ஆற்றாது",
        line2: "எழுவாரை எல்லாம் பொறுத்து.",
        porul: "உழவு செய்ய இயலாமல் வாழும் பிற தொழில் செய்வோர் எல்லாரையும் தாங்கி நிற்பதால், உழவர்களே இந்த உலகத்திற்கு அச்சாணி ஆவர்."
      },
      en: {
        verse: "Farmers are the axle-pin of the world, supporting all other workers who cannot till the soil.",
        meaning: "Farmers are the backbone that upholds the entire humanity."
      }
    },
    {
      kuralNo: 1033,
      ta: {
        line1: "உழுதுண்டு வாழ்வாரே வாழ்வார்மற் றெல்லாம்",
        line2: "தொழுதுண்டு பின்செல் பவர்.",
        porul: "உழவுத் தொழில் செய்து அதனால் வரும் பயனை உண்டு வாழ்பவர்களே சுதந்திரமாக வாழ்பவர்கள்; மற்றவர் எல்லாரும் பிறரை வணங்கி உணவு பெற்று வாழ்பவர்கள்."
      },
      en: {
        verse: "Those who live by tilling live freely; all others bow down to beg their sustenance.",
        meaning: "True independence and dignity belong to the cultivator."
      }
    }
  ],
  bookingServices: [
    {
      id: "equipment-rental",
      icon: "🚜",
      image: "images/machinery.jpg",
      en: {
        title: "Farming Equipment Rental",
        description: "Rent tractors, rotavators, harvesters, tillers, power sprayers and more at affordable daily/hourly rates."
      },
      ta: {
        title: "விவசாய கருவிகள் வாடகை",
        description: "டிராக்டர், ரோட்டவேட்டர், அறுவடை இயந்திரம், பவர் ஸ்பிரேயர் போன்றவற்றை மலிவான தினசரி/மணி நேர வாடகையில் பெறுங்கள்."
      },
      listings: [
        {
          en: { name: "Sri Lakshmi Tractor Rental", address: "Thanjavur Main Road, Kumbakonam", phone: "94421 55678", timing: "6:00 AM - 8:00 PM", services: "Tractor (₹800/hr), Rotavator (₹1200/hr), Cage Wheel (₹500/day)" },
          ta: { name: "ஸ்ரீ லக்ஷ்மி டிராக்டர் வாடகை", address: "தஞ்சாவூர் மெயின் ரோடு, கும்பகோணம்", phone: "94421 55678", timing: "காலை 6:00 - இரவு 8:00", services: "டிராக்டர் (₹800/மணி), ரோட்டவேட்டர் (₹1200/மணி), கேஜ் வீல் (₹500/நாள்)" }
        },
        {
          en: { name: "KVK Farm Machinery Hub", address: "Krishi Vigyan Kendra, Tindivanam, Villupuram", phone: "04147-252 100", timing: "8:00 AM - 5:00 PM (Mon-Sat)", services: "Power Tiller (₹600/hr), Paddy Transplanter (₹1500/hr), Drum Seeder (₹400/day)" },
          ta: { name: "KVK பண்ணை இயந்திர மையம்", address: "கிருஷி விக்யான் கேந்திரா, திண்டிவனம், விழுப்புரம்", phone: "04147-252 100", timing: "காலை 8:00 - மாலை 5:00 (திங்கள்-சனி)", services: "பவர் டில்லர் (₹600/மணி), நெல் நடவு இயந்திரம் (₹1500/மணி), ட்ரம் சீடர் (₹400/நாள்)" }
        },
        {
          en: { name: "Agri Machinery Rental Centre (TNAU)", address: "TNAU Campus, Coimbatore", phone: "0422-661 1271", timing: "9:00 AM - 5:00 PM", services: "Mini Tractor, Brush Cutter (₹300/day), Power Weeder (₹450/day), Reaper (₹1000/hr)" },
          ta: { name: "வேளாண் இயந்திர வாடகை மையம் (TNAU)", address: "TNAU வளாகம், கோயம்புத்தூர்", phone: "0422-661 1271", timing: "காலை 9:00 - மாலை 5:00", services: "மினி டிராக்டர், புதர் அரிவாள் (₹300/நாள்), பவர் வீடர் (₹450/நாள்), அறுவடை இயந்திரம் (₹1000/மணி)" }
        },
        {
          en: { name: "Annai Agri Implements", address: "Bypass Road, Trichy", phone: "93443 67890", timing: "7:00 AM - 7:00 PM", services: "Combined Harvester (₹2500/hr), Laser Leveller (₹3000/hr), Baler (₹2000/hr)" },
          ta: { name: "அன்னை வேளாண் கருவிகள்", address: "பைபாஸ் ரோடு, திருச்சி", phone: "93443 67890", timing: "காலை 7:00 - மாலை 7:00", services: "கம்பைன்ட் ஹார்வெஸ்டர் (₹2500/மணி), லேசர் லெவல்லர் (₹3000/மணி), பேலர் (₹2000/மணி)" }
        },
        {
          en: { name: "Green Field Rentals", address: "NH44, Vellore District", phone: "87540 12345", timing: "6:30 AM - 7:30 PM", services: "JCB (₹1500/hr), Earth Mover, Boom Sprayer (₹800/hr), Seed Drill (₹600/hr)" },
          ta: { name: "கிரீன் ஃபீல்ட் வாடகைகள்", address: "NH44, வேலூர் மாவட்டம்", phone: "87540 12345", timing: "காலை 6:30 - மாலை 7:30", services: "JCB (₹1500/மணி), எர்த் மூவர், பூம் ஸ்பிரேயர் (₹800/மணி), சீட் ட்ரில் (₹600/மணி)" }
        }
      ]
    },
    {
      id: "seed-shops",
      icon: "🌱",
      image: "images/seeds.jpg",
      en: {
        title: "Seed Selling Shops & Centres",
        description: "Government certified seed outlets, private hybrid/organic seed dealers across Tamil Nadu."
      },
      ta: {
        title: "விதை விற்பனை நிலையங்கள்",
        description: "அரசு சான்றிதழ் பெற்ற விதை விற்பனைக் கடைகள், தனியார் ஹைபிரிட்/இயற்கை விதை விநியோகஸ்தர்கள்."
      },
      listings: [
        {
          en: { name: "TNAU Seed Centre", address: "Tamil Nadu Agricultural University, Coimbatore - 641003", phone: "0422-661 1293", timing: "10:00 AM - 4:00 PM (Mon-Fri)", services: "Certified paddy seeds (ADT 43, CO 51), Vegetable seeds, Pulse seeds, Oilseed varieties" },
          ta: { name: "TNAU விதை விற்பனை மையம்", address: "தமிழ்நாடு வேளாண்மை பல்கலைக்கழகம், கோயம்புத்தூர் - 641003", phone: "0422-661 1293", timing: "காலை 10:00 - மாலை 4:00 (திங்கள்-வெள்ளி)", services: "சான்றிதழ் நெல் விதைகள் (ADT 43, CO 51), காய்கறி விதைகள், பயறு வகைகள், எண்ணெய் வித்துக்கள்" }
        },
        {
          en: { name: "Government Seed Farm", address: "Aduthurai, Thanjavur District", phone: "04374-241 333", timing: "9:00 AM - 5:00 PM", services: "Foundation seeds, Certified rice & millet seeds, Pulse seeds at subsidized rates" },
          ta: { name: "அரசு விதைப் பண்ணை", address: "ஆடுதுறை, தஞ்சாவூர் மாவட்டம்", phone: "04374-241 333", timing: "காலை 9:00 - மாலை 5:00", services: "அடிப்படை விதைகள், சான்றிதழ் நெல் & சிறுதானிய விதைகள், மானிய விலையில் பயறு விதைகள்" }
        },
        {
          en: { name: "National Seeds Corporation (NSC)", address: "NSC Outlet, Nandanam, Chennai - 600035", phone: "044-2432 0710", timing: "9:30 AM - 5:30 PM", services: "Hybrid vegetable seeds, Wheat, Maize, Sunflower, Fodder grass seeds" },
          ta: { name: "தேசிய விதை நிறுவனம் (NSC)", address: "NSC கடை, நந்தனம், சென்னை - 600035", phone: "044-2432 0710", timing: "காலை 9:30 - மாலை 5:30", services: "ஹைபிரிட் காய்கறி விதைகள், கோதுமை, மக்காச்சோளம், சூரியகாந்தி, தீவன புல் விதைகள்" }
        },
        {
          en: { name: "Rasi Seeds Dealer", address: "Market Road, Attur, Salem District", phone: "95660 44321", timing: "8:00 AM - 7:00 PM", services: "Rasi hybrid seeds (Cotton, Maize, Sunflower, Vegetables), Syngenta, Bayer seeds" },
          ta: { name: "ராசி சீட்ஸ் டீலர்", address: "மார்க்கெட் ரோடு, ஆத்தூர், சேலம் மாவட்டம்", phone: "95660 44321", timing: "காலை 8:00 - மாலை 7:00", services: "ராசி ஹைபிரிட் விதைகள் (பருத்தி, மக்காச்சோளம், சூரியகாந்தி, காய்கறிகள்), சிஜென்டா, பேயர் விதைகள்" }
        },
        {
          en: { name: "Organic Heritage Seed Bank", address: "Thiruvannamalai, Near Girivalam Path", phone: "89039 78654", timing: "9:00 AM - 6:00 PM", services: "Traditional rice (Mappillai Samba, Karunguruvai, Kattuyanam), Native vegetable seeds, Millets" },
          ta: { name: "இயற்கை பாரம்பரிய விதை வங்கி", address: "திருவண்ணாமலை, கிரிவலப் பாதை அருகில்", phone: "89039 78654", timing: "காலை 9:00 - மாலை 6:00", services: "பாரம்பரிய நெல் (மாப்பிள்ளை சம்பா, கருங்குறுவை, கட்டுயானம்), நாட்டு காய்கறி விதைகள், சிறுதானியங்கள்" }
        }
      ]
    },
    {
      id: "soil-testing",
      icon: "🔬",
      image: "images/soildisease.jpg",
      en: {
        title: "Soil Testing Labs",
        description: "Get your soil tested for NPK, pH, EC, micro-nutrients. Free service at government labs."
      },
      ta: {
        title: "மண் பரிசோதனை நிலையங்கள்",
        description: "NPK, pH, EC, நுண்ணூட்ட சத்துக்களுக்கு மண் பரிசோதனை செய்யுங்கள். அரசு ஆய்வகங்களில் இலவச சேவை."
      },
      listings: [
        {
          en: { name: "District Soil Testing Lab", address: "Collectorate Campus, Thanjavur", phone: "04362-230 455", timing: "10:00 AM - 5:00 PM (Mon-Fri)", services: "FREE soil test: pH, EC, NPK, Organic Carbon, Zinc, Iron, Boron. Report in 7-10 days. Bring 500g soil sample." },
          ta: { name: "மாவட்ட மண் பரிசோதனை ஆய்வகம்", address: "மாவட்ட ஆட்சியர் அலுவலகம் வளாகம், தஞ்சாவூர்", phone: "04362-230 455", timing: "காலை 10:00 - மாலை 5:00 (திங்கள்-வெள்ளி)", services: "இலவச மண் பரிசோதனை: pH, EC, NPK, கரிமச்சத்து, துத்தநாகம், இரும்பு, போரான். 7-10 நாட்களில் அறிக்கை. 500 கிராம் மண் மாதிரி கொண்டு வரவும்." }
        },
        {
          en: { name: "TNAU Soil & Water Testing Lab", address: "TNAU, Coimbatore", phone: "0422-661 1294", timing: "9:00 AM - 4:30 PM", services: "Detailed analysis: NPK, pH, EC, Micronutrients (Fe, Zn, Cu, Mn, B), Water quality test. ₹50/sample." },
          ta: { name: "TNAU மண் & நீர் பரிசோதனை ஆய்வகம்", address: "TNAU, கோயம்புத்தூர்", phone: "0422-661 1294", timing: "காலை 9:00 - மாலை 4:30", services: "விரிவான பகுப்பாய்வு: NPK, pH, EC, நுண்ணூட்டங்கள் (இரும்பு, துத்தநாகம், தாமிரம், மாங்கனீஸ், போரான்), நீர் தர பரிசோதனை. ₹50/மாதிரி." }
        },
        {
          en: { name: "KVK Soil Health Card Centre", address: "Krishi Vigyan Kendra, Kattupakkam, Kancheepuram", phone: "044-2747 2636", timing: "9:30 AM - 5:00 PM", services: "Soil Health Card (FREE for farmers), GPS-based sampling, Fertilizer recommendation, Lime requirement test" },
          ta: { name: "KVK மண் ஆரோக்கிய அட்டை மையம்", address: "கிருஷி விக்யான் கேந்திரா, காட்டுப்பாக்கம், காஞ்சிபுரம்", phone: "044-2747 2636", timing: "காலை 9:30 - மாலை 5:00", services: "மண் ஆரோக்கிய அட்டை (விவசாயிகளுக்கு இலவசம்), GPS அடிப்படையில் மாதிரி சேகரிப்பு, உர பரிந்துரை, சுண்ணாம்பு தேவை பரிசோதனை" }
        }
      ]
    },
    {
      id: "fertilizer-shops",
      icon: "🧪",
      image: "images/fertilizers.jpg",
      en: {
        title: "Fertilizer & Pesticide Shops",
        description: "Licensed dealers for chemical fertilizers, bio-fertilizers, organic manures and plant protection chemicals."
      },
      ta: {
        title: "உரம் & பூச்சிக்கொல்லி கடைகள்",
        description: "ரசாயன உரங்கள், உயிர் உரங்கள், இயற்கை உரங்கள் மற்றும் பயிர்ப் பாதுகாப்பு ரசாயனங்களுக்கான உரிமம் பெற்ற விநியோகஸ்தர்கள்."
      },
      listings: [
        {
          en: { name: "TANFERT (TN Govt Fertilizer Depot)", address: "Available in all District Headquarters", phone: "044-2538 8686 (Head Office)", timing: "9:00 AM - 5:30 PM", services: "Subsidized Urea (₹266/45kg), DAP (₹1350/50kg), MOP (₹800/50kg), Complex fertilizers" },
          ta: { name: "TANFERT (தமிழ்நாடு அரசு உர கிடங்கு)", address: "அனைத்து மாவட்ட தலைமையகங்களிலும் உள்ளது", phone: "044-2538 8686 (தலைமை அலுவலகம்)", timing: "காலை 9:00 - மாலை 5:30", services: "மானிய விலை யூரியா (₹266/45கிலோ), DAP (₹1350/50கிலோ), MOP (₹800/50கிலோ), கலப்பு உரங்கள்" }
        },
        {
          en: { name: "Amma Bio Organics", address: "Perundurai Road, Erode", phone: "97898 45612", timing: "8:00 AM - 8:00 PM", services: "Vermicompost (₹8/kg), Neem Cake (₹15/kg), Panchagavya, Jeevamirtham starter kits, Trichoderma, Pseudomonas" },
          ta: { name: "அம்மா பயோ ஆர்கானிக்ஸ்", address: "பெருந்துறை ரோடு, ஈரோடு", phone: "97898 45612", timing: "காலை 8:00 - இரவு 8:00", services: "மண்புழு உரம் (₹8/கிலோ), வேப்பம் புண்ணாக்கு (₹15/கிலோ), பஞ்சகவ்யா, ஜீவாமிர்தம் ஸ்டார்ட்டர் கிட்கள், டிரைகோடெர்மா, சூடோமோனாஸ்" }
        },
        {
          en: { name: "Velan Agro Chemicals", address: "Karur Main Road, Dindigul", phone: "90430 77689", timing: "7:30 AM - 7:30 PM", services: "All branded pesticides (Syngenta, Bayer, UPL, Dhanuka), Micronutrient sprays, Growth regulators" },
          ta: { name: "வேலன் அக்ரோ கெமிக்கல்ஸ்", address: "கரூர் மெயின் ரோடு, திண்டுக்கல்", phone: "90430 77689", timing: "காலை 7:30 - மாலை 7:30", services: "அனைத்து பிராண்ட் பூச்சிக்கொல்லிகள் (சிஜென்டா, பேயர், UPL, தனுகா), நுண்ணூட்ட ஸ்பிரேகள், வளர்ச்சி ஊக்கிகள்" }
        }
      ]
    },
    {
      id: "organic-shops",
      icon: "🌿",
      image: "images/organic.jpg",
      en: {
        title: "Organic Product Shops",
        description: "Certified organic produce, cold-pressed oils, natural honey, herbal products and organic groceries."
      },
      ta: {
        title: "இயற்கை பொருள் கடைகள்",
        description: "சான்றிதழ் பெற்ற இயற்கை விளைபொருட்கள், மரச்செக்கு எண்ணெய்கள், இயற்கை தேன், மூலிகை பொருட்கள் மற்றும் இயற்கை மளிகை."
      },
      listings: [
        {
          en: { name: "Naam Organic Shop (Nammalvar Trust)", address: "Multiple branches - Chennai, Coimbatore, Madurai, Trichy", phone: "97909 97909", timing: "9:00 AM - 9:00 PM", services: "Organic rice, millets, cold-pressed oils (sesame, coconut, groundnut), jaggery, honey, herbal soaps, organic spices" },
          ta: { name: "நாம் ஆர்கானிக் ஷாப் (நம்மாழ்வார் அறக்கட்டளை)", address: "பல கிளைகள் - சென்னை, கோவை, மதுரை, திருச்சி", phone: "97909 97909", timing: "காலை 9:00 - இரவு 9:00", services: "இயற்கை அரிசி, சிறுதானியங்கள், மரச்செக்கு எண்ணெய்கள் (நல்லெண்ணெய், தேங்காய், நிலக்கடலை), வெல்லம், தேன், மூலிகை சோப்புகள், இயற்கை மசாலா" }
        },
        {
          en: { name: "Auroville Farm Fresh", address: "Auroville, Villupuram District", phone: "0413-262 2168", timing: "8:30 AM - 5:30 PM", services: "Organic fruits, vegetables, dairy, cheese, bread, spirulina, moringa powder, herbal teas" },
          ta: { name: "ஆரோவில் ஃபார்ம் ஃப்ரெஷ்", address: "ஆரோவில், விழுப்புரம் மாவட்டம்", phone: "0413-262 2168", timing: "காலை 8:30 - மாலை 5:30", services: "இயற்கை பழங்கள், காய்கறிகள், பால் பொருட்கள், சீஸ், ரொட்டி, ஸ்பிருலினா, முருங்கை தூள், மூலிகை தேநீர்" }
        },
        {
          en: { name: "Shastha Organic Farm Store", address: "OMR, Thoraipakkam, Chennai", phone: "93810 54321", timing: "10:00 AM - 8:00 PM", services: "PGS certified organic grocery, traditional rice varieties, palm jaggery, native cow A2 milk products" },
          ta: { name: "சாஸ்தா ஆர்கானிக் பார்ம் ஸ்டோர்", address: "OMR, தோரைப்பாக்கம், சென்னை", phone: "93810 54321", timing: "காலை 10:00 - இரவு 8:00", services: "PGS சான்றிதழ் இயற்கை மளிகை, பாரம்பரிய நெல் ரகங்கள், பனை வெல்லம், நாட்டு பசு A2 பால் பொருட்கள்" }
        }
      ]
    },
    {
      id: "agri-consultants",
      icon: "👨‍🌾",
      image: "images/education.jpg",
      en: {
        title: "Agriculture Consultants & Helplines",
        description: "Expert advisory services, Kisan Call Centre, ATMA services and agronomist consultations."
      },
      ta: {
        title: "வேளாண் ஆலோசகர்கள் & உதவி எண்கள்",
        description: "நிபுணர் ஆலோசனை சேவைகள், கிசான் அழைப்பு மையம், ATMA சேவைகள் மற்றும் வேளாண் விஞ்ஞானி ஆலோசனைகள்."
      },
      listings: [
        {
          en: { name: "Kisan Call Centre (Toll Free)", address: "Government of India, Ministry of Agriculture", phone: "1800-180-1551", timing: "6:00 AM - 10:00 PM (All days)", services: "FREE expert advice in Tamil for crop issues, pest/disease identification, fertilizer recommendation, scheme info, market price" },
          ta: { name: "கிசான் அழைப்பு மையம் (கட்டணமின்றி)", address: "இந்திய அரசு, வேளாண்மை அமைச்சகம்", phone: "1800-180-1551", timing: "காலை 6:00 - இரவு 10:00 (அனைத்து நாட்களும்)", services: "தமிழில் இலவச நிபுணர் ஆலோசனை - பயிர் பிரச்சனைகள், பூச்சி/நோய் அடையாளம், உர பரிந்துரை, திட்ட தகவல், சந்தை விலை" }
        },
        {
          en: { name: "UZHAVAN App Support (TN Govt)", address: "TN Agriculture Department", phone: "044-2853 5550", timing: "9:00 AM - 6:00 PM (Mon-Sat)", services: "UZHAVAN app registration help, subsidy status, crop insurance claim, soil health card request" },
          ta: { name: "உழவன் ஆப் ஆதரவு (தமிழ்நாடு அரசு)", address: "தமிழ்நாடு வேளாண்மைத் துறை", phone: "044-2853 5550", timing: "காலை 9:00 - மாலை 6:00 (திங்கள்-சனி)", services: "உழவன் ஆப் பதிவு உதவி, மானிய நிலை, பயிர் காப்பீடு கோரிக்கை, மண் ஆரோக்கிய அட்டை கோரிக்கை" }
        },
        {
          en: { name: "ATMA (Agricultural Technology Mgmt Agency)", address: "Available at every District", phone: "Contact District Agriculture Officer", timing: "10:00 AM - 5:00 PM", services: "Free field visits by Block Technology Manager (BTM), Farmer training, Demo plot setup, FPO formation help" },
          ta: { name: "ATMA (வேளாண் தொழில்நுட்ப மேலாண்மை முகமை)", address: "ஒவ்வொரு மாவட்டத்திலும் உள்ளது", phone: "மாவட்ட வேளாண் அலுவலரைத் தொடர்பு கொள்ளவும்", timing: "காலை 10:00 - மாலை 5:00", services: "தொகுதி தொழில்நுட்ப மேலாளர் (BTM) இலவச கள வருகை, விவசாயி பயிற்சி, ஆர்ப்பாட்ட வயல் அமைப்பு, FPO அமைப்பு உதவி" }
        }
      ]
    },
    {
      id: "cold-storage",
      icon: "❄️",
      image: "images/market.jpg",
      en: {
        title: "Cold Storage & Warehouse",
        description: "Store your produce safely in cold storage facilities and government warehouses at low cost."
      },
      ta: {
        title: "குளிர்பதன கிடங்கு & கிடங்கு",
        description: "உங்கள் விளைபொருட்களை குளிர்பதன கிடங்குகள் மற்றும் அரசு கிடங்குகளில் குறைந்த செலவில் பாதுகாப்பாக சேமியுங்கள்."
      },
      listings: [
        {
          en: { name: "TNCSC Warehouse (Civil Supplies)", address: "Available in all Districts", phone: "044-2852 0987", timing: "9:00 AM - 5:00 PM", services: "Paddy storage (₹0.42/quintal/day), Grain cleaning, Scientific storage with pest control, Warehouse receipt for bank loan" },
          ta: { name: "TNCSC கிடங்கு (குடிமைப் பொருள் வழங்கல்)", address: "அனைத்து மாவட்டங்களிலும் உள்ளது", phone: "044-2852 0987", timing: "காலை 9:00 - மாலை 5:00", services: "நெல் சேமிப்பு (₹0.42/குவிண்டால்/நாள்), தானிய சுத்தம், பூச்சிக் கட்டுப்பாட்டுடன் அறிவியல் பூர்வ சேமிப்பு, வங்கி கடனுக்கான கிடங்கு ரசீது" }
        },
        {
          en: { name: "Horticulture Cold Storage", address: "TANHODA, Hosur Road, Krishnagiri", phone: "04343-232 150", timing: "24/7", services: "Fruits & Vegetables cold storage (2-8°C), Banana ripening chambers, Mango pre-cooling, Rates: ₹1.5/kg/month" },
          ta: { name: "தோட்டக்கலை குளிர்பதன கிடங்கு", address: "TANHODA, ஓசூர் ரோடு, கிருஷ்ணகிரி", phone: "04343-232 150", timing: "24 மணி நேரமும்", services: "பழம் & காய்கறி குளிர்பதனம் (2-8°C), வாழைப்பழம் பழுக்க வைக்கும் அறை, மாம்பழ முன்-குளிர்வித்தல், கட்டணம்: ₹1.5/கிலோ/மாதம்" }
        }
      ]
    },
    {
      id: "market-yard",
      icon: "🏪",
      image: "images/market.jpg",
      en: {
        title: "Uzhavar Sandhai & Market Yards",
        description: "Direct farmer-to-consumer markets and regulated market yards for fair pricing."
      },
      ta: {
        title: "உழவர் சந்தை & மார்க்கெட் யார்டுகள்",
        description: "நியாயமான விலைக்கான நேரடி விவசாயி-நுகர்வோர் சந்தைகள் மற்றும் ஒழுங்குபடுத்தப்பட்ட சந்தை முற்றங்கள்."
      },
      listings: [
        {
          en: { name: "Uzhavar Sandhai (Farmer Market)", address: "150+ locations across Tamil Nadu", phone: "1800-425-1661 (Toll Free)", timing: "6:00 AM - 1:00 PM (Daily)", services: "Direct selling by farmers - no middlemen, fresh vegetables, fruits, flowers. Stall allotment: Contact District Horticulture Officer" },
          ta: { name: "உழவர் சந்தை", address: "தமிழ்நாடு முழுவதும் 150+ இடங்களில்", phone: "1800-425-1661 (கட்டணமின்றி)", timing: "காலை 6:00 - மதியம் 1:00 (தினமும்)", services: "விவசாயிகள் நேரடி விற்பனை - இடைத்தரகர் இல்லை, புதிய காய்கறிகள், பழங்கள், பூக்கள். கடை ஒதுக்கீடு: மாவட்ட தோட்டக்கலை அலுவலரைத் தொடர்பு கொள்ளவும்" }
        },
        {
          en: { name: "Koyambedu Wholesale Market (CMMDA)", address: "Koyambedu, Chennai - 600107", phone: "044-2471 3959", timing: "2:00 AM - 12:00 PM", services: "Asia's largest perishable goods market. Fruits, Vegetables, Flowers wholesale. Daily arrival: 3000+ tonnes" },
          ta: { name: "கோயம்பேடு மொத்த விற்பனை சந்தை (CMMDA)", address: "கோயம்பேடு, சென்னை - 600107", phone: "044-2471 3959", timing: "அதிகாலை 2:00 - நண்பகல் 12:00", services: "ஆசியாவின் மிகப்பெரிய அழுகும் பொருட்கள் சந்தை. பழங்கள், காய்கறிகள், பூக்கள் மொத்த விற்பனை. தினசரி வருகை: 3000+ டன்" }
        },
        {
          en: { name: "e-NAM (Electronic National Agriculture Market)", address: "Online Platform - enam.gov.in", phone: "1800-270-0224", timing: "Online 24/7", services: "Online mandi trading, transparent bidding, direct payment to farmer's bank account, 585+ mandis connected nationwide" },
          ta: { name: "e-NAM (மின்னணு தேசிய வேளாண் சந்தை)", address: "ஆன்லைன் தளம் - enam.gov.in", phone: "1800-270-0224", timing: "ஆன்லைன் 24/7", services: "ஆன்லைன் மண்டி வர்த்தகம், வெளிப்படையான ஏலம், விவசாயியின் வங்கி கணக்கில் நேரடி பணம், நாடு முழுவதும் 585+ மண்டிகள் இணைப்பு" }
        }
      ]
    }
  ],
  gallerySlides: [
    {
      image: "images/slider1.jpg",
      tag: "விவசாயம் / Agriculture",
      ta: {
        title: "பசுமை நிறைந்த விளைநிலங்கள்",
        sub: "தமிழ்நாட்டின் பாரம்பரிய நெல் மற்றும் பயிர் சாகுபடி நுட்பங்கள்"
      },
      en: {
        title: "Lush Green Paddy Fields",
        sub: "Traditional Tamil Nadu rice & crop cultivation practices"
      }
    },
    {
      image: "images/slider_plantdiseases.jpg",
      tag: "பயிர் மருத்துவம் / Crop Clinic",
      ta: {
        title: "பயிர் நோய்கள் & நேரடி தீர்வுகள்",
        sub: "இலைக்கருகல், சாம்பல் நோய், இலைசுருட்டு மற்றும் வேரழுகல் நோய்களுக்கான இயற்கை & இரசாயன தீர்வுகள்"
      },
      en: {
        title: "Plant Diseases & Remedies",
        sub: "Accurate diagnostics and cures for Blight, Powdery Mildew, Leaf Curl & Wilt"
      }
    },
    {
      image: "images/slider_eatingseeds.jpg",
      tag: "சூப்பர்ஃபுட்ஸ் / Superfoods",
      ta: {
        title: "உண்ணக்கூடிய விதைகள் & ஊட்டச்சத்து",
        sub: "சியா, ஆளி, பூசணி, எள், சப்ஜா விதைகள் - நோய் எதிர்ப்பு சக்தி மற்றும் ஆரோக்கியம்"
      },
      en: {
        title: "Edible Seeds & Superfoods",
        sub: "Chia, flax, pumpkin, sesame & sabja seeds for peak immunity and heart health"
      }
    },
    {
      image: "images/slider_homeplants.jpg",
      tag: "வீட்டுத் தோட்டம் / Home Garden",
      ta: {
        title: "வீட்டுச் செடிகள் & மாடித்தோட்டம் வழிகாட்டி",
        sub: "காற்றைத் தூய்மைப்படுத்தும் இன்டோர் செடிகள், பால்கனி தோட்டம் & மூலிகை வளர்ப்பு"
      },
      en: {
        title: "Home Plants & Balcony Garden",
        sub: "Top air-purifying indoor plants, terrace vegetable grow bags & herbal pots"
      }
    },
    {
      image: "images/slider_feed.jpg",
      tag: "கால்நடை தீவனம் / Livestock Feeds",
      ta: {
        title: "பசுந்தீவனம் & அசோலா புரட்சி",
        sub: "கோ-5 சூப்பர் நேப்பியர், அசோலா & சைலேஜ் மூலம் பால் உற்பத்தி பெருக்கம்"
      },
      en: {
        title: "Green Fodder & Azolla Power",
        sub: "Super Napier Co-5, Azolla & Silage to maximize dairy milk yield"
      }
    },
    {
      image: "images/machinery.jpg",
      tag: "தொழில்நுட்பம் / Smart Agri",
      ta: {
        title: "விவசாய ட்ரோன்கள் & நவீன பண்ணை",
        sub: "10 நிமிடங்களில் 1 ஏக்கர் மருந்து தெளிப்பு & IoT சொட்டு நீர் பாசனம்"
      },
      en: {
        title: "Agri Drones & Precision Farming",
        sub: "Fast 1-acre drone spraying & smart automated sensor irrigation"
      }
    },
    {
      image: "images/slider2.jpg",
      tag: "இயற்கை வழி / Organic Care",
      ta: {
        title: "நஞ்சில்லா இயற்கை பூச்சி விரட்டிகள்",
        sub: "3G கரைசல், ஐந்திலை சாறு, மீன் அமிலம் & பஞ்சகவ்யா முறை"
      },
      en: {
        title: "100% Organic Biopesticides",
        sub: "Herbal 3G extract, 5-leaf repellent, Fish Amino Acid & Panchagavya"
      }
    },
    {
      image: "images/slider3.jpg",
      tag: "அறுவடை / Harvest",
      ta: {
        title: "பொன்னான அறுவடை & நேரடி சந்தை",
        sub: "உழவர் சந்தை நேரடி விற்பனை மூலம் விவசாயிகளுக்கு 100% முழு லாபம்"
      },
      en: {
        title: "Golden Bountiful Harvest",
        sub: "Direct Uzhavar Sandhai trading and MSP farmer procurement"
      }
    }
  ],
  categories: [
    {
      id: "farming",
      image: "images/farming.webp",
      en: { 
        title: "Farming",
        description: "Comprehensive guide on paddy, traditional heritage rice, millets, sugarcane, cotton, coconut & groundnut cultivation."
      },
      ta: { 
        title: "வேளாண்மை",
        description: "நெல், பாரம்பரிய நெல் ரகங்கள், சிறுதானியங்கள், கரும்பு, நிலக்கடலை, பருத்தி, தென்னை சாகுபடி நுணுக்கங்கள் மற்றும் வழிகாட்டி."
      }
    },
    {
      id: "plantdiseases",
      image: "images/plantdiseases.jpg",
      en: { 
        title: "Plant Diseases & Remedies",
        description: "Identification, symptoms, prevention and authentic cure for Blight, Powdery Mildew, Leaf Curl, Wilt, Anthracnose & Rust."
      },
      ta: { 
        title: "பயிர் நோய்கள் & தீர்வுகள்",
        description: "இலைக்கருகல் நோய், சாம்பல் நோய், இலை சுருட்டு வைரஸ், அந்த்ராக்னோஸ், பாக்டீரியா வாடல் மற்றும் வேரழுகல் நோய்களுக்கான எளிய சிகிச்சைகள்."
      }
    },
    {
      id: "eatingseeds",
      image: "images/eatingseeds.jpg",
      en: { 
        title: "Edible Seeds & Superfoods",
        description: "Nutritional powerhouses: Chia seeds, Flax, Pumpkin, Sunflower, Sesame, Moringa, Sabja & Sprouted superfoods for health & wellness."
      },
      ta: { 
        title: "உண்ணக்கூடிய விதைகள்",
        description: "சியா விதைகள், ஆளி விதை, பூசணி விதை, எள், சூரியகாந்தி, வெந்தயம், முருங்கை விதை, சப்ஜா & முளைகட்டிய தானியங்கள் - நன்மைகள் & உட்கொள்ளும் முறை."
      }
    },
    {
      id: "homeplants",
      image: "images/homeplants.jpg",
      en: { 
        title: "Home Plants & Balcony Garden",
        description: "Best indoor air-purifying plants, terrace organic vegetable kit, home medicinal herb pots, microgreens and balcony flower care."
      },
      ta: { 
        title: "வீட்டுச் செடிகள் & மாடித்தோட்டம்",
        description: "காற்றைத் தூய்மைப்படுத்தும் இன்டோர் செடிகள் (Snake Plant, Money Plant), மாடித்தோட்டம் காய்கறி கிட், வீட்டு மூலிகைகள் மற்றும் மைக்ரோகிரீன்ஸ்."
      }
    },
    {
      id: "soildisease",
      image: "images/soildisease.jpg",
      en: { 
        title: "Soil Diseases & Land Solutions",
        description: "Saline/alkaline soil reclamation, acid soil liming, root-knot nematodes, soil-borne fungal rot cures and micronutrient deficiency fixes."
      },
      ta: { 
        title: "நில நோய்கள் & தீர்வுகள்",
        description: "களர் உவர் நில சீர்திருத்தம், அமில மண் சுண்ணமிடுதல், நூற்புழு & வேரழுகல் நோய் தீர்வுகள், நுண்ணூட்டச் சத்து குறைபாடுகள் & மண் பரிசோதனை."
      }
    },
    {
      id: "animalfeed",
      image: "images/animalfeed.jpg",
      en: { 
        title: "Livestock Feeds & Azolla",
        description: "Super Napier (Co-5), Velimasal, protein-rich Azolla, urea straw enrichment, 100kg concentrate formulation, hydroponics & summer silage."
      },
      ta: { 
        title: "தீவன மேலாண்மை & அசோலா",
        description: "சூப்பர் நேப்பியர், கோ-5 பசுந்தீவனம், அசோலா வளர்ப்பு, வைக்கோல் யூரியா பதப்படுத்துதல், சமச்சீர் அடர்தீவனம், ஹைட்ரோபோனிக்ஸ் & சைலேஜ்."
      }
    },
    {
      id: "biopesticide",
      image: "images/biopesticide.jpg",
      en: { 
        title: "Organic Sprays & Growth Boosters",
        description: "Ginger-Garlic-Chilli 3G extract, 5-Leaf biopesticide, Panchagavya, Jeevamirtham, Fermented Buttermilk spray and Fish Amino Acid."
      },
      ta: { 
        title: "இயற்கை பூச்சி விரட்டி & வளர்ச்சி ஊக்கி",
        description: "3G இஞ்சி-பூண்டு-பச்சைமிளகாய் கரைசல், ஐந்திலை பூச்சி விரட்டி, பஞ்சகவ்யா, ஜீவாமிர்தம், புளித்த மோர் கரைசல் மற்றும் மீன் அமினோ அமிலம்."
      }
    },
    {
      id: "mushroom",
      image: "images/mushroom.jpg",
      en: { 
        title: "Mushroom Cultivation",
        description: "Step-by-step guide on Oyster & Milky mushroom cultivation, straw sterilization, spawning cylinders, bed maintenance and high-profit sales."
      },
      ta: { 
        title: "காளான் வளர்ப்பு",
        description: "சிப்பி காளான் மற்றும் பால் காளான் வளர்ப்பு முறை, வைக்கோல் பதப்படுத்துதல், வித்து இடுதல், படுக்கை பராமரிப்பு மற்றும் தினசரி லாபகர விற்பனை."
      }
    },
    {
      id: "beekeeping",
      image: "images/beekeeping.jpg",
      en: { 
        title: "Beekeeping & Honey Production",
        description: "Apis cerana indica beekeeping boxes, queen bee care, honey extraction, 25-30% enhanced crop cross-pollination and secondary farm revenue."
      },
      ta: { 
        title: "தேனீ வளர்ப்பு",
        description: "இந்தியத் தேனீ பெட்டிகள் அமைத்தல், ராணித் தேனீ பராமரிப்பு, சுத்தமான தேன் எடுத்தல், பயிர்களில் மகரந்தச் சேர்க்கை அதிகரிப்பு & கூடுதல் வருவாய்."
      }
    },
    {
      id: "flowers",
      image: "images/flowers.jpg",
      en: { 
        title: "Flowers",
        description: "Cultivation practices, pruning techniques, blossoming care, disease protection and market insights for Jasmine, Rose, Marigold & Crossandra."
      },
      ta: { 
        title: "பூக்கள்",
        description: "மல்லிகை, ரோஜா, செண்டு மல்லி, கனகாம்பரம் சாகுபடி முறைகள், கவாத்து நுட்பங்கள், பயிர் பாதுகாப்பு மற்றும் பூச்செடி பராமரிப்பு."
      }
    },
    {
      id: "fruits",
      image: "images/fruits.jpg",
      en: { 
        title: "Fruits",
        description: "Orchard establishment, grafting methods, pruning cycles, pest management and carbide-free ripening for Mango, Banana, Guava, Papaya & Lemon."
      },
      ta: { 
        title: "பழங்கள்",
        description: "மாம்பழம், வாழைப்பழம், கொய்யா, பப்பாளி, எலுமிச்சை பழத்தோட்ட அமைப்பு, ஒட்டுக்கட்டுதல், நோய்க்கட்டுப்பாடு மற்றும் இயற்கை பழுக்கவைப்பு."
      }
    },
    {
      id: "seeds",
      image: "images/seeds.jpg",
      en: { 
        title: "Seeds",
        description: "Certified seed selection, chemical & biological seed treatments, germination viability testing, safe storage and nursery beds."
      },
      ta: { 
        title: "விதைகள்",
        description: "சான்று பெற்ற விதை தேர்வு, விதை நேர்த்தி முறைகள், முளைப்புத்திறன் பரிசோதனை, விதை சேமிப்பு மற்றும் நாற்றங்கால் மேலாண்மை."
      }
    },
    {
      id: "fertilizers",
      image: "images/fertilizers.jpg",
      en: { 
        title: "Fertilizers",
        description: "Detailed nutrients guide on farmyard manure, organic vermicompost, green manure, biofertilizers and soil-tested chemical fertilizers."
      },
      ta: { 
        title: "உரங்கள்",
        description: "தொழு உரம், மண்புழு உரம், பசுந்தாள் உரம், அசோஸ்பைரில்லம் போன்ற உயிர் உரங்கள் மற்றும் மண் பரிசோதனை அடிப்படையிலான இரசாயன உரங்கள்."
      }
    },
    {
      id: "dam",
      image: "images/dam.jpg",
      en: { 
        title: "Dam Water Level",
        description: "Storage capacities, reservoir levels, canal release schedules and river basin delta irrigation updates for Mettur, Vaigai & Bhavanisagar."
      },
      ta: { 
        title: "அணை நீர்மட்டம்",
        description: "மேட்டூர், வைகை, பவானிசாகர், அமராவதி அணைகளின் முழு கொள்ளளவு, நீர்வரத்து மற்றும் பாசன கால்வாய் நீர் மேலாண்மை தகவல்கள்."
      }
    },
    {
      id: "livestock",
      image: "images/livestock.jpg",
      en: { 
        title: "Livestock",
        description: "Dairy cattle, goat rearing, country poultry farming and aquaculture practices, shed design, balanced feed and vaccination schedules."
      },
      ta: { 
        title: "கால்நடைகள்",
        description: "நாட்டு மாடு & கறவை மாடு, ஆடு வளர்ப்பு, நாட்டுக்கோழி பண்ணை மற்றும் மீன் வளர்ப்பு, தீவன மேலாண்மை மற்றும் நோய்த்தடுப்பு முறைகள்."
      }
    },
    {
      id: "education",
      image: "images/education.jpg",
      en: { 
        title: "Agricultural Education",
        description: "TNAU degree programs (B.Sc Agri, Horticulture), diploma courses, entrance examinations, farm research and high-paying career paths."
      },
      ta: { 
        title: "வேளாண் படிப்பு",
        description: "தமிழ்நாடு வேளாண்மைப் பல்கலைக்கழக (TNAU) பட்டப் படிப்புகள், டிப்ளமோ படிப்புகள், சேர்க்கை நடைமுறை மற்றும் அரசு வேலைவாய்ப்புகள்."
      }
    },
    {
      id: "weather",
      image: "images/weather.jpg",
      en: { 
        title: "Weather Report",
        description: "Monsoon forecasts, rainfall tracking, temperature index, cyclonic alerts and weather-based crop advisory for Tamil Nadu farmers."
      },
      ta: { 
        title: "வானிலை அறிக்கை",
        description: "பருவமழை முன்னறிவிப்பு, மாவட்ட வாரியான மழை நிலவரம், காற்று வேகம் மற்றும் வானிலைக்கேற்ற முன்கூட்டிய பயிர் பாதுகாப்பு முறைகள்."
      }
    },
    {
      id: "schemes",
      image: "images/schemes.jpg",
      en: { 
        title: "Farm Schemes",
        description: "Drip irrigation subsidies (PMKSY), crop insurance (PMFBY), organic mission, farm mechanization subsidies and application procedures."
      },
      ta: { 
        title: "விவசாய திட்டங்கள்",
        description: "சொட்டு நீர் பாசன மானியம் (100% சிறு குறு விவசாயிகளுக்கு), பயிர் காப்பீட்டுத் திட்டம், உழவர் உற்பத்தியாளர் குழுக்கள் (FPO) உதவிகள்."
      }
    },
    {
      id: "market",
      image: "images/market.jpg",
      en: { 
        title: "Local Market (Uzhavar Sandhai)",
        description: "Daily Uzhavar Sandhai vegetable and grain market price list, direct procurement centers (DPC) and profitable trading channels."
      },
      ta: { 
        title: "உள்ளூர் சந்தை",
        description: "தினசரி உழவர் சந்தை காய்கறி விலை நிலவரம், நெல் நேரடி கொள்முதல் நிலையங்கள் (DPC), இடைத்தரகரின்றி நேரடி விற்பனை வழிகள்."
      }
    },
    {
      id: "jobs",
      image: "images/jobs.jpg",
      en: { 
        title: "Farm Jobs & Labor",
        description: "Agricultural workforce opportunities, farm manager roles, machinery operators, seedling transplanting and skill development trainings."
      },
      ta: { 
        title: "விவசாய வேலைகள்",
        description: "விவசாயப் பண்ணை மேற்பார்வையாளர், டிராக்டர் & அறுவடை இயந்திர ஓட்டுநர்கள், நாற்று நடுதல், களை எடுக்கும் பணிகளுக்கான வேலைவாய்ப்புகள்."
      }
    },
    {
      id: "machinery",
      image: "images/machinery.jpg",
      en: { 
        title: "Machinery Rental",
        description: "Affordable tractor, rotavator, paddy transplanter and harvester rentals via Custom Hiring Centers (CHCs) and government portals."
      },
      ta: { 
        title: "இயந்திரம் வாடகைக்கு",
        description: "உழவு டிராக்டர், ரோட்டாவேட்டர், நாற்று நடவு இயந்திரம் மற்றும் நெல் அறுவடை இயந்திரங்கள் வாடகைக்கு பெறும் மையங்கள் (CHCs)."
      }
    },
    {
      id: "futuretech",
      image: "images/futuretech.jpg",
      en: { 
        title: "Future Technology & Drones",
        description: "Agricultural drone pesticide spraying, automated IoT sensor irrigation, AI-driven crop pest detection and solar pumpsets."
      },
      ta: { 
        title: "எதிர்கால தொழில்நுட்பம்",
        description: "விவசாய ட்ரோன் மூலம் உரம் & மருந்து தெளிப்பு, சென்சார் அடிப்படையிலான சொட்டு நீர் பாசனம், AI மூலம் பயிர் நோய் கண்டறிதல்."
      }
    },
    {
      id: "herbal",
      image: "images/herbal.jpg",
      en: { 
        title: "Herbal Remedies",
        description: "Traditional Tamil Siddha medicinal herbs, Tulsi, Thuthuvalai, Adathoda, Aloe Vera benefits and natural home wellness recipes."
      },
      ta: { 
        title: "மருத்துவ குறிப்புகள்",
        description: "பாரம்பரிய நாட்டு மூலிகைகள் (துளசி, தூதுவளை, ஆடாதோடா, கீழாநெல்லி, கற்றாழை) மருத்துவ பயன்கள் மற்றும் எளிய சித்த மருத்துவக் குறிப்புகள்."
      }
    },
    {
      id: "govtschemes",
      image: "images/schemes.jpg",
      en: { 
        title: "Govt Subsidies & Aid",
        description: "PM-Kisan samman nidhi (₹6000/yr), TN Chief Minister's Uzhavar Pathukappu Thittam, free electricity and tarpaulin subsidy."
      },
      ta: { 
        title: "அரசு திட்டங்கள்",
        description: "PM-கிசான் நிதி உதவி (ஆண்டுக்கு ₹6,000), முதலமைச்சரின் உழவர் பாதுகாப்புத் திட்டம், இலவச விவசாய மின்சாரம் மற்றும் பண்ணை மானியங்கள்."
      }
    },
    {
      id: "vegetables",
      image: "images/vegetables.jpg",
      en: { 
        title: "Vegetables Cultivation",
        description: "Step-by-step planting, disease protection, hybrid varieties and harvest guide for Tomato, Brinjal, Bhendi, Chilli & Onion."
      },
      ta: { 
        title: "காய்கறிகள்",
        description: "தக்காளி, கத்தரி, வெண்டை, மிளகாய், சின்ன வெங்காயம் சாகுபடி நுணுக்கங்கள், உரம் மேலாண்மை, பூச்சி கட்டுப்பாடு மற்றும் அறுவடை."
      }
    }
  ],
  topics: [
    // 1. Plant Diseases & Remedies (பயிர் நோய்கள் & தீர்வுகள்)
    {
      id: "blight_diseases",
      categoryId: "plantdiseases",
      en: { 
        title: "Early Blight & Late Blight (இலைக்கருகல் நோய்)", 
        content: "<ul><li><b>Target Crops:</b> Tomato, Potato, Chilli, and Brinjal.</li><li><b>Symptoms:</b> Concentric dark brown rings ('bullseye' pattern) on lower leaves in Early Blight (Alternaria solani); water-soaked black lesions with white mold on leaf underside during humid cool weather in Late Blight (Phytophthora infestans).</li><li><b>Organic Treatment:</b> Spray 3% Fermented Buttermilk + Asafoetida (பெருங்காயம்) or Pseudomonas fluorescens @ 10g/L water at 10-day intervals.</li><li><b>Chemical Management:</b> Spray Mancozeb 75 WP @ 2g/L or Metalaxyl + Mancozeb (Ridomil MZ) @ 2g/L water upon first appearance of spots.</li></ul>"
      },
      ta: { 
        title: "முன்/பின் பருவ இலைக்கருகல் நோய் (தக்காளி & உருளை)", 
        content: "<ul><li><b>தாக்கும் பயிர்கள்:</b> தக்காளி, உருளைக்கிழங்கு, மிளகாய், கத்தரி.</li><li><b>அறிகுறிகள்:</b> இலைகளில் வட்ட வட்டமான கரும்பழுப்பு நிற வளையங்கள் தோன்றி இலைகள் கருகி உதிரும் (முன் பருவ கருகல்); பனி மற்றும் மழைக் காலத்தில் இலைகளின் அடியில் வெள்ளை பூஞ்சை படர்ந்து கறுத்து அழுகும் (பின் பருவ கருகல்).</li><li><b>இயற்கை தீர்வு:</b> 7 நாட்கள் புளித்த மோர் 10% கரைசலில் 10 கிராம் பெருங்காயம் கலந்து தெளிக்கவும் அல்லது சூடோமோனாஸ் லிட்டருக்கு 10 கிராம் கலந்து தெளிக்கவும்.</li><li><b>இரசாயன கட்டுப்பாடு:</b> மேன்கோசெப் (Mancozeb 75 WP) லிட்டருக்கு 2 கிராம் அல்லது ரிடோமில் (Ridomil MZ) லிட்டருக்கு 2 கிராம் கலந்து 10 நாட்கள் இடைவெளியில் தெளிக்க வேண்டும்.</li></ul>"
      }
    },
    {
      id: "powdery_downy_mildew",
      categoryId: "plantdiseases",
      en: { 
        title: "Powdery Mildew & Downy Mildew (சாம்பல் நோய்)", 
        content: "<ul><li><b>Target Crops:</b> Bhendi, Bitter Gourd, Snake Gourd, Grapes, Rose, Mango blossoms, and Pulses.</li><li><b>Symptoms:</b> White powdery talcum-like coating on upper leaf surface (Powdery Mildew); yellow angular patches on upper leaf surface with purplish-gray downy fungal growth underneath (Downy Mildew). Causes severe flower drop and leaf curling.</li><li><b>Organic Remedy:</b> Spray 10% Raw Cow Milk + Baking Soda (5g/L) or Wettable Sulphur (2g/L) during early morning hours.</li><li><b>Effective Fungicide:</b> Hexaconazole 5 EC @ 2ml/L or Azoxystrobin 23 SC @ 1ml/L water.</li></ul>"
      },
      ta: { 
        title: "சாம்பல் நோய் & அடிச்சாம்பல் நோய் (வெண்டை, கொடி வகைகள்)", 
        content: "<ul><li><b>தாக்கும் பயிர்கள்:</b> வெண்டை, பூசணி, புடலை, பாகல், திராட்சை, ரோஜா, மாம்பூக்கள்.</li><li><b>அறிகுறிகள்:</b> இலைகளின் மேல்புறத்தில் வெள்ளை நிற சாம்பல் படிந்தது போல் தூள் காணப்படும்; பூக்கள் உதிர்ந்து காய் பிடிக்காமல் போகும் (சாம்பல் நோய்). இலையின் கீழ் பகுதியில் சாம்பல் நிற பூஞ்சை வளரும் (அடிச்சாம்பல் நோய்).</li><li><b>இயற்கை மருத்துவம்:</b> 1 லிட்டர் தண்ணீரில் 100 மிலி பசும்பால் + 5 கிராம் சமையல் சோடா கலந்து தெளித்தால் சாம்பல் நோய் உடனே அழியும்; அல்லது நனையும் கந்தகம் (Wettable Sulphur) லிட்டருக்கு 2 கிராம் தெளிக்கலாம்.</li><li><b>பூஞ்சைக்கொல்லி:</b> ஹெக்சாகோனசோல் (Hexaconazole) லிட்டருக்கு 2 மிலி அல்லது அசோக்சிஸ்ட்ரோபின் 1 மிலி/லிட்டர் தெளிக்கவும்.</li></ul>"
      }
    },
    {
      id: "leaf_curl_mosaic_virus",
      categoryId: "plantdiseases",
      en: { 
        title: "Leaf Curl & Yellow Vein Mosaic Virus (இலை சுருட்டு நோய்)", 
        content: "<ul><li><b>Target Crops:</b> Chilli, Tomato, Papaya, Bhendi, and Cucurbits.</li><li><b>Vector & Spread:</b> Transmitted by Whiteflies (Bemisia tabaci) and Thrips. Leaves cup upwards/downwards, veins thicken, turn bright yellow, and plants become severely stunted with zero flowering.</li><li><b>Integrated Prevention:</b> Install 15 Yellow Sticky Traps per acre. Grow 3 rows of Maize or Sorghum as a border barrier crop around the field.</li><li><b>Vector Control:</b> Spray Neem Oil 10,000 ppm @ 3ml/L or 3G Ginger-Garlic-Chilli extract. For severe cases, spray Diafenthiuron 50 WP @ 1.2g/L or Acetamiprid 20 SP @ 0.5g/L.</li></ul>"
      },
      ta: { 
        title: "இலை சுருட்டு நோய் & மஞ்சள் நரம்பு தேமல் வைரஸ்", 
        content: "<ul><li><b>தாக்கும் பயிர்கள்:</b> மிளகாய், தக்காளி, வெண்டை, பப்பாளி.</li><li><b>பரவும் விதம்:</b> வெள்ளை ஈக்கள் மற்றும் இலைப்பேன்கள் மூலம் வைரஸ் பரவுகிறது. இலைகள் மேல்நோக்கியோ அல்லது கீழ்நோக்கியோ படகு போல் சுருண்டு, நரம்புகள் மஞ்சளாகி செடி வளர்ச்சி குன்றிவிடும்.</li><li><b>தடுப்பு முறைகள்:</b> ஏக்கருக்கு 15 மஞ்சள் ஒட்டும் பொறிகளை வைக்கவும்; வயலைச் சுற்றி 3 வரிசைகளில் சோளம் அல்லது மக்காச்சோளம் தடுப்புப் பயிராக பயிரிடவும்.</li><li><b>பூச்சி கட்டுப்பாடு:</b> வேப்பெண்ணெய் 3% அல்லது 3G இஞ்சி-பூண்டு-பச்சைமிளகாய் கரைசல் தெளிக்கவும். ரசாயன முறையில் டயாபென்தியூரான் (Diafenthiuron) லிட்டருக்கு 1.2 கிராம் தெளிக்கலாம்.</li></ul>"
      }
    },
    {
      id: "anthracnose_dieback",
      categoryId: "plantdiseases",
      en: { 
        title: "Anthracnose & Dieback Fruit Rot (தீக்கருகல் / பழ அழுகல்)", 
        content: "<ul><li><b>Target Crops:</b> Mango, Chilli, Pomegranate, Banana, and Grapes.</li><li><b>Symptoms:</b> Dark sunken circular spots on ripe fruits; drying and withering of twigs from tip downwards (Dieback).</li><li><b>Control:</b> Prune affected twigs 2 inches below infected area and paste copper oxychloride. Spray Carbendazim 50 WP @ 1g/L or Propiconazole 25 EC @ 1ml/L before flowering and after fruit set.</li></ul>"
      },
      ta: { 
        title: "தீக்கருகல் நோய் & பழ அழுகல் நோய் (மா, மிளகாய்)", 
        content: "<ul><li><b>தாக்கும் பயிர்கள்:</b> மாமரம், மிளகாய், மாதுளை, வாழை, திராட்சை.</li><li><b>அறிகுறிகள்:</b> பழங்களின் மேல் கறுப்பு நிற பள்ளமான புள்ளிகள் தோன்றி அழுகும்; மா மரக் கிளைகள் நுனியிலிருந்து கீழ்நோக்கி காய்ந்து உலர்ந்து போகும் (Dieback).</li><li><b>சிகிச்சை:</b> காய்ந்த கிளைகளை 2 அங்குலம் கீழே நறுக்கி காப்பர் ஆக்சிகுளோரைடு பசை தடவவும். பூப்பதற்கு முன்னும் பிஞ்சு பிடிக்கும் போதும் கார்பென்டாசிம் (1 கிராம்/லிட்டர்) தெளிக்கவும்.</li></ul>"
      }
    },
    {
      id: "wilt_root_rot",
      categoryId: "plantdiseases",
      en: { 
        title: "Bacterial Wilt & Damping-Off (பாக்டீரியா வாடல் & நாற்றழுகல்)", 
        content: "<ul><li><b>Symptoms:</b> Sudden daytime wilting of healthy green plants (Ralstonia solanacearum); water-soaked rotting at collar region of nursery seedlings (Pythium).</li><li><b>Diagnostic Ooze Test:</b> Cut infected stem base and place in clean glass of water; milky white bacterial threads streaming out confirms Bacterial Wilt.</li><li><b>Control:</b> Soil drenching with Copper Oxychloride (3g/L) + Streptocycline (0.5g/10L) or enrich soil with Trichoderma viride + Pseudomonas fluorescens @ 2.5 kg/acre.</li></ul>"
      },
      ta: { 
        title: "பாக்டீரியா வாடல் & நாற்றழுகல் நோய் தீர்வுகள்", 
        content: "<ul><li><b>அறிகுறிகள்:</b> செடிகள் பச்சையாக இருக்கும் போதே திடீரென பகலில் வாடி வதங்கிவிடும்; நாற்றங்காலில் தரைமட்டத்தில் தண்டு அழுகி நாற்றுகள் சாயும் (Damping-off).</li><li><b>கண்டறியும் முறை:</b> பாதிக்கப்பட்ட தண்டை வெட்டி ஒரு டம்ளர் தண்ணீரில் வைத்தால் பால் போன்ற வெள்ளை திரவம் வழிந்தால் அது பாக்டீரியா வாடல் நோய்.</li><li><b>சிகிச்சை:</b> செடியின் வேர் பகுதியில் காப்பர் ஆக்சிகுளோரைடு (3 கிராம்/லிட்டர்) + ஸ்ட்ரெப்டோமைசின் கரைசல் ஊற்றவும் (Drenching). நடவுக்கு முன் டிரைக்கோடெர்மா விரிடி இடவும்.</li></ul>"
      }
    },

    // 2. Edible Seeds & Superfoods (உண்ணக்கூடிய விதைகள்)
    {
      id: "chia_flax",
      categoryId: "eatingseeds",
      en: { 
        title: "Chia Seeds & Flax Seeds (சியா & ஆளி விதைகள்)", 
        content: "<ul><li><b>Chia Seeds (சியா விதை):</b> Packed with Omega-3 fatty acids, dietary fiber (34g/100g), plant protein, and calcium. Soak 1 tablespoon (15g) in water/buttermilk for 15-20 minutes until gel forms. Regulates blood sugar, boosts gut health, and promotes steady weight loss.</li><li><b>Flax Seeds / Alisi (ஆளி விதை):</b> The world's richest source of Alpha-Linolenic Acid (ALA) and lignans (anticancer antioxidants). Lightly dry roast on low flame, coarsely grind, and consume 1 teaspoon daily with porridge, curd, or warm water. Dramatically lowers bad cholesterol (LDL) and supports cardiovascular vitality.</li></ul>"
      },
      ta: { 
        title: "சியா & ஆளி விதைகள் (Chia & Flax Seeds)", 
        content: "<ul><li><b>சியா விதைகள் (Chia Seeds):</b> அபரிமிதமான ஒமேகா-3 கொழுப்பு அமிலங்கள், நார்ச்சத்து (34%), புரதம் மற்றும் கால்சியம் நிறைந்தது. 1 மேஜைக்கரண்டி (15 கிராம்) விதையை தண்ணீர் அல்லது மோரில் 15 நிமிடங்கள் ஊறவைத்தால் வழவழப்பான ஜெல் போல மாறும். தினமும் பருகி வர சர்க்கரை அளவு கட்டுப்படும், மலச்சிக்கல் நீங்கும், உடல் எடை குறையும்.</li><li><b>ஆளி விதை / அலிசி (Flax Seeds):</b> இதயத்திற்கு நன்மை செய்யும் லிக்னான்ஸ் (Lignans) மற்றும் ஆண்டி-ஆக்சிடன்ட்கள் நிறைந்தது. மிதமான தீயில் வறுத்து பொடி செய்து தினமும் 1 தேக்கரண்டி மோரிலோ, கஞ்சியிலோ கலந்து சாப்பிட்டால் கெட்ட கொலஸ்ட்ரால் (LDL) கரையும்; இரத்த அழுத்தம் சீராகும்.</li></ul>"
      }
    },
    {
      id: "pumpkin_sunflower",
      categoryId: "eatingseeds",
      en: { 
        title: "Pumpkin, Sunflower & Sesame Seeds (பூசணி, சூரியகாந்தி & எள்)", 
        content: "<ul><li><b>Pumpkin Seeds (பூசணி விதை):</b> High in Zinc, Magnesium, and Tryptophan. Eat 1-2 tablespoons raw or roasted. Enhances deep sleep quality, supports prostate health, boosts testosterone and immunity.</li><li><b>Sunflower Seeds (சூரியகாந்தி விதை):</b> Rich in Vitamin E (powerful skin antioxidant), Selenium, and healthy fats. Promotes radiant skin, lowers inflammation, and supports thyroid function.</li><li><b>Sesame Seeds (எள் - கருப்பு & வெள்ளை):</b> Contains 975mg Calcium per 100g (higher than milk). Strengthens bones, cures anemia with iron, and enhances joint lubrication. Best consumed as traditional Ellu Urundai with organic jaggery.</li><li><b>Fenugreek Seeds (வெந்தயம்):</b> 1 teaspoon soaked overnight in water and consumed on empty stomach reduces insulin resistance and body heat.</li></ul>"
      },
      ta: { 
        title: "பூசணி விதை, சூரியகாந்தி விதை & எள்", 
        content: "<ul><li><b>பூசணி விதைகள் (Pumpkin Seeds):</b> துத்தநாகம் (Zinc), மெக்னீசியம் மற்றும் டிரிப்டோபான் நிறைந்தது. தினமும் 1-2 ஸ்பூன் சாப்பிட்டு வர ஆழ்ந்த தூக்கம் வரும், புரோஸ்டேட் சுரப்பி ஆரோக்கியமாகும், நோய் எதிர்ப்புச் சக்தி கூடும்.</li><li><b>சூரியகாந்தி விதைகள் (Sunflower Seeds):</b> வைட்டமின்-இ மற்றும் செலினியம் நிறைந்தது. சருமத்தைப் பளபளப்பாக வைத்திருக்கவும், தைராய்டு சுரப்பியை சீராக இயக்கவும் உதவுகிறது.</li><li><b>எள் (கருப்பு & வெள்ளை எள்):</b> பாலில் உள்ளதை விட அதிக கால்சியம் (100 கிராமுக்கு 975 மி.கி) மற்றும் இரும்புச்சத்து நிறைந்தது. எலும்புகளை இரும்பாக்கும்; பனைவெல்லத்துடன் எள்ளுருண்டையாக சாப்பிடுவது பெண்களின் மாதவிடாய் மற்றும் இரத்த சோகைக்கு மிகச் சிறந்தது.</li><li><b>வெந்தயம்:</b> இரவில் 1 ஸ்பூன் ஊறவைத்து காலையில் நீருடன் மென்று சாப்பிட சர்க்கரை நோய், உடல் உஷ்ணம் மற்றும் வயிற்றுப்புண் குணமாகும்.</li></ul>"
      }
    },
    {
      id: "moringa_watermelon_seeds",
      categoryId: "eatingseeds",
      en: { 
        title: "Moringa, Watermelon & Sprouted Pulses Seeds", 
        content: "<ul><li><b>Moringa Seeds (முருங்கை விதை):</b> Rich in oleic acid and antioxidants. Chewing 2-3 roasted moringa seeds daily purifies blood, reduces joint pain, and acts as a natural water coagulant.</li><li><b>Watermelon & Muskmelon Seeds:</b> Rich in Citrulline, Zinc, and Potassium. Boosts nitric oxide for vascular dilation, kidney detox, and muscle recovery.</li><li><b>Sprouted Green Gram & Horsegram (கொள்ளு):</b> Sprouting increases bioavailable Vitamin C by 300% and breaks complex starches into easily digestible proteins. Boiled sprouted horsegram dissolves kidney stones and sheds stubborn visceral fat.</li><li><b>Sabja / Sweet Basil Seeds (சப்ஜா விதை):</b> Instant natural coolant. Soak 1 teaspoon in water for 5 minutes; drink with tender coconut water or lemonade to prevent summer heat strokes and cure acidity.</li></ul>"
      },
      ta: { 
        title: "முருங்கை விதை, தர்பூசணி & சப்ஜா விதைகள்", 
        content: "<ul><li><b>முருங்கை விதை (Moringa Seeds):</b> ஒலிக் அமிலம் மற்றும் இயற்கை நுண்ணூட்டச்சத்துக்கள் நிறைந்தது. தினமும் 2-3 வறுத்த முருங்கை விதைகளை மென்று சாப்பிட்டு வர மூட்டு வலி நீங்கும், இரத்தம் சுத்தமாகும்.</li><li><b>தர்பூசணி & வெள்ளரி விதைகள்:</b> சிட்ருலின் (Citrulline) மற்றும் துத்தநாகம் நிறைந்தது. சிறுநீரகக் கற்களைக் கரைக்கவும், இரத்தக் குழாய்களை விரிவடையச் செய்து ரத்த ஓட்டத்தை சீராக்கவும் உதவுகிறது.</li><li><b>முளைகட்டிய பாசிப்பயறு & கொள்ளு:</b> முளைகட்டுவதால் வைட்டமின்-சி 300% அதிகரிக்கிறது. முளைகட்டிய கொள்ளு சூப் குடித்து வர சிறுநீரகக் கற்கள் உடையும், தேவையற்ற கொழுப்பு கரைந்து உடல் உறுதி பெறும்.</li><li><b>சப்ஜா விதைகள் (திருநீற்றுப்பச்சிலை விதை):</b> மிகச் சிறந்த உடல் குளிர்ச்சி தரும் விதை. 1 ஸ்பூன் விதையை நீரில் 5 நிமிடம் ஊறவைத்து எலுமிச்சை சாறு அல்லது இளநீரில் கலந்து குடிக்க உடல் சூடு, சிறுநீர் எரிச்சல் உடனே தணியும்.</li></ul>"
      }
    },

    // 3. Home Plants & Balcony Garden (வீட்டுச் செடிகள் & மாடித்தோட்டம்)
    {
      id: "air_purifying_plants",
      categoryId: "homeplants",
      en: { 
        title: "Top NASA Air-Purifying Indoor Plants (வீட்டுச் செடிகள்)", 
        content: "<ul><li><b>Snake Plant (Sansevieria):</b> The #1 bedroom plant. Releases oxygen at night, absorbs formaldehyde and benzene toxins. Needs watering only once in 10-14 days. Indestructible and thrives in low light.</li><li><b>Money Plant / Golden Pothos:</b> Fast-growing trailing vine. Filters VOCs and carbon monoxide. Grow in water bottles or decorative hanging pots.</li><li><b>Areca Palm (Living Room Humidifier):</b> Lush tropical fronds that eliminate airborne pollutants and add natural indoor humidity. Place in bright indirect sunlight.</li><li><b>Peace Lily (Spathiphyllum):</b> Elegant white blooms that absorb acetone, trichloroethylene, and mold spores from living rooms. Water when leaves droop slightly.</li><li><b>Spider Plant:</b> 100% pet-safe plant that eliminates 95% of toxic fumes in 24 hours. Produces cute baby spiderettes that easily propagate into new pots.</li></ul>"
      },
      ta: { 
        title: "காற்றைத் தூய்மைப்படுத்தும் சிறந்த இன்டோர் செடிகள்", 
        content: "<ul><li><b>ஸ்நேக் பிளான்ட் (Snake Plant):</b> நாசாவால் (NASA) அங்கீகரிக்கப்பட்ட முதன்மை படுக்கையறை செடி. இரவிலும் தூய ஆக்சிஜனை வெளியிடும்; 10 நாட்களுக்கு ஒருமுறை தண்ணீர் ஊற்றினால் போதும். குறைந்த வெளிச்சத்திலும் செழித்து வளரும்.</li><li><b>மணி பிளான்ட் (Money Plant):</b> வீட்டின் நச்சு வாயுக்களை உறிஞ்சி நேர்மறை ஆற்றலை தரும் கொடிச் செடி. தண்ணீர் பாட்டிலிலோ அல்லது தொட்டியிலோ மிக எளிதாக வளர்க்கலாம்.</li><li><b>அரேகா பாம் (Areca Palm):</b> வரவேற்பறைக்கு அழகூட்டும் பனைவகை செடி. காற்றில் ஈரப்பதத்தை சமன் செய்து வறண்ட சருமத்தை பாதுகாக்கும்.</li><li><b>பீஸ் லில்லி (Peace Lily):</b> அழகான வெள்ளை மலர்கள் பூக்கும் செடி. வீட்டில் உள்ள கெட்ட வாசனையையும் நச்சு நுண்கிருமிகளையும் அழிக்கும்.</li><li><b>ஸ்பைடர் பிளான்ட் (Spider Plant):</b> செல்லப் பிராணிகளுக்கு முற்றிலும் பாதுகாப்பானது; காற்றில் உள்ள 95% நச்சுப் புகையை ஒரே நாளில் நீக்கும் திறன் கொண்டது.</li></ul>"
      }
    },
    {
      id: "terrace_vegetable_garden",
      categoryId: "homeplants",
      en: { 
        title: "Terrace & Balcony Organic Vegetable Kit (மாடித்தோட்டம்)", 
        content: "<ul><li><b>Ideal Potting Soil Mix:</b> 40% Washed Coco-peat + 30% Vermicompost / Well-rotted Cow Manure + 20% Red Soil + 10% Neem Cake & Trichoderma powder. Keeps pots lightweight and moisture-retentive.</li><li><b>Easy High-Yield Vegetables:</b> Tomato, Chilli, Brinjal, Bhendi, Bush Beans, Radish, Coriander, and Mint in UV-treated 12x12 or 15x15 inch HDPE Grow Bags.</li><li><b>Watering & Sunlight:</b> 4-6 hours direct sunlight daily; water early morning or late evening using a shower rose can or micro-drip kit.</li><li><b>Pest Protection:</b> Spray 3% Neem Oil + Soap solution weekly and feed with 3% Panchagavya or Fish Amino Acid every 15 days.</li></ul>"
      },
      ta: { 
        title: "மாடித்தோட்டம் & பால்கனி காய்கறி வளர்ப்பு வழிகாட்டி", 
        content: "<ul><li><b>பாட்டிங் மண் கலவை (Potting Mix):</b> 40% பதப்படுத்தப்பட்ட தேங்காய் நார் கழிவு (Coco-peat) + 30% மண்புழு உரம் + 20% செம்மண் + 10% வேப்பம்பிண்ணாக்கு & உயிர் உரங்கள். இது தொட்டியின் எடையைக் குறைத்து வேர்களுக்கு நல்ல காற்றோட்டம் தரும்.</li><li><b>எளிதாக வளரும் காய்கறிகள்:</b> தக்காளி, மிளகாய், கத்தரி, வெண்டை, கொத்தமல்லி, புதினா, முள்ளங்கி, மற்றும் கீரை வகைகள் (12x12 அங்குல க்ரோ பேக்குகளில் வளர்க்கலாம்).</li><li><b>சூரிய ஒளி & பாசனம்:</b> தினமும் 4-5 மணி நேர வெயில் தேவை. காலையில் பூவாளி கொண்டு அல்லது மைக்ரோ சொட்டு நீர் குழாய் மூலம் நீர் பாய்ச்ச வேண்டும்.</li><li><b>வளர்ச்சி ஊக்கி:</b> 15 நாட்களுக்கு ஒரு முறை 3% பஞ்சகவ்யா தெளித்து வந்தால் மாடித்தோட்டத்தில் காய்கறிகள் கொத்து கொத்தாக காய்க்கும்.</li></ul>"
      }
    },
    {
      id: "home_herbs_microgreens",
      categoryId: "homeplants",
      en: { 
        title: "Home Medicinal Herbs & 7-Day Microgreens", 
        content: "<ul><li><b>Kitchen Herbal Garden:</b> Holy Tulsi, Karpooravalli (Mexican Mint for cold), Aloe Vera (ulcers & burns), Vallarai (memory booster), Pirandai, and Betel Leaf (வெற்றிலை). Thrives in small 8-inch terracotta pots on kitchen windowsills.</li><li><b>7-Day Microgreens Superfood:</b> Grow Mustard, Fenugreek, Radish, and Wheatgrass on shallow trays with a 1-inch cocopeat layer. Harvest on 7th-8th day when first true leaves appear. Contains 40x more concentrated vitamins and antioxidants than mature vegetables!</li></ul>"
      },
      ta: { 
        title: "வீட்டு மூலிகைகள் & 7 நாள் மைக்ரோகிரீன்ஸ் வளர்ப்பு", 
        content: "<ul><li><b>அஞ்சறைப்பெட்டி மூலிகைத் தோட்டம்:</b> துளசி, கற்பூரவல்லி (சளி இருமலுக்கு சிறந்தது), சோற்றுக் கற்றாழை, வல்லாரை, திப்பிலி, வெற்றிலை மற்றும் பிரண்டை. சமையலறை ஜன்னல் அல்லது பால்கனியில் சிறிய தொட்டிகளில் வளர்க்கலாம்.</li><li><b>7 நாள் மைக்ரோகிரீன்ஸ் (Microgreens):</b> தட்டையான பிளாஸ்டிக் தட்டுகளில் 1 அங்குல தேங்காய் நார் கழிவு நிரப்பி கடுகு, வெந்தயம் அல்லது கோதுமையை தூவி நீர் தெளித்தால் 7-வது நாளில் அறுவடை செய்யலாம். சாதாரண காய்கறிகளை விட 40 மடங்கு அதிக வைட்டமின்களும் சத்துக்களும் நிறைந்தது!</li></ul>"
      }
    },

    // 4. Soil Diseases & Land Solutions (நில நோய்கள் & தீர்வுகள்)
    {
      id: "saline_alkali_soil",
      categoryId: "soildisease",
      en: { 
        title: "Saline & Alkaline Soils Reclamation (களர் உவர் நில சீர்திருத்தம்)", 
        content: "<ul><li><b>Identification:</b> Saline soils (EC > 4 dS/m, pH < 8.5, white salt crust on surface); Alkali/Sodic soils (pH > 8.5, ESP > 15%, soil turns black, slick, and impermeable to water).</li><li><b>Gypsum Treatment for Alkali Soil:</b> Based on Gypsum Requirement (GR) test, broadcast Agricultural Gypsum @ 1.5 to 2.5 tonnes/acre. Flood with 5 cm water, puddle, and allow standing for 48 hours so Calcium displaces Sodium, then drain out the leach water through field trenches.</li><li><b>Green Manuring:</b> Sow Daincha (தக்கைப்பூண்டு) @ 20 kg/acre and incorporate at 50% flowering (45 days) to generate organic acids that neutralize alkaline salts.</li><li><b>Organic Amendment:</b> Apply 5 tonnes of Farmyard Manure (FYM) or Pressmud (கரும்பு ஆலை கழிவு) per acre to restore soil porosity and microbial life.</li></ul>"
      },
      ta: { 
        title: "களர், உவர் நிலங்களை விளைநிலமாக மாற்றும் வழிகள்", 
        content: "<ul><li><b>நிலத்தின் குறைபாட்டைக் கண்டறிதல்:</b> உவர் நிலத்தில் வெள்ளை நிற உப்புகள் தரைமேல் படரும் (EC > 4); களர் நிலத்தில் மண் இறுகி, நீர் உள்ளே இறங்காமல் களிமண் போல் வழவழப்பாக மாறும் (pH 8.5-க்கு மேல்).</li><li><b>ஜிப்சம் இட்டு சீர்திருத்துதல்:</b> களர் நிலத்திற்கு ஏக்கருக்கு 1.5 முதல் 2 டன் விவசாய ஜிப்சம் பரப்பி, 5 செ.மீ நீர் நிறுத்தி 48 மணி நேரம் ஊறவிட வேண்டும். சோடியம் உப்புகள் கரைந்ததும் அந்த உபரி நீரை வடிகால் வாய்க்கால் வழியாக வெளியேற்ற வேண்டும்.</li><li><b>தக்கைப்பூண்டு பயிரிடுதல்:</b> ஏக்கருக்கு 20 கிலோ தக்கைப்பூண்டு அல்லது சணப்பு விதைத்து 45-வது நாளில் பூக்கும் போது மடக்கி உழவு செய்ய வேண்டும். இதன் இயற்கை அமிலங்கள் மண்ணின் களர் தன்மையை சமன் செய்யும்.</li><li><b>கரும்பு ஆலை கழிவு (பிரஸ்மட்):</b> ஏக்கருக்கு 5 டன் மக்கிய தொழு உரம் அல்லது பிரஸ்மட் இடுவதால் மண்ணில் நுண்ணுயிரிகள் பெருகி மண் பொலபொலப்பாக மாறும்.</li></ul>"
      }
    },
    {
      id: "root_rot_nematodes",
      categoryId: "soildisease",
      en: { 
        title: "Root-Knot Nematodes & Soil-Borne Fungal Rots (நூற்புழு & வேரழுகல்)", 
        content: "<ul><li><b>Root-Knot Nematodes (Meloidogyne spp.):</b> Microscopic soil worms causing root galls/knots in banana, tomato, brinjal, and polyhouse crops.</li><li><b>Nematode Remedies:</b> Apply Neem Cake @ 200 kg/acre. Intercrop African Marigold (செண்டுமல்லி - roots release alpha-terthienyl which kills nematodes). Inoculate biological nematicide <b>Paecilomyces lilacinus</b> @ 2 kg/acre mixed with FYM.</li><li><b>Damping-Off & Root Rot Fungi (Fusarium, Pythium, Rhizoctonia):</b> Causes seedling collapse in nurseries and sudden wilting in standing crops.</li><li><b>Soil Bio-Control:</b> Mix 2.5 kg <b>Trichoderma viride</b> + 2.5 kg <b>Pseudomonas fluorescens</b> in 200 kg well-rotted FYM, cover with wet gunny bag for 7 days to multiply, and broadcast in moist soil before planting.</li><li><b>Summer Deep Ploughing:</b> Plough fields deeply in May-June to expose soil pathogens to intense solar ultraviolet radiation (Soil Solarization).</li></ul>"
      },
      ta: { 
        title: "மண் நூற்புழு & வேரழுகல் நோய்களைக் கட்டுப்படுத்தும் முறைகள்", 
        content: "<ul><li><b>வேர் முடிச்சு நூற்புழு தாக்குதல்:</b> வாழை, தக்காளி, கத்தரி, கொய்யா வேர்களில் சிறு உருண்டைகளாக முடிச்சுகள் தோன்றி செடிகள் மஞ்சள் நிறமாகி வாடும்.</li><li><b>நூற்புழு தீர்வுகள்:</b> ஏக்கருக்கு 200 கிலோ வேப்பம்பிண்ணாக்கு அடியுரமாக இட வேண்டும். செண்டுமல்லி பூச்செடிகளை ஊடுபயிராக நட்டால் அதன் வேர் சுரக்கும் ஆல்பா-டெர்தீனைல் திரவம் நூற்புழுக்களைக் கொல்லும். <b>பேசியோமைசிஸ் லிலாசினஸ்</b> உயிரியல் பூஞ்சையை ஏக்கருக்கு 2 கிலோ தொழு உரத்துடன் கலந்து இடவும்.</li><li><b>நாற்றழுகல் & வாடல் நோய்:</b> பூஞ்சைகளால் நாற்றுகள் தரைமட்டத்தில் அழுகி சாயும் (டேம்பிங் ஆஃப்).</li><li><b>உயிரியல் பூஞ்சை பயன்பாடு:</b> 2.5 கிலோ <b>டிரைக்கோடெர்மா விரிடி</b> + 2.5 கிலோ <b>சூடோமோனாஸ்</b> பாக்டீரியாவை 200 கிலோ மக்கிய சாணத்தில் கலந்து 7 நாட்கள் நிழலில் வைத்து பெருகச் செய்து ஈரமான மண்ணில் தூவ வேண்டும்.</li><li><b>கோடை உழவு:</b> சித்திரை, வைகாசி வெயிலில் நிலத்தை ஆழமாக உழுது சூரிய வெப்பத்தில் காயப்போட்டால் மண்ணில் உள்ள பூஞ்சை வித்துக்களும் முட்டைகளும் அழியும்.</li></ul>"
      }
    },
    {
      id: "soil_health_deficiency",
      categoryId: "soildisease",
      en: { 
        title: "Soil Micro-Nutrient Deficiencies & Soil Testing (மண் பரிசோதனை)", 
        content: "<ul><li><b>Zinc (Zn) Deficiency:</b> Causes 'Khaira' disease in paddy and white bud in maize. Rectify by applying Zinc Sulphate @ 10 kg/acre in soil or foliar spray of 0.5% ZnSO4 + 0.25% lime.</li><li><b>Iron (Fe) Deficiency:</b> Interveinal chlorosis (yellowing between leaf veins while veins stay green) in calcareous high-pH soils. Rectify by spraying Ferrous Sulphate @ 10g/L + citric acid 1g/L.</li><li><b>Boron (B) Deficiency:</b> Hollow heart in groundnut, fruit cracking in pomegranate, and poor pollen germination. Apply Borax @ 4 kg/acre.</li><li><b>Soil Health Card:</b> Test soil once every 2 years for pH (ideal 6.5-7.5), Electrical Conductivity (EC < 1.0), and Organic Carbon (>0.75% for fertile soil).</li></ul>"
      },
      ta: { 
        title: "மண் சத்து குறைபாடுகள் & மண் வள அட்டை", 
        content: "<ul><li><b>துத்தநாகம் (Zinc) குறைபாடு:</b> நெல்லில் இலைகளில் துரு போன்ற புள்ளிகள் தோன்றும்; மக்காச்சோளத்தில் குருத்து வெளிறும். தீர்வு: ஏக்கருக்கு 10 கிலோ ஜிங்க் சல்பேட் உரம் அடியுரமாக இடவும் அல்லது 0.5% ஜிங்க் சல்பேட் கரைசல் தெளிக்கவும்.</li><li><b>இரும்புச் சத்து குறைபாடு:</b> சுண்ணாம்பு நிலங்களில் இளம் இலைகள் நரம்புகளைத் தவிர்த்து முழுவதும் மஞ்சளாக மாறும். தீர்வு: லிட்டர் நீருக்கு 10 கிராம் அன்னபேதி (Ferrous Sulphate) + 1 கிராம் எலுமிச்சை சாறு கலந்து இலைவழியாகத் தெளிக்கவும்.</li><li><b>போரான் குறைபாடு:</b> நிலக்கடலையில் பருப்பு இல்லாத பொக்குக் காய்கள், மாதுளையில் பழம் வெடித்தல். தீர்வு: ஏக்கருக்கு 4 கிலோ போராக்ஸ் இடவும்.</li><li><b>மண் பரிசோதனை:</b> 2 ஆண்டுகளுக்கு ஒரு முறை மண் பரிசோதனை செய்து pH அளவு (6.5 - 7.5), உப்புத்தன்மை (EC), மற்றும் அங்ககக் கரிம அளவை (Organic Carbon 0.75% மேல்) கண்காணிக்க வேண்டும்.</li></ul>"
      }
    },
    {
      id: "acid_soil_liming",
      categoryId: "soildisease",
      en: { 
        title: "Acid Soil Correction & Organic Mulching (அமில மண் & மூடாக்கு)", 
        content: "<ul><li><b>Acid Soil (pH < 6.0):</b> Common in high rainfall zones like Nilgiris and Western Ghats foothill soils. Causes Aluminum & Manganese toxicity while Phosphorus gets locked up.</li><li><b>Liming Reclamation:</b> Apply Agricultural Lime (CaCO3) or Dolomite @ 1.0 - 1.5 tonnes/acre 30 days prior to sowing to bring pH back to 6.5.</li><li><b>Live & Organic Mulching:</b> Spread 3-inch thick sugarcane trash, shredded coconut fronds, or sow Cowpea (காராமணி) as live green cover. Conserves 60% soil moisture, prevents surface baking, and activates native earthworms.</li></ul>"
      },
      ta: { 
        title: "அமில மண் சீர்திருத்தம் & இயற்கை மூடாக்கு முறைகள்", 
        content: "<ul><li><b>அமில மண் பிரச்சனை (pH 6.0-க்கு கீழ்):</b> அதிக மழை பெய்யும் மலைப்பகுதிகளிலும், தொடர் ரசாயன பயன்பாட்டாலும் மண் அமிலமாகி மணிச்சத்து பயிருக்கு கிடைக்காமல் போகும்.</li><li><b>சுண்ணாம்பு இட்டு சீர்திருத்துதல்:</b> விதைப்பதற்கு 1 மாதத்திற்கு முன் ஏக்கருக்கு 1 முதல் 1.5 டன் விவசாய சுண்ணாம்பு (Lime) அல்லது டோலமைட் தூவி உழுது நிலத்தை சமன் செய்ய வேண்டும்.</li><li><b>கரும்பு சோகை & தென்னை மூடாக்கு:</b> காய்ந்த சோகை அல்லது தென்னை மட்டைகளை நிலத்தில் 3 அங்குல அளவிற்கு பரப்பி மூடாக்கு அமைத்தால் 60% நீர் ஆவியாவது தடுக்கப்பட்டு மண்புழுக்கள் வேகமாகப் பெருகும்.</li></ul>"
      }
    },

    // 5. Livestock Feeds & Silage (தீவன மேலாண்மை & அசோலா)
    {
      id: "green_fodder_azolla",
      categoryId: "animalfeed",
      en: { 
        title: "Super Napier, Green Fodder & Azolla Cultivation", 
        content: "<ul><li><b>Super Napier (Co-5 / Co-4):</b> High tillering perennial grass yielding 150-180 tonnes/acre/year with 10-12% crude protein. Harvest first cut at 75 days, subsequent cuts every 45 days. Feed 25-30 kg per dairy cow daily.</li><li><b>Legume Fodder (Velimasal & Agathi):</b> High protein (20-22%) legumes. Feeding 5 kg Velimasal along with Napier balances digestion and dramatically increases milk SNF and fat percentage.</li><li><b>Azolla Bio-Feed:</b> Cultivate Azolla caroliniana in 10x4 ft silpaulin pits (depth 8 inches) filled with fertile soil + 1 kg cow dung slurry + 20g single superphosphate. Harvest 1.5 - 2.0 kg fresh Azolla daily per pit.</li><li><b>Azolla Benefits:</b> Contains 25-30% crude protein, essential amino acids, and minerals. Feeding 1.5 kg washed Azolla mixed with concentrate feed saves 20% cattle feed cost and enhances milk yield by 1.0 - 1.5 liters/day.</li></ul>"
      },
      ta: { 
        title: "சூப்பர் நேப்பியர், அசோலா & பசுந்தீவன சாகுபடி", 
        content: "<ul><li><b>சூப்பர் நேப்பியர் (கோ-5 புல்):</b> ஏக்கருக்கு ஆண்டுக்கு 150-180 டன் பசுந்தீவனம் தரும் அதிக புரதமுடைய புல். நட்ட 75-வது நாளில் முதல் அறுவடை; பின் 45 நாட்களுக்கு ஒரு முறை தொடர்ந்து 4 ஆண்டுகள் அறுவடை செய்யலாம். மாடு ஒன்றுக்கு தினமும் 25-30 கிலோ நறுக்கி ஊட்ட வேண்டும்.</li><li><b>வேலிமசால் & அகத்தி:</b> 20-22% புரதம் நிறைந்த பயறுவகைத் தீவனம். நேப்பியர் புல்லுடன் 5 கிலோ வேலிமசால் சேர்த்து கொடுத்தால் பாலில் கொழுப்புச்சத்து (Fat & SNF) கூடும்.</li><li><b>அசோலா வளர்ப்பு முறை:</b> 10x4 அடி பரப்பளவில் 8 அங்குல ஆழமுள்ள பாலித்தீன் தொட்டியில் 20 கிலோ வளமான மண் + 1 கிலோ சாணம் + 20 கிராம் சூப்பர் பாஸ்பேட் கலந்து நீர் நிரப்பி அசோலா தாய்வித்து விடவும்.</li><li><b>அசோலா அறுவடை & பயன்கள்:</b> ஒரு தொட்டியிலிருந்து தினமும் 1.5 கிலோ புதிய அசோலா அறுவடை செய்யலாம். மாடுகளுக்கு தினசரி 1.5 கிலோ அசோலாவை அடர்தீவனத்துடன் கலந்து கொடுத்தால் நாள் ஒன்றுக்கு 1 முதல் 1.5 லிட்டர் பால் கூடுதலாகக் கிடைக்கும்; தீவனச் செலவு 20% குறையும்.</li></ul>"
      }
    },
    {
      id: "silage_urea_straw",
      categoryId: "animalfeed",
      en: { 
        title: "Silage Making & Urea Straw Enrichment (சைலேஜ் & வைக்கோல்)", 
        content: "<ul><li><b>Silage (ஊறுகாய்ப்புல்):</b> Preserving green fodder under anaerobic fermentation in silage pits or plastic drums. Chop green maize/sorghum at 50% milking stage (moisture 65%). Pack tightly in layers, sprinkle 1% jaggery + 0.5% salt solution, press firmly to expel all air, and seal airtight. Ready in 45 days; stores for over 1 year to feed cows during harsh summer drought.</li><li><b>Urea Treatment of Paddy Straw:</b> Increases poor quality straw protein from 3% to 8% and improves digestibility. Dissolve 4 kg Urea in 40 Litres of clean water for every 100 kg dry paddy straw. Spray uniformly layer by layer, stack in heap, cover with tarpaulin for 21 days. Air for 1 hour before feeding.</li><li><b>Balanced Concentrate Feed Recipe (100 kg):</b> Maize/millets flour 40 kg + Cottonseed / Groundnut cake 30 kg + Rice/Wheat bran 27 kg + Mineral Mixture 2 kg + Salt 1 kg.</li></ul>"
      },
      ta: { 
        title: "சைலேஜ் ஊறுகாய்ப்புல் தயாரிப்பு & வைக்கோல் பதப்படுத்துதல்", 
        content: "<ul><li><b>சைலேஜ் (ஊறுகாய்ப்புல்) தயாரிப்பு:</b> பால் பிடிக்கும் பருவத்தில் உள்ள மக்காச்சோளத் தட்டையை சிறு துண்டுகளாக நறுக்கி, காற்றுப் புகாத குழிகளில் அல்லது பிளாஸ்டிக் பேரல்களில் அடுக்கி, நாட்டுச் சர்க்கரை மற்றும் உப்புத் தண்ணீர் தெளித்து அழுத்தி மூட வேண்டும். 45 நாட்களில் நறுமணமுள்ள சத்தான ஊறுகாய்ப்புல் தயாராகும் (1 ஆண்டு வரை கெடாது; கோடைகால பசுந்தீவன பற்றாக்குறைக்கு நிரந்தர தீர்வு).</li><li><b>வைக்கோல் யூரியா பதப்படுத்துதல்:</b> 100 கிலோ வைக்கோலுக்கு 4 கிலோ யூரியாவை 40 லிட்டர் நீரில் கரைத்து வைக்கோல் மீது சீராகத் தெளித்து அடுக்கு அடுக்காக அடுக்கி, தார்பாயால் 21 நாட்கள் காற்றுப் புகாமல் மூடி வைக்க வேண்டும். வைக்கோலின் புரதச்சத்து 3%-லிருந்து 8% ஆக உயரும்.</li><li><b>சமச்சீர் அடர்தீவனம் தயாரிப்பு (100 கிலோ):</b> மக்காச்சோள மாவு 40 கிலோ + பருத்திக் கொட்டை / கடலை பிண்ணாக்கு 30 கிலோ + தவிடு 27 கிலோ + தாது உப்பு கலவை (Mineral Mixture) 2 கிலோ + கல் உப்பு 1 கிலோ.</li></ul>"
      }
    },
    {
      id: "hydroponic_mineral_herbal",
      categoryId: "animalfeed",
      en: { 
        title: "Hydroponic Fodder & Cattle Herbal First-Aid", 
        content: "<ul><li><b>7-Day Hydroponic Maize:</b> Soak 1 kg yellow maize grains for 24 hours; spread on perforated plastic trays with automated micro-sprinklers. Grows into thick 20cm green fodder mats within 7-8 days, converting 1 kg seed into 6-8 kg succulent feed without any soil or land.</li><li><b>TNAU Mineral Mixture:</b> Feed 50g daily per cow to eliminate repeat breeding, silent heat, and retained placenta issues.</li><li><b>Herbal Mastitis (மடிநோய்) Treatment:</b> Grind 250g fresh Aloe vera pulp + 50g Turmeric powder + 15g Slaked Lime (சுண்ணாம்பு) into a smooth paste. Apply externally over the entire udder 3-4 times daily after complete hand milking.</li><li><b>Herbal Deworming Drink:</b> Boil Neem leaves, Papaya seeds, and Betel leaves in 1L water; drench once every 3 months.</li></ul>"
      },
      ta: { 
        title: "7 நாள் ஹைட்ரோபோனிக்ஸ் தீவனம் & கால்நடை மூலிகை மருத்துவம்", 
        content: "<ul><li><b>7 நாள் ஹைட்ரோபோனிக் பசுந்தீவனம்:</b> 1 கிலோ மக்காச்சோளத்தை 24 மணி நேரம் ஊறவைத்து பிளாஸ்டிக் தட்டுகளில் பரப்பி நீர் தெளித்தால், 7-வது நாளில் 7 முதல் 8 கிலோ பசுமையான ஊட்டச்சத்து நிறைந்த புல் பாய்கள் போல வளரும் (நிலம் இல்லாதவர்களுக்கு மிகச் சிறந்தது).</li><li><b>தாது உப்பு கலவை (Mineral Mixture):</b> கறவை மாடுகளுக்கு தினமும் 50 கிராம் தீவனத்தில் கலந்து கொடுத்து வர சினை பிடிக்கும் திறன் கூடும்; பால் வளம் நிலைக்கும்.</li><li><b>மடிநோய் நாட்டு மருத்துவம்:</b> கற்றாழை ஜெல் 250 கிராம் + மஞ்சள் பொடி 50 கிராம் + வெற்றிலை சுண்ணாம்பு 15 கிராம் ஆகியவற்றை நன்றாக அரைத்து மடி முழுவதும் தினமும் 3-4 முறை பூசினால் மடிவீக்கம், மடிக்காம்பு அடைப்பு குணமாகும்.</li><li><b>குடற்புழு நீக்க மூலிகைக் குடிநீர்:</b> வேப்பிலை, பப்பாளி விதை, பிரண்டை ஆகியவற்றை அரைத்துக் கொடுத்து 3 மாதத்திற்கு ஒரு முறை இயற்கை முறையில் குடற்புழுக்களை நீக்கலாம்.</li></ul>"
      }
    },

    // 6. Organic Biopesticides & Growth Boosters (இயற்கை பூச்சி விரட்டி & வளர்ச்சி ஊக்கி)
    {
      id: "herbal_extracts",
      categoryId: "biopesticide",
      en: { 
        title: "3G, 5-Leaf Biopesticide & Fish Amino Acid", 
        content: "<ul><li><b>3G Extract (Ginger-Garlic-Green Chilli):</b> Grind 500g Ginger + 500g Garlic + 500g hot Green Chilli into fine paste. Mix in 10L water with 100g Khadi soap or soapnut. Dilute 500ml per 10L sprayer. Eliminates sucking pests, whiteflies, thrips, aphids, and caterpillars naturally.</li><li><b>5-Leaf Biopesticide (ஐந்திலை கரைசல்):</b> Crush 2 kg Neem leaves + 2 kg Nochi + 2 kg Adathoda + 2 kg Calotropis (Erukku) + 2 kg Papaya leaves. Soak in 10L cow urine + 10L water for 7 days. Dilute 500ml per 10L water. Potent broad-spectrum herbal pest repellent.</li><li><b>Fish Amino Acid (மீன் அமிலம்):</b> Mix 1 kg fresh sea fish waste + 1 kg organic country jaggery (Nattu Sarkarai) in an airtight plastic bucket. Keep in shade for 30 days. High in organic Nitrogen & amino acids. Spray @ 5ml/L water to trigger explosive vegetative shoots and lush green canopy.</li><li><b>Fermented Buttermilk (மோர் கரைசல்):</b> Ferment sour buttermilk for 7 days with asafoetida (பெருங்காயம்). Dilute 10% in water and spray during flowering to prevent flower drop and cure powdery mildew.</li></ul>"
      },
      ta: { 
        title: "3G இஞ்சி-பூண்டு கரைசல், ஐந்திலை & மீன் அமினோ அமிலம்", 
        content: "<ul><li><b>3G கரைசல் (இஞ்சி-பூண்டு-பச்சைமிளகாய்):</b> தலா 500 கிராம் இஞ்சி, பூண்டு, காரமான பச்சை மிளகாயை அரைத்து 10 லிட்டர் நீரில் கரைத்து 100 மிலி காதி சோப் சேர்த்து கலக்கவும். 10 லிட்டர் தெளிப்பானுக்கு 500 மிலி கலந்து தெளித்தால் அசுவினி, இலைப்பேன், வெள்ளை ஈக்கள் மற்றும் புழுக்கள் முற்றிலும் அழியும்.</li><li><b>ஐந்திலை பூச்சி விரட்டி:</b> வேம்பு, நொச்சி, ஆடாதோடா, எருக்கு, பப்பாளி இலைகளை தலா 2 கிலோ இடித்து 10 லிட்டர் மாட்டு கோமியத்தில் 7 நாட்கள் ஊறவைக்கவும். 10 லிட்டர் நீருக்கு 500 மிலி கலந்து தெளிக்கலாம்.</li><li><b>மீன் அமினோ அமிலம் தயாரிப்பு:</b> 1 கிலோ நாட்டுச் சர்க்கரை + 1 கிலோ மீன் கழிவுகளை பிளாஸ்டிக் வாளியில் சமமாக கலந்து மூடி 30 நாட்கள் நிழலில் வைக்க வேண்டும். 30-வது நாளில் தேன் போன்ற திரவம் கிடைக்கும். லிட்டருக்கு 5 மிலி வீதம் பயிர்களுக்கு தெளித்தால் தழைச்சத்து கிடைத்து பயிர்கள் பச்சைப் பசேலென கிளைவிட்டு வளரும்.</li><li><b>புளித்த மோர் கரைசல்:</b> 7 நாட்கள் புளிக்க வைத்த மோரில் சிறிதளவு பெருங்காயம் சேர்த்து 10% கரைசலாக பூக்கும் தருணத்தில் தெளித்தால் பூக்கள் உதிர்வது நின்று திரட்சியான காய்கள் பிடிக்கும்; சாம்பல் நோயும் குணமாகும்.</li></ul>"
      }
    },
    {
      id: "panchagavya_jeevamirtham",
      categoryId: "biopesticide",
      en: { 
        title: "Panchagavya & Jeevamirtham (பஞ்சகவ்யா & ஜீவாமிர்தம்)", 
        content: "<ul><li><b>Panchagavya Formula:</b> Fresh desi cow dung 5kg + Cow ghee 500g (mix & keep for 3 days). Add Cow urine 3L + Cow milk 2L + Cow curd 2L + Sugarcane juice 3L + Tender coconut water 3L + 12 ripe bananas. Stir clockwise twice daily for 15 days. Spray at 3% concentration (300ml per 10L water). Increases immunity, induces branching, and extends fruit shelf life.</li><li><b>Jeevamirtham (200 Litres):</b> Mix 10kg fresh cow dung + 10L cow urine + 2kg jaggery + 2kg pulse flour (besan) + handful of virgin forest/fenceline soil in 200L water. Ferment for 48-72 hours in shade. Apply through irrigation canal or drip lines once every 15 days (adds billions of beneficial nitrogen-fixing & phosphate-solubilizing microbes).</li></ul>"
      },
      ta: { 
        title: "பஞ்சகவ்யா & ஜீவாமிர்தம் தயாரிக்கும் முறை", 
        content: "<ul><li><b>பஞ்சகவ்யா செய்முறை:</b> நாட்டு மாட்டுச் சாணம் 5 கிலோ + நெய் 500 கிராம் பிசைந்து 3 நாட்கள் வைக்கவும். பின் கோமியம் 3 லிட்டர் + பால் 2 லிட்டர் + தயிர் 2 லிட்டர் + கரும்புச்சாறு 3 லிட்டர் + இளநீர் 3 லிட்டர் + 12 பூவன் பழம் சேர்த்து 15 நாட்கள் தினமும் காலை, மாலை வலஞ்சுழியாக கலக்க வேண்டும். 3% வீதம் (10 லிட்டர் நீருக்கு 300 மிலி) தெளித்தால் பயிர்கள் நோய் நொடியின்றி செழித்து வளரும்.</li><li><b>ஜீவாமிர்தம் (200 லிட்டர்):</b> 10 கிலோ சாணம் + 10 லிட்டர் கோமியம் + 2 கிலோ வெல்லம் + 2 கிலோ பயறு மாவு + ஒரு கைப்பிடி வரப்பு மண் ஆகியவற்றை 200 லிட்டர் தண்ணீரில் கலந்து நிழலில் 48 மணி நேரம் வைக்கவும். பாசன நீருடன் கலந்துவிட்டால் கோடிக்கணக்கான நுண்ணுயிரிகள் மண்ணில் உற்பத்தியாகி நிலம் வளமாகும்.</li></ul>"
      }
    },

    // 7. Mushroom Cultivation (காளான் வளர்ப்பு)
    {
      id: "mushroom_cultivation_guide",
      categoryId: "mushroom",
      en: { 
        title: "Oyster & Milky Mushroom Farming (சிப்பி & பால் காளான்)", 
        content: "<ul><li><b>Oyster Mushroom (சிப்பி காளான்):</b> Ideal temperature 22-28°C with 80% humidity. Chop fresh dry paddy straw to 3-5 cm, boil in hot water at 80°C for 45 mins to sterilize, shade dry to 65% moisture.</li><li><b>Spawning & Bed Preparation:</b> Pack in 12x24 inch polythene cylinders in 4-5 layers alternating straw and certified mushroom spawn (வித்து). Hang in dark thatched shed.</li><li><b>Harvest:</b> White mycelium covers the bed in 15 days; cut small holes and spray water twice daily. Fresh mushroom clusters bloom in 3-5 days. Each bed yields 1.0 - 1.2 kg mushrooms across 3 flushes.</li><li><b>Milky Mushroom (பால் காளான்):</b> Thrives in high summer temperatures (30-38°C). Requires casing soil layer (sterilized garden soil + coir pith) on top of bed after 15 days. Yields thick, meaty white mushrooms with 5-7 days longer shelf life.</li></ul>"
      },
      ta: { 
        title: "சிப்பி மற்றும் பால் காளான் சாகுபடி வழிகாட்டி", 
        content: "<ul><li><b>சிப்பி காளான் வளர்ப்பு:</b> 22-28°C தட்பவெப்பநிலை மற்றும் 80% ஈரப்பதம் தேவை. புதிய வைக்கோலை 3-5 செ.மீ அளவில் நறுக்கி கொதிநீரில் 45 நிமிடம் வேகவைத்து நிழலில் 65% ஈரப்பதத்திற்கு உலர்த்த வேண்டும்.</li><li><b>படுக்கை தயாரித்தல்:</b> 12x24 அங்குல பாலித்தீன் பைகளில் வைக்கோல் ஒரு அடுக்கு, காளான் வித்து ஒரு அடுக்கு என 4-5 அடுக்குகள் நிரப்பி உருளை வடிவில் கட்டி இருட்டான அறையில் தொங்கவிட வேண்டும்.</li><li><b>அறுவடை:</b> 15 நாட்களில் படுக்கை முழுவதும் வெள்ளை நிறமாக மாறும். பின் சிறு துளையிட்டு தினமும் இருமுறை நீர் தெளித்தால் 3-5 நாட்களில் குடை போல் காளான் பூத்து வளரும். ஒரு படுக்கையில் 1 முதல் 1.2 கிலோ காளான் கிடைக்கும்.</li><li><b>பால் காளான்:</b> கோடைக்கால வெப்பத்தை (30-38°C) தாங்கி வளரும் ரகம். 15-வது நாளில் படுக்கையின் மேல் பதப்படுத்தப்பட்ட மண்ணை (Casing) பரப்ப வேண்டும். தடிமனான, அதிக நாட்கள் கெடாத வெள்ளை பால் காளான்கள் கிடைக்கும் (கிலோ ₹250-300 வரை விற்பனை செய்யலாம்).</li></ul>"
      }
    },

    // 8. Beekeeping & Honey (தேனீ வளர்ப்பு)
    {
      id: "beekeeping_guide",
      categoryId: "beekeeping",
      en: { 
        title: "Apis Cerana Indica Beekeeping (தேனீ வளர்ப்பு)", 
        content: "<ul><li><b>Indian Honey Bee (Apis cerana indica):</b> Docile and well-suited for orchards and farmland. Place 5-10 modern ISI wooden hives per acre in shaded spots near water.</li><li><b>Hive Management:</b> Inspect weekly for wax moth, ants, and hornets. Feed 1:1 sugar syrup during non-flowering lean monsoon months.</li><li><b>Honey Extraction:</b> Harvest pure raw honey using centrifugal stainless steel honey extractors without destroying brood combs. Each box yields 8-15 kg pure honey per year.</li><li><b>Cross-Pollination Benefit:</b> Active bee foraging enhances cross-pollination in mustard, sunflower, mango, guava, cucumber, and coconut, boosting crop yields by 25-35%.</li></ul>"
      },
      ta: { 
        title: "அறிவியல் பூர்வ தேனீ வளர்ப்பு & கூடுதல் வருமானம்", 
        content: "<ul><li><b>இந்தியத் தேனீ (Apis cerana indica):</b> விவசாய நிலங்கள் மற்றும் பழத்தோட்டங்களில் வளர்க்க ஏற்ற சாதுவான தேனீ இனம். ஏக்கருக்கு 5 முதல் 10 தேன் பெட்டிகளை மர நிழலில் வைக்கலாம்.</li><li><b>பெட்டி பராமரிப்பு:</b> எறும்பு மற்றும் மெழுகு அந்துப்பூச்சி வராமல் நீர் கிண்ணங்களை தாங்கு கால்களில் வைக்கவும். பூக்கள் இல்லாத மழைக் காலத்தில் 1:1 விகிதத்தில் சர்க்கரைப் பாகு வைத்து பராமரிக்க வேண்டும்.</li><li><b>தேன் எடுத்தல்:</b> தேன் பிரித்தெடுக்கும் கருவி (Honey Extractor) மூலம் தேன் கூட்டை சேதப்படுத்தாமல் சுத்தமான தேனைப் பிரித்தெடுக்கலாம். ஒரு பெட்டியிலிருந்து ஆண்டுக்கு 8 முதல் 15 கிலோ தூய தேன் கிடைக்கும் (கிலோ ₹500-700 வரை விற்பனை).</li><li><b>மகரந்தச் சேர்க்கை பலன்:</b> தேனீக்கள் பூக்களில் தேன் எடுப்பதால் மா, கொய்யா, சூரியகாந்தி, தென்னை மற்றும் காய்கறி பயிர்களில் அயல் மகரந்தச் சேர்க்கை சீராக நடந்து விளைச்சல் 25% முதல் 35% வரை கூடுதலாக அதிகரிக்கும்.</li></ul>"
      }
    },

    // 9. Farming (வேளாண்மை)
    {
      id: "rice",
      categoryId: "farming",
      en: { 
        title: "Paddy / Rice Cultivation (நெல் சாகுபடி)", 
        content: "<ul><li><b>Land Preparation:</b> 3-4 deep ploughings, puddle the soil thoroughly, and level with a wooden plank.</li><li><b>High-Yielding Varieties:</b> ADT 36, ADT 43, CO 51, BPT 5204 (Andhra Ponni), CR 1009 Sub 1 (waterlogging tolerant), ASD 16.</li><li><b>Seed Rate:</b> 20 kg/acre for single seedling planting (SRI method), 30-35 kg/acre for conventional nursery.</li><li><b>Nursery Management:</b> Apply 1 ton well-decomposed FYM + 10 kg DAP per 8 cents nursery area. Raise 20-25 day old healthy seedlings.</li><li><b>Transplanting & Spacing:</b> 20x15 cm for medium duration; 25x25 cm for System of Rice Intensification (SRI).</li><li><b>Water Management:</b> Maintain 2.5 cm water depth during tillering; 5 cm during panicle initiation; drain completely 10 days before harvest.</li><li><b>Fertilizer Schedule (NPK):</b> 150:50:50 kg/ha. Apply 50% N + full P & K as basal; remaining 50% N in two equal splits at tillering and panicle emergence.</li><li><b>Pest & Disease Control:</b> For Yellow Stem Borer, apply Cartap Hydrochloride 4G @ 10 kg/acre. For Leaf Folder, spray Chlorantraniliprole 18.5 SC @ 60 ml/acre. For Blast disease, spray Tricyclazole 75 WP @ 120 g/acre.</li><li><b>Harvest & Yield:</b> Harvest when 85-90% grains turn golden yellow. Average yield: 5.5 to 7.0 tonnes/hectare (30-35 bags/acre).</li></ul>"
      },
      ta: { 
        title: "நெல் சாகுபடி (Paddy Cultivation)", 
        content: "<ul><li><b>நிலம் தயாரித்தல்:</b> 3-4 முறை நன்கு உழுது, 5 செ.மீ நீர் நிறுத்தி சேற்றுழவு செய்து சமன்படுத்த வேண்டும்.</li><li><b>ஏற்ற சிறந்த ரகங்கள்:</b> ADT 36, ADT 43, CO 51, BPT 5204 (ஆந்திரா பொன்னி), CR 1009 சப்-1 (மூழ்கடித்தாங்கும் ரகம்), ASD 16.</li><li><b>விதை அளவு:</b> செம்மை நெல் சாகுபடிக்கு (SRI) ஏக்கருக்கு 2-3 கிலோ; சாதாரண முறைக்கு 30-35 கிலோ/ஏக்கர்.</li><li><b>விதை நேர்த்தி:</b> ஒரு கிலோ விதைக்கு 2 கிராம் கார்பென்டாசிம் அல்லது 10 கிராம் சூடோமோனாஸ் கலந்து விதைக்க வேண்டும்.</li><li><b>நாற்றங்கால் & நடவு:</b> 20-25 நாள் வயதுடைய நாற்றுகளை ஒரு குத்துக்கு 2-3 நாற்று வீதம் 20x15 செ.மீ இடைவெளியில் நடவு செய்ய வேண்டும்.</li><li><b>உர மேலாண்மை:</b> ஏக்கருக்கு 150:50:50 கிலோ NPK. அடியுரமாக 50 கிலோ DAP + 25 கிலோ பொட்டாஷ்; மேலுரமாக 25-வது மற்றும் 45-வது நாளில் தலா 25 கிலோ யூரியா இட வேண்டும்.</li><li><b>பயிர் பாதுகாப்பு:</b> தண்டு துளைப்பானுக்கு கார்டாப் ஹைட்ரோகுளோரைடு 4G ஏக்கருக்கு 10 கிலோ; இலைசுருட்டுப் புழுவுக்கு குளோரன்ட்ரானிலிப்ரோல் 18.5 SC (60 மிலி/ஏக்கர்); குலை நோய்க்கு ட்ரைசைக்ளசோல் 75 WP (120 கிராம்/ஏக்கர்) தெளிக்கவும்.</li><li><b>அறுவடை & மகசூல்:</b> 85-90% கதிர்கள் பொன்னிறமாக மாறியதும் அறுவடை செய்ய வேண்டும். சராசரி மகசூல்: ஏக்கருக்கு 30 முதல் 38 மூட்டைகள் (5.5 - 7 டன்/எக்டேர்).</li></ul>"
      }
    },
    {
      id: "traditional_heritage_rice",
      categoryId: "farming",
      en: { 
        title: "Heritage Rice Varieties (பாரம்பரிய நெல் ரகங்கள்)", 
        content: "<ul><li><b>Mappillai Samba (மாப்பிள்ளை சம்பா):</b> 150-160 days duration. Supercharged with zinc, iron, and stamina-boosting nutrients. Extremely pest resilient and drought tolerant.</li><li><b>Karuppu Kavuni / Black Rice (கருப்பு கவுனி):</b> Ancient royal rice packed with Anthocyanin antioxidants (10x higher than blueberries). Low Glycemic Index (GI), prevents diabetes and fights cancerous cells. Premium market price (₹180-250/kg).</li><li><b>Seeraga Samba (சீரக சம்பா):</b> Aromatic fine grain rice of Tamil Nadu (GI Tagged). Highly sought after for traditional biryani with high market demand.</li><li><b>Thooyamalli & Poongar:</b> Thooyamalli (pest resistant pure white grain); Poongar (strengthens female reproductive health and cures hormonal imbalances).</li></ul>"
      },
      ta: { 
        title: "பாரம்பரிய நெல் ரகங்கள் (கருப்பு கவுனி, மாப்பிள்ளை சம்பா)", 
        content: "<ul><li><b>மாப்பிள்ளை சம்பா:</b> 150-160 நாட்கள் வயது. நரம்புத் தளர்ச்சி நீங்கவும், அதீத உடல் பலம் மற்றும் நோய் எதிர்ப்புத் திறன் பெறவும் சிறந்தது. பூச்சித் தாக்குதல் மற்றும் வறட்சியைத் தாங்கி வளரும்.</li><li><b>கருப்பு கவுனி (Black Rice):</b> அந்தோசயனின் (Anthocyanin) ஆன்டி-ஆக்சிடன்ட்கள் நிறைந்தது. சர்க்கரை நோயைக் கட்டுப்படுத்தும்; புற்றுநோய் செல்களை அழிக்கும் மருத்துவக் குணம் கொண்டது. கிலோ ₹200 வரை விற்கலாம்.</li><li><b>சீரக சம்பா:</b> புவிசார் குறியீடு பெற்ற தமிழகத்தின் பாரம்பரிய நறுமண நெல். பிரியாணி மற்றும் விசேஷ உணவுகளுக்கு அதிக விலைக்கு விற்பனையாகிறது.</li><li><b>தூயமல்லி & பூங்கார்:</b> தூயமல்லி மல்லிகைப் பூ போன்ற வெள்ளை நிற அரிசி; பூங்கார் அரிசி பெண்களின் கர்ப்பப்பை ஆரோக்கியத்திற்கும் சுகப்பிரசவத்திற்கும் மிகவும் உகந்தது.</li></ul>"
      }
    },
    {
      id: "millets_cultivation",
      categoryId: "farming",
      en: { 
        title: "Millets / Siru Dhanyangal (சிறு தானியங்கள்)", 
        content: "<ul><li><b>Finger Millet / Ragi (கேழ்வரகு):</b> Varieties: GPU 28, CO 15. Rich in Calcium (344mg/100g). Requires minimal water (2-3 irrigations). Seed rate: 2 kg/acre. Yield: 1.2 - 1.5 tonnes/acre.</li><li><b>Pearl Millet / Kambu (கம்பு):</b> Drought champion crop rich in iron. Varieties: CO 9, CO 10. Harvest at 85 days.</li><li><b>Barnyard & Foxtail Millet (குதிரைவாலி & திணை):</b> High in dietary fiber (10-12%) and minerals. Perfect for gluten-free diets and lifestyle disease control.</li></ul>"
      },
      ta: { 
        title: "சிறு தானியங்கள் (கேழ்வரகு, கம்பு, திணை, குதிரைவாலி)", 
        content: "<ul><li><b>கேழ்வரகு / ராகி (Ragi):</b> ரகங்கள்: கோ 15, ஜி.பி.யு 28. பாலில் உள்ளதை விட 3 மடங்கு அதிக கால்சியம் (344 மி.கி) கொண்டது. 2-3 முறை தண்ணீர் பாய்ச்சினாலே போதும். மகசூல்: ஏக்கருக்கு 1200 கிலோ.</li><li><b>கம்பு (Pearl Millet):</b> கோடை வெப்பத்தையும் வறட்சியையும் தாங்கி வளரும் இரும்புச்சத்து நிறைந்த தானியம். 85 நாட்களில் அறுவடை செய்யலாம்.</li><li><b>குதிரைவாலி, சாமை & திணை:</b> மிகக் குறைந்த நீர் மற்றும் உரத் தேவையில் விளையக்கூடியவை. 12% நார்ச்சத்து நிறைந்தது; சர்க்கரை நோயாளிகளுக்கு மிகச் சிறந்த மாற்று உணவு.</li></ul>"
      }
    },
    {
      id: "coconut_care",
      categoryId: "farming",
      en: { 
        title: "Coconut Farm Management & Pest Control (தென்னை)", 
        content: "<ul><li><b>Spacing:</b> 25 x 25 feet (70 palms/acre) in square system. Dig 3x3x3 ft pits, fill with topsoil + 25 kg FYM + 1 kg neem cake + 500g rock phosphate.</li><li><b>Rhinoceros Beetle:</b> Mix Phorate 10G (5g) or Neem cake (200g) with fine sand in leaf axils. Hang pheromone traps (Ferrolure) @ 2/acre.</li><li><b>Red Palm Weevil:</b> Root feeding with Imidacloprid (10ml + 10ml water) in an active root pencil.</li><li><b>Eriophyid Mite & Rugose Spiralling Whitefly:</b> Release green lacewing (Chrysoperla) predators and spray 2% neem oil + soapnut solution.</li><li><b>Yield:</b> 120 - 160 nuts per palm per year with proper drip irrigation and organic basin composting.</li></ul>"
      },
      ta: { 
        title: "தென்னை மர மேலாண்மை & வண்டு தாக்குதல் தீர்வுகள்", 
        content: "<ul><li><b>நடவு & இடைவெளி:</b> 25x25 அடி இடைவெளியில் ஏக்கருக்கு 70 மரங்கள் நடலாம். 3x3x3 அடி குழியெடுத்து 25 கிலோ சாணம் + 1 கிலோ வேப்பம்பிண்ணாக்கு இட்டு நடவும்.</li><li><b>காண்டாமிருக வண்டு:</b> மட்டைகளின் இடுக்குகளில் மணல் + வேப்பம்பிண்ணாக்கு சமஅளவில் கலந்து வைக்கவும். ஏக்கருக்கு 2 காண்டாமிருக வண்டு இனக்கவர்ச்சி பொறி வைக்கலாம்.</li><li><b>சிவப்பு கூன்வண்டு கட்டுப்பாடு:</b> வேர் மூலம் மருந்து செலுத்தும் முறை: பென்சில் தடிமனுள்ள இளஞ்சிவப்பு வேரை தேர்வு செய்து இமிடாகுளோபிரிட் (10 மிலி + 10 மிலி நீர்) பாலித்தீன் பையில் கட்டி செலுத்தவும்.</li><li><b>ஈரியோபைட் மைட் & ரூகோஸ் வெள்ளை ஈ:</b> 2% வேப்பெண்ணெய் கரைசல் தெளிக்கவும்; கிரிசோபெர்லா நன்மை செய்யும் பூச்சிகளை விடவும்.</li><li><b>மகசூல்:</b> சொட்டு நீர் பாசனம் மூலம் ஒரு மரத்திலிருந்து ஆண்டுக்கு 120 முதல் 160 தேங்காய்கள் வரை பெறலாம்.</li></ul>"
      }
    },

    // 10. Flowers (பூக்கள்)
    {
      id: "jasmine",
      categoryId: "flowers",
      en: { 
        title: "Gundu Malli / Jasmine (குண்டு மல்லிகை)", 
        content: "<ul><li><b>Varieties:</b> Ramanathapuram Malli, Madurai Gundu Malli, Single Mogra.</li><li><b>Propagation & Planting:</b> Semi-hardwood cuttings planted at 1.25 x 1.25 m spacing (2,500 plants/acre).</li><li><b>Pruning Schedule:</b> Annual pruning during last week of November to mid-December at 45-50 cm height.</li><li><b>Defoliation:</b> Spray 0.5% Ethrel or manually strip leaves after pruning to trigger simultaneous floral bud emergence.</li><li><b>Yield:</b> Peak harvest from March to August. Annual yield: 8 to 10 tonnes/ha (3.5 - 4.5 tonnes/acre).</li></ul>"
      },
      ta: { 
        title: "குண்டு மல்லிகை (Jasmine Cultivation)", 
        content: "<ul><li><b>ரகங்கள்:</b> மதுரை குண்டு மல்லி, ராமநாதபுரம் மல்லி, ஒற்றை மொட்டு மல்லி.</li><li><b>நடவு & இடைவெளி:</b> 1.25 x 1.25 மீட்டர் இடைவெளியில் ஏக்கருக்கு சுமார் 2500 செடிகள் நடலாம்.</li><li><b>கவாத்து (Pruning):</b> நவம்பர் கடைசி வாரம் முதல் டிசம்பர் 15-க்குள் தரைமட்டத்திலிருந்து 45-50 செ.மீ உயரத்தில் கவாத்து செய்ய வேண்டும்.</li><li><b>இலை உதிர்த்தல்:</b> கவாத்து செய்தவுடன் எத்ரல் (Ethrel) மருந்தை தெளித்து இலைகளை உதிர்த்தால் மார்ச் முதல் ஆகஸ்ட் வரை கொத்து கொத்தாக பூக்கும்.</li><li><b>உரம் & நீர்ப்பாசனம்:</b> செடி ஒன்றுக்கு 50:100:100 கிராம் NPK மற்றும் 10 கிலோ மக்கிய தொழு உரம் இட வேண்டும்.</li><li><b>மகசூல்:</b> மார்ச் முதல் ஆகஸ்ட் வரை தினமும் அதிகாலை 5-7 மணிக்குள் மொட்டுக்களை பறிக்க வேண்டும். ஆண்டு மகசூல்: ஏக்கருக்கு 3.5 முதல் 4.5 டன்.</li></ul>"
      }
    },

    // 11. Fruits (பழங்கள்)
    {
      id: "mango",
      categoryId: "fruits",
      en: { 
        title: "Mango Orchard Management (மாம்பழம் சாகுபடி)", 
        content: "<ul><li><b>Popular Varieties:</b> Alphonso (Gundu), Banganapalli (Sappattai), Neelum, Totapuri (Kili Mooku), Imam Pasand.</li><li><b>Grafting & Planting:</b> Softwood grafts planted at 8x8 m spacing (regular) or 5x5 m (High Density Planting - HDP).</li><li><b>Off-Season Flowering:</b> Apply Paclobutrazol (Cultar) @ 3-5 ml per meter canopy diameter in soil during September-October.</li><li><b>Fruit Fly Protection:</b> Install Methyl Eugenol pheromone traps @ 5 traps/acre to prevent maggot infestation inside fruits.</li><li><b>Harvest & Ripening:</b> Harvest at physiological maturity using mango pole harvesters. Ripen with ethylene gas chambers (strictly avoid harmful calcium carbide).</li></ul>"
      },
      ta: { 
        title: "மா சாகுபடி (Mango)", 
        content: "<ul><li><b>சிறந்த ரகங்கள்:</b> அல்போன்சா, பங்கனப்பள்ளி, நீலம், இமாம்பசந்த், தோத்தாபுரி, மல்கோவா.</li><li><b>நடவு & இடைவெளி:</b> ஒட்டுக்கட்டிய செடிகளை 8x8 மீ இடைவெளியில் அல்லது அடர் நடவு முறையில் 5x5 மீ இடைவெளியில் நடலாம்.</li><li><b>பூக்கத் தூண்டுதல்:</b> செப்டம்பர் மாதத்தில் செடிக்கு பாக்லோபியூட்ராசோல் (கல்தார்) ஊற்றுவதன் மூலம் சீரான பூக்களும் அதிக காய்ப்பும் கிடைக்கும்.</li><li><b>பழ ஈ கட்டுப்பாடு:</b> காய்கள் பெரிதாகும் போது ஏக்கருக்கு 5 மெத்தில் யூஜினால் இனக்கவர்ச்சி பொறிகளை கட்டி பழ ஈயை கட்டுப்படுத்தலாம்.</li><li><b>அறுவடை & பழுக்கவைத்தல்:</b> காம்புடன் பறித்து எத்திலீன் வாயு அறை மூலம் இயற்கை முறையில் பழுக்க வைக்க வேண்டும் (கார்பைடு கல் பயன்படுத்தக் கூடாது).</li></ul>"
      }
    },

    // 12. Seeds (விதைகள்)
    {
      id: "seed_treat",
      categoryId: "seeds",
      en: { 
        title: "Seed Treatment & Quality Testing (விதை நேர்த்தி)", 
        content: "<ul><li><b>Biological Treatment:</b> Treat seeds with Trichoderma viride @ 4g/kg or Pseudomonas fluorescens @ 10g/kg to prevent seed-borne fungal rots.</li><li><b>Chemical Treatment:</b> Carbendazim or Thiram @ 2g/kg seed 24 hours before sowing.</li><li><b>Biofertilizer Inoculation:</b> Azospirillum and Phosphobacteria @ 200g each per acre seed quantity mixed with cooled rice porridge slurry.</li><li><b>Germination Test:</b> Place 100 seeds in wet gunny bag; if >85 seeds germinate in 4-6 days, seed lot is certified viable for sowing.</li></ul>"
      },
      ta: { 
        title: "விதை நேர்த்தி & முளைப்புத்திறன் (Seed Care)", 
        content: "<ul><li><b>உயிரியல் விதை நேர்த்தி:</b> ஒரு கிலோ விதைக்கு 4 கிராம் டிரைக்கோடெர்மா விரிடி அல்லது 10 கிராம் சூடோமோனாஸ் கலந்து நிழலில் உலர்த்தி விதைத்தால் வேரழுகல் நோய் வராது.</li><li><b>இரசாயன விதை நேர்த்தி:</b> விதைப்பதற்கு 24 மணி நேரத்திற்கு முன் 2 கிராம் கார்பென்டாசிம் கொண்டு நேர்த்தி செய்யவும்.</li><li><b>உயிர் உரக் கலவை:</b> ஏக்கர் விதைக்கு 200 கிராம் அசோஸ்பைரில்லம் + 200 கிராம் பாஸ்போபாக்டீரியா ஆறிய கஞ்சியில் கலந்து விதைக்க வேண்டும்.</li><li><b>முளைப்புத்திறன் சோதனை:</b> 100 விதைகளை ஈரத்துணியில் சுற்றி வைத்து 4 நாட்களில் 85-க்கு மேல் முளைத்தால் அது தரமான விதையாகும்.</li></ul>"
      }
    },

    // 13. Fertilizers (உரங்கள்)
    {
      id: "organic_fert",
      categoryId: "fertilizers",
      en: { 
        title: "Vermicompost & Biofertilizers (மண்புழு & உயிர் உரம்)", 
        content: "<ul><li><b>Vermicompost Production:</b> Utilize African nightcrawler (Eisenia fetida) with cow dung and agricultural residue. Harvest in 45-60 days.</li><li><b>Nutrient Profile:</b> N: 1.5-2.0%, P: 0.8-1.0%, K: 1.5-2.2% with rich humic acids and growth enzymes.</li><li><b>Application Dosage:</b> 2-3 tonnes/acre for field crops; 5 kg per fruit tree twice annually.</li><li><b>Green Manure:</b> Sow Daincha or Sunnhemp @ 15 kg/acre and plough in situ at 45th day (adds 80-100 kg atmospheric Nitrogen/ha).</li></ul>"
      },
      ta: { 
        title: "மண்புழு உரம் & இயற்கை ஊட்டச்சத்துக்கள்", 
        content: "<ul><li><b>மண்புழு உரம் தயாரிப்பு:</b> ஐசினியா பெட்டிடா (Eisenia fetida) புழுக்களைக் கொண்டு சாணம், பண்ணைக் கழிவுகளை 45-60 நாட்களில் உயர்தர மண்புழு உரமாக மாற்றலாம்.</li><li><b>சத்துக்கள்:</b> தழைச்சத்து 1.8%, மணிச்சத்து 0.9%, சாம்பல் சத்து 1.8% மற்றும் நுண்ணூட்டச் சத்துக்கள் நிறைந்தது.</li><li><b>பயன்படுத்தும் அளவு:</b> நன்செய் பயிர்களுக்கு ஏக்கருக்கு 2 டன்; பழ மரங்களுக்கு மரம் ஒன்றுக்கு ஆண்டுக்கு 5 கிலோ.</li><li><b>பசுந்தாள் உரம்:</b> தக்கைப்பூண்டு அல்லது சணப்பு விதைகளை ஏக்கருக்கு 15 கிலோ விதைத்து 45-வது நாளில் பூக்கும் முன் மடக்கி உழவு செய்ய வேண்டும் (ஏக்கருக்கு 40 கிலோ தழைச்சத்து மிச்சமாகும்).</li></ul>"
      }
    },

    // 14. Dam Water Level (அணை நீர்மட்டம்)
    {
      id: "dam_levels",
      categoryId: "dam",
      en: { 
        title: "Tamil Nadu Dams Storage & Canal Irrigation", 
        content: "<ul><li><b>Mettur Dam (Salem):</b> Full reservoir level: 120 feet (Capacity: 93.47 TMC). Lifeline of 16 lakh acres in Cauvery Delta (Thanjavur, Tiruvarur, Nagapattinam).</li><li><b>Bhavanisagar Dam (Erode):</b> Full level: 105 feet (Capacity: 32.8 TMC). Irrigates Lower Bhavani Project (LBP) canal ayacut.</li><li><b>Vaigai Dam (Theni):</b> Full level: 71 feet (Capacity: 6.09 TMC). Supplies drinking & irrigation to Madurai, Dindigul, Ramanathapuram.</li><li><b>Amaravathi Dam (Tiruppur):</b> Capacity: 4.05 TMC for Amaravathi river basin sugarcane & paddy fields.</li><li><b>Drip Irrigation Saving:</b> Switching to micro-irrigation saves 45-60% dam water with 30% yield boost.</li></ul>"
      },
      ta: { 
        title: "முக்கிய அணைகளின் நிலவரம் & பாசன மேலாண்மை", 
        content: "<ul><li><b>மேட்டூர் அணை (சேலம்):</b> முழு நீர்மட்டம் 120 அடி (கொள்ளளவு 93.47 TMC). காவிரி டெல்டா மாவட்டங்களின் 16 லட்சம் ஏக்கர் பாசன ஆதாரம்.</li><li><b>பவானிசாகர் அணை (ஈரோடு):</b> முழு நீர்மட்டம் 105 அடி (கொள்ளளவு 32.8 TMC). கீழ்பவானி பாசனத் திட்டத்தின் முக்கிய அணை.</li><li><b>வைகை அணை (தேனி):</b> முழு நீர்மட்டம் 71 அடி (கொள்ளளவு 6.09 TMC). மதுரை, திண்டுக்கல், சிவகங்கை, ராமநாதபுரம் மாவட்ட பாசன நீர்.</li><li><b>அமராவதி அணை (திருப்பூர்):</b> கொள்ளளவு 4.05 TMC. திருப்பூர், கரூர் பாசன நிலங்கள்.</li><li><b>தண்ணீர் சிக்கனம்:</b> சொட்டு நீர் மற்றும் தெளிப்பு நீர் பாசனம் மூலம் 50% பாசன நீரை சேமிக்க முடியும்.</li></ul>"
      }
    },

    // 15. Livestock (கால்நடைகள்)
    {
      id: "dairy_goat",
      categoryId: "livestock",
      en: { 
        title: "Dairy Cattle & Goat Farming (மாடு & ஆடு வளர்ப்பு)", 
        content: "<ul><li><b>Indigenous Cattle Breeds:</b> Kangeyam (superior draught power), Umblachery, Bargur, Gir, Sahiwal (A2 rich milk).</li><li><b>Crossbred Dairy Cows:</b> Holstein Friesian (HF cross) yields 15-25 L/day; Jersey cross yields 12-18 L/day with 4.2% fat.</li><li><b>Goat Breeds:</b> Kanni Aadu, Kodi Aadu, Salem Black, Boer cross. Ideal for stall-fed zero grazing farming.</li><li><b>Fodder Cultivation:</b> Co-4 / Co-5 hybrid Napier grass, Hedge Lucerne (Velimasal), Super Napier yielding 150 tonnes green fodder/acre/year.</li><li><b>Vaccination:</b> FMD (Foot and Mouth Disease) every 6 months; Anthrax annually; Deworming every 3 months.</li></ul>"
      },
      ta: { 
        title: "கறவை மாடு & ஆடு வளர்ப்பு (Cattle & Goat)", 
        content: "<ul><li><b>நாட்டு மாடு இனங்கள்:</b> காங்கேயம், உம்பளச்சேரி, பர்கூர், கிர் மற்றும் சாகிவால் (A2 பால் வளம்).</li><li><b>கலப்பின கறவை மாடுகள்:</b> எச்.எஃப் (HF) மற்றும் ஜெர்சி கலப்பின மாடுகள் (தினசரி 15 முதல் 22 லிட்டர் பால் உற்பத்தி).</li><li><b>ஆடு இனங்கள்:</b> கன்னி ஆடு, கொடி ஆடு, சேலம் கருப்பு, போயர் கலப்பினம் (பரண் மேல் ஆடு வளர்ப்புக்கு சிறந்தது).</li><li><b>பசுந்தீவன சாகுபடி:</b> கோ-4, கோ-5 நேப்பியர் புல், வேலிமசால், சூப்பர் நேப்பியர் (ஏக்கருக்கு ஆண்டுக்கு 150 டன் பசுந்தீவனம் கிடைக்கும்).</li><li><b>தடுப்பூசி அட்டவணை:</b> கோமாரி நோய் தடுப்பூசி 6 மாதத்திற்கு ஒரு முறை; குடற்புழு நீக்கம் 3 மாதத்திற்கு ஒரு முறை செய்தல் கட்டாயம்.</li></ul>"
      }
    },

    // 16. Agricultural Education (வேளாண் படிப்பு)
    {
      id: "agri_edu",
      categoryId: "education",
      en: { 
        title: "TNAU Degrees, Diplomas & Career Opportunities", 
        content: "<ul><li><b>Undergraduate Courses:</b> B.Sc (Hons) Agriculture, B.Sc (Hons) Horticulture, B.Tech (Agricultural Engineering), B.Tech (Biotechnology), B.Sc (Sericulture).</li><li><b>Top Institutions:</b> Tamil Nadu Agricultural University (TNAU Coimbatore), Annamalai University, Gandhigram Rural Institute.</li><li><b>Eligibility & Admission:</b> Higher secondary with Physics, Chemistry, Biology/Maths. Admissions based on 12th cutoff counseling.</li><li><b>Government Jobs:</b> Agricultural Officer (AO), Assistant Agricultural Officer (AAO), Horticulture Officer (HO), Bank Rural Agricultural Field Officer (IBPS SO), NABARD Manager.</li><li><b>Diploma in Agriculture:</b> 2-year practical course for 10th/12th students with priority seed/fertilizer dealership licenses.</li></ul>"
      },
      ta: { 
        title: "TNAU வேளாண்மைப் படிப்பு & வேலைவாய்ப்புகள்", 
        content: "<ul><li><b>இளங்கலைப் பட்டப் படிப்புகள்:</b> B.Sc (Hons) Agriculture, B.Sc (Hons) Horticulture, B.Tech (வேளாண் பொறியியல்), B.Tech (உயிர்த் தொழில்நுட்பம்).</li><li><b>முதன்மைப் பல்கலைக்கழகங்கள்:</b> தமிழ்நாடு வேளாண்மைப் பல்கலைக்கழகம் (TNAU - கோவை), அண்ணாமலை பல்கலைக்கழகம், காந்திகிராம நிகர்நிலைப் பல்கலைக்கழகம்.</li><li><b>சேர்க்கை நடைமுறை:</b> 12-ஆம் வகுப்பு மதிப்பெண் (Cut-off) அடிப்படையில் ஒற்றைச் சாளர கலந்தாய்வு மூலம் சேர்க்கை நடைபெறும்.</li><li><b>அரசு வேலைவாய்ப்புகள்:</b> வேளாண்மை அலுவலர் (AO), உதவி வேளாண்மை அலுவலர் (AAO), தோட்டக்கலை அலுவலர் (HO), வங்கி வேளாண்மை அதிகாரி (IBPS AFO).</li><li><b>டிப்ளமோ வேளாண்மை:</b> 10-ஆம்/12-ஆம் வகுப்பு முடித்தவர்களுக்கு 2 ஆண்டு டிப்ளமோ படிப்பு (உரம், பூச்சி மருந்து கடை வைக்க உரிமம் பெறலாம்).</li></ul>"
      }
    },

    // 17. Weather Report (வானிலை அறிக்கை)
    {
      id: "weather_advisory",
      categoryId: "weather",
      en: { 
        title: "Agro-Meteorology & Monsoon Management", 
        content: "<ul><li><b>Tamil Nadu Monsoons:</b> South-West Monsoon (June-Sept - 32% rain); North-East Monsoon (Oct-Dec - 48% lifeline rainfall).</li><li><b>IMD Agromet Advisory:</b> Real-time district-level rain forecasts issued twice weekly (Tuesdays & Fridays) through Gramin Krishi Mausam Sewa.</li><li><b>Storm & Heavy Rain Protocol:</b> Create drainage channels across paddy & cotton fields 24 hours prior to cyclone warnings; suspend fertilizer spraying during cloudy/rainy days.</li><li><b>Heatwave Care:</b> Provide light evening irrigations to vegetables and orchard trees during peak summer months.</li></ul>"
      },
      ta: { 
        title: "பருவமழை முன்னறிவிப்பு & பயிர் பாதுகாப்பு", 
        content: "<ul><li><b>பருவமழைக் காலங்கள்:</b> தென்மேற்குப் பருவமழை (ஜூன்-செப்டம்பர்), வடகிழக்குப் பருவமழை (அக்டோபர்-டிசம்பர் - தமிழகத்தின் 48% மழைப் பொழிவு).</li><li><b>வானிலை முன்னறிவிப்பு:</b> வானிலை ஆய்வு மையம் (IMD) வாரத்தில் இருமுறை (செவ்வாய், வெள்ளி) வட்டார அளவிலான மழை அறிவிப்புகளை வெளியிடுகிறது.</li><li><b>கனமழை எச்சரிக்கை மேலாண்மை:</b> புயல், மழை எச்சரிக்கையின் போது நிலத்தில் வடிகால் வசதி செய்தல், உரம் இடுதல் மற்றும் பூச்சி மருந்து தெளிப்பதை தற்காலிகமாக நிறுத்த வேண்டும்.</li><li><b>கோடைக்காலப் பராமரிப்பு:</b> அதிக வெயில் காலத்தில் சொட்டு நீர் பாசனம் மூலம் மாலையில் நீர் பாய்ச்சுவது பயிர்களை வாடாமல் பாதுகாக்கும்.</li></ul>"
      }
    },

    // 18. Farm Schemes (விவசாய திட்டங்கள்)
    {
      id: "farm_schemes_list",
      categoryId: "schemes",
      en: { 
        title: "Micro-Irrigation & Farm Subsidies (மானியம்)", 
        content: "<ul><li><b>Pradhan Mantri Krishi Sinchayee Yojana (PMKSY):</b> 100% subsidy for Small/Marginal farmers (upto 5 acres) and 75% subsidy for other farmers on Drip & Sprinkler irrigation systems.</li><li><b>Kalaignarin All Village Integrated Agriculture Development Programme:</b> Solar pumps, desilting of ponds, free coconut saplings, and horticultural kit distribution.</li><li><b>Farm Machinery Subsidies:</b> 40-50% subsidy on tractors, power tillers, paddy transplanters, and rotavators via Uzhavan App.</li><li><b>How to Apply:</b> Register on the Tamil Nadu Government <b>A-Pandal Portal</b> or through the nearest Assistant Director of Agriculture (ADA) office.</li></ul>"
      },
      ta: { 
        title: "சொட்டு நீர் பாசன மானியம் & அரசு திட்டங்கள்", 
        content: "<ul><li><b>பிரதமரின் சொட்டு நீர் பாசனத் திட்டம் (PMKSY):</b> சிறு, குறு விவசாயிகளுக்கு (5 ஏக்கர் வரை) 100% முழு மானியம்; பெரு விவசாயிகளுக்கு 75% மானியத்தில் சொட்டு நீர் அமைப்புகள் வழங்கப்படுகின்றன.</li><li><b>கலைஞரின் அனைத்து கிராம ஒருங்கிணைந்த வேளாண் வளர்ச்சித் திட்டம்:</b> தரிசு நில மேம்பாடு, சோலார் மின் மோட்டார், இலவச தென்னங்கன்றுகள் மற்றும் பழச்செடிகள் விநியோகம்.</li><li><b>பண்ணை இயந்திர மானியம்:</b> டிராக்டர், பவர் டில்லர், நாற்று நடவு இயந்திரங்களுக்கு 40% முதல் 50% வரை மானியம்.</li><li><b>விண்ணப்பிக்கும் முறை:</b> உழவன் செயலி (Uzhavan App) அல்லது உங்கள் வட்டார வேளாண்மை உதவி இயக்குநர் (ADA) அலுவலகத்தில் விண்ணப்பிக்கலாம்.</li></ul>"
      }
    },

    // 19. Local Market (உள்ளூர் சந்தை)
    {
      id: "market_prices",
      categoryId: "market",
      en: { 
        title: "Uzhavar Sandhai & Direct Market Trading", 
        content: "<ul><li><b>Uzhavar Sandhai Network:</b> Over 180 direct farmers markets across Tamil Nadu operated by Agricultural Marketing Board. Farmers get 100% consumer price without middleman commission.</li><li><b>ID Card & Transport:</b> Registered farmers receive free Uzhavar Sandhai ID cards and free transport of farm produce on state transport buses.</li><li><b>Direct Paddy Procurement Centers (DPC):</b> TNCSC buys paddy directly at Minimum Support Price (MSP) with additional state incentive credited directly to farmer bank accounts.</li><li><b>e-NAM (National Agriculture Market):</b> Online electronic trading platform for online bidding and national-level commodity sales.</li></ul>"
      },
      ta: { 
        title: "உழவர் சந்தை & நேரடி நெல் கொள்முதல்", 
        content: "<ul><li><b>உழவர் சந்தை நேரடி விற்பனை:</b> இடைத்தரகர்கள் இன்றி விவசாயிகள் தங்களின் காய்கறிகளை நேரடியாக நுகர்வோருக்கு விற்று முழு லாபம் பெறலாம் (இலவச கடை & எடைத்தராசு வசதி).</li><li><b>விவசாயி அடையாள அட்டை:</b> உழவர் சந்தை அடையாள அட்டை உள்ள விவசாயிகள் அரசு பேருந்துகளில் தங்களின் காய்கறி மூட்டைகளை இலவசமாக ஏற்றிச் செல்லலாம்.</li><li><b>நேரடி நெல் கொள்முதல் நிலையங்கள் (DPC):</b> அரசு நிர்ணயித்த குறைந்தபட்ச ஆதரவு விலையில் (MSP) நெல் மூட்டைகள் விவசாயிகளிடமிருந்து நேரடியாகக் கொள்முதல் செய்யப்படுகின்றன.</li><li><b>ஈ-நாம் (e-NAM) தளம்:</b> தேசிய மின்னணு வேளாண் சந்தை மூலம் விளைபொருட்களை ஆன்லைன் ஏலம் மூலம் அதிக விலைக்கு விற்கலாம்.</li></ul>"
      }
    },

    // 20. Farm Jobs (விவசாய வேலைகள்)
    {
      id: "farm_jobs_info",
      categoryId: "jobs",
      en: { 
        title: "Agricultural Workforce & Skill Development", 
        content: "<ul><li><b>Skilled Roles:</b> Certified Drone Pilots, Polyhouse Supervisors, Grafting Specialists, Harvester Operators, Micro-Irrigation Technicians.</li><li><b>Skill Trainings:</b> TNAU and Krishi Vigyan Kendra (KVK) conduct monthly free residential training on mushroom cultivation, beekeeping, vermicomposting, and nursery grafting.</li><li><b>Labor Management:</b> Formation of farm labor groups and mechanization reduces reliance on manual peak labor shortages.</li></ul>"
      },
      ta: { 
        title: "பண்ணை வேலைவாய்ப்புகள் & திறன் பயிற்சிகள்", 
        content: "<ul><li><b>முக்கிய வேலைவாய்ப்புகள்:</b> விவசாய ட்ரோன் பைலட், பசுமைக்குடில் மேற்பார்வையாளர், ஒட்டுக்கட்டுதல் வல்லுநர், அறுவடை இயந்திர ஆப்ரேட்டர்.</li><li><b>இலவச திறன் பயிற்சிகள்:</b> TNAU மற்றும் கேவிகே (KVK) மையங்கள் மூலம் காளான் வளர்ப்பு, தேனீ வளர்ப்பு, மண்புழு உரம் தயாரித்தல் பயிற்சிகள் சான்றிதழுடன் வழங்கப்படுகின்றன.</li><li><b>கூட்டுப் பண்ணையம்:</b> உழவர் உற்பத்தியாளர் நிறுவனங்கள் (FPO) மூலம் வேளாண் இளைஞர்களுக்கு வேலைவாய்ப்புகள் உருவாக்கப்படுகின்றன.</li></ul>"
      }
    },

    // 21. Machinery Rental (இயந்திரம் வாடகைக்கு)
    {
      id: "machinery_rental_info",
      categoryId: "machinery",
      en: { 
        title: "Custom Hiring Centers (CHC) & Equipment Rental", 
        content: "<ul><li><b>Rental Machinery:</b> Tractors with rotavator, disc plough, laser land leveler, sugarcane trash shredder, multi-crop threshers, and combine harvesters.</li><li><b>Subsidized Government Rates:</b> AED (Agricultural Engineering Department) rents tractors @ ₹350-500/hr, combine harvesters @ ₹1,400-1,800/hr.</li><li><b>Booking:</b> Book machinery easily through the Tamil Nadu <b>Uzhavan App (உழவன் செயலி)</b> under the 'Hire Machinery' tab.</li></ul>"
      },
      ta: { 
        title: "குறைந்த வாடகையில் வேளாண் இயந்திரங்கள்", 
        content: "<ul><li><b>கிடைக்கும் இயந்திரங்கள்:</b> டிராக்டர், ரோட்டாவேட்டர், லேசர் நில சமன்படுத்தி, நாற்று நடவு இயந்திரம், சோகை நறுக்கும் கருவி, நெல் அறுவடை இயந்திரம் (Combine Harvester).</li><li><b>அரசு வாடகை மையங்கள் (CHC):</b> வேளாண் பொறியியல் துறை மூலம் அரசு நிர்ணயித்த மிகக் குறைந்த மணி நேர வாடகையில் இயந்திரங்கள் விவசாயிகளுக்கு வழங்கப்படுகின்றன.</li><li><b>முன்பதிவு முறை:</b> 'உழவன் செயலி' (Uzhavan App) மூலம் உங்கள் பகுதி வேளாண் பொறியியல் துறை இயந்திரங்களை வீட்டிலிருந்தே புக் செய்யலாம்.</li></ul>"
      }
    },

    // 22. Future Tech & Drones (எதிர்கால தொழில்நுட்பம்)
    {
      id: "future_tech_info",
      categoryId: "futuretech",
      en: { 
        title: "Agri Drones, IoT Sensors & Smart Precision Farming", 
        content: "<ul><li><b>Agricultural Drones:</b> Spray 1 acre in just 7-10 minutes with 90% water saving and uniform droplet coverage. Subsidies available up to ₹5 lakh for FPOs and ₹4 lakh for agri-graduates.</li><li><b>IoT Soil Sensors:</b> Solar-powered sensors monitor NPK, soil moisture, and pH in real-time, automatically triggering drip valves through mobile apps.</li><li><b>AI Disease Diagnosis:</b> Mobile camera scans analyze leaf spot or nutrient deficiency within seconds and recommend targeted remedies.</li></ul>"
      },
      ta: { 
        title: "விவசாய ட்ரோன்கள் & நவீன AI தொழில்நுட்பம்", 
        content: "<ul><li><b>விவசாய ட்ரோன் தெளிப்பு:</b> 1 ஏக்கர் நிலத்தில் வெறும் 7 முதல் 10 நிமிடங்களில் மருந்து தெளிக்கலாம்; 90% தண்ணீர் சேமிப்பு மற்றும் ஆட்கள் செலவு மிச்சம்.</li><li><b>ட்ரோன் மானியம்:</b> உழவர் உற்பத்தியாளர் நிறுவனங்களுக்கு (FPO) 75% மானியமும், வேளாண் பட்டதாரிகளுக்கு 50% மானியமும் அரசு வழங்குகிறது.</li><li><b>சென்சார் சொட்டு நீர் பாசனம்:</b> மண்ணின் ஈரப்பதத்தை மொபைல் ஆப் மூலம் அறிந்து மோட்டாரை தானாகவே ஆன்/ஆப் செய்யும் IoT தொழில்நுட்பம்.</li><li><b>AI பயிர் நோய் கண்டறிதல்:</b> பாதிக்கப்பட்ட இலையை ஸ்மார்ட்போன் கேமராவில் படம் பிடித்தால் நோய் விவரமும் அதற்கான மருந்துகளும் உடனே தெரியவரும்.</li></ul>"
      }
    },

    // 23. Herbal Remedies (மருத்துவ குறிப்புகள்)
    {
      id: "herbal_info",
      categoryId: "herbal",
      en: { 
        title: "Tamil Siddha Herbs & Traditional Natural Medicine", 
        content: "<ul><li><b>Tulsi (துளசி):</b> Relieves respiratory congestion, cough, enhances immunity; drink water boiled with 10 fresh leaves.</li><li><b>Thuthuvalai (தூதுவளை):</b> Exceptional remedy for chronic asthma, cold, and chest phlegm; consumed as soup, thuvaiyal, or rasam.</li><li><b>Adathoda (ஆடாதோடா):</b> Powerful bronchodilator for persistent cough and lung health; boil leaf juice with pure honey.</li><li><b>Keezhanelli (கீழாநெல்லி):</b> World-renowned Ayurvedic liver tonic and jaundice cure; taken crushed with fresh buttermilk on empty stomach.</li><li><b>Aloe Vera (கற்றாழை):</b> Cools body heat, cures stomach ulcers, promotes glowing skin and hair growth.</li></ul>"
      },
      ta: { 
        title: "பாரம்பரிய நாட்டு மூலிகைகள் & சித்த மருத்துவக் குறிப்புகள்", 
        content: "<ul><li><b>துளசி:</b> சளி, இருமல் நீங்கவும், நோய் எதிர்ப்புச் சக்தி அதிகரிக்கவும் துளசி இலை போட்டுக் காய்ச்சிய குடிநீர் சிறந்தது.</li><li><b>தூதுவளை:</b> ஆஸ்துமா, நாள்பட்ட நெஞ்சுச் சளி, இருமலுக்கு தூதுவளை ரசம், துவையல் சாப்பிட்டு வர உடனே குணமாகும்.</li><li><b>ஆடாதோடா:</b> தொடர் இருமல், மூச்சுத் திணறலுக்கு ஆடாதோடா இலைச்சாறுடன் தேன் கலந்து சாப்பிட நல்ல பலன் தரும்.</li><li><b>கீழாநெல்லி:</b> மஞ்சள் காமாலை, கல்லீரல் கோளாறுகளுக்கு கீழாநெல்லி இலையை மோரில் அரைத்துக் காலையில் வெறும் வயிற்றில் குடிக்க வேண்டும்.</li><li><b>சோற்றுக் கற்றாழை:</b> உடல் சூடு, வயிற்றுப் புண் (அல்சர்) குணமடைய கற்றாழை ஜெல்லை மோரில் கலந்து குடிக்கலாம்.</li></ul>"
      }
    },

    // 24. Govt Subsidies & Aid (அரசு திட்டங்கள்)
    {
      id: "govt_aid_info",
      categoryId: "govtschemes",
      en: { 
        title: "PM-Kisan & Tamil Nadu Welfare Schemes", 
        content: "<ul><li><b>PM-Kisan Samman Nidhi:</b> Direct income support of ₹6,000 per year transferred in 3 equal installments of ₹2,000 directly to farmer bank accounts.</li><li><b>Free Agricultural Electricity:</b> 24x7 free power for farmers with subsidized Tatkal connections for energizing new agricultural pumpsets.</li><li><b>Tarpaulin & Farm Pond Subsidies:</b> 50% subsidy on multi-layered tarpaulins for protecting harvested grains and 100% grant for digging farm ponds.</li><li><b>Pradhan Mantri Fasal Bima Yojana (PMFBY):</b> Low premium (1.5 - 2%) crop insurance securing total payout for flood, drought, or cyclone loss.</li></ul>"
      },
      ta: { 
        title: "PM-கிசான் & தமிழ்நாடு உழவர் நலத்திட்டங்கள்", 
        content: "<ul><li><b>PM-கிசான் திட்டம்:</b> தகுதியுள்ள விவசாயிகளுக்கு ஆண்டுக்கு ₹6,000 உதவித்தொகை 3 தவணைகளாக (தலா ₹2,000) நேரடியாக வங்கிக் கணக்கில் வரவு வைக்கப்படுகிறது.</li><li><b>இலவச விவசாய மின்சாரம்:</b> தமிழக அரசால் விவசாயிகளுக்கு 24 மணி நேரமும் இலவச மும்முனை மின்சாரம் வழங்கப்படுகிறது.</li><li><b>தார்பாய் மானியம்:</b> அறுவடை செய்த தானியங்களைப் பாதுகாக்க 50% மானியத்தில் தார்பாய்கள் வேளாண் விரிவாக்க மையங்களில் வழங்கப்படுகின்றன.</li><li><b>பிரதமரின் பயிர் காப்பீட்டுத் திட்டம் (PMFBY):</b> மிகக் குறைந்த பிரீமியத்தில் (1.5%) வெள்ளம், வறட்சி போன்ற இயற்கை பேரிடரால் ஏற்படும் பயிர் சேதங்களுக்கு முழு இழப்பீடு பெறலாம்.</li></ul>"
      }
    },

    // 25. Vegetables Cultivation (காய்கறிகள்)
    {
      id: "vegetables_info",
      categoryId: "vegetables",
      en: { 
        title: "Tomato, Brinjal, Bhendi & Shallots", 
        content: "<ul><li><b>Tomato (தக்காளி):</b> Varieties: PKM 1, Shivam, S-22, Arka Rakshak (triple disease resistant). Spacing: 60x45 cm. Yield: 15-25 tonnes/acre.</li><li><b>Brinjal / Eggplant (கத்தரி):</b> Varieties: Bhavani, Uthiramerur, Annamalai. Treat nursery seedlings against shoot & fruit borer. Yield: 12-18 tonnes/acre.</li><li><b>Bhendi / Okra (வெண்டை):</b> Varieties: Co 4, Mahyco Hybrid. Resistant to Yellow Vein Mosaic Virus (YVMV). Harvest tender pods every 2 days.</li><li><b>Small Onion / Shallots (சின்ன வெங்காயம்):</b> Varieties: Co (On) 5, CO 6. Plant on ridges at 15x10 cm. Essential application of Sulphur increases pungency and yield (6-8 tonnes/acre).</li><li><b>Chilli (மிளகாய்):</b> Varieties: K1, K2, PKM 1. Spacing: 60x30 cm. Yield: 1.5 - 2.5 tonnes dry chillies/acre.</li></ul>"
      },
      ta: { 
        title: "காய்கறி சாகுபடி வழிகாட்டி (தக்காளி, கத்தரி, வெண்டை)", 
        content: "<ul><li><b>தக்காளி:</b> ரகங்கள்: PKM 1, சிவம், அர்கா ரக்சக் (முப்பெரும் நோய் எதிர்ப்பு ரகம்). இடைவெளி: 60x45 செ.மீ. மகசூல்: ஏக்கருக்கு 18-25 டன்.</li><li><b>கத்தரி:</b> பவானி, உத்திரமேரூர், அண்ணாமலை ரகங்கள். காய்த்துளைப்பான் வராமல் தடுக்க விளக்குப் பொறி மற்றும் இனக்கவர்ச்சி பொறிகளை வைக்கவும். மகசூல்: ஏக்கருக்கு 15 டன்.</li><li><b>வெண்டை:</b> கோ 4, மகிகோ ஹைபிரிட் ரகங்கள். மஞ்சள் நரம்பு தேமல் நோய் தாக்காத ரகங்களைத் தேர்வு செய்து 2 நாட்களுக்கு ஒரு முறை பிஞ்சு காய்களைப் பறிக்க வேண்டும்.</li><li><b>சின்ன வெங்காயம்:</b> கோ-5, கோ-6 ரகங்கள். பார்களில் 15x10 செ.மீ இடைவெளியில் நடவும். ஜிப்சம் இடுவதன் மூலம் காரத்தன்மையும் நல்ல திரட்சியும் கிடைக்கும். மகசூல்: ஏக்கருக்கு 6-8 டன்.</li><li><b>மிளகாய்:</b> கே-1, கே-2, PKM 1 ரகங்கள். இலைப்பேன் மற்றும் அசுவினி வராமல் வேப்பெண்ணெய் கரைசல் 3% தெளிக்கவும். மகசூல்: ஏக்கருக்கு 2 டன் காய்ந்த மிளகாய்.</li></ul>"
      }
    }
  ]
};

// Initialize or update localStorage with new authentic data
const DATA_VERSION = "v13_book_my_slot_services";
const currentVersion = localStorage.getItem("nv_data_version");

if (!localStorage.getItem("nv_data") || currentVersion !== DATA_VERSION) {
  localStorage.setItem("nv_data", JSON.stringify(defaultData));
  localStorage.setItem("nv_data_version", DATA_VERSION);
}

window.getData = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem("nv_data"));
    return {
      ...defaultData,
      ...parsed,
      gallerySlides: defaultData.gallerySlides,
      thirukkurals: defaultData.thirukkurals,
      categories: defaultData.categories,
      topics: defaultData.topics,
      bookingServices: defaultData.bookingServices
    };
  } catch (e) {
    return defaultData;
  }
};
window.saveData = (data) => localStorage.setItem("nv_data", JSON.stringify(data));
