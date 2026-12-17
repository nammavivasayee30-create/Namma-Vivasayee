-- 013_bms_additional_categories.sql
-- Book My Slot - Additional 6 Categories & Services Enhancement

-- 1. Schema updates for bookings table
alter table bookings add column if not exists village text not null default '';
alter table bookings add column if not exists provider_id text not null default '';
alter table bookings add column if not exists provider_name text not null default '';

-- Update bookings status constraint to include 'cancelled'
alter table bookings drop constraint if exists bookings_status_check;
alter table bookings add constraint bookings_status_check check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'completed'));

-- 2. Schema updates for bms_products table
alter table bms_products add column if not exists provider_name text not null default 'Namma Vivasayee Verified Hub';
alter table bms_products add column if not exists provider_info text not null default 'Verified & Certified Service Provider';
alter table bms_products add column if not exists service_locations text[] not null default '{}';
alter table bms_products add column if not exists is_active boolean not null default true;

-- Index for location filtering
create index if not exists bms_products_locations_idx on bms_products using gin (service_locations);
create index if not exists bms_products_active_idx on bms_products (category_id, is_active);

-- 3. Insert / Update the 6 new categories into viv_services
insert into viv_services (id, sort, icon, image, ta, en) values
(
  'irrigation-services', 10, '💧', 'images/farming.webp',
  '{"title":"பாசன சேவைகள் & மோட்டார் பம்புகள்","description":"வாட்டர் பம்ப் வாடகை, மோட்டார் பழுதுபார்ப்பு, சொட்டுநீர் & தெளிப்புநீர் பாசனம், பைப் வாடகை மற்றும் ஆழ்துளை கிணறு பராமரிப்பு."}'::jsonb,
  '{"title":"Irrigation Services","description":"Water pump rental, motor repair, drip & sprinkler installation, pipe hire, and borewell maintenance."}'::jsonb
),
(
  'agri-tech', 11, '🛰️', 'images/futuretech.jpg',
  '{"title":"அதிநவீன வேளாண் தொழில்நுட்பம்","description":"ட்ரோன் வழி பூச்சிக்கொல்லி & உரம் தெளித்தல், ஜி.பி.எஸ் நில அளவீடு, துல்லிய பண்ணை மேலாண்மை மற்றும் ஸ்மார்ட் பாசன கட்டுப்பாடு."}'::jsonb,
  '{"title":"Advanced Agricultural Technology","description":"Agricultural drone spraying, soil testing tech, GPS-based land survey, precision farming, and IoT smart monitoring."}'::jsonb
),
(
  'transport-logistics', 12, '🚛', 'images/machinery.jpg',
  '{"title":"விவசாய போக்குவரத்து & சரக்கு சேவை","description":"டிராக்டர் டிரெய்லர் வாடகை, அறுவடை பயிர் மொத்த போக்குவரத்து, விவசாய சரக்கு வாகனம், சந்தை போக்குவரத்து மற்றும் ஏற்று-இறக்கு சேவைகள்."}'::jsonb,
  '{"title":"Transportation and Logistics","description":"Tractor with trailer rental, harvested crop transportation, agricultural goods vehicles, farm-to-market transit, and loading crews."}'::jsonb
),
(
  'expert-services', 13, '👨‍🏫', 'images/education.jpg',
  '{"title":"வேளாண் வல்லுநர் சேவைகள் & ஆலோசனை","description":"வேளாண் விஞ்ஞானிகள் நேரடி ஆலோசனை, பயிர் நோய் கண்டறிதல், பூச்சி மேலாண்மை, மண் வள மேம்பாடு மற்றும் தோட்டக்கலை வழிகாட்டுதல்."}'::jsonb,
  '{"title":"Agricultural Expert Services","description":"Agronomist farm visits, crop disease diagnosis, pest management, soil fertility consultation, organic guidance, and horticulture advisory."}'::jsonb
),
(
  'testing-maintenance', 14, '🔬', 'images/soildisease.jpg',
  '{"title":"பரிசோதனை & பண்ணை பராமரிப்பு சேவைகள்","description":"அங்கீகரிக்கப்பட்ட மண் மற்றும் நீர் பரிசோதனை, விதை தரம், துல்லிய உர பரிந்துரை மற்றும் வயல்வெளி இயந்திர பழுதுபார்ப்பு."}'::jsonb,
  '{"title":"Testing and Farm Maintenance Services","description":"NABL accredited soil & water testing, seed quality testing, fertilizer recommendations, farm machinery repair, and equipment maintenance."}'::jsonb
),
(
  'post-harvest', 15, '🌾', 'images/slider_eatingseeds.jpg',
  '{"title":"அறுவடை பின்செய் நேர்த்தி & சேமிப்பு","description":"தானிய கல் நீக்கம் & சுத்தம் செய்தல், நிற வரிசை தரம் பிரித்தல், நவீன நெல் அரவை, பயிர் உலர்த்துதல், மரச்செக்கு எண்ணெய் மற்றும் குளிர்பதன கிடங்கு."}'::jsonb,
  '{"title":"Post-Harvest Processing","description":"Grain cleaning, optical grading, modern rice milling, solar & mechanical crop drying, traditional oil extraction, and cold storage booking."}'::jsonb
)
on conflict (id) do update set
  sort = excluded.sort,
  icon = excluded.icon,
  image = excluded.image,
  ta = excluded.ta,
  en = excluded.en,
  updated_at = now();

