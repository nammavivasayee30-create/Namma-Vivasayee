-- 017_seed_market_expert_promotions.sql
-- Seed data for Buy & Sell (listings), Ask an Expert (questions & answers), and verified Promotions.

-- 1. Buy & Sell listings
insert into listings (id, kind, category, title, description, price, price_unit, quantity, district, village, phone, photos, status, nv_id)
values
  ('LST-100001', 'sell', 'Paddy / Seeds', 'BPT 5204 (Sona Masuri) Certified Paddy Seeds', 'High germination foundation seeds (95%+ germination rate). Certified by Tamil Nadu Seed Certification Department. Cleaned and graded.', 1250, 'per bag (30kg)', '40 bags', 'Thanjavur', 'Orathanadu', '9842100010', array['https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600'], 'active', 'NV-020010'),
  ('LST-100002', 'rent_machine', 'Farm Machinery', 'John Deere 5050D Tractor with Rotavator & 9-Tyne Cultivator', '50 HP tractor available for daily/hourly rent with experienced operator. Suitable for wet puddling, dry plowing, and bund forming.', 950, 'per hour', '1 Unit', 'Madurai', 'Melur', '9842100014', array['/media/hd/farming-tractor-hd.jpg'], 'active', 'NV-020014'),
  ('LST-100003', 'cattle', 'Livestock / Dairy', 'Healthy Pure Kangayam Breeding Cow with Female Calf', 'Original Kangayam indigenous breed cow (second calving). Yields 6-7 litres of high A2 milk daily. Very calm temperament and disease resistant.', 52000, 'each', '1 Pair (Cow + Calf)', 'Erode', 'Kangayam', '9842100012', array['https://images.unsplash.com/photo-1546445317-29f4545e9d53?w=600'], 'active', 'NV-020012'),
  ('LST-100004', 'sell', 'Organic Produce', 'Fresh Farm Harvested Tender Coconuts (Sevvila Neer)', 'Naturally grown Pollachi tender coconuts with sweet water content (450ml+ each). Direct farm gate price for bulk buyers and wholesale shops.', 32, 'nut', '2500 nuts', 'Coimbatore', 'Pollachi', '9842100021', array['https://images.unsplash.com/photo-1544376798-89aa6b82c6cd?w=600'], 'active', 'NV-020021'),
  ('LST-100005', 'lease_land', 'Agricultural Land', '5 Acres Fertile Wetland with 7.5 HP Free Farm Borewell Connection', 'Clay loam soil ideal for paddy, banana, sugarcane, and turmeric. Well fenced with 24 hours perennial water source and bitumen road connectivity.', 35000, 'acre / year', '5 Acres', 'Tiruchirappalli', 'Lalgudi', '9842100017', array['https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600'], 'active', 'NV-020017'),
  ('LST-100006', 'buy', 'Organic Inputs', 'Required: Well Decomposed Farm Yard Manure (Cow Dung Compost)', 'Looking to purchase 15 to 20 tractor loads of aged, weed-free cow dung organic compost for turmeric field preparation.', 2800, 'per tractor load', '20 Loads', 'Salem', 'Attur', '9842100025', array['https://images.unsplash.com/photo-1628352081506-83c43123ed6d?w=600'], 'active', 'NV-020025')
on conflict (id) do update set
  title = excluded.title, description = excluded.description, price = excluded.price, photos = excluded.photos, status = excluded.status;

