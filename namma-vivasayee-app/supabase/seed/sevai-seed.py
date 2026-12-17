# Builds frontend/src/data/sevai-seed.json — the starting content of Uzhavar Sevai
# (market prices, seed & fertilizer stock, schemes, buy & sell, questions, announcements, tips).
# Run: python3 supabase/seed/sevai-seed.py   then   node supabase/seed/generate-sevai-sql.cjs
import json, os

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")

# ---------- Daily market prices (₹; prev = previous day's modal price) ----------
C = {  # id: (en, ta, category, unit)
    "tomato": ("Tomato", "தக்காளி", "vegetable", "kg"),
    "onion_big": ("Onion (big)", "பெரிய வெங்காயம்", "vegetable", "kg"),
    "onion_small": ("Small onion", "சின்ன வெங்காயம்", "vegetable", "kg"),
    "potato": ("Potato", "உருளைக்கிழங்கு", "vegetable", "kg"),
    "brinjal": ("Brinjal", "கத்தரிக்காய்", "vegetable", "kg"),
    "bhendi": ("Ladies finger", "வெண்டைக்காய்", "vegetable", "kg"),
    "carrot": ("Carrot", "கேரட்", "vegetable", "kg"),
    "beans": ("Beans", "பீன்ஸ்", "vegetable", "kg"),
    "cabbage": ("Cabbage", "முட்டைக்கோஸ்", "vegetable", "kg"),
    "chilli": ("Green chilli", "பச்சை மிளகாய்", "vegetable", "kg"),
    "drumstick": ("Drumstick", "முருங்கைக்காய்", "vegetable", "kg"),
    "coconut": ("Coconut", "தேங்காய்", "fruit", "nut"),
    "banana": ("Banana (Poovan)", "பூவன் வாழைப்பழம்", "fruit", "kg"),
    "paddy": ("Paddy (common)", "நெல் (சாதா ரகம்)", "grain", "quintal"),
    "maize": ("Maize", "மக்காச்சோளம்", "grain", "quintal"),
    "blackgram": ("Black gram", "உளுந்து", "pulse", "quintal"),
    "groundnut": ("Groundnut (pods)", "நிலக்கடலை", "oilseed", "quintal"),
    "turmeric": ("Turmeric (finger)", "மஞ்சள் (விரலி)", "spice", "quintal"),
    "copra": ("Copra", "கொப்பரை", "oilseed", "quintal"),
    "cotton": ("Cotton (kapas)", "பருத்தி", "fibre", "quintal"),
    "jasmine": ("Jasmine (Malli)", "மல்லிகைப் பூ", "flower", "kg"),
}
M = {  # market id: (en, ta, district)
    "koyambedu": ("Koyambedu, Chennai", "கோயம்பேடு, சென்னை", "Chennai"),
    "oddanchatram": ("Oddanchatram", "ஒட்டன்சத்திரம்", "Dindigul"),
    "mattuthavani": ("Mattuthavani, Madurai", "மாட்டுத்தாவணி, மதுரை", "Madurai"),
    "coimbatore": ("MGR Market, Coimbatore", "எம்ஜிஆர் மார்க்கெட், கோயம்புத்தூர்", "Coimbatore"),
    "erode": ("Erode Regulated Market", "ஈரோடு ஒழுங்குமுறை விற்பனைக்கூடம்", "Erode"),
    "thanjavur": ("Thanjavur Regulated Market", "தஞ்சாவூர் ஒழுங்குமுறை விற்பனைக்கூடம்", "Thanjavur"),
    "salem": ("Salem Market", "சேலம் சந்தை", "Salem"),
    "trichy": ("Gandhi Market, Tiruchirappalli", "காந்தி மார்க்கெட், திருச்சி", "Tiruchirappalli"),
}
P = [  # commodity, market, min, max, modal, prev
    ("tomato", "koyambedu", 18, 26, 22, 25), ("tomato", "oddanchatram", 15, 22, 19, 18), ("tomato", "salem", 16, 24, 20, 21),
    ("onion_big", "koyambedu", 32, 40, 36, 35), ("onion_big", "trichy", 30, 38, 34, 34),
    ("onion_small", "trichy", 45, 60, 52, 48), ("onion_small", "mattuthavani", 48, 62, 55, 55),
    ("potato", "koyambedu", 28, 35, 31, 32), ("brinjal", "oddanchatram", 22, 36, 28, 24), ("brinjal", "mattuthavani", 25, 40, 32, 33),
    ("bhendi", "oddanchatram", 28, 42, 35, 38), ("carrot", "coimbatore", 40, 55, 48, 45), ("beans", "coimbatore", 50, 70, 60, 64),
    ("cabbage", "coimbatore", 15, 22, 18, 18), ("chilli", "oddanchatram", 35, 50, 42, 40), ("drumstick", "mattuthavani", 60, 90, 75, 82),
    ("coconut", "coimbatore", 18, 25, 22, 21), ("banana", "trichy", 30, 40, 35, 35),
    ("paddy", "thanjavur", 2250, 2450, 2350, 2340), ("maize", "salem", 2200, 2400, 2300, 2310),
    ("blackgram", "thanjavur", 8000, 9500, 8800, 8650), ("groundnut", "salem", 6500, 7200, 6900, 6950),
    ("turmeric", "erode", 11000, 14000, 12600, 12400), ("copra", "erode", 10000, 12000, 11200, 11200),
    ("cotton", "salem", 6800, 7500, 7150, 7100), ("jasmine", "mattuthavani", 400, 900, 650, 520),
]
prices = []
for i, (c, m, lo, hi, modal, prev) in enumerate(P, 1):
    en, ta, cat, unit = C[c]; men, mta, dist = M[m]
    prices.append({"id": i, "commodity": c, "en": en, "ta": ta, "category": cat, "unit": unit,
                   "market": m, "market_en": men, "market_ta": mta, "district": dist,
                   "min_price": lo, "max_price": hi, "modal_price": modal, "prev_price": prev})

