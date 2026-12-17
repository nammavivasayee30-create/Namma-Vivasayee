-- 010_book_my_slot_enhancement.sql
-- Enhancement for Book My Slot module:
-- 1. Extended bookings fields: appointment_type, meeting_link, category_id, category_name, product_id, product_name, user_name, user_phone, user_email, confirmed_date, confirmed_time, admin_instructions
-- 2. Extended status check: pending, accepted, rejected, completed
-- 3. In-app user notifications table: user_notifications
-- 4. Products & services catalog table: bms_products

-- 1. Add columns to bookings if they don't exist
alter table bookings add column if not exists appointment_type text not null default 'physical';
alter table bookings add column if not exists meeting_link text not null default '';
alter table bookings add column if not exists category_id text not null default '';
alter table bookings add column if not exists category_name text not null default '';
alter table bookings add column if not exists product_id text not null default '';
alter table bookings add column if not exists product_name text not null default '';
alter table bookings add column if not exists user_name text not null default '';
alter table bookings add column if not exists user_phone text not null default '';
alter table bookings add column if not exists user_email text not null default '';
alter table bookings add column if not exists confirmed_date date;
alter table bookings add column if not exists confirmed_time text not null default '';
alter table bookings add column if not exists admin_instructions text not null default '';

-- Update status check constraint on bookings to allow 'completed'
alter table bookings drop constraint if exists bookings_status_check;
alter table bookings add constraint bookings_status_check check (status in ('pending', 'accepted', 'rejected', 'completed'));

-- 2. Create user_notifications table for in-app user notifications
create table if not exists user_notifications (
  id bigserial primary key,
  nv_id text not null references users(nv_id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'booking',
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
alter table user_notifications enable row level security;
create index if not exists user_notifications_user_idx on user_notifications (nv_id, created_at desc);
create index if not exists user_notifications_unread_idx on user_notifications (nv_id, is_read) where not is_read;

-- 3. Create bms_products table for Book My Slot products & services
create table if not exists bms_products (
  id text primary key,
  category_id text not null,
  category_name text not null,
  title text not null,
  title_ta text not null default '',
  image text not null,
  description text not null,
  description_ta text not null default '',
  specifications text not null,
  specifications_ta text not null default '',
  option_type text not null default 'rental',
  price text not null,
  price_unit text not null,
  availability text not null default 'Available',
  booking_requirements text not null default '',
  booking_requirements_ta text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);
alter table bms_products enable row level security;
create index if not exists bms_products_cat_idx on bms_products (category_id, sort);
