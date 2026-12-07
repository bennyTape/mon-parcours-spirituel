-- =============================================================================
-- Mon Parcours Spirituel : schéma initial
-- =============================================================================
-- Principes :
--   * Chaque utilisateur est un disciple. Il devient « faiseur de disciple » dès
--     qu'un autre utilisateur lui est rattaché (table mentorships). Il n'y a donc
--     pas de rôle disciple / faiseur figé : les droits découlent des liens.
--   * Un disciple a au plus un faiseur à la fois (comme sur la fiche papier).
--   * Le faiseur ne voit QUE les comptes rendus qui lui ont été transmis, et
--     seulement tant que le lien est actif. Jamais les brouillons.
--   * Dons et besoins de prière sont dans une table à part (report_private) :
--     visibles par le faiseur uniquement si le disciple l'a décidé pour ce
--     compte rendu (share_with_mentor). L'administrateur ne les voit jamais.
--   * L'administrateur gère les comptes et les liens, mais ne lit aucun
--     compte rendu.
--   * Un compte rendu transmis est verrouillé (comme une fiche remise).
--   * Le client n'écrit que les colonnes autorisées (droits par colonne) ; les
--     champs sensibles (owner_id, transmitted_to, is_admin…) sont fixés par le
--     serveur.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.mentorship_status as enum ('pending', 'active');
-- Valeurs identiques à celles de l'application.
create type public.report_status as enum ('brouillon', 'complete', 'transmis');

-- ---------------------------------------------------------------------------
-- Profils (1 ligne par compte, créée automatiquement à l'inscription)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  last_name       text not null default '' check (char_length(last_name) <= 120),
  first_names     text not null default '' check (char_length(first_names) <= 120),
  church          text not null default '' check (char_length(church) <= 200),
  zone            text not null default '' check (char_length(zone) <= 200),
  assembly        text not null default '' check (char_length(assembly) <= 200),
  phone           text not null default '' check (char_length(phone) <= 200),
  email           text not null default '' check (char_length(email) <= 254),
  disciples_count integer check (disciples_count between 0 and 10000),
  is_admin        boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
comment on table public.profiles is 'Identité du disciple, telle qu''elle figure en tête de la fiche mensuelle.';

-- ---------------------------------------------------------------------------
-- Code de rattachement : chaque utilisateur en a un, qu'il communique à ses
-- disciples. Table séparée pour que le code ne soit visible que de son titulaire.
-- ---------------------------------------------------------------------------
create table public.mentor_codes (
  owner_id   uuid primary key references public.profiles (id) on delete cascade,
  code       text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Liens disciple → faiseur de disciple
-- ---------------------------------------------------------------------------
create table public.mentorships (
  id          uuid primary key default gen_random_uuid(),
  disciple_id uuid not null unique references public.profiles (id) on delete cascade,
  mentor_id   uuid not null references public.profiles (id) on delete cascade,
  status      public.mentorship_status not null default 'pending',
  created_at  timestamptz not null default now(),
  accepted_at timestamptz,
  check (disciple_id <> mentor_id)
);
create index mentorships_mentor_idx on public.mentorships (mentor_id);
comment on column public.mentorships.disciple_id is 'Unique : un disciple n''a qu''un faiseur (actif ou en attente) à la fois.';

-- ---------------------------------------------------------------------------
-- Comptes rendus mensuels (activités, sans les dons)
-- ---------------------------------------------------------------------------
create table public.reports (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  year             smallint not null check (year between 2000 and 2100),
  month            smallint not null check (month between 1 and 12),
  status           public.report_status not null default 'brouillon',
  -- Copie du profil au moment du compte rendu (comme l'en-tête de la fiche papier).
  profile_snapshot jsonb not null default '{}' check (jsonb_typeof(profile_snapshot) = 'object' and octet_length(profile_snapshot::text) <= 4000),
  -- 4 semaines : [{ "from": "2026-11-01", "to": "2026-11-07" }, …]
  weeks            jsonb not null default '[]' check (jsonb_typeof(weeks) = 'array' and octet_length(weeks::text) <= 2000),
  -- { "<rubrique>": { "nb": [4 valeurs], "tm": [4 valeurs] }, … } — sans les rubriques de dons.
  activity_values  jsonb not null default '{}' check (jsonb_typeof(activity_values) = 'object' and octet_length(activity_values::text) <= 100000),
  -- Saisie jour par jour : { "<rubrique>": { "<jour>": { "nb": x, "tm": y } } }
  daily_values     jsonb not null default '{}' check (jsonb_typeof(daily_values) = 'object' and octet_length(daily_values::text) <= 200000),
  special_info     text not null default '' check (char_length(special_info) <= 5000),
  downloaded_at    timestamptz,
  transmitted_at   timestamptz,
  transmitted_to   uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- Règle métier : un seul compte rendu par disciple et par mois.
  unique (owner_id, year, month),
  -- Cible de la clé étrangère composée de report_private.
  unique (id, owner_id)
);
create index reports_transmitted_to_idx on public.reports (transmitted_to) where transmitted_to is not null;

-- ---------------------------------------------------------------------------
-- Partie confidentielle d'un compte rendu : dons et besoins de prière
-- ---------------------------------------------------------------------------
create table public.report_private (
  report_id         uuid primary key,
  owner_id          uuid not null default auth.uid(),
  -- { "don_dime": { "nb": [4], "amount": [4] }, "don_autres": { … } }
  gifts             jsonb not null default '{}' check (jsonb_typeof(gifts) = 'object' and octet_length(gifts::text) <= 4000),
  prayer_needs      text not null default '' check (char_length(prayer_needs) <= 5000),
  share_with_mentor boolean not null default false,
  updated_at        timestamptz not null default now(),
  -- Garantit que la partie privée appartient au même utilisateur que le compte rendu.
  foreign key (report_id, owner_id) references public.reports (id, owner_id) on delete cascade
);
create index report_private_owner_idx on public.report_private (owner_id);

-- =============================================================================
-- Fonctions utilitaires
-- =============================================================================

-- Code de 6 caractères sans caractères ambigus (pas de 0/O, 1/I/L).
create function public.generate_mentor_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(
           substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', (get_byte(b, i) % 31) + 1, 1), ''
         )
  from (select uuid_send(gen_random_uuid()) as b) r, generate_series(0, 5) as i;
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = (select auth.uid())), false);
$$;

-- Vrai si l'utilisateur courant et « other » sont liés (dans un sens ou l'autre,
-- lien actif ou en attente) : sert à voir le nom de l'autre personne.
create function public.is_linked_with(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.mentorships m
    where (m.disciple_id = (select auth.uid()) and m.mentor_id = other)
       or (m.mentor_id = (select auth.uid()) and m.disciple_id = other)
  );
