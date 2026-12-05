-- Reproduit le strict nécessaire de l'environnement Supabase dans un PostgreSQL
-- nu, pour tester les migrations sans Docker : rôles, schéma auth, auth.uid()
-- et droits accordés par défaut (Supabase donne tout à anon et authenticated
-- sur le schéma public ; la migration doit reprendre la main).
-- N'est PAS utilisé avec un vrai projet Supabase.

create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;

create schema auth;
create table auth.users (
  id                 uuid primary key,
  email              text,
  raw_user_meta_data jsonb default '{}'::jsonb,
  created_at         timestamptz default now()
);

-- Même logique que la fonction de Supabase : l'identifiant vient du jeton JWT.
create function auth.uid() returns uuid
language sql stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;

grant usage on schema public, auth to anon, authenticated, service_role;

alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