-- 4. Insert / Update the 36 Products & Services (6 per category)
insert into bms_products (
  id, category_id, category_name, title, title_ta, image, description, description_ta,
  specifications, specifications_ta, option_type, price, price_unit, price_per_day, price_per_acre,
  purchase_price, wholesale_price, pack_size, availability, booking_requirements, booking_requirements_ta,
  provider_name, provider_info, service_locations, is_active, sort
) values
-- =========================================================================================
-- CATEGORY 1: Irrigation Services (6 services)
-- =========================================================================================
(
  'water-pump-rental', 'irrigation-services', 'Irrigation Services',
  'Water Pump Rental (5HP / 7.5HP Diesel & Kerosene)', 'நீர் பம்ப் வாடகை (5HP / 7.5HP டீசல் & மண்ணெண்ணெய் பம்ப்)',
  'images/farming.webp',
  'High-discharge portable agricultural water pump sets suitable for irrigation from canals, open wells, and farm ponds.',
  'வாய்க்கால், திறந்தவெளி கிணறு மற்றும் பண்ணை குட்டைகளில் இருந்து பாசனம் செய்ய ஏற்ற அதிக திறன் கொண்ட நடமாடும் பம்ப் செட்.',
  '5HP-7.5HP Engine, 4-stroke air-cooled, 1000 LPM discharge rate, 50m heavy duty flexible hose delivery pipe included.',
  '5HP-7.5HP எஞ்சின், 4-ஸ்ட்ரோக் ஏர்-கூல்டு, நிமிடத்திற்கு 1000 லிட்டர் நீர் வெளியேற்றும் திறன், 50மீ பைப் உடன்.',
  'Rental', '₹350', 'per day', '₹350 / day', '₹600 / acre',
  '₹28,000', '₹25,000 (Bulk purchase)', 'Single Pump Unit with 50m Hose',
  'Available', 'Minimum 1 day rental. Delivery to farm gate available. Fuel at actuals.',
  'குறைந்தபட்சம் 1 நாள் வாடகை. வயல்வெளிக்கே கொண்டு வந்து தரப்படும். எரிபொருள் வாடிக்கையாளர் பொறுப்பு.',
  'Thanjavur Agro Irrigation Hub', 'Verified Government Certified Pump Rental Centre',
  array['Thanjavur', 'Tiruvarur', 'Nagapattinam', 'Mayiladuthurai', 'Tiruchirappalli', 'All Districts']::text[],
  true, 1
),
(
  'motor-pump-services', 'irrigation-services', 'Irrigation Services',
  'Motor Pump Rewinding & Emergency On-Field Repair', 'மோட்டார் பம்ப் ரீவைண்டிங் & வயல்வெளி பழுதுபார்ப்பு சேவை',
  'images/farming.webp',
  'Doorstep electrical repair and rewinding for agricultural submersible motors, mono-blocks, and open-well pumps.',
  'விவசாய சப்மர்சிபிள் மோட்டார்கள், மோனோ-பிளாக் மற்றும் திறந்தவெளி கிணற்று பம்புகளுக்கான உடனடி வயல்வெளி பழுதுநீக்கல்.',
  'Copper winding repair, starter box repair, capacitor replacement, bearing overhaul, thermal overload protection testing.',
  'செப்பு கம்பி ரீவைண்டிங், ஸ்டார்ட்டர் பாக்ஸ் சரிசெய்தல், பேரிங் மாற்றம் மற்றும் மின்னழுத்த பாதுகாப்பு சோதனை.',
  'Service', '₹850', 'per service visit', '₹850 / inspection', '',
  '', '', 'Per Motor Repair',
  'Available', 'Electrician team visits within 4 hours. Replacement motors available on standby.',
  '4 மணி நேரத்திற்குள் மெக்கானிக் வருகை தருவார். அவசர தேவைக்கு மாற்று மோட்டார் வசதி உண்டு.',
  'Tamil Nadu Agro Electricals & Repair Crew', 'Licensed Agricultural Electricians & Mechanics (15+ Yrs Exp)',
  array['Coimbatore', 'Tiruppur', 'Erode', 'Salem', 'Namakkal', 'All Districts']::text[],
  true, 2
),
(
  'drip-irrigation-installation', 'irrigation-services', 'Irrigation Services',
  'Drip Irrigation System Design & Field Installation', 'சொட்டுநீர் பாசன அமைப்பு வடிவமைப்பு & பொருத்துதல்',
  'images/farming.webp',
  'Customized drip irrigation system installation with automated fertigation venturi and 100% government subsidy assistance.',
  'அரசு மானிய வழிகாட்டுதலுடன் கூடிய துல்லிய சொட்டுநீர் பாசன வடிவமைப்பு மற்றும் வயல்வெளி பொருத்துதல் சேவை.',
  'Inline 16mm/20mm drip lines, 2LPH/4LPH pressure compensating drippers, hydrocyclone sand filter, venturi injector, 5-year warranty.',
  '16மிமீ/20மிமீ சொட்டுநீர் குழாய்கள், மணல் வடிகட்டி, வெஞ்சுரி உரம் செலுத்தும் கருவி, 5 வருட உத்தரவாதம்.',
  'Service', '₹3,500', 'per acre (Setup & Commissioning)', '', '₹3,500 / acre',
  '₹35,000 / acre (Full Kit)', '₹30,000 / acre (FPO bulk)', '1 Acre Complete Installation',
  'Available', 'Land sketch & water test report required. Subsidies up to 100% for small/marginal farmers.',
  'நில வரைபடம் மற்றும் நீர் பரிசோதனை அறிக்கை தேவை. சிறு/குறு விவசாயிகளுக்கு 100% வரை அரசு மானியம்.',
  'Jain & Netafim Certified Agri Engineers', 'PMKSY Registered Drip Implementation Partner',
  array['Madurai', 'Dindigul', 'Theni', 'Virudhunagar', 'Sivagangai', 'Ramanathapuram', 'All Districts']::text[],
  true, 3
),
(
  'sprinkler-system-installation', 'irrigation-services', 'Irrigation Services',
  'Micro & Overhead Sprinkler System Setup', 'மைக்ரோ & தெளிப்புநீர் பாசன அமைப்பு பொருத்துதல்',
  'images/farming.webp',
  'High-efficiency sprinkler irrigation setup ideal for pulses, oilseeds, groundnut, tea, and vegetable crops.',
  'பயறு வகைகள், நிலக்கடலை மற்றும் காய்கறி பயிர்களுக்கு ஏற்ற உயர் செயல்திறன் கொண்ட தெளிப்புநீர் பாசன கட்டமைப்பு.',
  'Impact sprinkler nozzles, 63mm/75mm HDPE quick-coupled pipes, 12m-18m spray radius, pressure regulator valve included.',
  'தாக்க தெளிப்பான் முனைகள், 63மிமீ/75மிமீ HDPE குழாய்கள், 12மீ-18மீ வட்ட தெளிப்பு பரப்பு, அழுத்த சீராக்கி.',
  'Service', '₹2,800', 'per acre', '', '₹2,800 / acre',
  '₹22,000 / acre (Equipment Kit)', '₹19,500 / acre (Bulk)', '1 Acre Sprinkler Grid',
  'Available', 'Water pump of at least 3HP required for optimal nozzle pressure.',
  'குறைந்தபட்சம் 3HP மோட்டார் பம்ப் அழுத்தம் தேவை.',
  'Kaveri Micro-Irrigation Solutions', 'Certified Water Conservation Agricultural Engineers',
  array['Krishnagiri', 'Dharmapuri', 'Vellore', 'Tiruvannamalai', 'Ranipet', 'All Districts']::text[],
  true, 4
),
(
  'irrigation-pipe-rental', 'irrigation-services', 'Irrigation Services',
  'Quick-Lock HDPE & Flexible Irrigation Pipe Rental', 'நெகிழ்வான HDPE பாசன குழாய்கள் வாடகை (100 மீட்டர்)',
  'images/farming.webp',
  'Heavy duty lightweight quick-lock HDPE irrigation pipes and canvas delivery hose available for rent on daily basis.',
  'சுலபமாக இடமாற்றக்கூடிய இலகுரக விரைவு-பூட்டு HDPE பாசன குழாய்கள் மற்றும் கேன்வாஸ் பைப் தினசரி வாடகைக்கு.',
  '2.5 inch & 3 inch diameter, 6-meter pipe lengths with latch-type quick couplers, UV-stabilized, burst pressure 6 kg/cm2.',
  '2.5 மற்றும் 3 அங்குல விட்டம், 6 மீட்டர் நீள துண்டுகள், விரைவு இணைப்பு வளையங்கள், 6 கி.கி/ச.செ.மீ தாங்கும் திறன்.',
  'Rental', '₹400', 'per 100 meters / day', '₹400 / day', '',
  '₹18,000 / 100m set', '₹15,500 / set (Wholesale)', '100m Bundle with Couplers',
  'Available', 'Deposit refundable on return. Flexible extension cords and bend connectors provided.',
  'திருப்பித் தரும்போது முன்வைப்புத் தொகை திருப்பித் தரப்படும். வளைவு இணைப்புகள் இலவசமாக வழங்கப்படும்.',
  'Uzhavan Pipe Rental Network', 'Verified Farm Equipment Rental Provider',
  array['Villupuram', 'Cuddalore', 'Kallakurichi', 'Perambalur', 'Ariyalur', 'All Districts']::text[],
  true, 5
),
(
  'borewell-pump-maintenance', 'irrigation-services', 'Irrigation Services',
  'Borewell Air-Compressor Flushing & Deep Camera Inspection', 'ஆழ்துளை கிணறு தூர்வாருதல் & கேமரா ஆய்வு சேவை',
  'images/farming.webp',
  'High-pressure air compressor borewell flushing, silt clearance, yield testing, and high-depth video camera scanning.',
  'அதிவேக அழுத்த காற்று மூலம் ஆழ்துளை கிணறு தூர்வாருதல், சேறு நீக்கம் மற்றும் பூமிக்கடி வீடியோ கேமரா ஆய்வு.',
  '1200 CFM high pressure compressor flushing up to 1200 ft depth, 360-degree color borewell camera, water yield rate measurement.',
  '1200 அடி ஆழம் வரை 1200 CFM அதிவேக கம்ப்ரசர் தூர்வாருதல், 360 டிகிரி வண்ண கேமரா ஆய்வு, நீர் மட்டம் அளவீடு.',
  'Service', '₹4,500', 'per borewell service', '₹4,500 / borewell', '',
  '', '', 'Single Borewell Service',
  'Available', 'Prior booking required. Farm accessibility for compressor truck needed.',
  'முன்பதிவு அவசியம். கம்ப்ரசர் வாகனம் வயல்வெளிக்கு வர தகுந்த வழிப்பாதை தேவை.',
  'Deepwell Agro Geotechnical Services', 'Certified Borewell Inspection Technicians',
  array['Salem', 'Namakkal', 'Karur', 'Dindigul', 'Tiruchirappalli', 'All Districts']::text[],
  true, 6
),

