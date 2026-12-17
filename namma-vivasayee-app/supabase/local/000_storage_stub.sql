-- Local development only (docker-compose): a stand-in for Supabase's storage schema so the
-- migrations' bucket inserts succeed. Do NOT run this on Supabase.
create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text, public boolean);
