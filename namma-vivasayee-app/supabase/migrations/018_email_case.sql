-- Namma Vivasayee — emails are matched without regard to capital letters.
-- 1. Store every email in lower case (skips any row whose lower-case email already belongs to another account).
-- 2. Add a unique index on lower(email), so "Farmer@Mail.com" and "farmer@mail.com" can never be two accounts,
--    and so sign-in lookups by lower(email) stay fast.
-- Safe to run more than once.

update users u
set email = lower(trim(u.email))
where u.email <> lower(trim(u.email))
  and not exists (select 1 from users o where o.id <> u.id and lower(o.email) = lower(trim(u.email)));

do $$
begin
  if exists (select lower(email) from users group by lower(email) having count(*) > 1) then
    raise notice 'Some accounts share the same email in different letter case. Merge or remove them, then run this file again.';
  elsif not exists (select 1 from pg_indexes where tablename = 'users' and indexname = 'users_email_lower_key') then
    create unique index users_email_lower_key on users (lower(email));
  end if;
end $$;
