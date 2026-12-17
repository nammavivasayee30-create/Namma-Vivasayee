-- Namma Vivasayee — account review by administrators. Run after 001–006. Safe to run again.
--
--   • New farmer, manufacturer and Agri Entrepreneur accounts start as 'pending' (the server sets this when
--     ACCOUNT_APPROVAL is on, which is the default). Administrators accept ('active') or reject them, with a note
--     the member sees. Existing accounts keep their current status.
--   • 'rejected' and 'blocked' accounts cannot sign in.
--   • Administrators may correct PAN and Aadhaar numbers (members still cannot). The server marks such an
--     update with the transaction setting nv.admin_edit = 'on' and writes it to the audit log.
--   • General users do not get a Namma Vivasayee ID. Their row still has an internal account key (GU-…) because
--     other tables refer to users by that key, but the app never shows it.

alter table users drop constraint if exists users_status_check;
alter table users add constraint users_status_check check (status in ('pending', 'active', 'rejected', 'blocked'));
alter table users add column if not exists status_note text;
alter table users add column if not exists reviewed_at timestamptz;
alter table users add column if not exists reviewed_by text;

create index if not exists users_status on users (status, created_at desc);

create or replace function keep_permanent_fields() returns trigger
language plpgsql as $$
begin
  if new.nv_id is distinct from old.nv_id then raise exception 'nv_id is permanent'; end if;
  if new.role is distinct from old.role then raise exception 'role is permanent'; end if;
  if coalesce(current_setting('nv.admin_edit', true), '') <> 'on' then
    if new.pan is distinct from old.pan then raise exception 'PAN is permanent'; end if;
    if new.aadhaar is distinct from old.aadhaar then raise exception 'Aadhaar is permanent'; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
