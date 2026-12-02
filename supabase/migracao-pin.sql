-- Rode uma vez no SQL Editor do Supabase.
alter table public.profiles add column if not exists diary_pin_hash text;
