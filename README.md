# Mon Parcours Spirituel

Application de suivi mensuel du travail spirituel personnel du disciple. Elle remplace la
« Fiche mensuelle d'évaluation du travail spirituel personnel » : saisie des activités jour par jour
ou par semaine, totaux automatiques, historique, et fiche A4 en PDF.

## Contenu du dépôt

| Dossier ou fichier | Contenu |
|---|---|
| [`mobile/`](mobile/) | L'application, en Expo (React Native) : iOS, Android et web depuis un seul code. Voir [`mobile/README.md`](mobile/README.md). |
| [`CONTRAT-API-BACKEND.md`](CONTRAT-API-BACKEND.md) | Ce que le backend doit fournir à l'application : opérations, objets JSON, format des rubriques. |
| `backend/` (à venir) | L'API Laravel. |

## Lancer l'application

```bash
cd mobile
npm install
npx expo start      # puis scanner le QR code avec Expo Go, ou taper w pour la version web
```

## Historique

La première version de l'application était un site web en React + Vite (dossier `src/` à la racine).
Elle a été remplacée par l'application Expo, qui produit aussi une version web. Elle reste consultable
dans l'historique Git, par exemple au commit `611c353`.

## Confidentialité

Les données sont enregistrées **uniquement sur l'appareil** tant que le backend n'est pas branché.
Il n'y a aucune sauvegarde dans le cloud. L'export JSON (Paramètres) sert de sauvegarde manuelle.
