-- Rode uma vez no SQL Editor do Supabase.
alter table public.profiles add column if not exists panic_confirm boolean not null default true;

create table if not exists public.panic_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lat double precision,
  lng double precision,
  sent int not null default 0,
  failed int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.panic_events enable row level security;
create policy "alertas: ler os proprios"  on public.panic_events for select using (auth.uid() = user_id);
create policy "alertas: criar os proprios" on public.panic_events for insert with check (auth.uid() = user_id);