# ---------- Seed & fertilizer stock at outlets ----------
O = [  # outlet, type, district, block, phone
    ("Agricultural Extension Centre, Orathanadu", "government", "Thanjavur", "Orathanadu", "04372 233 100"),
    ("Primary Agricultural Co-op Society, Papanasam", "cooperative", "Thanjavur", "Papanasam", "04374 222 410"),
    ("Agricultural Extension Centre, Mannargudi", "government", "Tiruvarur", "Mannargudi", "04367 252 115"),
    ("Sri Murugan Agro Inputs, Gobichettipalayam", "private", "Erode", "Gobichettipalayam", "94430 21876"),
    ("Agricultural Extension Centre, Pollachi North", "government", "Coimbatore", "Pollachi", "04259 224 310"),
    ("Primary Agricultural Co-op Society, Melur", "cooperative", "Madurai", "Melur", "0452 241 5520"),
    ("Agricultural Extension Centre, Tindivanam", "government", "Villupuram", "Tindivanam", "04147 222 340"),
    ("Kaveri Fertilisers & Seeds, Attur", "private", "Salem", "Attur", "98427 66120"),
]
S = [  # outlet index, type, item, variety, qty, unit
    (0, "seed", "Paddy", "ADT 53", 1200, "kg"), (0, "seed", "Paddy", "CO 51", 800, "kg"), (0, "fertilizer", "Urea", "45 kg bag", 340, "bag"),
    (0, "fertilizer", "DAP", "50 kg bag", 120, "bag"), (1, "fertilizer", "Urea", "45 kg bag", 210, "bag"), (1, "fertilizer", "MOP (Potash)", "50 kg bag", 95, "bag"),
    (1, "fertilizer", "Complex 17:17:17", "50 kg bag", 60, "bag"), (2, "seed", "Paddy", "TKM 13", 650, "kg"), (2, "seed", "Black gram", "VBN 8", 300, "kg"),
    (2, "fertilizer", "Zinc sulphate", "5 kg pack", 140, "pack"), (3, "fertilizer", "DAP", "50 kg bag", 75, "bag"), (3, "seed", "Maize (hybrid)", "Private hybrid", 400, "kg"),
    (4, "seed", "Groundnut", "TMV 14", 900, "kg"), (4, "fertilizer", "Gypsum", "50 kg bag", 180, "bag"), (5, "fertilizer", "Urea", "45 kg bag", 0, "bag"),
    (5, "fertilizer", "DAP", "50 kg bag", 44, "bag"), (6, "seed", "Black gram", "VBN 8", 420, "kg"), (6, "fertilizer", "Urea", "45 kg bag", 260, "bag"),
    (7, "fertilizer", "MOP (Potash)", "50 kg bag", 130, "bag"), (7, "seed", "Cotton", "Private Bt hybrid", 150, "packet"),
]
stock = []
for i, (oi, typ, item, variety, qty, unit) in enumerate(S, 1):
    name, otype, dist, block, phone = O[oi]
    stock.append({"id": i, "outlet": name, "outlet_type": otype, "district": dist, "block": block, "phone": phone,
                  "item_type": typ, "item": item, "variety": variety, "quantity": qty, "unit": unit})

