-- Trending Vivasayee: a member can upload only after an admin allows it.
--   none      → has not asked yet
--   requested → asked; waiting for an admin
--   allowed   → an admin allowed uploads (each post is still reviewed before it is shown)
alter table users add column if not exists post_permission text not null default 'none';
alter table users add column if not exists post_permission_at timestamptz;

do $$ begin
  alter table users add constraint users_post_permission_chk check (post_permission in ('none', 'requested', 'allowed'));
exception when duplicate_object then null; end $$;

-- Members who already have an approved post keep their uploads without asking again.
update users set post_permission = 'allowed', post_permission_at = now()
 where post_permission = 'none'
   and nv_id in (select distinct nv_id from posts where status = 'accepted');

create index if not exists users_post_permission_requested_idx on users (post_permission_at) where post_permission = 'requested';