-- =========================================================================================
-- CATEGORY 2: Advanced Agricultural Technology (6 services)
-- =========================================================================================
(
  'drone-spraying', 'agri-tech', 'Advanced Agricultural Technology',
  'Agricultural Drone Spraying (Pesticides, Micronutrients & Nano Urea)', 'ட்ரோன் வழி பூச்சிக்கொல்லி & நானோ யூரியா தெளிப்பு சேவை',
  'images/futuretech.jpg',
  'High-precision GPS-guided autonomous drone spraying ensuring uniform foliar crop coverage while saving 90% water and 30% chemicals.',
  'ஜி.பி.எஸ் வழிகாட்டுதலுடன் கூடிய ட்ரோன் தெளிப்பு. 90% நீர் சேமிப்பு மற்றும் 30% மருந்து விரயம் தடுக்கும் நவீன முறை.',
  '16-Litre smart payload, radar terrain-following sensor, RTK GPS centimeter precision, uniform droplet size (100-250 microns).',
  '16 லிட்டர் கொள்ளளவு, தரை மட்ட உணரி, சென்டிமீட்டர் துல்லியம், 7 நிமிடங்களில் 1 ஏக்கர் தெளிக்கும் திறன்.',
  'Service', '₹450', 'per acre', '', '₹450 / acre',
  '₹4,80,000 (Drone Unit)', 'Contact for subsidy drone booking', '1 Acre Coverage',
  'Available', 'Chemicals / nano fertilizers provided by farmer or available on request. Covers 1 acre in 7-10 minutes.',
  'மருந்துகள் விவசாயி வழங்க வேண்டும். அல்லது முன்கூட்டியே ஆர்டர் செய்யலாம். 7-10 நிமிடங்களில் 1 ஏக்கர் தெளிக்கப்படும்.',
  'Garuda Agri Dronetech Services', 'DGCA Licensed Drone Pilots & TNAU Trained Sprayers',
  array['Thanjavur', 'Tiruvarur', 'Nagapattinam', 'Madurai', 'Coimbatore', 'Salem', 'All Districts']::text[],
  true, 1
),
(
  'soil-testing-tech', 'agri-tech', 'Advanced Agricultural Technology',
  'On-Field Instant Digital Soil Scanner (NPK & pH in 10 Mins)', 'கையடக்க டிஜிட்டல் மண் பரிசோதனை கருவி சேவை',
  'images/futuretech.jpg',
  'Portable IoT-enabled spectrophotometric soil analyzer that provides complete soil fertility report on-site in under 10 minutes.',
  'வயலிலேயே 10 நிமிடங்களில் NPK சத்துக்கள் மற்றும் pH கார-அமிலத்தன்மையை அளவிடும் கையடக்க டிஜிட்டல் கருவி.',
  'Near-Infrared (NIR) sensor, testing: Nitrogen, Phosphorus, Potassium, pH, Electrical Conductivity, and Organic Carbon.',
  'அகச்சிவப்பு சென்சார் தொழில்நுட்பம், தழை-மணி-சாம்பல் சத்துக்கள், pH, உவர்தன்மை மற்றும் கரிம கரிமச்சத்து அறிக்கை.',
  'Service', '₹300', 'per sample / plot', '', '',
  '₹65,000 (Device Purchase)', '', '1 Soil Sample Scan',
  'Available', 'Instant SMS / WhatsApp digital soil card delivered with crop-wise fertilizer dosage.',
  'உடனடி டிஜிட்டல் மண்வள அட்டை வாட்ஸ்அப் / எஸ்.எம்.எஸ் மூலம் வழங்கப்படும்.',
  'AgriBioTech Digital Labs', 'ICAR Certified Digital Soil Health Partner',
  array['Coimbatore', 'Erode', 'Tiruppur', 'Dindigul', 'Madurai', 'All Districts']::text[],
  true, 2
),
(
  'gps-land-surveying', 'agri-tech', 'Advanced Agricultural Technology',
  'RTK GPS Land Boundary & Elevation Survey', 'ஜி.பி.எஸ் நில எல்லை & உயர அளவீட்டு சேவை',
  'images/futuretech.jpg',
  'High-precision dual-frequency RTK GPS field boundary demarcation, acreage calculation, and digital 3D elevation contour mapping.',
  'துல்லியமான நில எல்லை அளவீடு, ஏக்கர் கணக்கீடு, வரப்பு மற்றும் வடிகால் அமைப்புக்கான 3D உயர வரைபட தயாரிப்பு.',
  'Centimeter-accuracy GNSS RTK receiver, CAD/GIS compatible map output, acreage calculation report, slope contour mapping.',
  'சென்டிமீட்டர் துல்லிய ஜி.பி.எஸ் கருவி, நில எல்லை வரைபடம், சாய்வு மற்றும் உயர கணக்கீட்டு அறிக்கை.',
  'Service', '₹1,500', 'per plot / acre', '', '₹1,500 / acre',
  '', '', 'Per Field Survey',
  'Available', 'Patta copy / survey number helpful. Digital PDF map and coordinates provided.',
  'பட்டா நகல் அல்லது சர்வே எண் தேவை. டிஜிட்டல் வரைபடம் மற்றும் அட்சரேகை விவரங்கள் வழங்கப்படும்.',
  'GeoAgri Land Surveyors', 'Certified Surveyors & Drone Mapping Engineers',
  array['Chennai', 'Kanchipuram', 'Chengalpattu', 'Tiruvallur', 'Vellore', 'All Districts']::text[],
  true, 3
),
(
  'precision-farming-consult', 'agri-tech', 'Advanced Agricultural Technology',
  'Precision Farming & Variable Rate Nutrient Management', 'துல்லிய பண்ணை மேலாண்மை & விஞ்ஞான ஆலோசனை',
  'images/futuretech.jpg',
  'Scientific advisory combining multispectral satellite vegetation index (NDVI), soil variability maps, and customized yield targeting.',
  'செயற்கைக்கோள் வரைபடம் மற்றும் மண் ஆய்வை இணைத்து அதிக மகசூல் பெற வழிகாட்டும் நவீன துல்லிய பண்ணை ஆலோசனை.',
  'NDVI crop vigor mapping, variable-rate fertilizer recommendation, sensor-based pest forecast, yield gap analysis.',
  'பயிர் பசுமை குறியீடு (NDVI), உர அளவு பரிந்துரை, பூச்சி தாக்குதல் முன்கணிப்பு, மகசூல் உயர்வு திட்டம்.',
  'Service', '₹1,200', 'per consultation / acre', '', '₹1,200 / acre',
  '', '', 'Full Crop Season Advisory',
  'Available', 'Available both on-farm and online via Google Meet. Suitable for high-value horticultural and field crops.',
  'நேரடி பண்ணை வருகை மற்றும் கூகுள் மீட் மூலம் ஆலோசனை. தோட்டக்கலை மற்றும் பணப்பயிர்களுக்கு மிகச் சிறந்தது.',
  'SmartAgri Precision Advisory', 'TNAU Precision Farming Scientists & Agronomists',
  array['Madurai', 'Theni', 'Dindigul', 'Virudhunagar', 'Tirunelveli', 'All Districts']::text[],
  true, 4
),
(
  'crop-monitoring', 'agri-tech', 'Advanced Agricultural Technology',
  'Satellite & IoT Weekly Crop Health Monitoring', 'செயற்கைக்கோள் வழி வாராந்திர பயிர் வளர்ச்சி கண்காணிப்பு',
  'images/futuretech.jpg',
  'Every 5-day satellite surveillance of your farmland to detect moisture stress, crop yellowing, disease outbreaks, and growth stages.',
  'ஒவ்வொரு 5 நாட்களுக்கும் செயற்கைக்கோள் மூலம் உங்கள் வயலை படம் பிடித்து நீர் பற்றாக்குறை மற்றும் பூச்சி தாக்குதலை எச்சரிக்கும் சேவை.',
  '10m spatial resolution optical pass, weekly WhatsApp progress reports, heat stress and drought early warning alerts.',
  '10 மீட்டர் துல்லிய செயற்கைக்கோள் பார்வை, வாராந்திர வாட்ஸ்அப் அறிக்கை, வறட்சி மற்றும் நோய் முன்கூட்டிய எச்சரிக்கை.',
  'Service', '₹800', 'per month / season', '', '',
  '', '', 'Monthly Monitoring Subscription',
  'Available', 'Requires geo-tagging your field boundaries during booking.',
  'முன்பதிவின் போது உங்கள் வயலின் 4 பக்க எல்லை விவரங்கள் தேவைப்படும்.',
  'Sentinel Farm Analytics', 'Space & Agri Remote Sensing Specialists',
  array['Thanjavur', 'Salem', 'Coimbatore', 'Tiruchirappalli', 'Erode', 'All Districts']::text[],
  true, 5
),
(
  'smart-irrigation-setup', 'agri-tech', 'Advanced Agricultural Technology',
  'IoT Automated Smart Irrigation & Mobile Motor Controller', 'ஸ்மார்ட் மொபைல் வழி தானியங்கி பாசன கட்டுப்பாடு அமைப்பு',
  'images/futuretech.jpg',
  'Turn on and monitor agricultural pumpsets from anywhere in the world using your mobile phone, with dry-run and phase fault protections.',
  'மொபைல் போன் மூலம் எங்கிருந்தும் மோட்டாரை இயக்கலாம். மின்சாரம், உலர்-ஓட்டம் மற்றும் மின்னழுத்த குறைபாடு பாதுகாப்புடன் கூடியது.',
  '4G IoT SIM-enabled motor controller, wireless soil moisture sensors, auto-scheduled timer, three-phase power sensor.',
  '4G சிம் மோட்டார் கட்டுப்படுத்தி, மண்ணின் ஈரப்பத உணரி, ஆட்டோ டைமர், 3-பேஸ் மின் பாதுகாப்பு அமைப்பு.',
  'Service', '₹6,500', 'per unit installed', '', '',
  '₹6,500 (Controller & Sensor)', '₹5,800 (FPO Bulk)', 'Complete Controller Kit with Installation',
  'Available', 'Includes 1 year hardware replacement warranty and technician installation.',
  '1 வருட உதிரிபாக உத்தரவாதம் மற்றும் தொழில்முறை டெக்னீஷியன் மூலம் பொருத்தப்படும்.',
  'AgroSense IoT Solutions', 'Hardware & Wireless Farm Automation Specialists',
  array['Coimbatore', 'Erode', 'Tiruppur', 'Salem', 'Krishnagiri', 'All Districts']::text[],
  true, 6
),

