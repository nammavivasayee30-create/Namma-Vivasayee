-- Namma Vivasayee — administrator reviews (from the uploaded admin console's 004_admin_updates.sql, adapted).
-- Run after 001–007. Safe to run again.
--
--   • Farmers can be marked as verified (genuine) by an administrator.
--   • New Trending Vivasayee posts and new promotions wait for an administrator ('pending' → 'accepted' / 'rejected').
--     Posts and promotions that already exist when this runs are marked 'accepted', so nothing disappears.
--   • Administrators can publish official promotions (no manufacturer; optional video link).
--   • Book My Slot requests (bookings) from members, which administrators accept or reject.
--   • An activity feed (notifications) for the admin console.
--   • reviewed_by / verified_by hold the administrator's email, as users.reviewed_by does (007).

-- 1. Farmer verification
alter table users add column if not exists verified    boolean not null default false;
alter table users add column if not exists verified_at timestamptz;
alter table users add column if not exists verified_by text;

-- 2. Trending Vivasayee posts
alter table posts add column if not exists status text;
update posts set status = 'accepted' where status is null;
alter table posts alter column status set default 'pending';
alter table posts alter column status set not null;
alter table posts drop constraint if exists posts_status_check;
alter table posts add constraint posts_status_check check (status in ('pending', 'accepted', 'rejected'));
alter table posts add column if not exists review_note text;
alter table posts add column if not exists reviewed_at timestamptz;
alter table posts add column if not exists reviewed_by text;
create index if not exists posts_status_idx on posts (status, created_at desc);

-- 3. Video length in seconds (read with ffprobe when the server has it; null when unknown)
alter table post_media add column if not exists duration numeric(7,1);

-- 4. Promotions
alter table promotions add column if not exists status text;
update promotions set status = 'accepted' where status is null;
alter table promotions alter column status set default 'pending';
alter table promotions alter column status set not null;
alter table promotions drop constraint if exists promotions_status_check;
alter table promotions add constraint promotions_status_check check (status in ('pending', 'accepted', 'rejected'));
alter table promotions add column if not exists review_note text;
alter table promotions add column if not exists reviewed_at timestamptz;
alter table promotions add column if not exists reviewed_by text;
alter table promotions add column if not exists is_official boolean not null default false;
alter table promotions add column if not exists video_url text;
alter table promotions alter column mf_id drop not null;   -- official promotions have no manufacturer
create index if not exists promotions_status_idx on promotions (status, created_at desc);

-- 5. Book My Slot requests
create table if not exists bookings (
  id           text primary key,                          -- BK-123456
  nv_id        text not null references users(nv_id),
  service_id   text not null,
  service_name text not null,
  centre_id    text,
  location     text not null default '',
  booking_date date not null,
  time_slot    text not null,
  notes        text,
  status       text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  review_note  text,
  reviewed_at  timestamptz,
  reviewed_by  text,
  created_at   timestamptz not null default now()
);
alter table bookings enable row level security;
create index if not exists bookings_status_idx on bookings (status, created_at desc);
create index if not exists bookings_member_idx on bookings (nv_id, created_at desc);

-- 6. Admin activity feed
create table if not exists notifications (
  id         bigserial primary key,
  type       text not null check (type in ('farmer', 'video', 'booking', 'promo', 'message', 'system')),
  title      text not null,
  message    text not null,
  link       text,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);
alter table notifications enable row level security;
create index if not exists notifications_recent_idx on notifications (created_at desc);
create index if not exists notifications_unread_idx on notifications (is_read) where not is_read;