$$;

-- Vrai si l'utilisateur courant est le faiseur ACTIF de « disciple ».
create function public.is_active_mentor_of(disciple uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.mentorships m
    where m.disciple_id = disciple
      and m.mentor_id = (select auth.uid())
      and m.status = 'active'
  );
$$;

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- =============================================================================
-- Déclencheurs
-- =============================================================================

-- Création du profil et du code à l'inscription.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, email, last_name, first_names)
  values (
    new.id,
    left(coalesce(new.email, ''), 254),
    left(coalesce(meta ->> 'last_name', ''), 120),
    left(coalesce(meta ->> 'first_names', ''), 120)
  );
  -- Collision de code improbable (31^6 ≈ 887 millions), mais on réessaie.
  loop
    begin
      insert into public.mentor_codes (owner_id, code) values (new.id, public.generate_mentor_code());
      exit;
    exception when unique_violation then
      -- nouveau tirage
    end;
  end loop;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger report_private_touch before update on public.report_private
  for each row execute function public.touch_updated_at();

-- Règles de vie d'un compte rendu :
--   * transmission : exige un faiseur actif ; date et destinataire fixés ici ;
--   * une fois transmis, le contenu est verrouillé (seul downloaded_at bouge).
create function public.reports_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mentor uuid;
begin
  if tg_op = 'UPDATE' then
    new.owner_id   := old.owner_id;
    new.created_at := old.created_at;

    if old.status = 'transmis' then
      if (new.year, new.month, new.status, new.profile_snapshot, new.weeks,
          new.activity_values, new.daily_values, new.special_info)
         is distinct from
         (old.year, old.month, old.status, old.profile_snapshot, old.weeks,
          old.activity_values, old.daily_values, old.special_info) then
        raise exception 'Ce compte rendu a été transmis : il ne peut plus être modifié.'
          using errcode = 'P0001', hint = 'report_locked';
      end if;
      new.transmitted_at := old.transmitted_at;
      new.transmitted_to := old.transmitted_to;
      new.updated_at     := now();
      return new;
    end if;
  else
    new.created_at := now();
  end if;

  if new.status = 'transmis' then
    select m.mentor_id into v_mentor
    from public.mentorships m
    where m.disciple_id = new.owner_id and m.status = 'active';

    if v_mentor is null then
      raise exception 'Aucun faiseur de disciple actif : le compte rendu ne peut pas être transmis.'
        using errcode = 'P0001', hint = 'no_active_mentor';
    end if;
    new.transmitted_at := now();
    new.transmitted_to := v_mentor;
  else
    new.transmitted_at := null;
    new.transmitted_to := null;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger reports_guard
  before insert or update on public.reports
  for each row execute function public.reports_guard();

