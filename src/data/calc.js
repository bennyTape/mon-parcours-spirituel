import { ALL_ROWS, MONTHS, ROW_BY_ID, JEUNE_DURATIONS } from './rubriques'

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

export function rowInput(row) {
  return row.input || (row.kind === 'gift' ? 'gift' : 'nb_tm')
}

export function emptyRowValues(row) {
  const base = { nb: emptyCells(), tm: emptyCells(), amount: emptyCells() }
  const input = rowInput(row)
  if (input === 'evangelisation') {
    base.won = emptyCells()
    base.hours = emptyCells()
  }
  if (input === 'litterature') base.titles = ['', '', '', '']
  if (input === 'jeune_durations') {
    base.durations = Object.fromEntries(JEUNE_DURATIONS.map((d) => [d.key, emptyCells()]))
    base.durationsAutre = ['', '', '', '']
  }
  return base
}

/** Complète les champs manquants sur d'anciens comptes rendus. */
export function patchReportValues(report) {
  if (!report?.values) return report
  if (report.values.ecole_dimanche && !report.values.retraite_familiale) {
    report.values.retraite_familiale = report.values.ecole_dimanche
    delete report.values.ecole_dimanche
  }
  const legacyPartiel = report.values.jeune_partiel
  if (legacyPartiel?.nb && !legacyPartiel.durations) {
    report.values.jeune_partiel = { ...emptyRowValues(ROW_BY_ID.jeune_partiel), ...legacyPartiel }
  }
  for (const r of ALL_ROWS) {
    const def = emptyRowValues(r)
    const cur = report.values[r.id] || {}
    const next = {
      ...def,
      ...cur,
      nb: cur.nb?.length === 4 ? cur.nb : def.nb,
      tm: cur.tm?.length === 4 ? cur.tm : def.tm,
      amount: cur.amount?.length === 4 ? cur.amount : def.amount,
    }
    if (def.won) {
      next.won = cur.won?.length === 4 ? cur.won : def.won
      next.hours = cur.hours?.length === 4 ? cur.hours : def.hours
    }
    if (def.titles) next.titles = cur.titles?.length === 4 ? cur.titles : def.titles
    if (def.durations) {
      next.durations = { ...def.durations }
      for (const k of Object.keys(def.durations)) {
        next.durations[k] = cur.durations?.[k]?.length === 4 ? cur.durations[k] : def.durations[k]
      }
      next.durationsAutre = cur.durationsAutre?.length === 4 ? cur.durationsAutre : def.durationsAutre
    }
    report.values[r.id] = next
  }
  return report
}