-- =========================================================================================
-- CATEGORY 3: Transportation and Logistics (6 services)
-- =========================================================================================
(
  'tractor-trailer-rental', 'transport-logistics', 'Transportation and Logistics',
  'Heavy Duty Tractor with Hydraulic Tipping Trailer (3 to 5 Tonne)', 'ஹைட்ராலிக் டிராக்டர் டிரெய்லர் வாடகை (3 முதல் 5 டன்)',
  'images/machinery.jpg',
  'Powerful 50HP tractor with hydraulic dump trailer for moving harvested paddy, sugarcane, manure, sand, and heavy agricultural goods.',
  'நெல், கரும்பு, உரம் மற்றும் கனரக விவசாய பொருட்களை ஏற்றிச் செல்ல 50HP ஹைட்ராலிக் டிராக்டர் டிரெய்லர் வாடகைக்கு.',
  '5-tonne hydraulic tipping bed, dual rear wheels, high clearance ground chassis, experienced driver included.',
  '5 டன் ஹைட்ராலிக் சாய்க்கும் டிரெய்லர், இரட்டை சக்கரங்கள், அனுபவமிக்க ஓட்டுநர் உடன் கிடைக்கும்.',
  'Rental', '₹700', 'per trip / hour', '₹4,500 / day', '',
  '', '', 'Single Tractor & Trailer',
  'Available', 'Minimum 2 hours booking or per-trip contract available.',
  'குறைந்தபட்சம் 2 மணிநேர முன்பதிவு அல்லது நடை ஒப்பந்தம் செய்யலாம்.',
  'Grama Vivasaya Logistics Hub', 'Verified Village Farm Vehicle Operators',
  array['Thanjavur', 'Tiruvarur', 'Nagapattinam', 'Mayiladuthurai', 'Cuddalore', 'All Districts']::text[],
  true, 1
),
(
  'harvest-crop-transport', 'transport-logistics', 'Transportation and Logistics',
  'Farm-Gate Harvested Paddy & Crop Bulk Haulage', 'வயலில் இருந்து நெல் & பயிர்கள் மொத்த போக்குவரத்து',
  'images/machinery.jpg',
  'Dedicated bulk transportation of harvested grain directly from threshing floors to Direct Purchase Centres (DPCs), warehouses, or mills.',
  'களத்துமேட்டில் இருந்து நேரடி நெல் கொள்முதல் நிலையம் (DPC) அல்லது ஆலைகளுக்கு நெல் மூட்டைகளை ஏற்றிச் செல்லும் சேவை.',
  'Heavy commercial lorries (10 to 16 tonne capacity), waterproof high-grade tarpaulin covers, digital weighment verification.',
  '10 முதல் 16 டன் கொள்ளளவு லாரிகள், மழைநீர் புகாத தார்ப்பாய் மூடி, எடை சரிபார்ப்பு வசதி.',
  'Service', '₹35', 'per bag (75kg)', '₹1,800 / trip (up to 20 km)', '',
  '', '', 'Per Load / Per Bag',
  'Available', 'Advance booking during harvest season recommended. Covers all DPC routes.',
  'அறுவடை காலத்தில் முன்கூட்டியே முன்பதிவு செய்வது நல்லது. அனைத்து கொள்முதல் நிலையங்களுக்கும் செல்லும்.',
  'Uzhavar Cargo Logistics', 'Official Mandi & DPC Transport Contractors',
  array['Thanjavur', 'Tiruvarur', 'Tiruchirappalli', 'Madurai', 'Villupuram', 'All Districts']::text[],
  true, 2
),
(
  'goods-vehicle-booking', 'transport-logistics', 'Transportation and Logistics',
  'Agricultural Goods Vehicle Booking (Tata Ace / Pickup 1.5 Tonne)', 'விவசாய மினி லாரி / பிக்கப் வாகனம் வாடகை (1.5 டன்)',
  'images/machinery.jpg',
  'Reliable mini commercial trucks for carrying vegetable crates, fruit baskets, seeds, fertilizers, and farm equipment.',
  'காய்கறி கூடைகள், பழங்கள், விதை மூட்டைகள் மற்றும் உரங்களை எடுத்துச் செல்ல 1.5 டன் மினி சரக்கு வாகனம்.',
  '1.5 Tonne payload capacity, side safety railings, covered canopy option for rain protection, GPS tracked vehicle.',
  '1.5 டன் எடை தாங்கும் திறன், பக்கவாட்டு பாதுகாப்பு கம்பிகள், மழை பாதுகாப்பு கூரை, ஜி.பி.எஸ் இணைப்பு.',
  'Rental', '₹1,200', 'base fare (includes 30 km)', '₹3,200 / day', '',
  '', '', 'Single Mini Truck Trip',
  'Available', 'Additional distance charged at ₹18 per km beyond base 30 km.',
  'அடிப்படை 30 கி.மீ தாண்டி செல்லும் ஒவ்வொரு கி.மீ-க்கும் ₹18 வசூலிக்கப்படும்.',
  'FastAgri Transport Network', 'Verified Commercial Goods Vehicle Fleet',
  array['Coimbatore', 'Madurai', 'Salem', 'Tiruchirappalli', 'Tirunelveli', 'All Districts']::text[],
  true, 3
),
(
  'farm-to-market-transport', 'transport-logistics', 'Transportation and Logistics',
  'Scheduled Farm-to-Uzhavar Sandhai Daily Morning Transit', 'உழவர் சந்தைக்கான அதிகாலை தினசரி போக்குவரத்து சேவை',
  'images/machinery.jpg',
  'Regular early-morning farm-gate pickup of freshly harvested vegetables and flowers, transported directly to urban Uzhavar Sandhais.',
  'அதிகாலையில் பறிக்கப்பட்ட காய்கறிகள் மற்றும் பூக்களை வயலில் இருந்து நேரடியாக உழவர் சந்தைக்கு கொண்டு சேர்க்கும் சேவை.',
  'Ventilated crates arrangement, timely 4:00 AM delivery to market stalls, shared logistics for smallholder farmers.',
  'காற்றோட்டமான கூடை வைக்கும் வசதி, காலை 4:00 மணிக்கே சந்தை சென்றடையும் உத்தரவாதம், சிறு விவசாயிகளுக்கு குறைந்த கட்டணம்.',
  'Service', '₹25', 'per vegetable crate / day', '', '',
  '', '', 'Per Crate Service',
  'Available', 'Daily morning schedule. Subscription available for weekly market vendors.',
  'தினசரி அதிகாலை சேவை. வாராந்திர சந்தை விற்பனையாளர்களுக்கு சிறப்பு கட்டணம்.',
  'Pasumai Uzhavar Sandhai Express', 'Dedicated Fresh Produce Logistics Network',
  array['Madurai', 'Dindigul', 'Salem', 'Coimbatore', 'Tirunelveli', 'All Districts']::text[],
  true, 4
),
(
  'loading-unloading-services', 'transport-logistics', 'Transportation and Logistics',
  'Skilled Agricultural Loading & Unloading Labour Gang', 'விவசாய சரக்கு ஏற்றுதல் & இறக்குதல் தொழிலாளர்கள்',
  'images/machinery.jpg',
  'Experienced agricultural labor squads for fast, careful loading and unloading of grain bags, fertilizer sacks, and produce crates.',
  'நெல் மூட்டைகள், உரம் மற்றும் விளைபொருட்களை விரைவாகவும் கவனமாகவும் லாரிகளில் ஏற்ற-இறக்க அனுபவம் வாய்ந்த தொழிலாளர்கள்.',
  'Trained handling team, weighing and counting assistance, stacking in godowns or farm sheds.',
  'பயிற்சி பெற்ற தொழிலாளர் குழு, எடை சரிபார்த்தல், கிடங்கு மற்றும் களத்தில் நேர்த்தியாக அடுக்குதல்.',
  'Service', '₹12', 'per bag (50kg-100kg)', '₹750 / worker / day', '',
  '', '', 'Per Bag or Daily Gang Rate',
  'Available', 'Minimum 50 bags or full-day team booking.',
  'குறைந்தபட்சம் 50 மூட்டைகள் அல்லது முழு நாள் குழு முன்பதிவு.',
  'Tamil Nadu Uzhavar Sumaithooki Sangam', 'Verified Local Agricultural Handling Crews',
  array['Thanjavur', 'Madurai', 'Salem', 'Coimbatore', 'Villupuram', 'Erode', 'All Districts']::text[],
  true, 5
),

