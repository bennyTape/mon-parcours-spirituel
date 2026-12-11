// Structure fidèle à la « Fiche mensuelle d'évaluation du travail spirituel personnel ».
// 18 rubriques numérotées, regroupées en 8 sections. Les rubriques à sous-catégories
// (11 à 15) ont une ligne par sous-catégorie, saisie séparément.
//
// input  : mode de saisie par semaine (voir calc.emptyRowValues).
// tmUnit : unité Tm pour le mode « nb_tm » classique ('min' ou 'h').
// kind   : 'activity' ou 'gift' (Nb + montant confidentiel).

/** Durées proposées pour jeûne partiel et jeûne complet (par semaine). */
export const JEUNE_DURATIONS = [
  { key: '3', label: '3 jrs' },
  { key: '5', label: '5 jrs' },
  { key: '7', label: '7 jrs' },
  { key: '10', label: '10 jrs' },
  { key: '14', label: '14 jrs' },
  { key: '21', label: '21 jrs' },
  { key: '28', label: '28 jrs' },
  { key: '30', label: '30 jrs' },
  { key: '40', label: '40 jrs' },
  { key: 'autre', label: 'Autre' },
]

export const SECTIONS = [
  {
    id: 'perso',
    title: 'Activités personnelles',
    icon: 'Heart',
    rows: [
      { id: 'priere_seul', num: 1, label: 'Prière seul', input: 'hm' },
      { id: 'priere_autres', num: 2, label: 'Prière avec les autres', input: 'hm' },
      { id: 'priere_conjoint', num: 3, label: 'Prière avec conjoint(e)', input: 'hm' },
      { id: 'meditation', num: 4, label: 'Méditation personnelle', tmUnit: 'min' },
      { id: 'lecture', num: 5, label: 'Lecture biblique', input: 'nb_only', nbHint: 'chapitres' },
      { id: 'litterature', num: 6, label: 'Littérature chrétienne', input: 'litterature', nbHint: 'livres' },
    ],
  },
  {
    id: 'mission',
    title: 'Activités et engagement',
    icon: 'Megaphone',
    rows: [
      { id: 'evangelisation', num: 7, label: 'Évangélisation', input: 'evangelisation' },
      { id: 'repentance', num: 8, label: 'Repentance', tmUnit: 'min' },
      { id: 'bapteme', num: 9, label: 'Baptême', input: 'nb_only', nbHint: 'baptêmes' },
      { id: 'retraite', num: 10, label: 'Retraite spirituelle', tmUnit: 'h' },
    ],
  },
  {
    id: 'accompagnement',
    title: 'Accompagnement spirituel',
    icon: 'Users',
    rows: [
      { id: 'rencontre_faiseur', num: 11, parent: 'Rencontre avec', label: 'Faiseur de disciple', tmUnit: 'min' },
      { id: 'rencontre_disciple', num: 11, parent: 'Rencontre avec', label: 'Disciple', tmUnit: 'min' },
    ],
  },
  {
    id: 'jeune',
    title: 'Jeûne',
    icon: 'UtensilsCrossed',
    rows: [
      { id: 'jeune_partiel', num: 12, parent: 'Jeûne', label: 'Partiel', input: 'jeune_durations' },
      { id: 'jeune_complet', num: 12, parent: 'Jeûne', label: 'Complet', input: 'jeune_durations' },
    ],
  },
  {
    id: 'reunions',
    title: 'Participation aux réunions',
    icon: 'Church',
    rows: [
      { id: 'reunion_prieres', num: 13, parent: 'Réunion', label: 'Prières', tmUnit: 'min' },
      { id: 'reunion_enseignement', num: 13, parent: 'Réunion', label: 'Enseignement', tmUnit: 'min' },
      { id: 'reunion_adoration', num: 13, parent: 'Réunion', label: 'Adoration', tmUnit: 'min' },
      { id: 'reunion_dirigeants', num: 13, parent: 'Réunion', label: 'Dirigeants / Anciens', tmUnit: 'min' },
    ],
  },
  {
    id: 'dons',
    title: 'Dons à Dieu',
    icon: 'HandHeart',
    confidential: true,
    rows: [
      { id: 'don_dime', num: 14, parent: 'Dons à Dieu', label: 'Dîme et offrandes', kind: 'gift' },
      { id: 'don_autres', num: 14, parent: 'Dons à Dieu', label: 'Autres dons', kind: 'gift' },
    ],
  },
  {
    id: 'ministere',
    title: 'Ministère',
    icon: 'Sparkles',
    rows: [
      { id: 'ministere_conseils', num: 15, label: 'Ministère pastoral', tmUnit: 'min' },
      { id: 'ministere_visites', num: 15, label: 'Visite aux frères', tmUnit: 'min' },
    ],
  },
  {
    id: 'famille',
    title: 'Vie personnelle et familiale',
    icon: 'House',
    rows: [
      { id: 'culte_familial', num: 16, label: 'Culte familial', tmUnit: 'min' },
      { id: 'sommeil', num: 17, label: 'Sommeil', tmUnit: 'h', nbHint: 'nuits' },
      { id: 'retraite_familiale', num: 18, label: 'Retraite familiale', tmUnit: 'min' },
    ],
  },
]

