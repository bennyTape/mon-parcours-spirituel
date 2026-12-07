# Mon Parcours Spirituel

Application React (mobile-first, responsive) de suivi mensuel du travail spirituel personnel du disciple.
Elle remplace la « Fiche mensuelle d'évaluation du travail spirituel personnel ».

## Lancer le projet

```bash
npm install
npm run dev            # développement : http://localhost:5173
npm run build          # production : dist/
npm run build:single   # un seul fichier HTML autonome : dist-single/index.html
```

## Fonctionnalités

- **Tableau de bord** : bienvenue, mois en cours, comptes rendus complétés, taux de complétion, 6 cartes (prière, méditation, lecture biblique, évangélisation, jeûne, réunions), graphique des derniers mois, fiches récentes, fiche vierge.
- **Profil** : église locale, zone, assemblée, nom, prénoms, nombre de disciples, contacts, e-mail, faiseur de disciple. Ces informations sont reprises automatiquement dans chaque nouveau compte rendu.
- **Compte rendu mensuel** : les 18 rubriques en 8 sections repliables, 4 semaines (onglets, dates « Du … au … » préremplies et modifiables), Nb et Tm pour chaque sous-catégorie, totaux automatiques, onglet récapitulatif, informations spéciales, besoin de prière.
  - Enregistrement automatique, bouton « brouillon », indicateur de progression, bouton « Cases vides → 0 ».
  - Saisie numérique validée : valeurs négatives et caractères non numériques refusés.
  - Dons : champ montant séparé, devise configurable, montants masqués à l'écran, exclus des graphiques et exclus du PDF par défaut.
  - Un seul compte rendu par mois, modifiable à tout moment.
- **PDF** : vrai PDF vectoriel A4 (jsPDF + autotable), aperçu avant téléchargement, nommé `Compte_rendu_spirituel_Nom_Prenom_Mois_Annee.pdf`. Une version vierge est aussi disponible.
- **Mes comptes rendus** : recherche, filtres par statut et par année, statuts Brouillon / Complété / Transmis, confirmation avant suppression, transmission (option désactivée par défaut, avec confirmation explicite).
- **Historique** : période, mesure Nb **ou** Tm (jamais mélangées), choix des rubriques, courbe d'évolution (avec vue en tableau), barres comparant jusqu'à 4 mois, comparaison de deux mois, indicateurs de temps, vue détaillée par rubrique. Un message s'affiche quand l'historique est insuffisant.
- **Paramètres** : devise, masquage des montants, verrouillage par code PIN, transmission, données de démonstration (marquées « Démo », supprimables), export JSON, effacement complet.

## Architecture

```
src/
  data/rubriques.js   structure des 18 rubriques (source unique pour le formulaire, le PDF et les graphiques)
  data/calc.js        dates des semaines, totaux, progression, formats, nom du fichier
  data/storage.js     couche d'accès aux données (repository asynchrone)
  data/demo.js        données de démonstration
  pdf/generatePdf.js  génération du PDF A4
  utils/saveFile.js   téléchargement de fichiers
  components/         UI, graphiques (Recharts), aperçu de la fiche
  pages/              tableau de bord, profil, formulaire, liste, historique, paramètres
  store.jsx           état global et routeur par hash
```

### Évolutions prévues

- **Base de données et authentification** : il suffit de remplacer `data/storage.js` (`repo.*`) par des appels API. Les pages n'appellent que `repo`, sans dépendre directement du stockage.
- **Rôles** (disciple, faiseur de disciple, administrateur) : le compte rendu porte déjà un statut `transmis` et `transmittedAt`. Côté serveur, il faudra une table de rattachement disciple → faiseur et des droits de lecture par rôle.

## Confidentialité (prototype)

- Le stockage se fait **uniquement en local dans le navigateur (localStorage)**. Il n'y a **aucune sauvegarde dans le cloud**.
- Le code PIN est un simple verrou d'accès, pas un chiffrement.
- Rien n'est partagé automatiquement. La « transmission » change le statut et télécharge le PDF : l'envoi réel nécessite un serveur.


## Version mobile (Expo)

Le dossier [`mobile/`](mobile/) contient le portage React Native / Expo (iOS, Android, web). Voir [`mobile/README.md`](mobile/README.md).
