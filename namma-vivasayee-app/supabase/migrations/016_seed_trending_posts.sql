-- 016_seed_trending_posts.sql
-- Seed existing Trending Vivasayee posts and author accounts so real counts display from Postgres.

-- 1. Authors
insert into users (nv_id, role, name, email, phone, farmer_id, location, pan, status)
values
  ('NV-020010', 'farmer', 'Murugan Selvam', 'murugan@nammavivasayee.local', '9876500010', 'TN-FARM-98721', 'Kumbakonam, Thanjavur', 'ABCDE1234F', 'active'),
  ('NV-020012', 'farmer', 'Lakshmi Devi', 'lakshmi@nammavivasayee.local', '9876500012', 'TN-FARM-20012', 'Pollachi, Coimbatore', 'CDEFG3456H', 'active'),
  ('NV-020014', 'farmer', 'Ganesan P', 'ganesan@nammavivasayee.local', '9876500014', 'TN-FARM-20014', 'Mannargudi, Tiruvarur', 'DEFGH4567I', 'active'),
  ('NV-020017', 'farmer', 'Selvi Raman', 'selvi@nammavivasayee.local', '9876500017', 'TN-FARM-20017', 'Theni', 'EFGHI5678J', 'active'),
  ('NV-020021', 'farmer', 'Arul Murugan', 'arul@nammavivasayee.local', '9876500021', 'TN-FARM-20021', 'Melur, Madurai', 'GHIJK7890L', 'active'),
  ('NV-020025', 'farmer', 'Karthik V', 'karthik@nammavivasayee.local', '9876500025', 'TN-FARM-20025', 'Lalgudi, Tiruchirappalli', 'IJKLM9012N', 'active')
on conflict (nv_id) do nothing;

insert into users (nv_id, role, name, company_name, email, phone, location, gst, pan, status)
values
  ('MF-005010', 'manufacturer', 'Kaveri Agro Implements', 'Kaveri Agro Implements', 'kaveri@nammavivasayee.local', '9876500020', 'Erode', '33AAAAA0000A1Z5', 'BCDEF2345G', 'active'),
  ('MF-005012', 'manufacturer', 'Bhavani Drip Systems', 'Bhavani Drip Systems', 'bhavani@nammavivasayee.local', '9876500022', 'Tiruppur', '33BBBBB1111B2Z6', 'FGHIJ6789K', 'active'),
  ('MF-005014', 'manufacturer', 'Thamira Fertilisers', 'Thamira Fertilisers', 'thamira@nammavivasayee.local', '9876500024', 'Tirunelveli', '33CCCCC2222C3Z7', 'HIJKL8901M', 'active')
on conflict (nv_id) do nothing;

-- 2. Posts
insert into posts (key, nv_id, type, title, description, views, status)
values
  ('s1', 'NV-020010', 'farmer', 'Our cultivation', 'Transplanted last week. Water level kept at 2–3 cm.', 542, 'accepted'),
  ('m1', 'MF-005010', 'manufacturer', 'Power tiller demo', 'Watch our 9 HP power tiller work clay soil after the first rain.', 389, 'accepted'),
  ('p1', 'NV-020012', 'farmer', 'Our field at sunset', '', 715, 'accepted'),
  ('s2', 'NV-020014', 'farmer', 'Paddy transplanting', 'Our family transplanting the samba crop together.', 620, 'accepted'),
  ('s3', 'NV-020017', 'farmer', 'Drip irrigation setup', 'New drip lines for the banana field. Saves almost half the water we used before.', 843, 'accepted'),
  ('m2', 'MF-005012', 'manufacturer', 'Drip kit installation guide', 'Step-by-step drip kit fitting for one acre.', 492, 'accepted'),
  ('s4', 'NV-020021', 'farmer', 'Preparing organic manure', 'Panchagavya and compost mix — ready in 21 days.', 611, 'accepted'),
  ('m3', 'MF-005014', 'manufacturer', 'Seed drill in the field', 'Seed drill trial with our partner farmers.', 755, 'accepted'),
  ('s5', 'NV-020025', 'farmer', 'Harvest day', 'Harvest day! Good yield this season.', 930, 'accepted')
on conflict (key) do update set
  title = excluded.title,
  description = excluded.description,
  views = excluded.views,
  status = 'accepted';