# ---------- Government schemes ----------
NOTE_EN = "Amounts and rules change from year to year — check the official site or your Agricultural Officer before applying."
NOTE_TA = "தொகைகளும் விதிகளும் ஆண்டுதோறும் மாறலாம் — விண்ணப்பிக்கும் முன் அதிகாரப்பூர்வ இணையதளம் அல்லது வேளாண் அலுவலரிடம் உறுதி செய்யுங்கள்."
schemes = [
    {"id": "pm-kisan", "category": "income", "department": "Government of India", "link": "https://pmkisan.gov.in",
     "en": {"title": "PM-KISAN income support", "summary": "₹6,000 a year paid directly to the bank account of eligible farmer families, in three instalments of ₹2,000.",
            "eligibility": "Land-holding farmer families, with some exclusions (for example income-tax payers and institutional land holders).",
            "documents": "Aadhaar, bank account linked to Aadhaar, land records (patta).",
            "how": "Register on the PM-KISAN portal, at a Common Service Centre (CSC) or through the Agricultural Officer; complete e-KYC."},
     "ta": {"title": "பிஎம்-கிசான் வருமான உதவி", "summary": "தகுதியுள்ள விவசாயக் குடும்பங்களின் வங்கிக் கணக்கில் ஆண்டுக்கு ₹6,000, தலா ₹2,000 வீதம் மூன்று தவணைகளாக.",
            "eligibility": "நிலம் வைத்துள்ள விவசாயக் குடும்பங்கள் (வருமான வரி செலுத்துவோர் போன்ற சில விலக்குகள் உண்டு).",
            "documents": "ஆதார், ஆதாருடன் இணைந்த வங்கிக் கணக்கு, நில ஆவணம் (பட்டா).",
            "how": "பிஎம்-கிசான் இணையதளம், பொது சேவை மையம் (CSC) அல்லது வேளாண் அலுவலர் மூலம் பதிவு செய்து e-KYC முடிக்கவும்."}},
    {"id": "pmfby", "category": "insurance", "department": "Government of India", "link": "https://pmfby.gov.in",
     "en": {"title": "Crop insurance (PMFBY)", "summary": "Insurance for crop loss from drought, flood, pests and other natural causes. Farmer premium is 2% for kharif, 1.5% for rabi and 5% for commercial / horticulture crops.",
            "eligibility": "All farmers, including tenant farmers, growing notified crops in notified areas.",
            "documents": "Aadhaar, bank passbook, land record or tenancy document, sowing certificate.",
            "how": "Enrol before the season's last date through your bank, a CSC or the PMFBY portal. Track your application status on the portal."},
     "ta": {"title": "பயிர்க் காப்பீடு (PMFBY)", "summary": "வறட்சி, வெள்ளம், பூச்சி போன்றவற்றால் ஏற்படும் பயிர் இழப்புக்குக் காப்பீடு. விவசாயி செலுத்தும் பிரீமியம்: காரிஃப் 2%, ரபி 1.5%, வணிக / தோட்டக்கலைப் பயிர்கள் 5%.",
            "eligibility": "அறிவிக்கப்பட்ட பகுதிகளில் அறிவிக்கப்பட்ட பயிர் செய்யும் அனைத்து விவசாயிகளும் (குத்தகை விவசாயிகள் உட்பட).",
            "documents": "ஆதார், வங்கிப் புத்தகம், நில ஆவணம் அல்லது குத்தகை ஆவணம், விதைப்புச் சான்று.",
            "how": "பருவத்தின் கடைசி தேதிக்கு முன் வங்கி, CSC அல்லது PMFBY இணையதளம் மூலம் சேரவும்; நிலையை இணையதளத்தில் பார்க்கலாம்."}},
    {"id": "micro-irrigation", "category": "irrigation", "department": "Tamil Nadu Agriculture / Horticulture Department", "link": "https://www.tnagrisnet.tn.gov.in",
     "en": {"title": "Drip & sprinkler subsidy (micro irrigation)", "summary": "Subsidy for drip and sprinkler systems. In Tamil Nadu small and marginal farmers have been eligible for up to 100% and other farmers for up to 75% of the unit cost.",
            "eligibility": "Farmers with their own land and a water source; small / marginal farmer certificate for the higher rate.",
            "documents": "Chitta / adangal, Aadhaar, photo, water source details, small-marginal certificate if applicable.",
            "how": "Apply through the Agriculture or Horticulture Department office or the TNAgrisnet / Uzhavan app; a registered supplier designs and installs the system."},
     "ta": {"title": "சொட்டு நீர் & தெளிப்பு நீர் மானியம்", "summary": "சொட்டு நீர், தெளிப்பு நீர் அமைப்புகளுக்கு மானியம். தமிழ்நாட்டில் சிறு, குறு விவசாயிகளுக்கு 100% வரையும் பிற விவசாயிகளுக்கு 75% வரையும் வழங்கப்பட்டு வருகிறது.",
            "eligibility": "சொந்த நிலமும் நீர் ஆதாரமும் உள்ள விவசாயிகள்; அதிக மானியத்திற்குச் சிறு / குறு விவசாயி சான்று.",
            "documents": "சிட்டா / அடங்கல், ஆதார், புகைப்படம், நீர் ஆதார விவரம், தேவைப்பட்டால் சிறு-குறு சான்று.",
            "how": "வேளாண்மை அல்லது தோட்டக்கலைத் துறை அலுவலகம் அல்லது உழவன் செயலி மூலம் விண்ணப்பிக்கவும்; பதிவு பெற்ற நிறுவனம் அமைத்துத் தரும்."}},
    {"id": "soil-health-card", "category": "soil", "department": "Government of India / State Agriculture Department", "link": "https://soilhealth.dac.gov.in",
     "en": {"title": "Soil Health Card", "summary": "Free soil testing with a card that shows your soil's nutrient status and fertilizer advice for your crops.",
            "eligibility": "All farmers.", "documents": "Aadhaar, land survey number; a soil sample taken as advised by the department.",
            "how": "Contact the Agricultural Extension Centre or a soil testing lab (see Book My Slot → Soil Testing Labs)."},
     "ta": {"title": "மண் வள அட்டை", "summary": "இலவச மண் பரிசோதனை; மண்ணின் சத்து நிலையும் உங்கள் பயிர்களுக்கான உரப் பரிந்துரையும் அட்டையில் வழங்கப்படும்.",
            "eligibility": "அனைத்து விவசாயிகளும்.", "documents": "ஆதார், நில சர்வே எண்; துறை கூறியபடி எடுத்த மண் மாதிரி.",
            "how": "வேளாண் விரிவாக்க மையம் அல்லது மண் பரிசோதனை நிலையத்தை அணுகவும் (Book My Slot → மண் பரிசோதனை)."}},
    {"id": "kcc", "category": "credit", "department": "Banks / Government of India", "link": "",
     "en": {"title": "Kisan Credit Card (KCC)", "summary": "Short-term crop loans through banks. With the interest subvention scheme, loans up to ₹3 lakh carry 7% interest, with a further 3% incentive for prompt repayment.",
            "eligibility": "Farmers (owners and tenants), animal husbandry and fisheries farmers.", "documents": "Aadhaar, land records, photo, bank KYC.",
            "how": "Apply at your bank branch or cooperative society; PM-KISAN beneficiaries can use the simplified KCC form."},
     "ta": {"title": "கிசான் கடன் அட்டை (KCC)", "summary": "வங்கிகள் மூலம் குறுகியகாலப் பயிர்க் கடன். வட்டி மானியத் திட்டத்தில் ₹3 லட்சம் வரை 7% வட்டி; உரிய நேரத்தில் திருப்பிச் செலுத்தினால் மேலும் 3% சலுகை.",
            "eligibility": "விவசாயிகள் (உரிமையாளர், குத்தகையாளர்), கால்நடை மற்றும் மீன்வளர்ப்போர்.", "documents": "ஆதார், நில ஆவணம், புகைப்படம், வங்கி KYC.",
            "how": "உங்கள் வங்கிக் கிளை அல்லது கூட்டுறவுச் சங்கத்தில் விண்ணப்பிக்கவும்."}},
    {"id": "pm-kusum", "category": "energy", "department": "Government of India / TEDA", "link": "https://pmkusum.mnre.gov.in",
     "en": {"title": "Solar pumps (PM-KUSUM)", "summary": "Subsidy for stand-alone solar irrigation pumps and for solarising grid-connected farm pumps.",
            "eligibility": "Individual farmers, groups, cooperatives and FPOs.", "documents": "Aadhaar, land records, bank details, water source details.",
            "how": "Apply through the state implementing agency's portal or the Agriculture Engineering Department."},
     "ta": {"title": "சூரிய ஒளி பம்ப் (PM-KUSUM)", "summary": "தனி சூரிய ஒளி பாசன பம்புகளுக்கும் மின் இணைப்பு பம்புகளைச் சூரிய ஒளிக்கு மாற்றவும் மானியம்.",
            "eligibility": "தனி விவசாயிகள், குழுக்கள், கூட்டுறவுகள், உழவர் உற்பத்தியாளர் நிறுவனங்கள்.", "documents": "ஆதார், நில ஆவணம், வங்கி விவரம், நீர் ஆதார விவரம்.",
            "how": "மாநில செயலாக்க நிறுவன இணையதளம் அல்லது வேளாண் பொறியியல் துறை மூலம் விண்ணப்பிக்கவும்."}},
    {"id": "farm-mechanisation", "category": "machinery", "department": "Agricultural Engineering Department", "link": "https://agrimachinery.nic.in",
     "en": {"title": "Farm machinery subsidy (SMAM)", "summary": "Subsidy on tractors, power tillers, transplanters and other equipment — typically 40–50% of the cost, with the higher rate for small, marginal, SC/ST and women farmers.",
            "eligibility": "Individual farmers and Custom Hiring Centres.", "documents": "Aadhaar, land records, bank details, quotation from a registered dealer.",
            "how": "Apply on the agricultural machinery portal or at the Agricultural Engineering Department office."},
     "ta": {"title": "பண்ணை இயந்திர மானியம் (SMAM)", "summary": "டிராக்டர், பவர் டில்லர், நடவு இயந்திரம் போன்றவற்றிற்கு மானியம் — பொதுவாக விலையில் 40–50%; சிறு, குறு, ஆதிதிராவிடர்/பழங்குடியினர் மற்றும் பெண் விவசாயிகளுக்கு அதிக விகிதம்.",
            "eligibility": "தனி விவசாயிகள் மற்றும் வாடகை இயந்திர மையங்கள்.", "documents": "ஆதார், நில ஆவணம், வங்கி விவரம், பதிவு பெற்ற விற்பனையாளர் விலைப்புள்ளி.",
            "how": "வேளாண் இயந்திர இணையதளம் அல்லது வேளாண் பொறியியல் துறை அலுவலகத்தில் விண்ணப்பிக்கவும்."}},
    {"id": "pkvy-organic", "category": "organic", "department": "Government of India / State Agriculture Department", "link": "https://pgsindia-ncof.gov.in",
     "en": {"title": "Organic farming clusters (PKVY)", "summary": "Support for groups of farmers who convert to organic farming, including inputs, training and PGS organic certification over three years.",
            "eligibility": "Farmers who join a cluster of about 20 hectares through the Agriculture Department.", "documents": "Aadhaar, land records, bank details.",
            "how": "Contact the Assistant Director of Agriculture in your block to join a cluster."},
     "ta": {"title": "இயற்கை வேளாண் குழுமங்கள் (PKVY)", "summary": "இயற்கை வேளாண்மைக்கு மாறும் விவசாயக் குழுக்களுக்கு மூன்று ஆண்டுகள் இடுபொருள், பயிற்சி, PGS இயற்கைச் சான்றிதழ் உதவி.",
            "eligibility": "வேளாண் துறை மூலம் சுமார் 20 ஹெக்டேர் குழுமத்தில் சேரும் விவசாயிகள்.", "documents": "ஆதார், நில ஆவணம், வங்கி விவரம்.",
            "how": "உங்கள் வட்டார வேளாண் உதவி இயக்குநரை அணுகவும்."}},
]
for i, s in enumerate(schemes):
    s["sort"] = i
    s["en"]["note"] = NOTE_EN
    s["ta"]["note"] = NOTE_TA

