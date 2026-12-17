-- 014_update_bms_images.sql
-- Update all product images to unique HD images and add cold-storage/market-yard products

-- =============================================
-- Part 1: Update image paths for all 128 existing products
-- =============================================

UPDATE bms_products SET image = 'vivasayam/images/products/tractor-50hp.jpg' WHERE id = 'tractor-50hp';
UPDATE bms_products SET image = 'vivasayam/images/products/tractor-24hp-compact.jpg' WHERE id = 'tractor-24hp-compact';
UPDATE bms_products SET image = 'vivasayam/images/products/tractor-75hp-heavy.jpg' WHERE id = 'tractor-75hp-heavy';
UPDATE bms_products SET image = 'vivasayam/images/products/rotavator-7ft.jpg' WHERE id = 'rotavator-7ft';
UPDATE bms_products SET image = 'vivasayam/images/products/paddy-harvester.jpg' WHERE id = 'paddy-harvester';
UPDATE bms_products SET image = 'vivasayam/images/products/laser-leveller.jpg' WHERE id = 'laser-leveller';
UPDATE bms_products SET image = 'vivasayam/images/products/multicrop-harvester-wheel.jpg' WHERE id = 'multicrop-harvester-wheel';
UPDATE bms_products SET image = 'vivasayam/images/products/power-tiller-14hp.jpg' WHERE id = 'power-tiller-14hp';
UPDATE bms_products SET image = 'vivasayam/images/products/mini-power-weeder-7hp.jpg' WHERE id = 'mini-power-weeder-7hp';
UPDATE bms_products SET image = 'vivasayam/images/products/paddy-transplanter.jpg' WHERE id = 'paddy-transplanter';
UPDATE bms_products SET image = 'vivasayam/images/products/power-sprayer-knapsack.jpg' WHERE id = 'power-sprayer-knapsack';
UPDATE bms_products SET image = 'vivasayam/images/products/boom-sprayer-tractor.jpg' WHERE id = 'boom-sprayer-tractor';
UPDATE bms_products SET image = 'vivasayam/images/products/battery-sprayer-16l.jpg' WHERE id = 'battery-sprayer-16l';
UPDATE bms_products SET image = 'vivasayam/images/products/cultivator-9tyne.jpg' WHERE id = 'cultivator-9tyne';
UPDATE bms_products SET image = 'vivasayam/images/products/spring-cultivator-11tyne.jpg' WHERE id = 'spring-cultivator-11tyne';
UPDATE bms_products SET image = 'vivasayam/images/products/mb-plough-hydraulic.jpg' WHERE id = 'mb-plough-hydraulic';
UPDATE bms_products SET image = 'vivasayam/images/products/disc-harrow-heavy.jpg' WHERE id = 'disc-harrow-heavy';
UPDATE bms_products SET image = 'vivasayam/images/products/seed-drill-planter.jpg' WHERE id = 'seed-drill-planter';
UPDATE bms_products SET image = 'vivasayam/images/products/paddy-transplanter-4row.jpg' WHERE id = 'paddy-transplanter-4row';
UPDATE bms_products SET image = 'vivasayam/images/products/tractor-trailer-tipping.jpg' WHERE id = 'tractor-trailer-tipping';
UPDATE bms_products SET image = 'vivasayam/images/products/brush-cutter-4stroke.jpg' WHERE id = 'brush-cutter-4stroke';
UPDATE bms_products SET image = 'vivasayam/images/products/solar-pump-5hp.jpg' WHERE id = 'solar-pump-5hp';
UPDATE bms_products SET image = 'vivasayam/images/products/paddy-seeds-tnau.jpg' WHERE id = 'paddy-seeds-tnau';
UPDATE bms_products SET image = 'vivasayam/images/products/heritage-rice-seeds.jpg' WHERE id = 'heritage-rice-seeds';
UPDATE bms_products SET image = 'vivasayam/images/products/hybrid-vegetable-seeds.jpg' WHERE id = 'hybrid-vegetable-seeds';
UPDATE bms_products SET image = 'vivasayam/images/products/certified-pulse-seeds.jpg' WHERE id = 'certified-pulse-seeds';
UPDATE bms_products SET image = 'vivasayam/images/products/super-napier-slips.jpg' WHERE id = 'super-napier-slips';
UPDATE bms_products SET image = 'vivasayam/images/products/paddy-seeds-bpt5204.jpg' WHERE id = 'paddy-seeds-bpt5204';
UPDATE bms_products SET image = 'vivasayam/images/products/paddy-seeds-cr1009.jpg' WHERE id = 'paddy-seeds-cr1009';
UPDATE bms_products SET image = 'vivasayam/images/products/heritage-rice-mappillai.jpg' WHERE id = 'heritage-rice-mappillai';
UPDATE bms_products SET image = 'vivasayam/images/products/heritage-rice-kavuni.jpg' WHERE id = 'heritage-rice-kavuni';
UPDATE bms_products SET image = 'vivasayam/images/products/heritage-rice-poongar.jpg' WHERE id = 'heritage-rice-poongar';
UPDATE bms_products SET image = 'vivasayam/images/products/hybrid-maize-seeds.jpg' WHERE id = 'hybrid-maize-seeds';
UPDATE bms_products SET image = 'vivasayam/images/products/millet-samai-seeds.jpg' WHERE id = 'millet-samai-seeds';
UPDATE bms_products SET image = 'vivasayam/images/products/millet-varagu-seeds.jpg' WHERE id = 'millet-varagu-seeds';
UPDATE bms_products SET image = 'vivasayam/images/products/millet-thinai-seeds.jpg' WHERE id = 'millet-thinai-seeds';
UPDATE bms_products SET image = 'vivasayam/images/products/pulse-blackgram-vbn8.jpg' WHERE id = 'pulse-blackgram-vbn8';
UPDATE bms_products SET image = 'vivasayam/images/products/pulse-greengram-co8.jpg' WHERE id = 'pulse-greengram-co8';
UPDATE bms_products SET image = 'vivasayam/images/products/pulse-redgram-brg4.jpg' WHERE id = 'pulse-redgram-brg4';
UPDATE bms_products SET image = 'vivasayam/images/products/veg-seed-kit-hybrid.jpg' WHERE id = 'veg-seed-kit-hybrid';
UPDATE bms_products SET image = 'vivasayam/images/products/cotton-seeds-bt-hybrid.jpg' WHERE id = 'cotton-seeds-bt-hybrid';
UPDATE bms_products SET image = 'vivasayam/images/products/fodder-napier-slips.jpg' WHERE id = 'fodder-napier-slips';
UPDATE bms_products SET image = 'vivasayam/images/products/soil-health-card-12.jpg' WHERE id = 'soil-health-card-12';
UPDATE bms_products SET image = 'vivasayam/images/products/basic-soil-test.jpg' WHERE id = 'basic-soil-test';
UPDATE bms_products SET image = 'vivasayam/images/products/water-quality-test.jpg' WHERE id = 'water-quality-test';
UPDATE bms_products SET image = 'vivasayam/images/products/nematode-fungus-test.jpg' WHERE id = 'nematode-fungus-test';
UPDATE bms_products SET image = 'vivasayam/images/products/heavy-metals-residue-test.jpg' WHERE id = 'heavy-metals-residue-test';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-carbon-biomass-test.jpg' WHERE id = 'organic-carbon-biomass-test';
UPDATE bms_products SET image = 'vivasayam/images/products/micronutrient-deficiency-pack.jpg' WHERE id = 'micronutrient-deficiency-pack';
UPDATE bms_products SET image = 'vivasayam/images/products/leaf-tissue-petiole-test.jpg' WHERE id = 'leaf-tissue-petiole-test';
UPDATE bms_products SET image = 'vivasayam/images/products/neem-coated-urea.jpg' WHERE id = 'neem-coated-urea';
UPDATE bms_products SET image = 'vivasayam/images/products/dap-fertilizer.jpg' WHERE id = 'dap-fertilizer';
UPDATE bms_products SET image = 'vivasayam/images/products/mop-potash.jpg' WHERE id = 'mop-potash';
UPDATE bms_products SET image = 'vivasayam/images/products/biofertilizer-combo.jpg' WHERE id = 'biofertilizer-combo';
UPDATE bms_products SET image = 'vivasayam/images/products/biopesticide-pack.jpg' WHERE id = 'biopesticide-pack';
UPDATE bms_products SET image = 'vivasayam/images/products/fertilizer-neem-urea.jpg' WHERE id = 'fertilizer-neem-urea';
UPDATE bms_products SET image = 'vivasayam/images/products/fertilizer-dap-50kg.jpg' WHERE id = 'fertilizer-dap-50kg';
UPDATE bms_products SET image = 'vivasayam/images/products/fertilizer-mop-50kg.jpg' WHERE id = 'fertilizer-mop-50kg';
UPDATE bms_products SET image = 'vivasayam/images/products/fertilizer-complex-20-20-0-13.jpg' WHERE id = 'fertilizer-complex-20-20-0-13';
UPDATE bms_products SET image = 'vivasayam/images/products/fertilizer-watersoluble-19-19-19.jpg' WHERE id = 'fertilizer-watersoluble-19-19-19';
UPDATE bms_products SET image = 'vivasayam/images/products/micronutrient-tn-grade4.jpg' WHERE id = 'micronutrient-tn-grade4';
UPDATE bms_products SET image = 'vivasayam/images/products/biofertilizer-trio-combo.jpg' WHERE id = 'biofertilizer-trio-combo';
UPDATE bms_products SET image = 'vivasayam/images/products/biopesticide-trichoderma.jpg' WHERE id = 'biopesticide-trichoderma';
UPDATE bms_products SET image = 'vivasayam/images/products/biopesticide-pseudomonas.jpg' WHERE id = 'biopesticide-pseudomonas';
UPDATE bms_products SET image = 'vivasayam/images/products/neem-oil-10000ppm.jpg' WHERE id = 'neem-oil-10000ppm';
UPDATE bms_products SET image = 'vivasayam/images/products/copper-oxychloride-50wp.jpg' WHERE id = 'copper-oxychloride-50wp';
UPDATE bms_products SET image = 'vivasayam/images/products/soluble-calcium-nitrate-boron.jpg' WHERE id = 'soluble-calcium-nitrate-boron';
UPDATE bms_products SET image = 'vivasayam/images/products/vermicompost-50kg.jpg' WHERE id = 'vermicompost-50kg';
UPDATE bms_products SET image = 'vivasayam/images/products/panchagavya-5l.jpg' WHERE id = 'panchagavya-5l';
UPDATE bms_products SET image = 'vivasayam/images/products/cold-pressed-oils.jpg' WHERE id = 'cold-pressed-oils';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-millet-pack.jpg' WHERE id = 'organic-millet-pack';
UPDATE bms_products SET image = 'vivasayam/images/products/neem-cake-manure.jpg' WHERE id = 'neem-cake-manure';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-vermicompost-50kg.jpg' WHERE id = 'organic-vermicompost-50kg';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-panchagavya-5l.jpg' WHERE id = 'organic-panchagavya-5l';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-jeevamrutham-10l.jpg' WHERE id = 'organic-jeevamrutham-10l';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-neem-cake-25kg.jpg' WHERE id = 'organic-neem-cake-25kg';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-castor-cake-25kg.jpg' WHERE id = 'organic-castor-cake-25kg';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-seaweed-extract-1l.jpg' WHERE id = 'organic-seaweed-extract-1l';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-humic-fulvic-1l.jpg' WHERE id = 'organic-humic-fulvic-1l';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-millet-combo-5kg.jpg' WHERE id = 'organic-millet-combo-5kg';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-coldpressed-oil-combo.jpg' WHERE id = 'organic-coldpressed-oil-combo';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-moringa-powder-1kg.jpg' WHERE id = 'organic-moringa-powder-1kg';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-decomposed-cow-manure.jpg' WHERE id = 'organic-decomposed-cow-manure';
UPDATE bms_products SET image = 'vivasayam/images/products/agronomist-video-meet.jpg' WHERE id = 'agronomist-video-meet';
UPDATE bms_products SET image = 'vivasayam/images/products/crop-fertigation-plan.jpg' WHERE id = 'crop-fertigation-plan';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-certification-advisory.jpg' WHERE id = 'organic-certification-advisory';
UPDATE bms_products SET image = 'vivasayam/images/products/drip-polyhouse-planning.jpg' WHERE id = 'drip-polyhouse-planning';
UPDATE bms_products SET image = 'vivasayam/images/products/agri-consultant-video-meet.jpg' WHERE id = 'agri-consultant-video-meet';
UPDATE bms_products SET image = 'vivasayam/images/products/consultant-drip-irrigation.jpg' WHERE id = 'consultant-drip-irrigation';
UPDATE bms_products SET image = 'vivasayam/images/products/consultant-organic-certification.jpg' WHERE id = 'consultant-organic-certification';
UPDATE bms_products SET image = 'vivasayam/images/products/consultant-soil-prescription.jpg' WHERE id = 'consultant-soil-prescription';
UPDATE bms_products SET image = 'vivasayam/images/products/consultant-polyhouse-dpr.jpg' WHERE id = 'consultant-polyhouse-dpr';
UPDATE bms_products SET image = 'vivasayam/images/products/helpline-pest-emergency.jpg' WHERE id = 'helpline-pest-emergency';
UPDATE bms_products SET image = 'vivasayam/images/products/water-pump-rental.jpg' WHERE id = 'water-pump-rental';
UPDATE bms_products SET image = 'vivasayam/images/products/motor-pump-services.jpg' WHERE id = 'motor-pump-services';
UPDATE bms_products SET image = 'vivasayam/images/products/drip-irrigation-installation.jpg' WHERE id = 'drip-irrigation-installation';
UPDATE bms_products SET image = 'vivasayam/images/products/sprinkler-system-installation.jpg' WHERE id = 'sprinkler-system-installation';
UPDATE bms_products SET image = 'vivasayam/images/products/irrigation-pipe-rental.jpg' WHERE id = 'irrigation-pipe-rental';
UPDATE bms_products SET image = 'vivasayam/images/products/borewell-pump-maintenance.jpg' WHERE id = 'borewell-pump-maintenance';
UPDATE bms_products SET image = 'vivasayam/images/products/drone-spraying.jpg' WHERE id = 'drone-spraying';
UPDATE bms_products SET image = 'vivasayam/images/products/soil-testing-tech.jpg' WHERE id = 'soil-testing-tech';
UPDATE bms_products SET image = 'vivasayam/images/products/gps-land-surveying.jpg' WHERE id = 'gps-land-surveying';
UPDATE bms_products SET image = 'vivasayam/images/products/precision-farming-consult.jpg' WHERE id = 'precision-farming-consult';
UPDATE bms_products SET image = 'vivasayam/images/products/crop-monitoring.jpg' WHERE id = 'crop-monitoring';
UPDATE bms_products SET image = 'vivasayam/images/products/smart-irrigation-setup.jpg' WHERE id = 'smart-irrigation-setup';
UPDATE bms_products SET image = 'vivasayam/images/products/tractor-trailer-rental.jpg' WHERE id = 'tractor-trailer-rental';
UPDATE bms_products SET image = 'vivasayam/images/products/harvest-crop-transport.jpg' WHERE id = 'harvest-crop-transport';
UPDATE bms_products SET image = 'vivasayam/images/products/goods-vehicle-booking.jpg' WHERE id = 'goods-vehicle-booking';
UPDATE bms_products SET image = 'vivasayam/images/products/farm-to-market-transport.jpg' WHERE id = 'farm-to-market-transport';
UPDATE bms_products SET image = 'vivasayam/images/products/loading-unloading-services.jpg' WHERE id = 'loading-unloading-services';
UPDATE bms_products SET image = 'vivasayam/images/products/agronomist-consultation.jpg' WHERE id = 'agronomist-consultation';
UPDATE bms_products SET image = 'vivasayam/images/products/crop-disease-diagnosis.jpg' WHERE id = 'crop-disease-diagnosis';
UPDATE bms_products SET image = 'vivasayam/images/products/pest-mgmt-consultation.jpg' WHERE id = 'pest-mgmt-consultation';
UPDATE bms_products SET image = 'vivasayam/images/products/soil-fertility-consultation.jpg' WHERE id = 'soil-fertility-consultation';
UPDATE bms_products SET image = 'vivasayam/images/products/organic-farming-guidance.jpg' WHERE id = 'organic-farming-guidance';
UPDATE bms_products SET image = 'vivasayam/images/products/horticulture-consultation.jpg' WHERE id = 'horticulture-consultation';
UPDATE bms_products SET image = 'vivasayam/images/products/soil-testing-appt.jpg' WHERE id = 'soil-testing-appt';
UPDATE bms_products SET image = 'vivasayam/images/products/water-quality-testing.jpg' WHERE id = 'water-quality-testing';
UPDATE bms_products SET image = 'vivasayam/images/products/seed-quality-testing.jpg' WHERE id = 'seed-quality-testing';
UPDATE bms_products SET image = 'vivasayam/images/products/fertilizer-recommendations.jpg' WHERE id = 'fertilizer-recommendations';
UPDATE bms_products SET image = 'vivasayam/images/products/farm-machinery-repair.jpg' WHERE id = 'farm-machinery-repair';
UPDATE bms_products SET image = 'vivasayam/images/products/agri-equipment-maintenance.jpg' WHERE id = 'agri-equipment-maintenance';
UPDATE bms_products SET image = 'vivasayam/images/products/grain-cleaning.jpg' WHERE id = 'grain-cleaning';
UPDATE bms_products SET image = 'vivasayam/images/products/grain-grading.jpg' WHERE id = 'grain-grading';
UPDATE bms_products SET image = 'vivasayam/images/products/rice-milling.jpg' WHERE id = 'rice-milling';
UPDATE bms_products SET image = 'vivasayam/images/products/crop-drying.jpg' WHERE id = 'crop-drying';
UPDATE bms_products SET image = 'vivasayam/images/products/oil-extraction-services.jpg' WHERE id = 'oil-extraction-services';
UPDATE bms_products SET image = 'vivasayam/images/products/cold-storage-booking.jpg' WHERE id = 'cold-storage-booking';