-- =========================================================================================
-- CATEGORY 4: Agricultural Expert Services (6 services)
-- =========================================================================================
(
  'agronomist-consultation', 'expert-services', 'Agricultural Expert Services',
  'Senior Agronomist Field Visit & Crop Plan Advisory', 'மூத்த வேளாண் விஞ்ஞானி நேரடி பண்ணை ஆலோசனை',
  'images/education.jpg',
  'Comprehensive on-farm diagnostic inspection by qualified agronomists, complete with personalized crop health and yield enhancement plan.',
  'முதுநிலை வேளாண் விஞ்ஞானி உங்கள் வயலுக்கு நேரடியாக வந்து ஆய்வு செய்து அதிக மகசூலுக்கான முழுமையான வழிகாட்டுதல் வழங்கும் சேவை.',
  'Complete soil-water-crop audit, customized crop calendar, pest & disease forecasting, input cost optimization plan.',
  'மண்-நீர்-பயிர் முழு தணிக்கை, பருவ கால அட்டவணை, பூச்சி நோய் முன்கணிப்பு, சாகுபடி செலவு குறைப்பு திட்டம்.',
  'Service', '₹1,500', 'per field visit (Online Meet: ₹350)', '', '',
  '', '', 'Single Field Visit or Online Meet',
  'Available', 'Online consultations available via Google Meet. Physical visits scheduled within 48 hours.',
  'கூகுள் மீட் மூலம் ஆன்லைன் ஆலோசனையும் உண்டு. நேரடி வயல்வெளி வருகை 48 மணி நேரத்தில் ஒருங்கிணைக்கப்படும்.',
  'Namma Vivasayee Senior Agronomy Panel', 'Retired TNAU Professors & Certified Crop Advisors',
  array['Thanjavur', 'Madurai', 'Coimbatore', 'Salem', 'Tiruchirappalli', 'All Districts']::text[],
  true, 1
),
(
  'crop-disease-diagnosis', 'expert-services', 'Agricultural Expert Services',
  'Plant Pathology & Viral/Fungal Disease Diagnostic Service', 'பயிர் நோய் கண்டறிதல் & உடனடி தீர்வு வழிகாட்டுதல்',
  'images/education.jpg',
  'Rapid scientific diagnosis of yellowing, wilting, blight, spots, and viral stunted growth with specific, low-toxicity curative sprays.',
  'பயிர்களில் தோன்றும் இலைக்கருகல், வாடல் நோய், மஞ்சள் தேமல் மற்றும் பூஞ்சான நோய்களை துல்லியமாக கண்டறிந்து தீர்வு காணுதல்.',
  'Microscopic pathogen inspection, root and leaf symptom pathology check, emergency curative prescription.',
  'நுண்ணோக்கி வழி நோய்க்கிருமி ஆய்வு, வேர் மற்றும் இலை அறிகுறி சோதனை, உடனடி நிவாரண மருந்து பரிந்துரை.',
  'Service', '₹500', 'per diagnostic session', '', '',
  '', '', 'Per Diagnosis Session',
  'Available', 'Farmers can bring plant samples or send high-resolution photos for immediate advice.',
  'பயிர் மாதிரிகளை கொண்டு வரலாம் அல்லது புகைப்படங்களை அனுப்பி உடனடி ஆலோசனை பெறலாம்.',
  'CropDoc Pathology Cell', 'Certified Plant Pathologists & Protection Specialists',
  array['Villupuram', 'Krishnagiri', 'Theni', 'Erode', 'Dharmapuri', 'All Districts']::text[],
  true, 2
),
(
  'pest-mgmt-consultation', 'expert-services', 'Agricultural Expert Services',
  'Integrated Pest Management (IPM) & Biological Control Advisory', 'ஒருங்கிணைந்த பூச்சி மேலாண்மை (IPM) ஆலோசனை',
  'images/education.jpg',
  'Eco-friendly management of stem borers, fall armyworm, thrips, and aphids using biological controls, traps, and bio-pesticides.',
  'தண்டு துளைப்பான், படைப்புழு, அசுவினி மற்றும் இலைப்பேன் போன்ற பூச்சிகளை இயற்கை மற்றும் உயிரியல் முறையில் கட்டுப்படுத்தும் வழிகாட்டுதல்.',
  'Pheromone trap placement blueprint, predator/parasitoid release timetable, minimum residue pesticide selection.',
  'இனக்கவர்ச்சி பொறி அமைத்தல், நன்மை செய்யும் பூச்சிகளை பெருக்குதல், நச்சுத்தன்மை குறைந்த மருந்துகள் தேர்வு.',
  'Service', '₹600', 'per acre consultation', '', '₹600 / acre',
  '', '', 'Per Consultation Session',
  'Available', 'Helps reduce chemical pesticide expenses by up to 45%.',
  'ரசாயன பூச்சிக்கொல்லி செலவை 45% வரை குறைக்க உதவுகிறது.',
  'EcoAgri Pest Management Centre', 'Registered Entomologists & IPM Specialists',
  array['Thanjavur', 'Tiruvarur', 'Coimbatore', 'Salem', 'Dindigul', 'All Districts']::text[],
  true, 3
),
(
  'soil-fertility-consultation', 'expert-services', 'Agricultural Expert Services',
  'Soil Fertility & Nutrient Balance Prescription', 'மண் வள மேலாண்மை & சமச்சீர் ஊட்டச்சத்து பரிந்துரை',
  'images/education.jpg',
  'Scientific interpretation of soil test reports to formulate targeted base, top-dressing, and micronutrient schedules for your soil type.',
  'மண் பரிசோதனை அறிக்கையின் அடிப்படையில் உங்கள் நிலத்தின் சத்து பற்றாக்குறையை போக்க சமச்சீர் உர அட்டவணை தயாரிக்கும் சேவை.',
  'Soil pH correction roadmap, primary and secondary nutrient ratio balancing, organic carbon rejuvenation strategy.',
  'மண் கார-அமிலத்தன்மை சீரமைப்பு, முதன்மை மற்றும் நுண்ணூட்ட சத்து சமநிலை, கரிம கரிமச்சத்து மேம்பாடு.',
  'Service', '₹750', 'per soil report consultation', '', '',
  '', '', 'Complete Soil Balance Prescription',
  'Available', 'Please keep your recent soil test report ready. Online or clinic consultation.',
  'சமீபத்திய மண் பரிசோதனை அறிக்கையுடன் கலந்து கொள்ளவும். ஆன்லைன் வழியாகவும் பெறலாம்.',
  'Tamil Nadu Soil Health Council', 'Senior Soil Chemists & Agronomists',
  array['Madurai', 'Tirunelveli', 'Theni', 'Virudhunagar', 'Karur', 'All Districts']::text[],
  true, 4
),
(
  'organic-farming-guidance', 'expert-services', 'Agricultural Expert Services',
  'Organic Certification (NPOP/PGS) & Bio-Input Formulation', 'இயற்கை விவசாய சான்றிதழ் & இடுபொருள் தயாரிப்பு வழிகாட்டுதல்',
  'images/education.jpg',
  'Step-by-step guidance on transition to zero-budget natural farming, on-farm preparation of bio-inputs, and government organic certification.',
  'ரசாயனமில்லா இயற்கை விவசாயத்திற்கு மாறுதல், பண்ணையிலேயே பஞ்சகவ்யா, ஜீவாமிர்தம் தயாரித்தல் மற்றும் அரசு சான்றிதழ் பெறுதல்.',
  'NPOP/PGS documentation support, formulation protocols for Jeevamrutham, Panchagavya, Agniastra, and crop rotation design.',
  'அரசு சான்றிதழ் ஆவண உதவி, ஜீவாமிர்தம், பஞ்சகவ்யா, அக்னி அஸ்திரம் தயாரிக்கும் முறைகள், பயிர் சுழற்சி முறை.',
  'Service', '₹1,800', 'per package (3 sessions)', '', '',
  '', '', '3-Session Guidance Package',
  'Available', 'Includes detailed formulation booklet and organic compliance checklist.',
  'இடுபொருள் தயாரிப்பு கையேடு மற்றும் சான்றிதழ் சரிபார்ப்பு பட்டியல் வழங்கப்படும்.',
  'Nammazhvar Organic Farming Mission', 'Certified PGS-India Organic Farming Facilitators',
  array['Coimbatore', 'Erode', 'Dindigul', 'Madurai', 'Tirunelveli', 'All Districts']::text[],
  true, 5
),
(
  'horticulture-consultation', 'expert-services', 'Agricultural Expert Services',
  'Commercial Fruit, Flower & Polyhouse Horticulture Guidance', 'பழங்கள், பூக்கள் & பசுமைக்குடில் தோட்டக்கலை ஆலோசனை',
  'images/education.jpg',
  'Specialized guidance for high-value mango, guava, banana orchards, jasmine and rose floriculture, and polyhouse vegetables.',
  'மா, கொய்யா, வாழை பழத்தோட்டங்கள், மல்லிகை, ரோஜா பூ சாகுபடி மற்றும் பசுமைக்குடில் காய்கறி சாகுபடிக்கான பிரத்யேக ஆலோசனை.',
  'High density planting (HDP), canopy management, drip fertigation schedules, export quality standards.',
  'அடர்வு நடுகை முறை, கவாத்து மேலாண்மை, ஏற்றுமதி தரம் உயர்த்தும் உத்திகள்.',
  'Service', '₹1,200', 'per consultation', '', '',
  '', '', 'Per Orchard Consultation',
  'Available', 'Includes pest forecasting calendar for fruit and flower orchards.',
  'பழ மற்றும் பூந்தோட்டங்களுக்கான பூச்சி தாக்குதல் முன்கணிப்பு காலண்டர் வழங்கப்படும்.',
  'TANHODA Certified Horticulture Specialists', 'Precision Horticulture & Polyhouse Experts',
  array['Krishnagiri', 'Dharmapuri', 'Dindigul', 'Theni', 'Salem', 'All Districts']::text[],
  true, 6
),