# ---------- Buy & sell ----------
img = lambda f: f"vivasayam/images/{f}"
listings = [
    {"id": "L-100001", "nv_id": "NV-020010", "kind": "sell", "category": "grain", "title": "Paddy ADT 53 — 40 bags (60 kg)", "description": "Samba harvest, sun dried, moisture about 14%. Pick-up from Kumbakonam.", "price": 1450, "price_unit": "bag", "quantity": "40 bags", "district": "Thanjavur", "village": "Kumbakonam", "phone": "9876500010", "photos": [img("farming.webp")], "status": "active"},
    {"id": "L-100002", "nv_id": "NV-020010", "kind": "sell", "category": "vegetable", "title": "Small onion — 2 tonnes", "description": "Graded, ready for market. Price negotiable for full lot.", "price": 50, "price_unit": "kg", "quantity": "2 tonnes", "district": "Thanjavur", "village": "Papanasam", "phone": "9876500010", "photos": [img("vegetables.jpg")], "status": "active"},
    {"id": "L-100003", "nv_id": "MF-005010", "kind": "rent_machine", "category": "machinery", "title": "Power tiller 9 HP on rent", "description": "With operator. Minimum 4 hours. Erode and Gobi area.", "price": 650, "price_unit": "hour", "quantity": "2 machines", "district": "Erode", "village": "Gobichettipalayam", "phone": "9840012345", "photos": [img("machinery.jpg")], "status": "active"},
    {"id": "L-100004", "nv_id": "NV-020010", "kind": "lease_land", "category": "land", "title": "3 acres wet land for lease (borewell)", "description": "Canal + borewell, suitable for paddy and banana. 1-year lease.", "price": 25000, "price_unit": "acre / year", "quantity": "3 acres", "district": "Thanjavur", "village": "Thiruvidaimaruthur", "phone": "9876500010", "photos": [img("slider1.jpg")], "status": "active"},
    {"id": "L-100005", "nv_id": "NV-020010", "kind": "cattle", "category": "cattle", "title": "Jersey cross cow — 2nd calving", "description": "Gives about 10 litres a day. Vaccinated. Calf 2 months.", "price": 52000, "price_unit": "each", "quantity": "1", "district": "Thanjavur", "village": "Kumbakonam", "phone": "9876500010", "photos": [img("livestock.jpg")], "status": "active"},
    {"id": "L-100006", "nv_id": "GU-030010", "kind": "buy", "category": "fruit", "title": "Wanted: Poovan banana, 1 tonne a week", "description": "Regular weekly purchase for our shop in Chennai. Farmers near Trichy preferred.", "price": None, "price_unit": "", "quantity": "1 tonne / week", "district": "Chennai", "village": "Teynampet", "phone": "9876543210", "photos": [img("fruits.jpg")], "status": "active"},
    {"id": "L-100007", "nv_id": "MF-005010", "kind": "sell", "category": "inputs", "title": "Neem cake — 50 kg bags", "description": "Organic manure and soil pest control. Door delivery within 50 km.", "price": 900, "price_unit": "bag", "quantity": "200 bags", "district": "Erode", "village": "Perundurai", "phone": "9840012345", "photos": [img("organic.jpg")], "status": "active"},
]

