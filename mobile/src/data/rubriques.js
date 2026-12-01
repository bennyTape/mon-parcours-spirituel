// Structure fidèle à la « Fiche mensuelle d'évaluation du travail spirituel personnel ».
// 18 rubriques numérotées, regroupées en 8 sections. Les rubriques à sous-catégories
// (11 à 15) ont une ligne par sous-catégorie, saisie séparément.
//
// tmUnit : unité de la colonne Tm ('min' ou 'h').
// kind   : 'activity' (Nb + Tm) ou 'gift' (Nb + montant confidentiel, pas de Tm).

export const SECTIONS = [
  {
    id: 'perso',
    title: 'Activités personnelles',
    icon: 'Heart',
    rows: [
      { id: 'priere_seul', num: 1, label: 'Prière seul', tmUnit: 'min' },
      { id: 'priere_autres', num: 2, label: 'Prière avec les autres', tmUnit: 'min' },
      { id: 'priere_conjoint', num: 3, label: 'Prière avec conjoint(e)', tmUnit: 'min' },
      { id: 'meditation', num: 4, label: 'Méditation personnelle', tmUnit: 'min' },
      { id: 'lecture', num: 5, label: 'Lecture biblique (chapitre)', tmUnit: 'min', nbHint: 'chapitres' },
      { id: 'litterature', num: 6, label: 'Littérature chrétienne (autre)', tmUnit: 'min' },
    ],
  },
  {
    id: 'mission',
    title: 'Activités missionnaires et engagements',
    icon: 'Megaphone',
    rows: [
      { id: 'evangelisation', num: 7, label: 'Évangélisation', tmUnit: 'min' },
      { id: 'repentance', num: 8, label: 'Repentance', tmUnit: 'min' },
      { id: 'bapteme', num: 9, label: 'Baptême', tmUnit: 'min' },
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
      { id: 'jeune_partiel', num: 12, parent: 'Jeûne', label: 'Partiel', tmUnit: 'h' },
      { id: 'jeune_complet', num: 12, parent: 'Jeûne', label: 'Complet', tmUnit: 'h' },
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
      { id: 'ministere_conseils', num: 15, parent: 'Ministère', label: 'Conseils', tmUnit: 'min' },
      { id: 'ministere_visites', num: 15, parent: 'Ministère', label: 'Visites', tmUnit: 'min' },
    ],
  },
  {
    id: 'famille',
    title: 'Vie personnelle et familiale',
    icon: 'House',
    rows: [
      { id: 'culte_familial', num: 16, label: 'Culte familial', tmUnit: 'min' },
      { id: 'sommeil', num: 17, label: 'Sommeil', tmUnit: 'h', nbHint: 'nuits' },
      { id: 'ecole_dimanche', num: 18, label: 'École du dimanche', tmUnit: 'min' },
    ],
  },
]

export const ALL_ROWS = SECTIONS.flatMap((s) =>
  s.rows.map((r) => ({ kind: 'activity', ...r, sectionId: s.id })),
)

export const ROW_BY_ID = Object.fromEntries(ALL_ROWS.map((r) => [r.id, r]))

export const rowFullLabel = (r) => (r.parent ? `${r.parent} : ${r.label}` : r.label)

// Indicateurs agrégés (tableau de bord et historique). Les dons ne figurent jamais
// dans les graphiques : séparation des données confidentielles.
export const INDICATORS = [
  { id: 'priere', label: 'Prière', short: 'Prière', rows: ['priere_seul', 'priere_autres', 'priere_conjoint'], icon: 'Heart', unitNb: 'fois' },
  { id: 'meditation', label: 'Méditation', short: 'Médit.', rows: ['meditation'], icon: 'Sparkles', unitNb: 'fois' },
  { id: 'lecture', label: 'Lecture biblique', short: 'Lecture', rows: ['lecture'], icon: 'BookOpen', unitNb: 'chapitres' },
  { id: 'evangelisation', label: 'Évangélisation', short: 'Évang.', rows: ['evangelisation'], icon: 'Megaphone', unitNb: 'sorties' },
  { id: 'jeune', label: 'Jeûne', short: 'Jeûne', rows: ['jeune_partiel', 'jeune_complet'], icon: 'UtensilsCrossed', unitNb: 'jours' },
  { id: 'reunions', label: 'Réunions', short: 'Réunions', rows: ['reunion_prieres', 'reunion_enseignement', 'reunion_adoration', 'reunion_dirigeants'], icon: 'Church', unitNb: 'réunions' },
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