-- 3. Post media
insert into post_media (post_key, position, kind, url)
values
  ('s1', 0, 'video', 'media/clip1.mp4'),
  ('m1', 0, 'video', 'media/clip3.mp4'),
  ('p1', 0, 'photo', 'media/field.jpg'),
  ('s2', 0, 'video', 'media/clip2.mp4'),
  ('s3', 0, 'video', 'media/clip3.mp4'),
  ('s3', 1, 'video', 'media/clip1.mp4'),
  ('m2', 0, 'video', 'media/clip1.mp4'),
  ('s4', 0, 'video', 'media/clip2.mp4'),
  ('m3', 0, 'video', 'media/clip2.mp4'),
  ('s5', 0, 'video', 'media/clip1.mp4')
on conflict (post_key, position) do update set
  kind = excluded.kind,
  url = excluded.url;

-- 4. Follows
insert into follows (follower, followee)
values
  ('NV-020012', 'NV-020010'), ('NV-020014', 'NV-020010'), ('NV-020017', 'NV-020010'), ('MF-005010', 'NV-020010'),
  ('NV-020010', 'MF-005010'), ('NV-020014', 'MF-005010'), ('NV-020021', 'MF-005010'),
  ('NV-020010', 'NV-020012'), ('NV-020014', 'NV-020012'), ('MF-005012', 'NV-020012'),
  ('NV-020010', 'NV-020014'), ('NV-020017', 'NV-020014'), ('NV-020025', 'NV-020014'),
  ('NV-020010', 'NV-020017'), ('NV-020012', 'NV-020017'), ('MF-005010', 'NV-020017'),
  ('NV-020017', 'MF-005012'), ('NV-020021', 'MF-005012'),
  ('NV-020010', 'NV-020021'), ('NV-020014', 'NV-020021'), ('NV-020025', 'NV-020021'),
  ('NV-020014', 'MF-005014'), ('NV-020025', 'MF-005014'),
  ('NV-020010', 'NV-020025'), ('NV-020012', 'NV-020025'), ('NV-020017', 'NV-020025'), ('NV-020021', 'NV-020025')
on conflict do nothing;

-- 5. Likes
insert into post_likes (post_key, nv_id)
values
  ('s1', 'NV-020012'), ('s1', 'NV-020014'), ('s1', 'NV-020017'), ('s1', 'NV-020021'), ('s1', 'NV-020025'),
  ('m1', 'NV-020010'), ('m1', 'NV-020014'), ('m1', 'NV-020021'),
  ('p1', 'NV-020010'), ('p1', 'NV-020014'), ('p1', 'NV-020017'), ('p1', 'NV-020025'),
  ('s2', 'NV-020010'), ('s2', 'NV-020012'), ('s2', 'NV-020017'), ('s2', 'NV-020021'),
  ('s3', 'NV-020010'), ('s3', 'NV-020012'), ('s3', 'NV-020014'), ('s3', 'NV-020025'),
  ('m2', 'NV-020017'), ('m2', 'NV-020021'),
  ('s4', 'NV-020010'), ('s4', 'NV-020012'), ('s4', 'NV-020014'), ('s4', 'NV-020017'), ('s4', 'NV-020025'),
  ('m3', 'NV-020014'), ('m3', 'NV-020025'),
  ('s5', 'NV-020010'), ('s5', 'NV-020012'), ('s5', 'NV-020014'), ('s5', 'NV-020017'), ('s5', 'NV-020021')
on conflict do nothing;

-- 6. Reactions
insert into post_reactions (post_key, nv_id, emoji)
values
  ('s1', 'NV-020012', '🌾'), ('s1', 'NV-020014', '👍'), ('s1', 'NV-020017', '❤️'),
  ('m1', 'NV-020010', '👏'), ('m1', 'NV-020014', '👍'),
  ('p1', 'NV-020010', '❤️'), ('p1', 'NV-020014', '😍'),
  ('s2', 'NV-020010', '🌾'), ('s2', 'NV-020012', '👏'),
  ('s3', 'NV-020010', '👍'), ('s3', 'NV-020012', '🌾'), ('s3', 'NV-020014', '❤️'),
  ('m2', 'NV-020017', '👍'),
  ('s4', 'NV-020010', '🌾'), ('s4', 'NV-020014', '👏'),
  ('m3', 'NV-020014', '👍'),
  ('s5', 'NV-020010', '🌾'), ('s5', 'NV-020012', '❤️'), ('s5', 'NV-020014', '👏')
on conflict (post_key, nv_id) do update set emoji = excluded.emoji;
