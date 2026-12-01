# Mon Parcours Spirituel — application mobile (Expo)

Portage React Native / Expo de l'application web (dossier parent). Même logique métier
(`src/data/calc.js`, `rubriques.js`), même interface de stockage (`repo`), mêmes règles de confidentialité.
iOS, Android et web depuis un seul code.

## Lancer

```bash
cd mobile
npm install
npx expo start          # puis scanner le QR code avec Expo Go, ou taper a / i / w
```

Autres commandes : `npm run web`, `npm run export:web`, `npm run export:android`.

> **Expo Go ou build de développement ?** Les modules utilisés (expo-print, expo-sharing, expo-secure-store,
> expo-local-authentication, react-native-webview, react-native-svg) font partie du SDK Expo. Ils fonctionnent
> normalement dans Expo Go. Pour tester la biométrie Face ID sur iOS ou publier sur les stores, passer à un
> *development build* (`npx expo run:android` / `run:ios`, ou EAS Build).

## Structure

```
mobile/
  app.json                    configuration Expo (nom, identifiants, plugins)
  src/app/                    écrans (expo-router)
    _layout.jsx               racine : verrouillage PIN/biométrie, bienvenue
    (tabs)/                   Accueil · Fiches · Nouveau · Historique · Profil
    cr/[id].jsx               formulaire du compte rendu (4 semaines, totaux, notes)
    parametres.jsx            devise, confidentialité, PIN, export, démo, effacement
  src/data/                   rubriques, calculs, données de démo, stockage (repo)
  src/pdf/                    fiche A4 en HTML (aperçu = PDF) + génération/partage du PDF
  src/components/             UI, graphiques SVG, aperçu
  src/store.jsx               état global (profil, réglages, comptes rendus)
```

## Ce qui est identique à la version web

- 18 rubriques × 4 semaines × Nb / Tm, totaux automatiques, un seul compte rendu par mois.
- Statuts Brouillon / Complété / Transmis, recherche et filtres, suppression avec confirmation.
- Dons et sujets de prière exclus des graphiques ; montants masqués à l'écran et absents du PDF sauf choix explicite.
- Transmission désactivée par défaut, toujours confirmée, jamais automatique (ici : statut + PDF prêt, aucun envoi réel).

## Ce qui change

| Sujet | Web | Expo |
|---|---|---|
| Stockage | `localStorage` | `AsyncStorage` (préfixe `mps.v1.`, écritures sérialisées) |
| Code PIN | non | haché (SHA-256 + sel) dans `SecureStore`, verrouillage au retour d'arrière-plan |
| Biométrie | non | `expo-local-authentication` (optionnelle, après PIN) |
| PDF | jsPDF (vectoriel) | Téléphone : HTML → `expo-print` (A4 595×842) → feuille de partage (`expo-sharing`). Web : jsPDF, comme la version web d'origine (`src/pdf/savePdf.web.js`) |
| Graphiques | Recharts | SVG maison (`react-native-svg`), toucher pour voir les valeurs |

Nom du fichier PDF : `Compte_rendu_spirituel_Nom_Prenom_Mois_Annee.pdf` (copie renommée avant le partage).

## Limites à connaître

- **Données locales à l'appareil** : pas de sauvegarde cloud. Désinstaller l'application ou effacer ses données
  supprime les comptes rendus. L'export JSON (Paramètres) sert de sauvegarde manuelle.
- Le code PIN protège l'accès à l'application, il ne chiffre pas les données stockées.
- Vérifié sans appareil : compilation Android / iOS / web (`expo export`) et parcours complet sur le build web.
  **Non vérifié ici** : génération et partage réels du PDF, SecureStore, biométrie et WebView sur téléphone — à tester
  sur un appareil.
- Les icônes et l'écran de démarrage (`assets/`) sont ceux du modèle Expo : à remplacer avant publication.

## Ajouter un backend plus tard

Tout passe par `src/data/storage.js` (`repo.*`, asynchrone). Remplacer ces fonctions par des appels API
(Supabase recommandé : Postgres + Auth + règles RLS) ne touche aucun écran. Prévoir une file de synchronisation
hors ligne, un rôle utilisateur (disciple / faiseur de disciple) et des règles plus strictes sur les dons et
sujets de prière.