-- =========================================================================================
-- CATEGORY 5: Testing and Farm Maintenance Services (6 services)
-- =========================================================================================
(
  'soil-testing-appt', 'testing-maintenance', 'Testing and Farm Maintenance Services',
  'NABL-Accredited 14-Parameter Complete Soil Health Test', 'அங்கீகரிக்கப்பட்ட 14-அளவீட்டு முழு மண் பரிசோதனை',
  'images/soildisease.jpg',
  'Government-certified laboratory soil test covering macronutrients, micronutrients, pH, and electrical conductivity with fertilizer card.',
  'அரசு அங்கீகாரம் பெற்ற ஆய்வகத்தில் 14 வகையான முதன்மை மற்றும் நுண்ணூட்ட சத்துக்களுக்கான விரிவான மண் பரிசோதனை.',
  'Test parameters: pH, EC, Organic Carbon, Available N, P, K, Sulphur, Zinc, Boron, Iron, Manganese, Copper with Soil Health Card.',
  'pH, உவர்தன்மை, கரிம கரிமச்சத்து, தழை, மணி, சாம்பல், கந்தகம், துத்தநாகம், போரான், இரும்பு, மாங்கனீசு பரிசோதனை அறிக்கை.',
  'Testing', '₹450', 'per soil sample', '', '',
  '', '', 'Single Sample Laboratory Test',
  'Available', 'Sample pickup available from farm gate or drop-off at nearest partner centre. Report in 5 days.',
  'வயலிலிருந்தே மாதிரி பெற்றுக்கொள்ளப்படும். 5 வேலை நாட்களில் விரிவான அறிக்கை வாட்ஸ்அப்பில் அனுப்பப்படும்.',
  'Tamil Nadu Central Agri Testing Lab', 'NABL Accredited Laboratory',
  array['Thanjavur', 'Coimbatore', 'Madurai', 'Salem', 'Tiruchirappalli', 'All Districts']::text[],
  true, 1
),
(
  'water-quality-testing', 'testing-maintenance', 'Testing and Farm Maintenance Services',
  'Agricultural Borewell & Canal Irrigation Water Testing', 'விவசாய பாசன நீர் முழு தர பரிசோதனை',
  'images/soildisease.jpg',
  'Laboratory chemical analysis of borewell, well, and river water to assess suitability for drip irrigation and crop sensitivity.',
  'பாசன நீரின் உவர்தன்மை, காரத்தன்மை மற்றும் சொட்டுநீர் அடைப்பை ஏற்படுத்தும் தாதுக்களை கண்டறியும் ஆய்வக பரிசோதனை.',
  'Parameters: pH, EC, TDS, Sodium Absorption Ratio (SAR), Residual Sodium Carbonate (RSC), Chlorides, Sulfates, Hardness.',
  'pH, TDS உப்புத்தன்மை, சோடியம் உறிஞ்சுதல் விகிதம் (SAR), குளோரைடு, கடினத்தன்மை மற்றும் கார்பனேட் அளவுகள்.',
  'Testing', '₹350', 'per water sample', '', '',
  '', '', 'Single Water Sample Analysis',
  'Available', 'Collect 1 liter in clean plastic bottle. Report includes filtration and treatment advice.',
  'சுத்தமான 1 லிட்டர் பாட்டிலில் நீர் மாதிரி சேகரிக்க வேண்டும். சொட்டுநீர் வடிகட்டி தேர்வுக்கான ஆலோசனையுடன் அறிக்கை.',
  'Ground Water Quality Testing Cell', 'Certified Environmental & Water Quality Analysts',
  array['Villupuram', 'Erode', 'Tiruppur', 'Namakkal', 'Ramanathapuram', 'All Districts']::text[],
  true, 2
),
(
  'seed-quality-testing', 'testing-maintenance', 'Testing and Farm Maintenance Services',
  'Seed Germination Rate & Genetic Purity Testing', 'விதை முளைப்புத்திறன் & தர சான்றிதழ் பரிசோதனை',
  'images/soildisease.jpg',
  'Pre-sowing laboratory test to evaluate germination percentage, seed vigor index, moisture content, and weed seed contamination.',
  'விதைப்பதற்கு முன் முளைப்புத்திறன் சதவீதம், ஈரப்பதம் மற்றும் தூய்மையை உறுதி செய்யும் ஆய்வக பரிசோதனை.',
  'ISTA standard testing: Germination rate (%), moisture %, physical purity %, seed vigor test.',
  'அங்கீகரிக்கப்பட்ட முளைப்புத்திறன் %, ஈரப்பதம் %, தூய்மை % மற்றும் களை விதை கலப்பு பரிசோதனை.',
  'Testing', '₹250', 'per seed lot sample', '', '',
  '', '', 'Per Seed Lot Sample',
  'Available', '500g seed sample required. Results ready in 7 days.',
  '500 கிராம் விதை மாதிரி தேவை. 7 நாட்களில் முடிவு வெளியிடப்படும்.',
  'State Seed Testing Laboratory', 'ISTA Certified Seed Analysts',
  array['Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tirunelveli', 'All Districts']::text[],
  true, 3
),
(
  'fertilizer-recommendations', 'testing-maintenance', 'Testing and Farm Maintenance Services',
  'Crop-Specific Targeted Fertilizer & Micronutrient Prescription', 'பயிருக்கு ஏற்ற துல்லிய உர பரிந்துரை அறிக்கை',
  'images/soildisease.jpg',
  'Targeted nutrient dosing calculation matching your expected harvest yield to prevent over-fertilization and save input expenses.',
  'நீங்கள் எதிர்பார்க்கும் மகசூலுக்கு ஏற்ப அதிகப்படியான உரச்செலவை குறைத்து துல்லிய உரை பரிந்துரை தயாரிக்கும் சேவை.',
  'STCR (Soil Test Crop Response) equation based N-P-K recommendation, basal and split-dose timing plan.',
  'மண் ஆய்வு அடிப்படையிலான துல்லிய உர அளவு, அடி உரம் மற்றும் மேலுரம் இடும் கால அட்டவணை.',
  'Service', '₹200', 'per field prescription', '', '',
  '', '', 'Single Field Prescription',
  'Available', 'Delivered digitally to your phone within 24 hours of submitting details.',
  'விவரங்களை சமர்ப்பித்த 24 மணி நேரத்திற்குள் உங்கள் மொபைலுக்கு டிஜிட்டல் முறையில் அனுப்பப்படும்.',
  'AgriNutrient Prescription Bureau', 'Qualified Agricultural Chemists',
  array['Thanjavur', 'Madurai', 'Salem', 'Cuddalore', 'Tiruvarur', 'All Districts']::text[],
  true, 4
),
(
  'farm-machinery-repair', 'testing-maintenance', 'Testing and Farm Maintenance Services',
  'On-Field Tractor, Tiller & Harvester Mechanical Repair', 'வயல்வெளி டிராக்டர், பவர் டில்லர் பழுதுநீக்கும் மெக்கானிக் சேவை',
  'images/soildisease.jpg',
  'Emergency doorstep technician visits for engine troubleshooting, clutch issues, hydraulic lift repairs, and brake adjustments.',
  'டிராக்டர் மற்றும் அறுவடை இயந்திரங்களில் ஏற்படும் எஞ்சின், கியர்பாக்ஸ் மற்றும் ஹைட்ராலிக் பழுதுகளை வயலிலேயே சரிசெய்யும் சேவை.',
  'Experienced mechanic dispatch with tool kit, diesel engine diagnostics, hydraulic pressure test, on-field breakdown rescue.',
  'டூல் கிட் உடன் மெக்கானிக் நேரில் வருகை, டீசல் எஞ்சின் பழுதுநீக்கல், ஹைட்ராலிக் பிரஷர் சோதனை, அவசர பழுதுநீக்கம்.',
  'Service', '₹600', 'visiting inspection fee', '', '',
  '', '', 'Doorstep Mechanic Service',
  'Available', 'Technician visits within 3 hours. Spare parts charged at fair market MRP.',
  '3 மணி நேரத்திற்குள் மெக்கானிக் வருகை தருவார். உதிரிபாகங்கள் சந்தை விலையில் வழங்கப்படும்.',
  'Agro Mech Emergency Repair Team', 'Factory-Trained Agricultural Mechanics',
  array['Thanjavur', 'Tiruvarur', 'Villupuram', 'Salem', 'Coimbatore', 'Madurai', 'All Districts']::text[],
  true, 5
),
(
  'agri-equipment-maintenance', 'testing-maintenance', 'Testing and Farm Maintenance Services',
  'Sprayer, Rotavator & Implement Routine Servicing', 'தெளிப்பான், ரோட்டாவேட்டர் & கருவிகள் காலமுறை பராமரிப்பு',
  'images/soildisease.jpg',
  'Seasonal tune-up, greasing, blade sharpening, pressure checks, and washer replacement for power sprayers, weeders, and implements.',
  'விசைத்தெளிப்பான்கள், களை எடுக்கும் கருவிகள் மற்றும் ரோட்டாவேட்டர் பிளேடுகளை கூர்மைப்படுத்தி பராமரிக்கும் சேவை.',
  'HTP pressure pump oil change, nozzle cleaning & calibration, rotavator gear oil replenishment, grease gun lubrication.',
  'HTP பம்ப் ஆயில் மாற்றம், நாசில் தூய்மை செய்தல், கியர் ஆயில் நிரப்புதல், கிரீஸ் லூப்ரிகேஷன்.',
  'Service', '₹450', 'per equipment serviced', '', '',
  '', '', 'Per Implement Service',
  'Available', 'Drop off at local service hub or doorstep mobile van service available.',
  'உள்ளூர் சேவை மையத்தில் தரலாம் அல்லது நடமாடும் சேவை வாகனம் வயலுக்கு வரும்.',
  'Grama Implement Care Workshop', 'Certified Agro Implement Technicians',
  array['Coimbatore', 'Erode', 'Tiruppur', 'Salem', 'Namakkal', 'Dindigul', 'All Districts']::text[],
  true, 6
),