# ---------- Ask an expert ----------
questions = [
    {"id": "Q-100001", "nv_id": "NV-020010", "crop": "Paddy", "title": "Leaves rolled with white streaks in my paddy", "body": "Samba crop at 45 days. Many leaves are folded lengthwise with white patches. What should I do?", "photo": img("plantdiseases.jpg"),
     "answers": [{"id": "A-1", "by": "expert", "name": "Namma Vivasayee Agri Desk", "body": "This looks like leaf folder damage. Check 10 hills: if more than 2 damaged leaves per hill, act. First try: light traps at night, avoid extra urea, spray neem oil 3% or a recommended insecticide as per label. Confirm with your Agricultural Officer before spraying chemicals."}]},
    {"id": "Q-100002", "nv_id": "NV-020010", "crop": "Banana", "title": "When should I give potash to banana?", "body": "Poovan banana, 3 months after planting. How to split the fertilizer?", "photo": "",
     "answers": [{"id": "A-2", "by": "expert", "name": "Namma Vivasayee Agri Desk", "body": "Banana needs a lot of potash. Split it into 3–4 doses between the 3rd and 7th month, applied in a ring 30–45 cm from the plant and followed by irrigation. A soil test gives the exact dose for your field."}]},
    {"id": "Q-100003", "nv_id": "GU-030010", "crop": "Terrace garden", "title": "Best vegetables for a terrace garden in Chennai?", "body": "I have 200 sq ft of terrace. What grows well in October?", "photo": "", "answers": []},
]

