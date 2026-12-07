import { ALL_ROWS } from './rubriques'
import { createEmptyReport } from './calc'

// Données de DÉMONSTRATION, clairement marquées (demo: true) et supprimables
// en un clic dans les Paramètres. Générées de façon déterministe.

const BASE = {
  priere_seul: [6, 20], priere_autres: [2, 30], priere_conjoint: [3, 15], meditation: [5, 15],
  lecture: [8, 10], litterature: [1, 30], evangelisation: [1, 60], repentance: [1, 10],
  bapteme: [0, 0], retraite: [0, 0], rencontre_faiseur: [1, 45], rencontre_disciple: [1, 40],
  jeune_partiel: [1, 6], jeune_complet: [0, 0], reunion_prieres: [1, 90], reunion_enseignement: [1, 120],
  reunion_adoration: [1, 120], reunion_dirigeants: [0, 0], don_dime: [1, 0], don_autres: [0, 0],
  ministere_conseils: [1, 30], ministere_visites: [1, 60], culte_familial: [4, 20], sommeil: [7, 6.5],
  ecole_dimanche: [1, 60],
}

function rng(seed) {
  let s = seed
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280)
}

export function buildDemoReports(profile, count = 5) {
  const now = new Date()
  const out = []
  for (let i = count; i >= 1; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const r = createEmptyReport(d.getFullYear(), d.getMonth() + 1, {
      ...profile,
      nom: profile.nom || 'Exemple',
      prenoms: profile.prenoms || 'Démo',
    })
    const rand = rng(d.getFullYear() * 12 + d.getMonth())
    const trend = 1 + (count - i) * 0.08
    for (const row of ALL_ROWS) {
      const [nb, tm] = BASE[row.id] || [0, 0]
      for (let w = 0; w < 4; w++) {
        let n = Math.max(0, Math.round(nb * trend + (rand() - 0.5) * Math.max(1, nb * 0.6)))
        if (row.id === 'sommeil') n = Math.min(7, n)
        r.values[row.id].nb[w] = n
        if (row.kind === 'gift') {
          r.values[row.id].amount[w] = n ? Math.round((5000 + rand() * 10000) / 500) * 500 : 0
        } else {
          const t = n * tm * (0.8 + rand() * 0.4)
          r.values[row.id].tm[w] = n ? (row.tmUnit === 'h' ? Math.round(t * 2) / 2 : Math.round(t)) : 0
        }
      }
    }
    r.infosSpeciales = 'Données de démonstration générées automatiquement.'
    r.besoinPriere = ''
    r.status = 'complete'
    r.demo = true
    out.push(r)
  }
  return out
}
