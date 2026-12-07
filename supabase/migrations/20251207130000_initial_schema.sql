-- Mon Parcours Spirituel — schéma v1 (aligné sur CONTRAT-API-BACKEND.md)
-- Appliquer via Supabase Dashboard → SQL Editor → Run

-- ---------------------------------------------------------------------------
-- Profil disciple (1 ligne par utilisateur auth)
-- ---------------------------------------------------------------------------
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  eglise text not null default '',
  zone text not null default '',
  assemblee text not null default '',
  nom text not null default '',
  prenoms text not null default '',
  nb_disciples text not null default '',
  contacts text not null default '',
  email text not null default '',
  faiseur text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Paramètres (préférences sync cloud)
-- ---------------------------------------------------------------------------
create table public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  devise text not null default 'FCFA',
  transmission_enabled boolean not null default false,
  mask_amounts boolean not null default true,
  pin_hash text,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Comptes rendus mensuels
-- ---------------------------------------------------------------------------
create table public.spiritual_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  year integer not null,
  month integer not null check (month between 1 and 12),
  status text not null default 'brouillon'
    check (status in ('brouillon', 'complete', 'transmis')),
  demo boolean not null default false,
  profile_snapshot jsonb not null default '{}',
  weeks jsonb not null default '[]',
  values jsonb not null default '{}',
  infos_speciales text not null default '',
  besoin_priere text not null default '',
  downloaded_at timestamptz,
  transmitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint spiritual_reports_user_month_unique unique (user_id, year, month)
);

create index spiritual_reports_user_id_year_month_idx
  on public.spiritual_reports (user_id, year desc, month desc);

-- ---------------------------------------------------------------------------
-- updated_at automatique
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

create trigger spiritual_reports_set_updated_at
  before update on public.spiritual_reports
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Lignes vides profil + settings à l'inscription
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id) values (new.id);
  insert into public.user_settings (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.spiritual_reports enable row level security;

create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using (auth.uid() = user_id);

create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (auth.uid() = user_id);

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "settings_select_own"
  on public.user_settings for select to authenticated
  using (auth.uid() = user_id);

create policy "settings_insert_own"
  on public.user_settings for insert to authenticated
  with check (auth.uid() = user_id);

create policy "settings_update_own"
  on public.user_settings for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "reports_select_own"
  on public.spiritual_reports for select to authenticated
  using (auth.uid() = user_id);

create policy "reports_insert_own"
  on public.spiritual_reports for insert to authenticated
  with check (auth.uid() = user_id);

create policy "reports_update_own"
  on public.spiritual_reports for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "reports_delete_own"
  on public.spiritual_reports for delete to authenticated
  using (auth.uid() = user_id);