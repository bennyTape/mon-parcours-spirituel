import { ALL_ROWS } from './rubriques'
import { createEmptyReport, rowInput } from './calc'

// Données de DÉMONSTRATION, clairement marquées (demo: true) et supprimables
// en un clic dans les Paramètres. Générées de façon déterministe.

const BASE = {
  priere_seul: { h: 2, m: 30 }, priere_autres: { h: 1, m: 15 }, priere_conjoint: { h: 1, m: 0 },
  meditation: [5, 15], lecture: [4, 0], litterature: { books: 1, title: 'Actes des Apôtres' },
  evangelisation: { sorties: 1, won: 0, h: 1, m: 30 }, repentance: [1, 10],
  bapteme: [0, 0], retraite: [0, 0], rencontre_faiseur: [1, 45], rencontre_disciple: [1, 40],
  jeune_partiel: { '3': 1 }, jeune_complet: { '7': 1 }, reunion_prieres: [1, 90], reunion_enseignement: [1, 120],
  reunion_adoration: [1, 120], reunion_dirigeants: [0, 0], don_dime: [1, 0], don_autres: [0, 0],
  ministere_conseils: [1, 30], ministere_visites: [1, 60], culte_familial: [4, 20], sommeil: [7, 6.5],
  retraite_familiale: [1, 60],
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
      const input = rowInput(row)
      const def = BASE[row.id]
      for (let w = 0; w < 4; w++) {
        if (input === 'hm' && def?.h !== undefined) {
          r.values[row.id].nb[w] = Math.round(def.h * trend + rand() * 0.5)
          r.values[row.id].tm[w] = Math.round(def.m + rand() * 10)
        } else if (input === 'nb_only') {
          const [nb] = Array.isArray(def) ? def : [0]
          r.values[row.id].nb[w] = Math.max(0, Math.round(nb * trend + rand() * 2))
        } else if (input === 'litterature') {
          r.values[row.id].nb[w] = def?.books ? 1 : 0
          r.values[row.id].titles[w] = def?.title || ''
        } else if (input === 'evangelisation') {
          r.values[row.id].nb[w] = def?.sorties ? 1 : 0
          r.values[row.id].won[w] = def?.won || 0
          r.values[row.id].hours[w] = def?.h || 0
          r.values[row.id].tm[w] = def?.m || 0
        } else if (input === 'jeune_durations') {
          for (const [k, val] of Object.entries(def || {})) {
            if (r.values[row.id].durations?.[k]) r.values[row.id].durations[k][w] = val ? 1 : 0
          }
        } else if (row.kind === 'gift') {
          const [nb] = Array.isArray(def) ? def : [0]
          let n = Math.max(0, Math.round(nb * trend))
          r.values[row.id].nb[w] = n
          r.values[row.id].amount[w] = n ? Math.round((5000 + rand() * 10000) / 500) * 500 : 0
        } else {
          const [nb, tm] = Array.isArray(def) ? def : [0, 0]
          let n = Math.max(0, Math.round(nb * trend + (rand() - 0.5) * Math.max(1, nb * 0.6)))
          if (row.id === 'sommeil') n = Math.min(7, n)
          r.values[row.id].nb[w] = n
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
