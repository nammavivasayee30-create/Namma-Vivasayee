-- Registration checks whether a mobile number is already used by an account made in the app or on the website.
-- This index keeps that lookup fast. It is not unique, so existing data is never rejected.
create index if not exists users_phone_idx on users (phone);
