-- Namma Vivasayee — Uzhavan-style services, five languages and the farmer dashboard.
-- Run after 001–004. Content (2026 schemes in five languages, sample directory entries) is in 006_content_2026.sql.
--
--   • Agri Entrepreneur accounts (AE-… IDs)
--   • e-Sevai requests (form-based applications, bookings and reports, like the Uzhavan app)
--   • Feedback and voice questions (recordings are kept in the private "voice" bucket)
--   • Livestock register with vaccination records
--   • Agmarknet mandi prices (daily, all India) and each member's followed commodities
--   • Directory: agri officers, veterinary help, FPO products, reservoir levels, organic sellers
--   • Schemes: central / state level and text in Hindi, Kannada and Malayalam

-- ---------- Agri Entrepreneurs ----------
create sequence if not exists nv_entrepreneur_seq start 40011;

create or replace function next_nv_id(p_role text) returns text
language plpgsql as $$
begin
  if p_role = 'farmer' then return 'NV-' || lpad(nextval('nv_farmer_seq')::text, 6, '0');
  elsif p_role = 'manufacturer' then return 'MF-' || lpad(nextval('nv_manufacturer_seq')::text, 6, '0');
  elsif p_role = 'entrepreneur' then return 'AE-' || lpad(nextval('nv_entrepreneur_seq')::text, 6, '0');
  else return 'GU-' || lpad(nextval('nv_general_seq')::text, 6, '0');
  end if;
end $$;

alter table users drop constraint if exists users_role_check;
alter table users add constraint users_role_check check (role in ('general', 'farmer', 'manufacturer', 'entrepreneur'));
alter table users add column if not exists udyam    text check (udyam is null or udyam ~ '^UDYAM-[A-Z]{2}-\d{2}-\d{7}$');
alter table users add column if not exists website  text;
alter table users add column if not exists stage    text check (stage is null or stage in ('idea', 'new', 'established'));
alter table users add column if not exists district text;
alter table users add column if not exists state    text;
alter table users drop constraint if exists entrepreneur_fields;
alter table users add constraint entrepreneur_fields
  check (role <> 'entrepreneur' or (company_name is not null and service is not null and pan is not null and district is not null and state is not null));

-- Agri entrepreneurs can also advertise farm services (drone spraying, custom hiring …).
alter table promotions drop constraint if exists promotions_category_check;
alter table promotions add constraint promotions_category_check
  check (category in ('seeds', 'fertilizer', 'machinery', 'irrigation', 'organic', 'services'));

