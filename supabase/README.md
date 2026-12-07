# Backend — Mon Parcours Spirituel

Backend de l'application mobile, sur **Supabase** : base PostgreSQL, authentification,
et API générée automatiquement à partir du schéma. Il n'y a pas de serveur applicatif à
écrire ni à maintenir : la logique métier et la sécurité sont dans la base (règles RLS,
déclencheurs, fonctions), versionnées ici sous forme de migrations SQL.

## Pourquoi Supabase

| Besoin | Réponse |
|---|---|
| Petite échelle, petit budget | Offre gratuite pour démarrer ; plan Pro quand l'app sert de vrais utilisateurs |
| Comptes utilisateurs | Authentification intégrée (e-mail + mot de passe, codes à usage unique) |
| Données sensibles (dons, besoins de prière, vie spirituelle) | Règles d'accès dans PostgreSQL (RLS) : appliquées quel que soit le client, testées ici |
| Client Expo / React Native | Bibliothèque officielle `@supabase/supabase-js` |
| Pas de dépendance définitive | C'est du PostgreSQL standard : export `pg_dump`, hébergement ailleurs possible |

Alternative écartée pour l'instant : une API maison (Node/NestJS + PostgreSQL + hébergeur).
Plus de contrôle, mais il faudrait écrire et maintenir l'authentification, l'API, la sécurité
et l'hébergement. Pas justifié à cette échelle.

## Modèle de données

```
auth.users ──1:1── profiles ──1:1── mentor_codes        (code à 6 caractères, visible de son seul titulaire)
                      │
                      ├── mentorships  (disciple_id → mentor_id, « pending » puis « active »)
                      │
                      └── reports ──1:1── report_private  (dons + besoins de prière)
```

- **Pas de rôle « disciple » ou « faiseur » figé.** Tout utilisateur est disciple ; il devient
  faiseur dès qu'un autre utilisateur lui est rattaché. Un disciple a un seul faiseur à la fois.
- **Rattachement :** le faiseur donne son code ; le disciple le saisit (`request_mentor`) ; le
  faiseur accepte ou refuse (`respond_to_request`). Chacun des deux peut mettre fin au lien.
- **Transmission :** passer un compte rendu au statut `transmis` exige un faiseur actif. Le
  serveur fixe la date et le destinataire. Ensuite le compte rendu est **verrouillé** (seule la
  date de téléchargement du PDF peut encore changer).
- **Dons et besoins de prière** sont dans `report_private`, à part. Le faiseur ne les voit que si
  le disciple coche « partager avec mon faiseur » pour ce compte rendu.
- Les colonnes reprennent la structure de l'app (`activity_values` = `values` sans les rubriques
  de dons, `daily_values` = `daily`, `special_info` = `infosSpeciales`…). La correspondance sera
  faite dans `mobile/src/data/storage.js`.

## Qui voit quoi

| | Son profil | Profil de l'autre | Comptes rendus | Dons / besoins de prière |
|---|---|---|---|---|
| Le disciple | lecture + modification | nom du faiseur | tous les siens, lecture + écriture | les siens |
| Son faiseur | — | profil du disciple | **transmis** uniquement, lecture seule, tant que le lien est actif | seulement si le disciple a choisi de partager |
| Administrateur (`is_admin`) | — | tous les profils et liens | **aucun** | **aucun** |
| Visiteur non connecté | rien | rien | rien | rien |

Ces règles sont vérifiées par `verification/policies_test.sql` (60 vérifications).

## Fichiers

```
supabase/
├── config.jsonc                         configuration de la pile locale (auth, ports…)
├── migrations/
│   └── 20261205200000_schema_initial.sql  tables, déclencheurs, fonctions, règles RLS, droits
└── verification/
    ├── policies_test.sql                scénario Awa / Bernard / Claire / Daniel
    ├── supabase_stub.sql                imitation minimale de Supabase pour tester sans Docker
    └── run_local.sh                     lance le scénario sur un PostgreSQL jetable
```

## Travailler en local

**Sans Docker** (PostgreSQL installé suffit) :

```bash
bash supabase/verification/run_local.sh
```

**Avec la pile Supabase complète** (Docker Desktop requis) : base, authentification, tableau de
bord Studio sur http://127.0.0.1:54323, e-mails de test sur http://127.0.0.1:54324.

```bash
npx supabase start          # premier lancement : télécharge les images Docker
npx supabase db reset       # recrée la base et applique toutes les migrations
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f supabase/verification/policies_test.sql
npx supabase stop
```

**Modifier le schéma :** ne jamais modifier une migration déjà appliquée en production. Créer une
nouvelle migration (`npx supabase migration new nom_du_changement`), l'écrire, relancer les tests.

## Feuille de route vers la production

1. **Schéma et règles d'accès** — *fait* (ce dossier).
2. **Brancher l'application** — *à faire* :
   - écrans de connexion / inscription (e-mail + mot de passe, confirmation par e-mail) ;
   - `mobile/src/data/storage.js` : remplacer AsyncStorage par Supabase, sans toucher aux écrans ;
   - fonctionnement **hors ligne** : enregistrer localement d'abord, synchroniser ensuite
     (file d'attente) — la connexion n'est pas toujours là ;
   - à la première connexion, proposer d'envoyer les comptes rendus déjà saisis sur le téléphone ;
   - écrans « Mon faiseur » (saisir le code) et « Mes disciples » (demandes, comptes rendus reçus) ;
   - écrire la partie privée **avant** de transmettre (elle est verrouillée ensuite).
3. **Projets Supabase** — *à faire* : un projet de **test** et un projet de **production**,
   région la plus proche des utilisateurs. Clés dans des variables d'environnement
   (`EXPO_PUBLIC_SUPABASE_URL`, clé publique), jamais dans le dépôt. Seule la clé publique va dans
   l'app ; la clé secrète ne quitte jamais le serveur.
4. **E-mails** — *à faire* : brancher un service SMTP (Brevo, Resend…). Le service d'e-mails
   intégré de Supabase est limité à quelques messages par heure : suffisant pour tester, pas pour
   de vrais utilisateurs.
5. **Intégration continue** — *à faire* : GitHub Actions qui lance `run_local.sh` sur chaque pull
   request, puis `supabase db push` vers le projet de test à la fusion, et vers la production sur
   déclenchement manuel.
6. **Mise en production** — *à faire* :
   - **Plan :** sur l'offre gratuite, un projet sans activité pendant une semaine est mis en pause
     et il n'y a pas de sauvegarde automatique (constaté en décembre 2026). Pour de vrais
     utilisateurs : plan Pro, ou au minimum une sauvegarde `pg_dump` planifiée et testée ;
   - **Conformité :** en Côte d'Ivoire, la loi n° 2013-450 encadre les données personnelles et
     l'ARTCI exige une déclaration préalable du traitement. Des données sur la pratique religieuse
     sont sensibles : à vérifier avec l'ARTCI avant l'ouverture ;
   - politique de confidentialité dans l'app, consentement à l'inscription, suppression du compte
     (`delete_my_account`, déjà prête) ;
   - application compilée avec EAS Build (APK pour une diffusion restreinte, puis Play Store).
7. **Exploitation** — restauration de sauvegarde testée au moins une fois, suivi des erreurs,
   procédure en cas de fuite de données.

## Désigner un administrateur

Aucune interface ne permet de devenir administrateur, volontairement. Dans l'éditeur SQL du
tableau de bord Supabase :

```sql
update public.profiles set is_admin = true where email = 'adresse@exemple.com';
```