-- La partie privée suit le verrouillage du compte rendu : après transmission,
-- seul le choix de partage (share_with_mentor) peut encore changer.
create function public.report_private_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.report_status;
begin
  select r.status into v_status from public.reports r where r.id = new.report_id;
  if v_status = 'transmis' then
    if tg_op = 'INSERT'
       or (new.gifts, new.prayer_needs) is distinct from (old.gifts, old.prayer_needs) then
      raise exception 'Ce compte rendu a été transmis : dons et besoins de prière ne peuvent plus être modifiés.'
        using errcode = 'P0001', hint = 'report_locked';
    end if;
  end if;
  if tg_op = 'UPDATE' then
    new.report_id := old.report_id;
    new.owner_id  := old.owner_id;
  end if;
  return new;
end;
$$;

create trigger report_private_guard
  before insert or update on public.report_private
  for each row execute function public.report_private_guard();

-- =============================================================================
-- Fonctions appelables par l'application (RPC)
-- =============================================================================

-- Le disciple saisit le code de son faiseur : crée une demande en attente.
create function public.request_mentor(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me      uuid := auth.uid();
  v_mentor  uuid;
  v_id      uuid;
  v_profile public.profiles;
begin
  if v_me is null then
    raise exception 'Connexion requise.' using errcode = '28000';
  end if;

  select c.owner_id into v_mentor
  from public.mentor_codes c
  where c.code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));

  if v_mentor is null then
    raise exception 'Code inconnu. Vérifiez le code donné par votre faiseur de disciple.'
      using errcode = 'P0001', hint = 'unknown_code';
  end if;
  if v_mentor = v_me then
    raise exception 'Vous ne pouvez pas être votre propre faiseur de disciple.'
      using errcode = 'P0001', hint = 'self_mentor';
  end if;
  if exists (select 1 from public.mentorships m where m.disciple_id = v_me) then
    raise exception 'Vous avez déjà un faiseur de disciple (ou une demande en cours). Retirez-le d''abord.'
      using errcode = 'P0001', hint = 'already_linked';
  end if;

  insert into public.mentorships (disciple_id, mentor_id)
  values (v_me, v_mentor)
  returning id into v_id;

  select * into v_profile from public.profiles p where p.id = v_mentor;
  return jsonb_build_object(
    'mentorship_id', v_id,
    'mentor_first_names', v_profile.first_names,
    'mentor_last_name', v_profile.last_name
  );
end;
$$;

