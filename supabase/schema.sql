-- Eva: tabelas, regras de acesso (RLS) e gatilhos. Rode uma vez no SQL Editor do Supabase.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  birth_date date,
  created_at timestamptz not null default now()
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  role text not null default 'Contato',
  phone text not null,
  created_at timestamptz not null default now()
);

create table public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now()
);

-- Cada pessoa só enxerga e altera os próprios dados.
alter table public.profiles      enable row level security;
alter table public.contacts      enable row level security;
alter table public.diary_entries enable row level security;

create policy "perfil: ler o proprio"   on public.profiles for select using (auth.uid() = id);
create policy "perfil: editar o proprio" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "contatos: tudo do proprio" on public.contacts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "diario: tudo do proprio" on public.diary_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Cria o perfil automaticamente quando a conta é criada.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, birth_date)
  values (new.id, new.raw_user_meta_data->>'full_name', nullif(new.raw_user_meta_data->>'birth_date','')::date);
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Limite de 3 contatos de confiança por pessoa.
create function public.limit_contacts() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.contacts where user_id = new.user_id) >= 3 then
    raise exception 'Limite de 3 contatos';
  end if;
  return new;
end; $$;
create trigger contacts_limit before insert on public.contacts
  for each row execute function public.limit_contacts();
