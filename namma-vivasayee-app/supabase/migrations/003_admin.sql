-- Namma Vivasayee — administrators (separate from app users) and their audit trail.
-- Create the first administrator with:  cd backend && go run ./cmd/admin create -email you@example.com -name "Your Name" -role superadmin

create table if not exists admins (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,                -- stored lower-case
  name          text not null,
  password_hash text not null,                       -- bcrypt
  role          text not null default 'admin' check (role in ('admin', 'superadmin')),
  active        boolean not null default true,
  last_login_at timestamptz,
  created_at    timestamptz not null default now()
);

-- Every change an administrator makes is recorded here.
create table if not exists admin_audit_log (
  id         bigserial primary key,
  admin_id   uuid references admins(id) on delete set null,
  action     text not null,        -- e.g. "update", "delete", "block-user"
  entity     text not null,        -- e.g. "viv_categories", "users"
  entity_id  text,
  details    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_recent on admin_audit_log (created_at desc);

alter table admins enable row level security;
alter table admin_audit_log enable row level security;
