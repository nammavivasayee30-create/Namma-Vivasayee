-- Namma Vivasayee — Supabase PostgreSQL schema
-- Run in the Supabase SQL editor (or `supabase db push`). The Go/Gin server connects with the
-- database connection string; browsers never talk to these tables directly (RLS is on with no public policies).

create extension if not exists pgcrypto;

-- ---------- Namma Vivasayee IDs ----------
-- 6-digit, zero-padded, unique by construction: NV-020011, MF-005011, GU-030011 …
create sequence if not exists nv_farmer_seq start 20011;
create sequence if not exists nv_manufacturer_seq start 5011;
create sequence if not exists nv_general_seq start 30011;

create or replace function next_nv_id(p_role text) returns text
language plpgsql as $$
begin
  if p_role = 'farmer' then return 'NV-' || lpad(nextval('nv_farmer_seq')::text, 6, '0');
  elsif p_role = 'manufacturer' then return 'MF-' || lpad(nextval('nv_manufacturer_seq')::text, 6, '0');
  else return 'GU-' || lpad(nextval('nv_general_seq')::text, 6, '0');
  end if;
end $$;

-- ---------- Users (all three roles) ----------
create table if not exists users (
  id           uuid primary key default gen_random_uuid(),
  nv_id        text not null unique,
  role         text not null check (role in ('general', 'farmer', 'manufacturer')),
  name         text not null,                     -- farmer name / manufacturer name / full name
  email        text not null unique,              -- stored lower-case
  phone        text not null check (phone ~ '^\d{10}$'),
  phone2       text check (phone2 is null or phone2 ~ '^\d{10}$'),
  farmer_id    text,                              -- official / external farmer ID
  location     text,                              -- farm location or company location
  company_name text,
  gst          text check (gst is null or gst ~ '^[0-9A-Z]{15}$'),
  pan          text check (pan is null or pan ~ '^[A-Z]{5}[0-9]{4}[A-Z]$'),
  aadhaar      text check (aadhaar is null or aadhaar ~ '^\d{12}$'),
  service      text,
  description  text,
  avatar_url   text,
  logo_url     text,
  status       text not null default 'active' check (status in ('active', 'blocked')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint farmer_fields check (role <> 'farmer' or (farmer_id is not null and location is not null and pan is not null)),
  constraint manufacturer_fields check (role <> 'manufacturer' or (company_name is not null and location is not null and gst is not null and pan is not null))
);

-- PAN, Aadhaar, NV ID and role are permanent: the database itself refuses to change them.
create or replace function keep_permanent_fields() returns trigger
language plpgsql as $$
begin
  if new.nv_id is distinct from old.nv_id then raise exception 'nv_id is permanent'; end if;
  if new.role is distinct from old.role then raise exception 'role is permanent'; end if;
  if new.pan is distinct from old.pan then raise exception 'PAN is permanent'; end if;
  if new.aadhaar is distinct from old.aadhaar then raise exception 'Aadhaar is permanent'; end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists users_permanent on users;
create trigger users_permanent before update on users for each row execute function keep_permanent_fields();

-- ---------- Promotions ----------
create table if not exists promotions (
  id          text primary key,
  mf_id       text not null references users(nv_id),
  company     text not null,
  category    text not null check (category in ('seeds', 'fertilizer', 'machinery', 'irrigation', 'organic')),
  discount    int  not null check (discount between 1 and 90),
  title       text not null,
  details     text not null default '',
  valid_till  date not null,
  code        text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists promotions_valid on promotions (valid_till desc);

-- ---------- Contact Us ----------
create table if not exists contact_messages (
  id         text primary key,
  nv_id      text references users(nv_id),
  name       text not null,
  email      text not null,
  phone      text,
  topic      text not null,
  message    text not null,
  created_at timestamptz not null default now()
);

-- ---------- Newsletter ----------
create table if not exists newsletter_subscribers (
  email      text primary key,
  created_at timestamptz not null default now()
);

-- ---------- Trending Vivasayee ----------
create table if not exists posts (
  key         text primary key,
  nv_id       text not null references users(nv_id),
  type        text not null check (type in ('farmer', 'manufacturer')),
  title       text not null,
  description text not null default '',
  views       bigint not null default 0,
  created_at  timestamptz not null default now()
);
create table if not exists post_media (
  post_key  text not null references posts(key) on delete cascade,
  position  int  not null,
  kind      text not null check (kind in ('video', 'photo')),
  url       text not null,
  primary key (post_key, position)
);
create table if not exists post_likes (
  post_key text not null references posts(key) on delete cascade,
  nv_id    text not null references users(nv_id),
  primary key (post_key, nv_id)
);
create table if not exists post_reactions (
  post_key text not null references posts(key) on delete cascade,
  nv_id    text not null references users(nv_id),
  emoji    text not null,
  primary key (post_key, nv_id)
);
create table if not exists follows (
  follower text not null references users(nv_id),
  followee text not null references users(nv_id),
  primary key (follower, followee)
);

-- ---------- Row level security ----------
-- No public policies: only the Go/Gin server (database owner connection) reads and writes.
alter table users enable row level security;
alter table promotions enable row level security;
alter table contact_messages enable row level security;
alter table posts enable row level security;
alter table post_media enable row level security;
alter table post_likes enable row level security;
alter table post_reactions enable row level security;
alter table follows enable row level security;
alter table newsletter_subscribers enable row level security;

-- ---------- Supabase Storage buckets ----------
insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', true),
  ('logos', 'logos', true),
  ('trending-media', 'trending-media', true)
on conflict (id) do nothing;