# ---------- Announcements & tips ----------
announcements = [
    {"id": "N-1", "kind": "weather", "en": {"title": "North-east monsoon advisory", "body": "Clear field drains, avoid spraying before rain, and keep harvested grain covered."}, "ta": {"title": "வடகிழக்குப் பருவமழை அறிவுரை", "body": "வயல் வடிகால்களைச் சுத்தம் செய்யுங்கள், மழைக்கு முன் தெளிக்க வேண்டாம், அறுவடை தானியத்தை மூடி வையுங்கள்."}},
    {"id": "N-2", "kind": "scheme", "en": {"title": "Samba crop insurance enrolment is open", "body": "Enrol your samba paddy under PMFBY through your bank or CSC before the last date."}, "ta": {"title": "சம்பா பயிர்க் காப்பீடு பதிவு தொடங்கியது", "body": "கடைசி தேதிக்கு முன் வங்கி அல்லது பொது சேவை மையம் மூலம் சம்பா நெல்லை PMFBY-இல் பதிவு செய்யுங்கள்."}},
    {"id": "N-3", "kind": "event", "en": {"title": "Soil testing camp — Orathanadu", "body": "Free soil testing at the Agricultural Extension Centre this Saturday, 9 AM to 1 PM."}, "ta": {"title": "மண் பரிசோதனை முகாம் — ஒரத்தநாடு", "body": "இந்த சனிக்கிழமை காலை 9 முதல் மதியம் 1 வரை வேளாண் விரிவாக்க மையத்தில் இலவச மண் பரிசோதனை."}},
]
tips = [
    {"en": "Test your soil once in two to three years — it tells you exactly how much fertilizer to buy.", "ta": "இரண்டு மூன்று ஆண்டுகளுக்கு ஒருமுறை மண் பரிசோதனை செய்யுங்கள் — எவ்வளவு உரம் வாங்க வேண்டும் என்பதைத் துல்லியமாகச் சொல்லும்."},
    {"en": "Spray in the early morning or late evening, when there is little wind and bees are not active.", "ta": "காற்று குறைவாகவும் தேனீக்கள் இல்லாத நேரத்திலும் — அதிகாலை அல்லது மாலையில் தெளியுங்கள்."},
    {"en": "Grow a border crop of maize or sorghum around vegetables to reduce sucking pests.", "ta": "சாறு உறிஞ்சும் பூச்சிகளைக் குறைக்கக் காய்கறிகளைச் சுற்றி மக்காச்சோளம் அல்லது சோளம் வரப்புப் பயிராக வளர்க்கலாம்."},
    {"en": "Keep 10% of the field area for green manure crops like daincha once a year to build soil carbon.", "ta": "மண்ணின் கரிமச் சத்தை உயர்த்த ஆண்டுக்கு ஒருமுறை தக்கைப்பூண்டு போன்ற பசுந்தாள் உரப் பயிர் வளர்க்கலாம்."},
    {"en": "Store seeds dry and cool, in clean bags off the floor; mix with neem leaves to keep storage pests away.", "ta": "விதைகளை உலர்ந்த, குளிர்ந்த இடத்தில், தரையில் படாமல் சுத்தமான பைகளில் வையுங்கள்; வேப்பிலை கலந்தால் சேமிப்புப் பூச்சிகள் வராது."},
    {"en": "Drip irrigation with fertigation can save close to half the water used in flood irrigation.", "ta": "உரப்பாசனத்துடன் சொட்டு நீர்ப் பாசனம் வாய்க்கால் பாசனத்தை விடக் கிட்டத்தட்டப் பாதி நீரைச் சேமிக்கும்."},
    {"en": "Vaccinate cattle against foot-and-mouth disease before the monsoon.", "ta": "பருவமழைக்கு முன் கால்நடைகளுக்குக் கோமாரி நோய்த் தடுப்பூசி போடுங்கள்."},
]

out = {"prices": prices, "stock": stock, "schemes": schemes, "listings": listings, "questions": questions, "announcements": announcements, "tips": tips}
path = os.path.join(ROOT, "frontend/src/data/sevai-seed.json")
json.dump(out, open(path, "w"), ensure_ascii=False, indent=1)
print("wrote", path, {k: len(v) for k, v in out.items()})