-- =============================================
-- Part 2: Insert 6 cold-storage products
-- =============================================


INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'cold-storage-commercial',
  'cold-storage',
  'Cold Storage & Warehouse',
  'Commercial Multi-Commodity Cold Storage (Per MT / Month)',
  'வணிகப் பயன்பாட்டு பல்நோக்கு குளிர்பதனக் கிடங்கு',
  'vivasayam/images/products/cold-storage-commercial.jpg',
  'Large-scale commercial cold storage facility for preserving fruits, vegetables, dairy, and other perishable agricultural produce. Temperature maintained at 2°C–8°C. FSSAI-approved facility with 24/7 monitoring.',
  'பழங்கள், காய்கறிகள், பால் பொருட்கள் மற்றும் அழுகக்கூடிய விளைபொருட்களை பாதுகாக்க பெரிய அளவிலான வணிக குளிர்பதனக் கிடங்கு. 2°C–8°C வெப்பநிலை பராமரிப்பு.',
  'Capacity: 500+ MT, Temperature: 2°C to 8°C, Humidity controlled, FSSAI certified, CCTV monitored, Insurance available.',
  'கொள்ளளவு: 500+ MT, வெப்பநிலை: 2°C to 8°C, ஈரப்பதம் கட்டுப்படுத்தப்பட்டது, FSSAI சான்றிதழ்.',
  'Rental',
  '₹1,500',
  'per MT per month',
  'Available',
  'Minimum 2 MT storage. Advance booking for peak season (March–June). Valid produce quality certificate required.',
  'குறைந்தபட்சம் 2 MT சேமிப்பு. பருவகால முன்பதிவு தேவை.',
  1
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;

INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'ca-fruit-storage',
  'cold-storage',
  'Cold Storage & Warehouse',
  'Controlled Atmosphere (CA) Fruit & Apple Cold Chamber',
  'கட்டுப்படுத்தப்பட்ட சூழல் (CA) பழக் குளிர்பதன அறை',
  'vivasayam/images/products/ca-fruit-storage.jpg',
  'Advanced Controlled Atmosphere storage with precise O2/CO2 control for extending shelf life of apples, mangoes, grapes, and premium fruits up to 6–9 months.',
  'ஆப்பிள், மாம்பழம், திராட்சை போன்ற உயர்தர பழங்களின் ஆயுளை 6–9 மாதங்கள் நீட்டிக்க O2/CO2 கட்டுப்படுத்தப்பட்ட சூழல் சேமிப்பு.',
  'O2: 1–3%, CO2: 1–5%, Temperature: 0°C to 4°C, Ethylene scrubber, automated monitoring.',
  'O2: 1–3%, CO2: 1–5%, வெப்பநிலை: 0°C to 4°C, எத்திலீன் நீக்கி.',
  'Rental',
  '₹2,500',
  'per MT per month',
  'Available',
  'Minimum 5 MT. Pre-cooling mandatory. 30 days advance booking recommended.',
  'குறைந்தபட்சம் 5 MT. முன் குளிர்விப்பு கட்டாயம். 30 நாட்கள் முன்கூட்டி முன்பதிவு.',
  2
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;

INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'potato-onion-cold-room',
  'cold-storage',
  'Cold Storage & Warehouse',
  'Potato & Onion Temperature-Controlled Ventilated Warehouse',
  'வெங்காயம் மற்றும் உருளைக்கிழங்கு காற்று புகும் சேமிப்புக் கிடங்கு',
  'vivasayam/images/products/potato-onion-cold-room.jpg',
  'Specially designed ventilated warehouse for storing potatoes and onions with optimal air circulation, temperature (10°C–15°C), and humidity control to prevent sprouting and spoilage.',
  'உருளைக்கிழங்கு மற்றும் வெங்காயம் சேமிக்க முளைப்பு மற்றும் அழுகல் தடுக்க வெப்பநிலை-காற்றோட்டம் கட்டுப்படுத்தப்பட்ட கிடங்கு.',
  'Temperature: 10°C–15°C, Humidity: 65–75%, Forced-air ventilation, Wooden/SS racks, anti-sprouting UV treatment.',
  'வெப்பநிலை: 10°C–15°C, ஈரப்பதம்: 65–75%, கட்டாய காற்றோட்டம், முளைப்பு தடுப்பு UV.',
  'Rental',
  '₹800',
  'per MT per month',
  'Available',
  'Minimum 5 MT. Produce must be properly dried/cured before storage.',
  'குறைந்தபட்சம் 5 MT. விளைபொருட்கள் உலர்த்தப்பட்டிருக்க வேண்டும்.',
  3
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;

INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'seed-cold-storage',
  'cold-storage',
  'Cold Storage & Warehouse',
  'Climate-Controlled Certified Seed Storage Vault (10°C - 15°C)',
  'சான்றுபெற்ற விதை சேமிப்பு குளிர்பதனப் பாதுகாப்பு அறை',
  'vivasayam/images/products/seed-cold-storage.jpg',
  'Certified seed storage vault maintaining 10°C–15°C with low humidity (40–50% RH) to preserve germination viability for certified, foundation, and breeder seeds.',
  'சான்றிதழ் பெற்ற, அடிப்படை மற்றும் இனப்பெருக்க விதைகளின் முளைப்புத் திறனை பாதுகாக்க 10°C–15°C குறைந்த ஈரப்பதத்தில் சேமிப்பு.',
  'Temperature: 10°C–15°C, RH: 40–50%, Fumigation certified, Moisture-proof bins, ISTA standards.',
  'வெப்பநிலை: 10°C–15°C, ஈரப்பதம்: 40–50%, புகையூட்டல் சான்றிதழ்.',
  'Rental',
  '₹1,200',
  'per MT per month',
  'Available',
  'Valid seed lot certificate and lab test report required. Minimum 1 MT.',
  'செல்லுபடியாகும் விதை தர சான்றிதழ் தேவை. குறைந்தபட்சம் 1 MT.',
  4
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;

INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'solar-micro-cold-room',
  'cold-storage',
  'Cold Storage & Warehouse',
  'Farm-Gate Solar Powered Micro Cold Room (5 MT Capacity)',
  'பண்ணை வாசலில் 5 டன் சூரிய மின்சக்தி சிறு குளிர்பதன அறை',
  'vivasayam/images/products/solar-micro-cold-room.jpg',
  'Portable solar-powered micro cold room installed at farm-gate for immediate post-harvest cooling. Ideal for flowers, leafy greens, milk, and high-value perishables.',
  'பூக்கள், கீரை, பால் மற்றும் அழுகக்கூடிய உயர் மதிப்பு விளைபொருட்களுக்கு அறுவடைக்குப் பின் உடனடி குளிர்விப்புக்கான சூரிய மின்சக்தி சிறு குளிர்பதன அறை.',
  'Capacity: 5 MT, Solar: 5 kW off-grid, Battery backup: 12 hrs, Temperature: 2°C–10°C.',
  'கொள்ளளவு: 5 MT, சூரிய: 5 kW, பேட்டரி: 12 மணி, வெப்பநிலை: 2°C–10°C.',
  'Rental',
  '₹500',
  'per day',
  'Available',
  'Minimum 3 days rental. Farm must have clear ground area of 4m × 3m.',
  'குறைந்தபட்சம் 3 நாள் வாடகை. 4m × 3m தரை பகுதி தேவை.',
  5
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;

INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'deep-freeze-perishables',
  'cold-storage',
  'Cold Storage & Warehouse',
  'Sub-Zero Deep Freeze Storage for Perishable Agri Goods (-18°C)',
  'அழுகக்கூடிய விளைபொருட்களுக்கான மைனஸ் 18°C டீப் ஃப்ரீசர் சேமிப்பு',
  'vivasayam/images/products/deep-freeze-perishables.jpg',
  'Industrial deep freeze storage at -18°C to -25°C for frozen pulp, seafood, meat, dairy, and processed agri products. Blast freezing available on request.',
  'உறைந்த கூழ், கடல் உணவு, இறைச்சி, பால் மற்றும் பதப்படுத்தப்பட்ட வேளாண் பொருட்களுக்கு -18°C முதல் -25°C வரை தொழில்துறை டீப் ஃப்ரீசர்.',
  'Temperature: -18°C to -25°C, Blast freezer: -35°C available, Capacity: 200+ MT.',
  'வெப்பநிலை: -18°C to -25°C, நொடி உறைவி: -35°C, கொள்ளளவு: 200+ MT.',
  'Rental',
  '₹2,000',
  'per MT per month',
  'Available',
  'FSSAI license for processed food. Produce must be pre-packaged.',
  'பதப்படுத்தப்பட்ட உணவுக்கு FSSAI உரிமம் தேவை.',
  6
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;


-- =============================================
-- Part 3: Insert 6 market-yard products
-- =============================================

INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'uzhavar-sandhai-stall',
  'market-yard',
  'Uzhavar Sandhai & Market Yards',
  'Uzhavar Sandhai Daily Farmer Direct Retail Stall Booking',
  'உழவர் சந்தை தினசரி விவசாயி நேரடி விற்பனைக் கடை ஒதுக்கீடு',
  'vivasayam/images/products/uzhavar-sandhai-stall.jpg',
  'Daily stall booking at Government Uzhavar Sandhai (Farmers Market) for direct retail sale of fresh farm produce to consumers at fair prices without middlemen.',
  'நடுத்தரகர்கள் இல்லாமல் நியாயமான விலையில் நுகர்வோருக்கு நேரடியாக புதிய வேளாண் விளைபொருட்களை விற்க அரசு உழவர் சந்தை தினசரி கடை முன்பதிவு.',
  'Stall size: 6ft × 4ft, Operating hours: 6 AM – 12 PM, Weighing scale provided.',
  'கடை அளவு: 6ft × 4ft, நேரம்: காலை 6 – மதியம் 12, எடை இயந்திரம் வழங்கப்படும்.',
  'Rental',
  '₹50',
  'per day',
  'Available',
  'Valid farmer ID card. Must bring own produce. Arrive by 5:30 AM for setup.',
  'செல்லுபடியாகும் விவசாயி அடையாள அட்டை. காலை 5:30 மணிக்கு வரவும்.',
  1
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;

INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'rmc-grain-auction-slot',
  'market-yard',
  'Uzhavar Sandhai & Market Yards',
  'Regulated Market Committee (RMC) Grain Storage & Auction Slot',
  'ஒழுங்குமுறை விற்பனைக் கூட (RMC) தானிய சேமிப்பு & ஏல இடம்',
  'vivasayam/images/products/rmc-grain-auction-slot.jpg',
  'Grain storage and e-auction slot at Government Regulated Market Committee yard. Transparent bidding by licensed commission agents. MSP guarantee for notified crops.',
  'அரசு ஒழுங்குமுறை சந்தைக் குழு கிடங்கில் தானிய சேமிப்பு மற்றும் மின்னணு ஏல இடம். உரிமம் பெற்ற முகவர்கள் மூலம் வெளிப்படையான ஏலம்.',
  'Godown storage, Electronic weighing, APMC licensed agents, MSP protection for notified crops.',
  'கிடங்கு சேமிப்பு, மின்னணு எடை, APMC உரிமம் பெற்ற முகவர்கள்.',
  'Service',
  '₹100',
  'per lot',
  'Available',
  'Farmer registration at Market Committee office. Produce samples for quality grading.',
  'சந்தைக் குழு அலுவலகத்தில் விவசாயி பதிவு. தர வகைப்படுத்தலுக்கு மாதிரிகள்.',
  2
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;

INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'enam-quality-assay-slot',
  'market-yard',
  'Uzhavar Sandhai & Market Yards',
  'e-NAM Electronic Quality Assay & National Bidding Slot',
  'e-NAM தேசிய மின்னணு சந்தை தரப் பரிசோதனை & ஏல முன்பதிவு',
  'vivasayam/images/products/enam-quality-assay-slot.jpg',
  'Slot for electronic quality assay (moisture, foreign matter, protein, grade) at e-NAM linked mandi. Produce is listed for national-level competitive online bidding.',
  'e-NAM இணைக்கப்பட்ட மண்டியில் மின்னணு தர பரிசோதனை. தேசிய அளவில் போட்டி ஆன்லைன் ஏலத்தில் விளைபொருட்கள் பட்டியலிடப்படும்.',
  'NIR spectroscopy grading, PAN-India buyer access, digital payment via e-NAM wallet.',
  'NIR தர மதிப்பீடு, இந்தியா முழுவதும் வாங்குவோர், e-NAM டிஜிட்டல் கட்டணம்.',
  'Service',
  '₹150',
  'per assay',
  'Available',
  'e-NAM registered farmer. Produce at linked mandi. Aadhaar/PAN for settlement.',
  'e-NAM பதிவு செய்த விவசாயி. ஆதார்/PAN தேவை.',
  3
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;

INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'wholesale-auction-bay',
  'market-yard',
  'Uzhavar Sandhai & Market Yards',
  'Wholesale Agri Produce Terminal Auction Bay Booking',
  'மொத்த வேளாண் விளைபொருட்கள் ஏல முனைய இட முன்பதிவு',
  'vivasayam/images/products/wholesale-auction-bay.jpg',
  'Bay booking at wholesale agricultural produce terminal market for bulk auction of grains, pulses, oilseeds, spices, and vegetables to wholesale buyers.',
  'தானியங்கள், பருப்பு, எண்ணெய் வித்துக்கள், மசாலா மற்றும் காய்கறிகளை மொத்த வாங்குவோருக்கு ஏலத்தில் விற்க ஏல முனையம் இடம் முன்பதிவு.',
  'Bay size: 20ft × 15ft, Electronic auction display, Vehicle access for loading.',
  'பே அளவு: 20ft × 15ft, மின்னணு ஏல காட்சி, ஏற்றுதல் வாகன அணுகல்.',
  'Rental',
  '₹300',
  'per lot',
  'Available',
  'Market license or FPO registration. Minimum 1 MT lot. Arrive before 4 AM.',
  'சந்தை உரிமம் அல்லது FPO பதிவு. குறைந்தபட்சம் 1 MT. காலை 4 மணிக்கு முன் வரவும்.',
  4
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;

INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'fpo-aggregation-stall',
  'market-yard',
  'Uzhavar Sandhai & Market Yards',
  'Farmer Producer Organization (FPO) Collective Aggregation Stall',
  'உழவர் உற்பத்தியாளர் நிறுவனம் (FPO) மொத்த சேகரிப்பு மையம்',
  'vivasayam/images/products/fpo-aggregation-stall.jpg',
  'Designated aggregation and consolidation stall for FPOs to collect produce from member farmers, grade, weigh, and sell collectively for better bargaining power.',
  'FPO-க்கள் உறுப்பினர் விவசாயிகளிடமிருந்து விளைபொருட்களை சேகரிக்க, தரம் பிரிக்க, எடை போட்டு கூட்டாக விற்பனை செய்ய நியமிக்கப்பட்ட சேகரிப்பு மையம்.',
  'Stall: 30ft × 20ft, Weighing bridge, Grading table, Packing area, vehicle bay.',
  'கடை: 30ft × 20ft, எடை பாலம், தரம் பிரிப்பு மேசை, பேக்கிங் பகுதி.',
  'Rental',
  '₹200',
  'per day',
  'Available',
  'Valid FPO registration certificate. Minimum 10 member-farmers aggregation.',
  'செல்லுபடியாகும் FPO பதிவு சான்றிதழ். குறைந்தபட்சம் 10 உறுப்பினர்.',
  5
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;

INSERT INTO bms_products (id, category_id, category_name, title, title_ta, image, description, description_ta, specifications, specifications_ta, option_type, price, price_unit, availability, booking_requirements, booking_requirements_ta, sort)
VALUES (
  'farm-dispatch-yard-slot',
  'market-yard',
  'Uzhavar Sandhai & Market Yards',
  'Farm Produce Sorting, Grading & Dispatch Yard Bay',
  'விளைபொருட்கள் தரம் பிரித்தல் & சரக்கு ஏற்றுமதி யார்டு முன்பதிவு',
  'vivasayam/images/products/farm-dispatch-yard-slot.jpg',
  'Dispatch yard bay for sorting, grading, weighing, and loading farm produce into transport vehicles. Equipped with sorting tables, electronic scales, and loading ramps.',
  'விளைபொருட்களை தரம் பிரிக்க, எடை போட, போக்குவரத்து வாகனங்களில் ஏற்ற தரம் பிரிப்பு மேசை, மின்னணு எடை, ஏற்றுதல் சரிவு தளம்.',
  'Bay: 25ft × 20ft, electronic scale (5 MT capacity), loading ramp, covered shed.',
  'பே: 25ft × 20ft, மின்னணு எடை (5 MT), ஏற்றுதல் சரிவுத்தளம், கூரை.',
  'Rental',
  '₹250',
  'per day',
  'Available',
  'Advance booking 1 day prior. Vehicle details required at entry.',
  '1 நாள் முன்கூட்டியே முன்பதிவு. நுழைவில் வாகன விவரங்கள் தேவை.',
  6
) ON CONFLICT (id) DO UPDATE SET
  image = EXCLUDED.image,
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  description = EXCLUDED.description,
  description_ta = EXCLUDED.description_ta,
  specifications = EXCLUDED.specifications,
  specifications_ta = EXCLUDED.specifications_ta,
  option_type = EXCLUDED.option_type,
  price = EXCLUDED.price,
  price_unit = EXCLUDED.price_unit,
  availability = EXCLUDED.availability,
  booking_requirements = EXCLUDED.booking_requirements,
  booking_requirements_ta = EXCLUDED.booking_requirements_ta,
  sort = EXCLUDED.sort;

-- Note: After running this migration, restart the backend server or clear Redis cache
-- to ensure the API serves updated images.