-- Le faiseur accepte ou refuse une demande qui lui est adressée.
create function public.respond_to_request(p_mentorship_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Connexion requise.' using errcode = '28000';
  end if;
  if not exists (
    select 1 from public.mentorships m
    where m.id = p_mentorship_id and m.mentor_id = v_me and m.status = 'pending'
  ) then
    raise exception 'Demande introuvable.' using errcode = 'P0001', hint = 'request_not_found';
  end if;

  if p_accept then
    update public.mentorships
    set status = 'active', accepted_at = now()
    where id = p_mentorship_id;
  else
    delete from public.mentorships where id = p_mentorship_id;
  end if;
end;
$$;

-- Nouveau code (si l'ancien a circulé trop largement). Les liens existants restent.
create function public.regenerate_mentor_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me   uuid := auth.uid();
  v_code text;
begin
  if v_me is null then
    raise exception 'Connexion requise.' using errcode = '28000';
  end if;
  loop
    begin
      v_code := public.generate_mentor_code();
      update public.mentor_codes set code = v_code, created_at = now() where owner_id = v_me;
      exit;
    exception when unique_violation then
      -- nouveau tirage
    end;
  end loop;
  return v_code;
end;
$$;

-- Suppression définitive du compte et de toutes ses données (droit à l'effacement).
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Connexion requise.' using errcode = '28000';
  end if;
  -- Cascade : profil, code, liens, comptes rendus et parties privées.
  delete from auth.users where id = v_me;
end;
$$;

-- =============================================================================
-- Sécurité au niveau des lignes (RLS)
-- =============================================================================
alter table public.profiles       enable row level security;
alter table public.mentor_codes   enable row level security;
alter table public.mentorships    enable row level security;
alter table public.reports        enable row level security;
alter table public.report_private enable row level security;

-- Profils : soi-même, les personnes liées (pour afficher leur nom), l'admin.
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_linked_with(id) or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Code : visible de son seul titulaire.
create policy mentor_codes_select on public.mentor_codes for select to authenticated
  using (owner_id = (select auth.uid()));

-- Liens : les deux personnes concernées et l'admin les voient ; chacune peut y mettre fin.
create policy mentorships_select on public.mentorships for select to authenticated
  using (disciple_id = (select auth.uid()) or mentor_id = (select auth.uid()) or public.is_admin());
create policy mentorships_delete on public.mentorships for delete to authenticated
  using (disciple_id = (select auth.uid()) or mentor_id = (select auth.uid()));

-- Comptes rendus : le propriétaire ; le faiseur actif pour ceux qui lui ont été transmis.
create policy reports_select on public.reports for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (status = 'transmis'
        and transmitted_to = (select auth.uid())
        and public.is_active_mentor_of(owner_id))
  );
create policy reports_insert on public.reports for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy reports_update on public.reports for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy reports_delete on public.reports for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Partie privée : le propriétaire ; le faiseur seulement si le disciple a choisi de la partager.
create policy report_private_select on public.report_private for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (share_with_mentor and exists (
          select 1 from public.reports r
          where r.id = report_id
            and r.status = 'transmis'
            and r.transmitted_to = (select auth.uid())
            and public.is_active_mentor_of(r.owner_id)))
  );
create policy report_private_insert on public.report_private for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy report_private_update on public.report_private for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy report_private_delete on public.report_private for delete to authenticated
  using (owner_id = (select auth.uid()));

-- =============================================================================
-- Droits : rien pour les visiteurs non connectés ; colonne par colonne pour les
-- utilisateurs connectés. (Supabase accorde tout par défaut : on reprend la main.)
-- =============================================================================
revoke all on public.profiles, public.mentor_codes, public.mentorships,
              public.reports, public.report_private
  from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (last_name, first_names, church, zone, assembly, phone, email, disciples_count)
  on public.profiles to authenticated;

grant select on public.mentor_codes to authenticated;

grant select, delete on public.mentorships to authenticated;

grant select, delete on public.reports to authenticated;
grant insert (id, year, month, status, profile_snapshot, weeks, activity_values, daily_values, special_info, downloaded_at)
  on public.reports to authenticated;
grant update (year, month, status, profile_snapshot, weeks, activity_values, daily_values, special_info, downloaded_at)
  on public.reports to authenticated;

grant select, delete on public.report_private to authenticated;
grant insert (report_id, gifts, prayer_needs, share_with_mentor) on public.report_private to authenticated;
grant update (gifts, prayer_needs, share_with_mentor) on public.report_private to authenticated;

-- Fonctions : personne par défaut…
revoke all on function
  public.generate_mentor_code(), public.is_admin(), public.is_linked_with(uuid),
  public.is_active_mentor_of(uuid), public.touch_updated_at(), public.handle_new_user(),
  public.reports_guard(), public.report_private_guard(),
  public.request_mentor(text), public.respond_to_request(uuid, boolean),
  public.regenerate_mentor_code(), public.delete_my_account()
  from public, anon, authenticated;

-- … sauf les fonctions utilisées par les règles RLS et les RPC de l'application.
grant execute on function
  public.is_admin(), public.is_linked_with(uuid), public.is_active_mentor_of(uuid),
  public.request_mentor(text), public.respond_to_request(uuid, boolean),
  public.regenerate_mentor_code(), public.delete_my_account()
  to authenticated;