-- ---------- e-Sevai requests ----------
create sequence if not exists service_request_seq start 100001;
create table if not exists service_requests (
  id          text primary key default ('SR-' || nextval('service_request_seq')),
  service     text not null,                       -- form id from frontend/src/data/forms.json
  nv_id       text not null references users(nv_id),
  district    text,
  data        jsonb not null,                      -- the answers, checked against forms_spec.json on the server
  status      text not null default 'submitted'
              check (status in ('submitted', 'under_review', 'approved', 'scheduled', 'completed', 'rejected', 'withdrawn')),
  status_note text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists service_requests_owner on service_requests (nv_id, created_at desc);
create index if not exists service_requests_queue on service_requests (status, service, created_at desc);

-- ---------- Feedback and voice questions ----------
create table if not exists feedback (
  id         bigserial primary key,
  nv_id      text references users(nv_id),          -- null for guests
  rating     int check (rating between 1 and 5),
  category   text not null default 'other',
  message    text not null default '',
  page       text not null default '',
  lang       text not null default 'en',
  status     text not null default 'new' check (status in ('new', 'read')),
  created_at timestamptz not null default now(),
  check (rating is not null or message <> '')
);
create index if not exists feedback_recent on feedback (created_at desc);

create sequence if not exists voice_query_seq start 100001;
create table if not exists voice_queries (
  id          text primary key default ('VQ-' || nextval('voice_query_seq')),
  nv_id       text not null references users(nv_id),
  topic       text not null default '',
  lang        text not null default 'en',
  audio_path  text not null,                       -- object path in the private "voice" bucket
  audio_type  text not null,
  duration_s  int not null default 0,
  status      text not null default 'waiting' check (status in ('waiting', 'answered')),
  reply       text,
  replied_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists voice_queries_owner on voice_queries (nv_id, created_at desc);
create index if not exists voice_queries_queue on voice_queries (status, created_at);

-- ---------- Livestock register ----------
create table if not exists animals (
  id         bigserial primary key,
  nv_id      text not null references users(nv_id),
  species    text not null check (species in ('cow', 'buffalo', 'goat', 'sheep', 'poultry', 'pig')),
  name       text not null default '',
  tag        text check (tag is null or tag ~ '^\d{12}$'),   -- Pashu Aadhaar ear tag
  birth_date date,
  sex        text not null default 'female' check (sex in ('female', 'male')),
  breed      text not null default '',
  head_count int not null default 1 check (head_count between 1 and 100000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists animals_owner on animals (nv_id);

create table if not exists animal_vaccinations (
  id         bigserial primary key,
  animal_id  bigint not null references animals(id) on delete cascade,
  vaccine    text not null,                        -- vaccine id from frontend/src/data/livestock.json
  given_on   date not null,
  note       text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists animal_vaccinations_animal on animal_vaccinations (animal_id, given_on desc);

-- ---------- Agmarknet mandi prices (filled by the server from data.gov.in) ----------
create table if not exists mandi_prices (
  arrival_date date not null,
  state        text not null,
  district     text not null,
  market       text not null,
  commodity    text not null,
  variety      text not null default '',
  grade        text not null default '',
  min_price    numeric(12,2),                      -- ₹ per quintal
  max_price    numeric(12,2),
  modal_price  numeric(12,2) not null,
  fetched_at   timestamptz not null default now(),
  primary key (arrival_date, state, district, market, commodity, variety, grade)
);
create index if not exists mandi_prices_commodity on mandi_prices (commodity, arrival_date desc);
create index if not exists mandi_prices_place on mandi_prices (state, district, arrival_date desc);

-- Commodities a member follows on the farm dashboard (Redis holds the live copy; this keeps it safe).
create table if not exists watchlist (
  nv_id     text not null references users(nv_id) on delete cascade,
  commodity text not null,
  sort      int not null default 0,
  primary key (nv_id, commodity)
);
create table if not exists farm_prefs (
  nv_id      text primary key references users(nv_id) on delete cascade,
  state      text not null default 'Tamil Nadu',
  district   text not null default '',
  market     text not null default '',
  updated_at timestamptz not null default now()
);

-- ---------- Directory ----------
create table if not exists directory (
  id         bigserial primary key,
  kind       text not null check (kind in ('officer', 'vet', 'fpo', 'reservoir', 'organic')),
  district   text not null default '',
  data       jsonb not null,                       -- name, role, phone, place, visit_days, products, level …
  sample     boolean not null default false,       -- starting entries the admin team replaces
  sort       int not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists directory_lookup on directory (kind, district);

-- Announcements get an updated_at like the other admin-managed lists (used when an item is edited).
alter table announcements add column if not exists updated_at timestamptz not null default now();

-- ---------- Schemes: level and more languages ----------
alter table schemes add column if not exists level      text not null default 'central' check (level in ('central', 'state'));
alter table schemes add column if not exists hi         jsonb;
alter table schemes add column if not exists kn         jsonb;
alter table schemes add column if not exists ml         jsonb;
alter table schemes add column if not exists sources    jsonb not null default '[]';
alter table schemes add column if not exists verify     boolean not null default false;
alter table schemes add column if not exists checked_on date;

-- ---------- Row Level Security: only the Go server (service role) reads these tables ----------
alter table service_requests    enable row level security;
alter table feedback            enable row level security;
alter table voice_queries       enable row level security;
alter table animals             enable row level security;
alter table animal_vaccinations enable row level security;
alter table mandi_prices        enable row level security;
alter table watchlist           enable row level security;
alter table farm_prefs          enable row level security;
alter table directory           enable row level security;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public) values ('forms', 'forms', true) on conflict (id) do nothing;   -- photos attached to e-Sevai requests
insert into storage.buckets (id, name, public) values ('voice', 'voice', false) on conflict (id) do nothing;  -- voice questions (private)