export function createEmptyReport(year, month, profile) {
  const values = {}
  for (const r of ALL_ROWS) values[r.id] = emptyRowValues(r)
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
const hasVal = (x) => x !== null && x !== undefined && x !== ''

export function jeuneCompletWeekTotal(v, w) {
  if (!v?.durations) return 0
  return Object.values(v.durations).reduce((a, arr) => a + (Number(arr[w]) || 0), 0)
}

export function jeuneCompletMonthTotal(v) {
  let n = 0
  for (let w = 0; w < 4; w++) n += jeuneCompletWeekTotal(v, w)
  return n
}

export function rowTotals(report, rowId) {
  const row = ROW_BY_ID[rowId]
  const v = report.values?.[rowId]
  if (!v) return { nb: 0, tm: 0, amount: 0, won: 0, hasNb: false, hasTm: false, hasWon: false }
  const input = rowInput(row)
  if (input === 'jeune_durations') {
    const nb = jeuneCompletMonthTotal(v)
    return { nb, tm: 0, amount: 0, won: 0, hasNb: nb > 0, hasTm: false, hasWon: false }
  }
  const won = input === 'evangelisation' ? sum(v.won || []) : 0
  return {
    nb: sum(v.nb),
    tm: sum(v.tm),
    amount: sum(v.amount || []),
    won,
    hasNb: v.nb.some(hasVal),
    hasTm: input === 'evangelisation'
      ? ((v.hours || []).some(hasVal) || v.tm.some(hasVal))
      : input !== 'nb_only' && input !== 'litterature' && input !== 'jeune_durations' && v.tm.some(hasVal),
    hasWon: input === 'evangelisation' && (v.won || []).some(hasVal),
  }
}

export function weekRowFilled(report, row, w) {
  const v = report.values?.[row.id]
  if (!v) return false
  const input = rowInput(row)
  if (input === 'nb_only' || input === 'nb_tm' || input === 'hm') {
    if (hasVal(v.nb[w])) return true
    if (input !== 'nb_only' && hasVal(v.tm[w])) return true
    return false
  }
  if (input === 'litterature') return hasVal(v.nb[w]) || Boolean(v.titles?.[w]?.trim())
  if (input === 'evangelisation') {
    return [v.nb[w], v.tm[w], v.won?.[w], v.hours?.[w]].some(hasVal)
  }
  if (input === 'jeune_durations') {
    if (!v.durations) return false
    if (Object.values(v.durations).some((arr) => hasVal(arr[w]))) return true
    return Boolean(v.durationsAutre?.[w]?.trim())
  }
  if (input === 'gift') return hasVal(v.nb[w]) || hasVal(v.amount?.[w])
  return hasVal(v.nb[w])
}

/** Temps d'une ligne converti en minutes (pour additionner des lignes d'unités différentes). */
export function rowTmMinutes(report, rowId) {
  const row = ROW_BY_ID[rowId]
  const v = report.values?.[rowId]
  if (!v) return 0
  const input = rowInput(row)
  if (input === 'hm') {
    let m = 0
    for (let w = 0; w < 4; w++) m += (Number(v.nb[w]) || 0) * 60 + (Number(v.tm[w]) || 0)
    return m
  }
  if (input === 'evangelisation') {
    let m = 0
    for (let w = 0; w < 4; w++) m += (Number(v.hours?.[w]) || 0) * 60 + (Number(v.tm[w]) || 0)
    return m
  }
  const t = rowTotals(report, rowId).tm
  return row?.tmUnit === 'h' ? t * 60 : t
}

export function indicatorTotals(report, indicator) {
  let nb = 0
  let minutes = 0
  let extra = 0
  for (const id of indicator.rows) {
    const row = ROW_BY_ID[id]
    const t = rowTotals(report, id)
    if (indicator.timeFromHm) minutes += rowTmMinutes(report, id)
    else {
      nb += t.nb
      minutes += rowTmMinutes(report, id)
    }
    if (rowInput(row) === 'evangelisation') extra += t.won
    if (rowInput(row) === 'jeune_durations') nb += t.nb
  }
  if (indicator.timeFromHm) nb = Math.round((minutes / 60) * 10) / 10
  return { nb, minutes, extra: indicator.unitExtra ? extra : 0 }
}

export function totalTimeMinutes(report) {
  return ALL_ROWS.filter((r) => r.kind !== 'gift' && r.id !== 'sommeil').reduce((a, r) => a + rowTmMinutes(report, r.id), 0)
}

export function progress(report) {
  const total = ALL_ROWS.length * 4
  let filled = 0
  let rowsDone = 0
  for (const r of ALL_ROWS) {
    let n = 0
    for (let w = 0; w < 4; w++) {
      if (weekRowFilled(report, r, w)) {
        filled++
        n++
      }
    }
    if (n === 4) rowsDone++
  }
  return { percent: Math.round((filled / total) * 100), rowsDone, rowsTotal: ALL_ROWS.length }
}

export function weekProgress(report, w) {
  let filled = 0
  for (const r of ALL_ROWS) {
    if (weekRowFilled(report, r, w)) filled++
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

export function formatHmTotal(hours, minutes) {
  const h = Math.floor(hours) + Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (!h) return `${m} min`
  return m ? `${h} h ${pad(m)}` : `${h} h`
}

/** Deux colonnes récap / PDF par rubrique et semaine. */
export function recapWeekCells(row, v, w, { hideAmount, devise: _devise } = {}) {
  const input = rowInput(row)
  if (row.kind === 'gift') {
    return [cell(v?.nb[w]), hideAmount ? '•' : cell(v?.amount?.[w])]
  }
  if (input === 'nb_only') return [cell(v?.nb[w]), '']
  if (input === 'hm') return [cell(v?.nb[w]), cell(v?.tm[w])]
  if (input === 'litterature') {
    const title = v?.titles?.[w]?.trim()
    return [cell(v?.nb[w]), title || '']
  }
  if (input === 'evangelisation') {
    const parts = []
    if (hasVal(v?.nb[w])) parts.push(`${v.nb[w]} sort.`)
    if (hasVal(v?.won?.[w])) parts.push(`${v.won[w]} âme(s)`)
    const t = []
    if (hasVal(v?.hours?.[w])) t.push(`${v.hours[w]} h`)
    if (hasVal(v?.tm[w])) t.push(`${v.tm[w]} min`)
    return [parts.join(' · ') || '', t.join(' ') || '']
  }
  if (input === 'jeune_durations') {
    const n = jeuneCompletWeekTotal(v, w)
    const note = v?.durationsAutre?.[w]?.trim()
    return [n ? String(n) : '', note || '']
  }
  return [cell(v?.nb[w]), cell(v?.tm[w])]
}

export function recapMonthTotals(row, t, { hideAmount, devise, report } = {}) {
  if (row.kind === 'gift') {
    return [t.hasNb ? String(t.nb) : '', hideAmount ? '•' : (t.amount ? formatAmount(t.amount, devise) : '')]
  }
  const input = rowInput(row)
  if (input === 'nb_only' || input === 'jeune_durations') return [t.hasNb ? String(t.nb) : '', '']
  if (input === 'hm') {
    return [
      t.hasNb ? `${t.nb} h` : '',
      t.hasTm ? `${t.tm} min` : '',
    ]
  }
  if (input === 'litterature') {
    const titles = report?.values?.[row.id]?.titles?.filter((x) => x?.trim()).join(' ; ')
    return [t.hasNb ? String(t.nb) : '', titles || '']
  }
  if (input === 'evangelisation') {
    const v = report?.values?.[row.id]
    const h = sum(v?.hours || [])
    const m = sum(v?.tm || [])
    const time = h || m ? formatHmTotal(h, m) : ''
    const won = t.hasWon ? `${t.won} âme(s)` : ''
    return [
      [t.hasNb ? `${t.nb} sort.` : '', won].filter(Boolean).join(' · '),
      time && time !== '0 min' ? time : '',
    ]
  }
  return [
    t.hasNb ? String(t.nb) : '',
    t.hasTm ? (row.tmUnit === 'h' ? `${+t.tm.toFixed(1)} h` : formatMinutes(t.tm)) : '',
  ]
}

function cell(v) {
  return v === null || v === undefined || v === '' ? '' : String(v)
}

export function formatAmount(n, devise) {
  return `${new Intl.NumberFormat('fr-FR').format(n || 0)} ${devise}`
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

/** Remplit les cases vides d'une semaine pour une rubrique. */
export function zeroWeekCells(report, row, w) {
  const v = report.values[row.id]
  const input = rowInput(row)
  if (row.kind === 'gift') {
    if (v.nb[w] === null || v.nb[w] === '') v.nb[w] = 0
    if (v.amount[w] === null) v.amount[w] = 0
    return
  }
  if (input === 'jeune_durations') {
    if (v.durations) {
      for (const k of Object.keys(v.durations)) {
        if (v.durations[k][w] === null || v.durations[k][w] === '') v.durations[k][w] = 0
      }
    }
    return
  }
  if (v.nb[w] === null || v.nb[w] === '') v.nb[w] = 0
  if (input === 'nb_only' || input === 'litterature') return
  if (v.tm[w] === null || v.tm[w] === '') v.tm[w] = 0
  if (input === 'evangelisation') {
    if (v.won[w] === null || v.won[w] === '') v.won[w] = 0
    if (v.hours[w] === null || v.hours[w] === '') v.hours[w] = 0
  }
}