-- =========================================================================================
-- CATEGORY 6: Post-Harvest Processing (6 services)
-- =========================================================================================
(
  'grain-cleaning', 'post-harvest', 'Post-Harvest Processing',
  'Mechanical Grain & Paddy Pre-Cleaner & De-stoner', 'தானியம் & நெல் கல் நீக்குதல் மற்றும் தூய்மையாக்கல்',
  'images/slider_eatingseeds.jpg',
  'High-speed vibratory cleaning and gravity de-stoning to remove dust, chaff, immature grains, mud balls, and small stones from harvest.',
  'நெல், கம்பு, சோளம் மற்றும் தானியங்களில் உள்ள தூசி, பதர், மண் கட்டிகள் மற்றும் கற்களை 99.8% நீக்கும் இயந்திர சேவை.',
  'Double-deck vibratory screens, high-volume air aspirator, gravity table de-stoner, output capacity 2 to 4 tonnes per hour.',
  'இரட்டை அதிர்வு சல்லடை, காற்று உறிஞ்சி, ஈர்ப்பு விசை கல் நீக்கி, மணிக்கு 2 முதல் 4 டன் வரை சுத்தம் செய்யும் திறன்.',
  'Service', '₹40', 'per bag (75kg)', '₹3,200 / day', '',
  '', '', 'Per Bag (75kg)',
  'Available', 'Minimum 20 bags. Delivers export-ready, stone-free grain that commands top price at mandis.',
  'குறைந்தபட்சம் 20 மூட்டைகள். சந்தையில் அதிக விலை கிடைக்க கல் இல்லா தூய தானியம் உத்தரவாதம்.',
  'Modern Agro Processing Hub', 'Certified Post-Harvest Food Processing Facility',
  array['Thanjavur', 'Tiruvarur', 'Nagapattinam', 'Mayiladuthurai', 'Cuddalore', 'All Districts']::text[],
  true, 1
),
(
  'grain-grading', 'post-harvest', 'Post-Harvest Processing',
  'Optical Sorter & Size-Based Grain Grading Service', 'தானியம் அளவு & நிற அடிப்படையில் தரம் பிரித்தல்',
  'images/slider_eatingseeds.jpg',
  'High-precision color CCD optical sorting and size separation for pulses, rice, millets, and groundnut to maximize commercial grade value.',
  'பருப்பு, அரிசி, சிறுதானியங்கள் மற்றும் நிலக்கடலையை நிறம் மற்றும் அளவின் அடிப்படையில் பிரித்து முதல் தரமாக மாற்றும் சேவை.',
  'Full-color RGB CCD camera sorter, thickness grader, length separator, removes discolored and defective grains with 99.9% precision.',
  'RGB வண்ண கேமரா வரிசைப்படுத்தி, தடிமன் மற்றும் நீள பிரிப்பான், கறுப்பு மற்றும் பழுதான தானியங்களை நீக்கும் துல்லியம்.',
  'Service', '₹60', 'per bag (75kg)', '', '',
  '', '', 'Per Bag (75kg)',
  'Available', 'Graded produce fetches 15-25% higher market rates.',
  'தரம் பிரிக்கப்பட்ட விளைபொருட்களுக்கு சந்தையில் 15-25% வரை கூடுதல் விலை கிடைக்கும்.',
  'AgriGrade Optical Sorting Centre', 'Export Grade Food Processing Certified Facility',
  array['Madurai', 'Theni', 'Virudhunagar', 'Salem', 'Erode', 'All Districts']::text[],
  true, 2
),
(
  'rice-milling', 'post-harvest', 'Post-Harvest Processing',
  'Modern Rubber-Roll Paddy Hulling & Silky Polishing', 'நவீன ரப்பர் ரோலர் நெல் அரவை & பாலிஷ் சேவை',
  'images/slider_eatingseeds.jpg',
  'Commercial quality paddy processing with minimal broken rice, complete husk separation, and optional single/double silky polish.',
  'குறைந்த குருணை, முழுமையான உமி நீக்கம் மற்றும் பளபளப்பான அரிசி தரும் அதிநவீன ரப்பர் ரோலர் நெல் அரவை சேவை.',
  'Paddy cleaner, rubber roll de-husker, paddy separator, abrasive whitener, mist polisher, broken rice percentage under 5%.',
  'ரப்பர் ரோலர் உமி நீக்கி, நவீன பாலிஷர், குருணை அளவு 5% க்கும் குறைவு, தூய தவிடு தனித்தனியாக பிரித்து தரப்படும்.',
  'Service', '₹120', 'per quintal (100kg paddy)', '', '',
  '', '', 'Per Quintal (100kg)',
  'Available', 'Both raw rice and parboiled paddy accepted. 100% of bran and broken rice returned to farmer.',
  'பச்சரிசி மற்றும் புழுங்கல் நெல் இரண்டும் அரைக்கப்படும். தவிடு மற்றும் குருணை விவசாயிக்கே முழுமையாக வழங்கப்படும்.',
  'Cauvery Modern Rice Mill', 'Licensed Modern Food Processing Unit',
  array['Thanjavur', 'Tiruchirappalli', 'Tiruvarur', 'Madurai', 'Kanchipuram', 'All Districts']::text[],
  true, 3
),
(
  'crop-drying', 'post-harvest', 'Post-Harvest Processing',
  'Mechanical Flat-Bed & Solar Polyhouse Crop Drying', 'இயந்திர & சோலார் பயிர் உலர்த்துதல் சேவை',
  'images/slider_eatingseeds.jpg',
  'Fast, controlled moisture reduction from wet 22-25% to safe storage 12-14% moisture, protecting grain from rain and fungal mold.',
  'மழைக்காலத்தில் ஈரமான பயிர்களை பூஞ்சானம் பிடிக்காமல் பாதுகாப்பான 12-14% ஈரப்பதத்திற்கு உலர்த்தி தரும் நவீன சேவை.',
  'Biomass hot-air flatbed dryer, automated temperature regulator (max 42°C to preserve grain vitality), uniform batch drying.',
  'சூடான காற்று உலர்த்தி, தானியங்கி வெப்பநிலை கட்டுப்பாடு (முளைப்புத்திறன் பாதிக்காத 42°C), சீரான உலர்த்தல்.',
  'Service', '₹75', 'per quintal', '', '',
  '', '', 'Per Quintal Batch',
  'Available', 'Emergency booking available during unexpected monsoon rain showers at harvest.',
  'அறுவடை நேரத்தில் திடீர் மழை பெய்தால் அவசர உலர்த்தல் முன்பதிவு வசதி உண்டு.',
  'SunAgri Solar & Mechanical Dryers', 'NABARD Assisted Post-Harvest Centre',
  array['Thanjavur', 'Nagapattinam', 'Villupuram', 'Cuddalore', 'Madurai', 'All Districts']::text[],
  true, 4
),
(
  'oil-extraction-services', 'post-harvest', 'Post-Harvest Processing',
  'Traditional Wood Cold-Pressed (Marachekku) Oil Extraction', 'பாரம்பரிய மரச்செக்கு எண்ணெய் பிழிதல் சேவை',
  'images/slider_eatingseeds.jpg',
  'Gentle cold extraction of virgin cooking oils from groundnut, sesame (gingelly), and coconut using traditional Vaagai wood cold-press.',
  'வாகை மரச்செக்கில் நிலக்கடலை, எள் மற்றும் தேங்காயில் இருந்து சுத்தமான பாரம்பரிய முறைப்படி எண்ணெய் பிழிந்து தரும் சேவை.',
  'Traditional wooden rotatory pestle, slow cold press below 45°C, no chemical solvents, preserves vitamins and natural aroma.',
  'பாரம்பரிய வாகை மரச்செக்கு, 45°C க்கும் குறைவான இயற்கை குளிர் பிழிதல், வைட்டமின் மற்றும் நறுமணம் மாறாத தரம்.',
  'Service', '₹25', 'per kg of oilseeds', '', '',
  '', '', 'Per Kg of Raw Seeds',
  'Available', '100% of oil and high-protein oilcake returned. Minimum 10 kg batch.',
  'பிழிந்த எண்ணெய் மற்றும் புண்ணாக்கு இரண்டும் முழுமையாக உங்களுக்கே ஒப்படைக்கப்படும். குறைந்தபட்சம் 10 கி.கி.',
  'Pasumai Marachekku Processing Centre', 'FSSAI Registered Traditional Oil Extraction Facility',
  array['Coimbatore', 'Erode', 'Tiruppur', 'Salem', 'Dindigul', 'Madurai', 'All Districts']::text[],
  true, 5
),
(
  'cold-storage-booking', 'post-harvest', 'Post-Harvest Processing',
  'Multi-Chamber Temperature Controlled Cold Storage (0°C to 15°C)', 'குளிர்பதன கிடங்கு இட முன்பதிவு (பழங்கள் & காய்கறிகள்)',
  'images/slider_eatingseeds.jpg',
  'Scientific temperature and humidity controlled cold storage for storing tomatoes, chillies, potatoes, apples, mangoes, and flowers.',
  'தக்காளி, மிளகாய், உருளைக்கிழங்கு, பழங்கள் மற்றும் பூக்களை நீண்ட நாட்கள் அழுகாமல் பாதுகாக்க குளிர்பதன கிடங்கு வசதி.',
  'Multi-chamber facility, 0°C to 15°C temperature control, 85-95% relative humidity, ethylene absorption, WDRA negotiable warehouse receipt.',
  'பல அறைகள் கொண்ட கிடங்கு, 0°C முதல் 15°C வெப்பநிலை கட்டுப்பாடு, ஈரப்பத சீரமைப்பு, வங்கி கடன் பெற ரசீது வசதி.',
  'Rental', '₹1.20', 'per kg / month', '₹40 / metric tonne / day', '',
  '', '', 'Per Metric Tonne / Per Bag',
  'Available', 'Storage receipts eligible for zero-interest pledge loan schemes.',
  'கிடங்கு ரசீதை வைத்து வங்கிகளில் கடன் பெறும் வசதி உண்டு.',
  'TANHODA Controlled Atmosphere Warehouse', 'WDRA Registered & Bank Collateral Approved Warehouse',
  array['Krishnagiri', 'Dharmapuri', 'Dindigul', 'Madurai', 'Coimbatore', 'Chennai', 'All Districts']::text[],
  true, 6
)
on conflict (id) do update set
  category_id = excluded.category_id,
  category_name = excluded.category_name,
  title = excluded.title,
  title_ta = excluded.title_ta,
  image = excluded.image,
  description = excluded.description,
  description_ta = excluded.description_ta,
  specifications = excluded.specifications,
  specifications_ta = excluded.specifications_ta,
  option_type = excluded.option_type,
  price = excluded.price,
  price_unit = excluded.price_unit,
  price_per_day = excluded.price_per_day,
  price_per_acre = excluded.price_per_acre,
  purchase_price = excluded.purchase_price,
  wholesale_price = excluded.wholesale_price,
  pack_size = excluded.pack_size,
  availability = excluded.availability,
  booking_requirements = excluded.booking_requirements,
  booking_requirements_ta = excluded.booking_requirements_ta,
  provider_name = excluded.provider_name,
  provider_info = excluded.provider_info,
  service_locations = excluded.service_locations,
  is_active = excluded.is_active,
  sort = excluded.sort;