export const ALL_ROWS = SECTIONS.flatMap((s) =>
  s.rows.map((r) => ({ kind: 'activity', ...r, sectionId: s.id })),
)

export const ROW_BY_ID = Object.fromEntries(ALL_ROWS.map((r) => [r.id, r]))

export const rowFullLabel = (r) => (r.parent ? `${r.parent} : ${r.label}` : r.label)

// Cartes de l'aperçu (tableau de bord). Chaque carte porte le nom exact de la
// rubrique de la fiche : une rubrique seule (« Prière seul ») ou une rubrique à
// sous-catégories additionnées (« Jeûne » = partiel + complet). Les dons ne figurent
// jamais ici : séparation des données confidentielles.
export const INDICATORS = [
  { id: 'priere', label: 'Prière seul', rows: ['priere_seul'], icon: 'Heart', timeFromHm: true, detail: 'heures de prière' },
  { id: 'meditation', label: 'Méditation personnelle', rows: ['meditation'], icon: 'Sparkles', detail: 'fois enregistrées' },
  { id: 'lecture', label: 'Lecture biblique', rows: ['lecture'], icon: 'BookOpen', detail: 'chapitres lus' },
  { id: 'evangelisation', label: 'Évangélisation', rows: ['evangelisation'], icon: 'Megaphone', detail: 'sorties', unitExtra: 'âme(s) gagnée(s)' },
  { id: 'jeune', label: 'Jeûne (partiel et complet)', rows: ['jeune_partiel', 'jeune_complet'], icon: 'UtensilsCrossed', detail: 'jeûnes enregistrés' },
  { id: 'reunions', label: 'Participation aux réunions', rows: ['reunion_prieres', 'reunion_enseignement', 'reunion_adoration', 'reunion_dirigeants'], icon: 'Church', detail: 'fois enregistrées' },
]

export const CHARTABLE_ROWS = ALL_ROWS.filter((r) => r.kind !== 'gift')

export const MONTHS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
]

export const STATUS = {
  brouillon: { label: 'Brouillon', tone: 'neutral' },
  complete: { label: 'Complété', tone: 'blue' },
  transmis: { label: 'Transmis', tone: 'gold' },
}

// Rubriques proposées dans les courbes de l'historique (ordre de la maquette, couleur fixe par rubrique).
export const CHART_METRICS = [
  { key: 'priere_seul', name: 'Prière seul (h)' },
  { key: 'lecture', name: 'Lecture biblique' },
  { key: 'evangelisation', name: 'Évangélisation' },
  { key: 'meditation', name: 'Méditation' },
  { key: 'reunion_prieres', name: 'Réunion de prières' },
  { key: 'culte_familial', name: 'Culte familial' },
]

// Libellés courts pour les listes de choix.
export const SHORT_LABEL = {
  priere_seul: 'Prière seul', priere_autres: 'Prière en groupe', priere_conjoint: 'Prière en couple', meditation: 'Méditation',
  lecture: 'Lecture biblique', litterature: 'Littérature', evangelisation: 'Évangélisation', repentance: 'Repentance',
  bapteme: 'Baptême', retraite: 'Retraite', rencontre_faiseur: 'Rencontre accompagnateur', rencontre_disciple: 'Rencontre disciple',
  jeune_partiel: 'Jeûne partiel', jeune_complet: 'Jeûne complet', reunion_prieres: 'Réunion de prières',
  reunion_enseignement: 'Enseignement', reunion_adoration: 'Adoration', reunion_dirigeants: 'Dirigeants',
  ministere_conseils: 'Ministère pastoral', ministere_visites: 'Visite aux frères', culte_familial: 'Culte familial', sommeil: 'Sommeil',
  retraite_familiale: 'Retraite familiale',
}

// Libellés du formulaire, numérotés comme la fiche (11a, 11b…), formulés comme la maquette.
const FORM_NAME = {
  rencontre_faiseur: 'Rencontre avec le faiseur de disciple', rencontre_disciple: 'Rencontre avec un disciple',
  jeune_partiel: 'Jeûne partiel', jeune_complet: 'Jeûne complet',
  reunion_prieres: 'Réunion de prières', reunion_enseignement: "Réunion d'enseignement",
  reunion_adoration: "Réunion d'adoration", reunion_dirigeants: 'Réunion dirigeants / anciens',
  don_dime: 'Dîme et offrandes', don_autres: 'Autres dons'
}
export const FORM_LABEL = (() => {
  const out = {}
  const count = {}
  for (const r of ALL_ROWS) count[r.num] = (count[r.num] || 0) + 1
  const seen = {}
  for (const r of ALL_ROWS) {
    const i = seen[r.num] = (seen[r.num] || 0) + 1
    const code = count[r.num] > 1 ? `${r.num}${'abcd'[i - 1]}` : `${r.num}`
    out[r.id] = `${code}. ${FORM_NAME[r.id] || r.label}`
  }
  return out
})()