-- 2. Ask an Expert Questions
insert into questions (id, nv_id, crop, title, body, photo)
values
  ('Q-100001', 'NV-020010', 'Paddy', 'How to control yellow stem borer in Samba paddy season organically?', 'My 45-day paddy crop in Thanjavur shows dead hearts symptoms due to stem borer attack. Please suggest safe and effective bio-control or management methods.', 'https://images.unsplash.com/photo-1536657464919-892534f60d6e?w=600'),
  ('Q-100002', 'NV-020012', 'Banana', 'Leaves turning yellow and drooping in G9 Cavendish banana. Is it Panama wilt?', 'In my 5-month old banana plantation in Erode, lower leaves of several plants are yellowing at margins and petioles collapsing. How to confirm disease and treat?', 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600'),
  ('Q-100003', 'NV-020021', 'Coconut', 'Severe button shedding and small nuts in coconut trees during summer', 'Pollachi tall variety coconut palms showing more than 60% button shedding after flowering. Soil is red sandy loam. What micronutrient or watering schedule is needed?', 'https://images.unsplash.com/photo-1544376798-89aa6b82c6cd?w=600'),
  ('Q-100004', 'NV-020017', 'Tomato', 'Leaf curl virus symptoms appearing after whitefly infestation in hybrid tomato', 'Upper young leaves are cupping upwards with stunted vine growth. Which organic or botanical spray works best to eliminate whiteflies and protect yield?', 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?w=600')
on conflict (id) do update set
  title = excluded.title, body = excluded.body, crop = excluded.crop, photo = excluded.photo;

-- 3. Ask an Expert Answers
insert into answers (question_id, nv_id, name, body, is_expert)
values
  ('Q-100001', 'NV-020014', 'Dr. Ganesan P (TNAU Agronomist)', 'Install Trichogramma japonicum egg parasitoid cards @ 2 cc/acre thrice at weekly intervals starting from 30 DAT. Set up light traps or pheromone traps @ 5/acre to monitor adult moths. For foliar spray, apply 5% Neem Seed Kernel Extract (NSKE) or Bacillus thuringiensis @ 2g/litre in the late afternoon.', true),
  ('Q-100001', 'NV-020025', 'Karthik V (Progressive Farmer)', 'Clipping seedling tips before transplanting helps remove egg masses. Avoid excess urea application which makes stems succulent and attractive to borers.', false),
  ('Q-100002', 'NV-020014', 'Dr. S. Meenakshi (Plant Pathologist)', 'Check internal pseudostem for reddish-brown vascular discolouration. To prevent spread of Fusarium oxysporum: Drench the root zone with Trichoderma viride @ 50g/plant mixed in well-rotted FYM. Avoid water stagnation and drench basin with 0.2% Carbendazim or Copper Oxychloride as spot application around affected plants.', true),
  ('Q-100003', 'NV-020014', 'Dr. Ganesan P (Horticulture Specialist)', 'Button shedding is primarily caused by Boron deficiency and water stress. Apply 50g Borax and 500g Magnesium Sulphate per palm along with TNAU Coconut Tonic (40ml diluted in 160ml water root feeding twice a year at 6 months interval). Maintain 40-50 litres drip irrigation per palm every 2 days.', true),
  ('Q-100004', 'NV-020014', 'Dr. S. Meenakshi (Entomologist)', 'Install yellow sticky traps @ 15-20 traps per acre at crop canopy height to trap adult whiteflies. Spray 3ml Neem Oil (10000 ppm) + 1ml liquid soap per litre water. For biological control, spray Lecanicillium lecanii @ 5g/litre during evening hours.', true)
on conflict do nothing;

-- 4. Verified Promotions
insert into promotions (id, mf_id, company, category, discount, title, details, valid_till, code, status, is_official)
values
  ('PRM-100001', 'MF-005010', 'Kaveri Agro Implements', 'machinery', 15, '15% Special Subsidy Discount on Power Tillers & Rotavators', 'Government certified agri implements with 2 years comprehensive warranty and free on-field demo across Tamil Nadu districts.', '2026-12-31', 'KAVERI15', 'accepted', true),
  ('PRM-100002', 'MF-005012', 'Bhavani Drip Systems', 'irrigation', 20, '20% Flat Discount on Drip Irrigation Kits & Inline Pipes', 'ISI certified UV-stabilized drip lines, screen filters, venturi injectors and fittings with 5 years guarantee for all vegetable and orchard crops.', '2026-11-30', 'BHAVANI20', 'accepted', false),
  ('PRM-100003', 'MF-005014', 'Thamira Fertilisers', 'fertilizer', 12, '12% Off on Organic Bio-Fertilizers & Liquid Micronutrient Mix', 'Azospirillum, Phosphobacteria, Potash mobilizer and TNAU micronutrient mix available in bulk packing for paddy and horticulture farmers.', '2026-12-15', 'THAMIRA12', 'accepted', false),
  ('PRM-100004', 'MF-005010', 'Namma Vivasayee Certified', 'seeds', 25, '25% Cashback on Foundation Certified Paddy & Pulse Seeds', 'High yielding certified varieties (CO 51, ADT 37, CR 1009, VBN 8 Black Gram). Direct delivery to nearest Book My Slot Agri Hub.', '2026-11-20', 'NVSEEDS25', 'accepted', true),
  ('PRM-100005', 'MF-005014', 'Thamira Organic Care', 'organic', 18, '18% Off on Certified Organic Neem Cake & Panchagavya', 'Cold-pressed pure neem cake powder (rich in Azadirachtin) and aged fermented Panchagavya booster for pest resistance and soil fertility.', '2026-12-25', 'ORGANIC18', 'accepted', true)
on conflict (id) do update set
  company = excluded.company, discount = excluded.discount, title = excluded.title, details = excluded.details, valid_till = excluded.valid_till, status = excluded.status;
