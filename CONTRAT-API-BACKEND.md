# Contrat front → backend — Mon Parcours Spirituel

Document pour le développeur **backend**. Le front ne parle qu’à `repo` (`src/data/storage.js`) : l’API doit exposer les **mêmes opérations** et les **mêmes objets JSON**.

Structure des rubriques : `src/data/rubriques.js` (source unique pour formulaire, PDF, graphiques).
L'application Expo (`mobile/src/data/rubriques.js`) utilise exactement les mêmes rubriques et le même format de `values`. Elle ajoute deux champs à chaque compte rendu : `daily` (saisie jour par jour, facultative) et `valuesVersion` (version du format, actuellement `2`).

---

## 1. Opérations à implémenter (`repo`)

| Méthode front | Comportement attendu |
|---------------|----------------------|
| `getProfile()` | Profil du disciple connecté |
| `saveProfile(p)` | Met à jour le profil |
| `getSettings()` | Préférences utilisateur |
| `saveSettings(s)` | Met à jour les préférences |
| `listReports()` | Tous les CR du user, tri **année desc puis mois desc** |
| `getReport(id)` | Un CR par id, ou `null` |
| `findByMonth(year, month)` | Un CR pour ce mois, ou `null` |
| `saveReport(report)` | Crée ou met à jour ; **erreur** si un autre CR existe pour le même `year` + `month` |
| `deleteReport(id)` | Suppression définitive |
| `deleteDemoReports()` | Supprime les CR où `demo === true` |
| `importReports(list)` | Ajoute les CR dont le mois n’existe pas encore |
| `wipeAll()` | Efface profil + settings + reports (compte local) |
| `exportAll()` | `{ profile, reports, exportedAt }` |

**V1 serveur** : profil + comptes rendus.  
**Plus tard** : `transmitReport(id)` (vraie transmission au faiseur), liste des CR reçus pour le faiseur.

---

## 2. Profil

```json
{
  "eglise": "",
  "zone": "",
  "assemblee": "",
  "nom": "",
  "prenoms": "",
  "nbDisciples": "",
  "contacts": "",
  "email": "",
  "faiseur": ""
}
```

Chaque CR embarque une **copie** `report.profile` (figée à la création, modifiable dans le CR).

---

## 3. Paramètres (`settings`)

```json
{
  "devise": "FCFA",
  "transmissionEnabled": false,
  "maskAmounts": true,
  "pinHash": null,
  "onboarded": false
}
```

À trancher en équipe : `pinHash` et `onboarded` restent-ils **uniquement en local** ou côté serveur ?

---

## 4. Compte rendu (`report`)

```json
{
  "id": "uuid",
  "year": 2026,
  "month": 3,
  "status": "brouillon",
  "profile": { },
  "weeks": [
    { "from": "2026-03-01", "to": "2026-03-07" }
  ],
  "values": { },
  "infosSpeciales": "",
  "besoinPriere": "",
  "downloadedAt": null,
  "transmittedAt": null,
  "demo": false,
  "createdAt": "ISO",
  "updatedAt": "ISO"
}
```

**Statuts** : `brouillon` | `complete` | `transmis`.

**Règle** : un seul CR par **utilisateur** et par couple `(year, month)`.

---

## 5. Structure `values` (par rubrique)

Clé = `id` dans `rubriques.js` (ex. `priere_seul`, `evangelisation`).

### Base (toutes les rubriques)

```json
{
  "nb": [null, null, null, null],
  "tm": [null, null, null, null],
  "amount": [null, null, null, null]
}
```

Index `0..3` = semaines 1 à 4.

### Extensions selon le type (`input` dans `rubriques.js`)

| Type | Champs en plus |
|------|----------------|
| `hm` (prière 1–3) | `nb` = heures, `tm` = minutes |
| `nb_only` | pas de `tm` métier |
| `litterature` | `titles`: `["", "", "", ""]` |
| `evangelisation` | `won`, `hours` (tableaux 4) ; `nb` = sorties, `tm` = minutes |
| `jeune_durations` | `durations`: `{ "3": [...], "5": [...], ... "autre": [...] }`, `durationsAutre`: `["", "", "", ""]` |
| `gift` (dons) | `nb` + `amount` |

Voir `emptyRowValues()` dans `src/data/calc.js`.

---

## 6. Exemple pour le backend

1. Le disciple front exporte via **Paramètres → Exporter JSON**.
2. Ce fichier contient `profile` + `reports[]` avec la structure réelle post-rubriques.
3. Le backend valide persistance et auth sur cet exemple.

---

## 7. Intégration front (quand l’API est prête)

- Variable d’environnement : `VITE_API_URL`.
- Remplacer le corps de `src/data/storage.js` par `fetch` + token.
- **Ne pas modifier** les pages si la signature `repo` et le JSON restent identiques.

---

## 8. Accords à finaliser en réunion

1. URL de base et auth (JWT, cookie, etc.).
2. Code HTTP / message si mois déjà existant (équivalent `Un compte rendu existe déjà pour ce mois.`).
3. Transmission v1 : JSON seul, PDF, ou les deux ?
4. Migration : import depuis export JSON local ?