# Mon Parcours Spirituel — application mobile (Expo)

L'application Mon Parcours Spirituel, en React Native / Expo : iOS, Android et web depuis un seul code.
Elle remplace la première version web en React (retirée du dépôt, consultable dans l'historique Git).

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

## Design

L'interface reprend la maquette Figma Make « Suivi mensuel du disciple » : mêmes couleurs (bleu `#21618c`, doré, vert
confidentialité), mêmes dégradés (carte d'accueil, barres de progression, colonnes, avatar), polices **DM Sans** et
**Libre Franklin**, icônes **Lucide**, logo CMCI Côte d'Ivoire et photos d'activités (`assets/images/`).
Les jetons de couleur et les dégradés sont centralisés dans `src/theme.js`.

Saisie au choix **jour par jour** (recommandée) ou **par semaine** ; les jours à venir sont verrouillés. En mode
journalier, chaque valeur s'ajoute à la semaine correspondante, ce qui garde la fiche et les totaux par semaine.

Chaque rubrique a son propre mode de saisie, fidèle à la fiche métier (champ `input` dans `src/data/rubriques.js`) :
prière en heures et minutes, lecture biblique et baptême en nombre, littérature avec les titres des livres,
évangélisation en sorties, âmes gagnées et temps, jeûne par durée (3 à 40 jours ou autre), dons avec montant
confidentiel, les autres rubriques en Nb (nombre de fois) et Tm (temps). Les titres de livres et les durées de jeûne
se saisissent pour la semaine, même en mode journalier.

## Structure

```
mobile/
  app.json                    configuration Expo (nom, identifiants, plugins)
  src/app/                    écrans (expo-router)
    _layout.jsx               racine : polices, verrouillage PIN/biométrie, bienvenue
    (tabs)/                   Accueil · Nouveau · Fiches · Évolution · Profil (+ menu latéral)
    (tabs)/cr/[id].jsx        formulaire du compte rendu (rubriques, jour / semaine, notes)
    (tabs)/parametres.jsx     stockage, sauvegarde, code, dons, transmission, démo, effacement
  src/data/                   rubriques, calculs, données de démo, stockage (repo)
  src/pdf/                    fiche A4 en HTML (aperçu = PDF) + génération/partage du PDF
  src/components/             UI, en-tête + menu + barre du bas (Shell), graphiques SVG, aperçu
  src/store.jsx               état global (profil, réglages, comptes rendus)
```

## Fonctionnalités

- 18 rubriques × 4 semaines, saisie adaptée à chaque rubrique, totaux automatiques, un seul compte rendu par mois.
- Statuts Brouillon / Complété / Transmis, recherche et filtres, suppression avec confirmation.
- Dons et sujets de prière exclus des graphiques ; montants masqués à l'écran et absents du PDF sauf choix explicite.
- Transmission désactivée par défaut, toujours confirmée, jamais automatique (ici : statut + PDF prêt, aucun envoi réel).

## Choix techniques

| Sujet | Expo |
|---|---|
| Stockage | `AsyncStorage` (préfixe `mps.v1.`, écritures sérialisées). Les fiches d'une ancienne structure sont converties à la lecture (`patchReportValues`) |
| Code PIN | haché (SHA-256 + sel) dans `SecureStore`, verrouillage au retour d'arrière-plan |
| Biométrie | `expo-local-authentication` (optionnelle, après PIN) |
| PDF | Téléphone : HTML → `expo-print` (A4 595×842) → feuille de partage (`expo-sharing`). Web : jsPDF (`src/pdf/savePdf.web.js`) |
| Graphiques | SVG maison (`react-native-svg`) au style de la maquette, toucher pour voir les valeurs |

Nom du fichier PDF : `Compte_rendu_spirituel_Nom_Prenom_Mois_Annee.pdf` (copie renommée avant le partage).

## Limites à connaître

- **Données locales à l'appareil** : pas de sauvegarde cloud. Désinstaller l'application ou effacer ses données
  supprime les comptes rendus. L'export JSON (Paramètres) sert de sauvegarde manuelle.
- Le code PIN protège l'accès à l'application, il ne chiffre pas les données stockées.
- Vérifié sans appareil : compilation Android / iOS / web (`expo export`) et parcours complet sur le build web.
  **Non vérifié ici** : génération et partage réels du PDF, SecureStore, biométrie et WebView sur téléphone — à tester
  sur un appareil.
- L'icône de l'application et l'écran de démarrage (`assets/icon.png`, `splash-icon.png`) sont encore ceux du modèle Expo : à remplacer avant publication.

## Ajouter un backend plus tard

Tout passe par `src/data/storage.js` (`repo.*`, asynchrone). Remplacer ces fonctions par des appels API
(Supabase recommandé : Postgres + Auth + règles RLS) ne touche aucun écran. Prévoir une file de synchronisation
hors ligne, un rôle utilisateur (disciple / faiseur de disciple) et des règles plus strictes sur les dons et
sujets de prière.
