-- Namma Vivasayee — Unique ID Generation & constraints for Farmer (NV-), Manufacturer (MF-), and Agri Entrepreneur (E-)
-- Safe to re-run.

create sequence if not exists nv_entrepreneur_e_seq start 100001;

create or replace function next_nv_id(p_role text) returns text
language plpgsql as $$
begin
  if p_role = 'farmer' then return 'NV-' || lpad(nextval('nv_farmer_seq')::text, 6, '0');
  elsif p_role = 'manufacturer' then return 'MF-' || lpad(nextval('nv_manufacturer_seq')::text, 6, '0');
  elsif p_role = 'entrepreneur' then return 'E-' || lpad(nextval('nv_entrepreneur_e_seq')::text, 6, '0');
  else return 'GU-' || lpad(nextval('nv_general_seq')::text, 6, '0');
  end if;
end $$;

-- Verify UNIQUE constraint on users(nv_id)
do $$
begin
  if not exists (
    select 1
    from pg_constraint c
    join pg_class t on c.conrelid = t.oid
    where t.relname = 'users' and c.contype = 'u'
      and exists (
        select 1 from pg_attribute a
        where a.attrelid = t.oid and a.attnum = any(c.conkey) and a.attname = 'nv_id'
      )
  ) then
    alter table users add constraint users_nv_id_unique unique (nv_id);
  end if;
end $$;
