-- =============================================================================
-- Scénario de vérification des règles d'accès (RLS, droits, déclencheurs).
-- Tout se passe dans une transaction annulée à la fin : la base reste intacte.
--
--   Awa     : disciple
--   Bernard : son faiseur de disciple
--   Claire  : utilisatrice sans lien avec eux
--   Daniel  : administrateur
--
-- Lancement : voir run_local.sh (sans Docker) ou, avec la pile Supabase locale :
--   psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f supabase/verification/policies_test.sql
-- =============================================================================
\set ON_ERROR_STOP on
\set QUIET on
\pset tuples_only on
\pset format unaligned

\set A '11111111-1111-4111-8111-111111111111'
\set B '22222222-2222-4222-8222-222222222222'
\set C '33333333-3333-4333-8333-333333333333'
\set D '44444444-4444-4444-8444-444444444444'
\set R1 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
\set R2 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'

-- Changer d'utilisateur : jeton JWT simulé + rôle « authenticated ».
\set as_awa     'reset role; select set_config(''request.jwt.claims'', ''{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}'', true); set local role authenticated;'
\set as_bernard 'reset role; select set_config(''request.jwt.claims'', ''{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}'', true); set local role authenticated;'
\set as_claire  'reset role; select set_config(''request.jwt.claims'', ''{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}'', true); set local role authenticated;'
\set as_daniel  'reset role; select set_config(''request.jwt.claims'', ''{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}'', true); set local role authenticated;'
\set as_anon    'reset role; select set_config(''request.jwt.claims'', '''', true); set local role anon;'
\set as_admin_db 'reset role;'

\o /dev/null
begin;

-- ---------------------------------------------------------------- Outils de test
create schema tests;
grant usage on schema tests to anon, authenticated;

create function tests.ok(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'ÉCHEC : %', msg; end if;
  raise notice 'ok - %', msg;
end $$;

-- Exécute une requête et vérifie qu'elle échoue avec un message contenant « expected ».
create function tests.throws(q text, expected text, msg text) returns void language plpgsql as $$
begin
  begin
    execute q;
  exception when others then
    if sqlerrm ilike '%' || expected || '%' then
      raise notice 'ok - %', msg;
      return;
    end if;
    raise exception 'ÉCHEC : % (erreur inattendue : %)', msg, sqlerrm;
  end;
  raise exception 'ÉCHEC : % (aucune erreur levée)', msg;
end $$;

-- Exécute une requête de modification et renvoie le nombre de lignes touchées.
create function tests.rows(q text) returns bigint language plpgsql as $$
declare n bigint;
begin
  execute q;
  get diagnostics n = row_count;
  return n;
end $$;

grant execute on all functions in schema tests to anon, authenticated;
\o
\echo '--- 1. Inscriptions'
\o /dev/null
insert into auth.users (id, email, raw_user_meta_data) values
  (:'A', 'awa@example.com',     '{"first_names":"Awa","last_name":"Koné"}'),
  (:'B', 'bernard@example.com', '{"first_names":"Bernard","last_name":"Yao"}'),
  (:'C', 'claire@example.com',  '{"first_names":"Claire","last_name":"Diallo"}'),
  (:'D', 'daniel@example.com',  '{"first_names":"Daniel","last_name":"Kouassi"}');
\o
select tests.ok((select count(*) from public.profiles) = 4, 'un profil est créé à chaque inscription');
select tests.ok((select first_names from public.profiles where id = :'A') = 'Awa', 'le prénom saisi à l''inscription est repris');
select tests.ok((select count(*) from public.mentor_codes where code ~ '^[A-Z2-9]{6}$') = 4, 'chaque inscrit reçoit un code de rattachement');
\o /dev/null
update public.profiles set is_admin = true where id = :'D';
select code as code_b, code as code_b_initial from public.mentor_codes where owner_id = :'B' \gset
select code as code_c from public.mentor_codes where owner_id = :'C' \gset
\o

\echo '--- 2. Visiteur non connecté'
\o /dev/null
:as_anon
\o
select tests.throws('select * from public.profiles', 'permission denied', 'anonyme : aucun accès aux profils');
select tests.throws('select * from public.reports', 'permission denied', 'anonyme : aucun accès aux comptes rendus');
select tests.throws('select * from public.report_private', 'permission denied', 'anonyme : aucun accès aux dons et besoins de prière');
select tests.throws($$select public.request_mentor('ABCDEF')$$, 'permission denied', 'anonyme : aucune fonction appelable');

\echo '--- 3. Awa, disciple sans faiseur'
\o /dev/null
:as_awa
\o
select tests.ok((select count(*) from public.profiles) = 1, 'Awa ne voit que son propre profil');
select tests.ok(tests.rows($$update public.profiles set church = 'CMCI Cocody', zone = 'Abidjan Est' where id = auth.uid()$$) = 1, 'Awa modifie son profil');
select tests.throws($$update public.profiles set is_admin = true where id = auth.uid()$$, 'permission denied', 'Awa ne peut pas se donner le rôle administrateur');
select tests.ok(tests.rows(format('update public.profiles set church = %L where id = %L', 'piraté', :'B')) = 0, 'Awa ne peut pas modifier le profil de Bernard');
select tests.ok((select count(*) from public.mentor_codes) = 1, 'Awa ne voit que son propre code');

select tests.ok(tests.rows(format($$insert into public.reports (id, year, month, status, weeks, activity_values, special_info)
  values (%L, 2026, 11, 'complete', '[{"from":"2026-11-01","to":"2026-11-07"}]',
          '{"priere_seul":{"nb":[5,6,7,8],"tm":[30,30,45,60]}}', 'Mois béni')$$, :'R1')) = 1, 'Awa crée son compte rendu de novembre');
select tests.throws($$insert into public.reports (year, month) values (2026, 11)$$, 'duplicate key', 'un seul compte rendu par mois');
select tests.throws(format($$insert into public.reports (owner_id, year, month) values (%L, 2026, 9)$$, :'B'), 'permission denied', 'Awa ne peut pas créer un compte rendu au nom de Bernard');
select tests.throws($$insert into public.reports (year, month) values (2026, 13)$$, 'check constraint', 'le mois doit être entre 1 et 12');
select tests.ok(tests.rows(format($$insert into public.report_private (report_id, gifts, prayer_needs)
  values (%L, '{"don_dime":{"nb":[1,0,0,1],"amount":[5000,0,0,5000]}}', 'Prier pour ma famille')$$, :'R1')) = 1, 'Awa enregistre dons et besoins de prière (non partagés)');
select tests.ok(tests.rows(format($$insert into public.reports (id, year, month) values (%L, 2026, 10)$$, :'R2')) = 1, 'Awa crée un brouillon d''octobre');
select tests.throws(format($$update public.reports set status = 'transmis' where id = %L$$, :'R1'), 'Aucun faiseur', 'transmission impossible sans faiseur actif');

select tests.throws($$select public.request_mentor('ZZZZZZ')$$, 'Code inconnu', 'un code inconnu est refusé');
-- Code saisi en minuscules avec un tiret : toléré.
select tests.ok((select public.request_mentor(lower(substr(:'code_b', 1, 3) || '-' || substr(:'code_b', 4))) ->> 'mentor_first_names') = 'Bernard', 'Awa demande Bernard comme faiseur avec son code');
select tests.throws(format('select public.request_mentor(%L)', :'code_c'), 'déjà un faiseur', 'une seule demande ou un seul faiseur à la fois');
select tests.ok((select count(*) from public.profiles) = 2, 'Awa voit maintenant le nom de Bernard');
select tests.throws($$update public.mentorships set status = 'active'$$, 'permission denied', 'Awa ne peut pas valider elle-même la demande');
select tests.throws(format('select public.respond_to_request(id, true) from public.mentorships where disciple_id = %L', :'A'), 'Demande introuvable', 'seul le faiseur peut accepter');

\echo '--- 4. Claire, sans lien'
\o /dev/null
:as_claire
\o
select tests.ok((select count(*) from public.profiles) = 1, 'Claire ne voit que son profil');
select tests.ok((select count(*) from public.reports) = 0, 'Claire ne voit aucun compte rendu d''Awa');
select tests.ok((select count(*) from public.mentorships) = 0, 'Claire ne voit pas le lien Awa–Bernard');
select tests.ok(tests.rows('delete from public.mentorships') = 0, 'Claire ne peut pas supprimer le lien Awa–Bernard');
select tests.throws(format('select public.request_mentor(%L)', :'code_c'), 'propre faiseur', 'on ne peut pas être son propre faiseur');

\echo '--- 5. Bernard reçoit la demande'
\o /dev/null
:as_bernard
\o
select tests.ok((select count(*) from public.mentorships where status = 'pending') = 1, 'Bernard voit la demande en attente');
select tests.ok((select count(*) from public.profiles) = 2, 'Bernard voit le profil d''Awa');
select tests.ok((select count(*) from public.reports) = 0, 'Bernard ne voit rien d''Awa tant que rien n''est transmis');
\o /dev/null
select public.respond_to_request(id, true) from public.mentorships where disciple_id = :'A';
\o
select tests.ok((select status::text from public.mentorships where disciple_id = :'A') = 'active', 'Bernard accepte Awa');
select tests.ok((select count(*) from public.reports) = 0, 'Bernard ne voit toujours pas les comptes rendus non transmis');
select tests.ok(public.regenerate_mentor_code() <> :'code_b_initial', 'Bernard peut changer de code');
select tests.ok((select count(*) from public.mentorships where status = 'active') = 1, 'changer de code ne casse pas les liens existants');

\echo '--- 6. Awa transmet novembre'
\o /dev/null
:as_awa
\o
select tests.ok(tests.rows(format($$update public.reports set status = 'transmis' where id = %L$$, :'R1')) = 1, 'Awa transmet son compte rendu de novembre');
select tests.ok((select transmitted_to = :'B'::uuid and transmitted_at is not null from public.reports where id = :'R1'), 'destinataire et date de transmission fixés par le serveur');
select tests.throws(format($$update public.reports set activity_values = '{}' where id = %L$$, :'R1'), 'transmis', 'un compte rendu transmis est verrouillé');
select tests.throws(format($$update public.reports set status = 'complete' where id = %L$$, :'R1'), 'transmis', 'on ne peut pas annuler une transmission');
select tests.throws(format($$update public.reports set transmitted_to = %L where id = %L$$, :'C', :'R1'), 'permission denied', 'Awa ne peut pas choisir le destinataire à la main');
select tests.ok(tests.rows(format($$update public.reports set downloaded_at = now() where id = %L$$, :'R1')) = 1, 'la date de téléchargement du PDF reste modifiable');
select tests.throws(format($$update public.report_private set gifts = '{}' where report_id = %L$$, :'R1'), 'transmis', 'dons verrouillés après transmission');

\echo '--- 7. Bernard lit le compte rendu transmis'
\o /dev/null
:as_bernard
\o
select tests.ok((select count(*) from public.reports) = 1, 'Bernard voit novembre (transmis) mais pas le brouillon d''octobre');
select tests.ok((select count(*) from public.report_private) = 0, 'Bernard ne voit ni dons ni besoins de prière non partagés');
select tests.ok(tests.rows(format($$update public.reports set special_info = 'modifié' where id = %L$$, :'R1')) = 0, 'Bernard ne peut pas modifier le compte rendu d''Awa');
select tests.ok(tests.rows(format('delete from public.reports where id = %L', :'R1')) = 0, 'Bernard ne peut pas supprimer le compte rendu d''Awa');

\echo '--- 8. Awa choisit de partager la partie privée'
\o /dev/null
:as_awa
\o
select tests.ok(tests.rows(format('update public.report_private set share_with_mentor = true where report_id = %L', :'R1')) = 1, 'le choix de partage reste modifiable après transmission');
\o /dev/null
:as_bernard
\o
select tests.ok((select prayer_needs from public.report_private where report_id = :'R1') = 'Prier pour ma famille', 'Bernard voit les besoins de prière partagés');

\echo '--- 9. Daniel, administrateur'
\o /dev/null
:as_daniel
\o
select tests.ok((select count(*) from public.profiles) = 4, 'l''admin voit tous les profils');
select tests.ok((select count(*) from public.mentorships) = 1, 'l''admin voit les liens');
select tests.ok((select count(*) from public.reports) = 0, 'l''admin ne voit AUCUN compte rendu');
select tests.ok((select count(*) from public.report_private) = 0, 'l''admin ne voit AUCUN don ni besoin de prière');
select tests.ok((select count(*) from public.mentor_codes) = 1, 'l''admin ne voit pas les codes des autres');

\echo '--- 10. Fin du lien et suppression du compte'
\o /dev/null
:as_awa
\o
select tests.ok(tests.rows('delete from public.mentorships where disciple_id = auth.uid()') = 1, 'Awa met fin au lien avec Bernard');
\o /dev/null
:as_bernard
\o
select tests.ok((select count(*) from public.reports) = 0, 'Bernard perd l''accès aux comptes rendus transmis');
select tests.ok((select count(*) from public.report_private) = 0, 'Bernard perd l''accès à la partie privée');
select tests.ok((select count(*) from public.profiles) = 1, 'Bernard ne voit plus le profil d''Awa');
\o /dev/null
:as_awa
select public.delete_my_account();
:as_admin_db
\o
select tests.ok(
  (select count(*) from public.profiles where id = :'A') = 0
  and (select count(*) from public.reports where owner_id = :'A') = 0
  and (select count(*) from public.report_private where owner_id = :'A') = 0
  and (select count(*) from public.mentor_codes where owner_id = :'A') = 0
  and (select count(*) from auth.users) = 3,
  'supprimer son compte efface toutes ses données');

rollback;
\echo
\echo 'Tous les tests sont passés.'
