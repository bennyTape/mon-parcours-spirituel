import { ALL_ROWS, MONTHS, ROW_BY_ID } from './rubriques'

const pad = (n) => String(n).padStart(2, '0')
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fmtDate = (iso) => {
  if (!iso) return '…'
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}
export const fmtShort = (iso) => {
  if (!iso) return '…'
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}

export const monthLabel = (month, year) => `${MONTHS[month - 1]} ${year}`
const SHORT = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.']
export const monthShort = (month, year) => `${SHORT[month - 1]} ${String(year).slice(2)}`
export const monthKey = (r) => r.year * 100 + r.month

/** Préremplit les 4 semaines du mois : 1-7, 8-14, 15-21, 22-fin du mois. */
export function weeksFor(year, month) {
  const last = new Date(year, month, 0).getDate()
  const ranges = [[1, 7], [8, 14], [15, 21], [22, last]]
  return ranges.map(([a, b]) => ({
    from: toISO(new Date(year, month - 1, a)),
    to: toISO(new Date(year, month - 1, b)),
  }))
}

const emptyCells = () => [null, null, null, null]

export function createEmptyReport(year, month, profile) {
  const values = {}
  for (const r of ALL_ROWS) values[r.id] = { nb: emptyCells(), tm: emptyCells(), amount: emptyCells() }
  return {
    id: null,
    year,
    month,
    status: 'brouillon',
    profile: { ...profile },
    weeks: weeksFor(year, month),
    values,
    infosSpeciales: '',
    besoinPriere: '',
    downloadedAt: null,
    transmittedAt: null,
    demo: false,
  }
}

const sum = (arr) => arr.reduce((a, v) => a + (Number(v) || 0), 0)

export function rowTotals(report, rowId) {
  const v = report.values?.[rowId]
  if (!v) return { nb: 0, tm: 0, amount: 0, hasNb: false, hasTm: false }
  return {
    nb: sum(v.nb),
    tm: sum(v.tm),
    amount: sum(v.amount || []),
    hasNb: v.nb.some((x) => x !== null && x !== ''),
    hasTm: v.tm.some((x) => x !== null && x !== ''),
  }
}

/** Temps d'une ligne converti en minutes (pour additionner des lignes d'unités différentes). */
export function rowTmMinutes(report, rowId) {
  const row = ROW_BY_ID[rowId]
  const t = rowTotals(report, rowId).tm
  return row?.tmUnit === 'h' ? t * 60 : t
}

export function indicatorTotals(report, indicator) {
  let nb = 0, minutes = 0
  for (const id of indicator.rows) {
    nb += rowTotals(report, id).nb
    minutes += rowTmMinutes(report, id)
  }
  return { nb, minutes }
}

export function totalTimeMinutes(report) {
  return ALL_ROWS.filter((r) => r.kind !== 'gift' && r.id !== 'sommeil').reduce((a, r) => a + rowTmMinutes(report, r.id), 0)
}

/** Progression (comme la maquette) : rubriques hors dons ayant au moins une activité ou un temps renseigné. */
export function progress(report) {
  const rows = ALL_ROWS.filter((r) => r.kind !== 'gift')
  const done = rows.filter((r) => {
    const v = report.values?.[r.id]
    return v && (v.nb.some((x) => Number(x) > 0) || v.tm.some((x) => Number(x) > 0))
  }).length
  return { percent: Math.round((done / rows.length) * 100), rowsDone: done, rowsTotal: rows.length }
}

/** Index de semaine (0 à 3) d'un jour du mois : 1-7, 8-14, 15-21, 22-fin. */
export const weekOfDay = (day) => Math.min(3, Math.floor((day - 1) / 7))
export const weekDays = (year, month, w) => {
  const last = new Date(year, month, 0).getDate()
  const start = [1, 8, 15, 22][w]
  const end = w === 3 ? last : start + 6
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
}

/**
 * Saisie jour par jour : enregistre la valeur du jour et répercute la différence sur la case
 * de la semaine correspondante (la fiche et les totaux restent calculés par semaine).
 */
export function setDailyValue(report, rowId, day, key, value) {
  const daily = { ...(report.daily || {}) }
  const rowDays = { ...(daily[rowId] || {}) }
  const prev = rowDays[day] || {}
  const before = Number(prev[key]) || 0
  rowDays[day] = { ...prev, [key]: value }
  daily[rowId] = rowDays
  const w = weekOfDay(day)
  const v = report.values[rowId]
  const arr = [...v[key]]
  const rest = (Number(arr[w]) || 0) - before
  const anyDay = Object.entries(rowDays).some(([d, m]) => weekOfDay(Number(d)) === w && m[key] != null)
  arr[w] = value == null && !anyDay && rest <= 0 ? (arr[w] === 0 ? 0 : null) : Math.max(0, +(rest + (Number(value) || 0)).toFixed(2))
  return { ...report, daily, values: { ...report.values, [rowId]: { ...v, [key]: arr } } }
}

export function weekProgress(report, w) {
  let filled = 0
  for (const r of ALL_ROWS) {
    const x = report.values?.[r.id]?.nb?.[w]
    if (x !== null && x !== '' && x !== undefined) filled++
  }
  return filled / ALL_ROWS.length
}

export function formatTm(value, unit) {
  if (!value) return unit === 'h' ? '0 h' : '0 min'
  if (unit === 'h') return `${+value.toFixed(1)} h`
  return formatMinutes(value)
}

export function formatMinutes(min) {
  if (!min) return '0 min'
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  if (!h) return `${m} min`
  return m ? `${h} h ${pad(m)}` : `${h} h`
}

/** Séparateur de milliers sans dépendre d'Intl (comportement identique sur tous les appareils). */
export const groupDigits = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

export function formatAmount(n, devise) {
  return `${groupDigits(n)} ${devise}`
}

export const REQUIRED_PROFILE = ['nom', 'prenoms', 'eglise']

export function missingRequired(profile) {
  return REQUIRED_PROFILE.filter((k) => !String(profile?.[k] || '').trim())
}

export function fileName(report) {
  const clean = (s) =>
    String(s || '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .trim().replace(/\s+/g, '_').replace(/[^A-Za-z0-9_-]/g, '')
  const nom = clean(report.profile?.nom) || 'Nom'
  const prenom = clean(report.profile?.prenoms) || 'Prenom'
  const mois = clean(MONTHS[report.month - 1])
  return `Compte_rendu_spirituel_${nom}_${prenom}_${mois}_${report.year}.pdf`
}

/** Date locale JJ/MM/AAAA d'un horodatage ISO (ou « — »). */
export function fmtStamp(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}
