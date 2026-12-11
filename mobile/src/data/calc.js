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
const sum = (arr) => (arr || []).reduce((a, v) => a + (Number(v) || 0), 0)
const hasVal = (x) => x !== null && x !== undefined && x !== ''

// Version du format des valeurs. 2 = modes de saisie par rubrique (prière en heures + minutes,
// lecture en chapitres, évangélisation en sorties / âmes / temps, jeûne par durée, etc.).
export const VALUES_VERSION = 2

/** Mode de saisie d'une rubrique : nb_tm (défaut), hm, nb_only, litterature, evangelisation, jeune_durations, gift. */
export function rowInput(row) {
  return row?.input || (row?.kind === 'gift' ? 'gift' : 'nb_tm')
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

const four = (arr, def) => (Array.isArray(arr) && arr.length === 4 ? arr : def)

/**
 * Met un compte rendu enregistré au format actuel (sans rien perdre) :
 * - « École du dimanche » devient « Retraite familiale » (rubrique 18) ;
 * - anciennes fiches (avant la version 2) : la prière était saisie en « fois + minutes » ;
 *   le temps est conservé et réparti en heures + minutes ;
 * - champs manquants ajoutés pour chaque mode de saisie.
 */
export function patchReportValues(report) {
  if (!report?.values) return report
  const values = report.values
  if (values.ecole_dimanche && !values.retraite_familiale) {
    values.retraite_familiale = values.ecole_dimanche
    delete values.ecole_dimanche
  }
  if (report.daily?.ecole_dimanche && !report.daily.retraite_familiale) {
    report.daily.retraite_familiale = report.daily.ecole_dimanche
    delete report.daily.ecole_dimanche
  }
  if (!report.valuesVersion) {
    const toHm = (min) => (hasVal(min) ? [Math.floor(Number(min) / 60), Math.round(Number(min) % 60)] : [null, null])
    for (const r of ALL_ROWS.filter((x) => rowInput(x) === 'hm')) {
      const v = values[r.id]
      if (v?.tm) {
        const nb = emptyCells(), tm = emptyCells()
        for (let w = 0; w < 4; w++) [nb[w], tm[w]] = toHm(v.tm[w])
        values[r.id] = { ...v, nb, tm }
      }
      const days = report.daily?.[r.id]
      if (days) {
        for (const d of Object.keys(days)) {
          const [h, m] = toHm(days[d]?.tm)
          days[d] = { ...days[d], nb: h, tm: m }
        }
      }
    }
    report.valuesVersion = VALUES_VERSION
  }
  for (const r of ALL_ROWS) {
    const def = emptyRowValues(r)
    const cur = values[r.id] || {}
    const next = { ...def, ...cur, nb: four(cur.nb, def.nb), tm: four(cur.tm, def.tm), amount: four(cur.amount, def.amount) }
    if (def.won) {
      next.won = four(cur.won, def.won)
      next.hours = four(cur.hours, def.hours)
    }
    if (def.titles) next.titles = four(cur.titles, def.titles)
    if (def.durations) {
      next.durations = {}
      for (const k of Object.keys(def.durations)) next.durations[k] = four(cur.durations?.[k], def.durations[k])
      next.durationsAutre = four(cur.durationsAutre, def.durationsAutre)
    }
    values[r.id] = next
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
    valuesVersion: VALUES_VERSION,
    infosSpeciales: '',
    besoinPriere: '',
    downloadedAt: null,
    transmittedAt: null,
    demo: false,
  }
}

/** Nombre de jeûnes saisis une semaine donnée (toutes durées confondues). */
export function jeuneWeekTotal(v, w) {
  if (!v?.durations) return 0
  return Object.values(v.durations).reduce((a, arr) => a + (Number(arr?.[w]) || 0), 0)
}

export function jeuneMonthTotal(v) {
  let n = 0
  for (let w = 0; w < 4; w++) n += jeuneWeekTotal(v, w)
  return n
}

export function rowTotals(report, rowId) {
  const row = ROW_BY_ID[rowId]
  const v = report.values?.[rowId]
  if (!v) return { nb: 0, tm: 0, amount: 0, won: 0, hours: 0, hasNb: false, hasTm: false, hasWon: false }
  const input = rowInput(row)
  if (input === 'jeune_durations') {
    const nb = jeuneMonthTotal(v)
    return { nb, tm: 0, amount: 0, won: 0, hours: 0, hasNb: nb > 0, hasTm: false, hasWon: false }
  }
  const evang = input === 'evangelisation'
  return {
    nb: sum(v.nb),
    tm: sum(v.tm),
    amount: sum(v.amount),
    won: evang ? sum(v.won) : 0,
    hours: evang ? sum(v.hours) : 0,
    hasNb: (v.nb || []).some(hasVal),
    hasTm: evang
      ? (v.hours || []).some(hasVal) || (v.tm || []).some(hasVal)
      : !['nb_only', 'litterature'].includes(input) && (v.tm || []).some(hasVal),
    hasWon: evang && (v.won || []).some(hasVal),
  }
}

/** Vrai si la rubrique contient au moins une activité (valeur > 0 ou titre de livre). */
export function rowHasActivity(report, row) {
  const v = report.values?.[row.id]
  if (!v) return false
  const pos = (arr) => (arr || []).some((x) => Number(x) > 0)
  if (pos(v.nb) || pos(v.tm) || pos(v.amount) || pos(v.won) || pos(v.hours)) return true
  if (v.durations && Object.values(v.durations).some(pos)) return true
  return (v.titles || []).some((t) => String(t || '').trim()) || (v.durationsAutre || []).some((t) => String(t || '').trim())
}

/** Temps d'une ligne converti en minutes (pour additionner des lignes d'unités différentes). */
export function rowTmMinutes(report, rowId) {
  const row = ROW_BY_ID[rowId]
  const v = report.values?.[rowId]
  if (!v) return 0
  const input = rowInput(row)
  if (input === 'hm') return sum(v.nb) * 60 + sum(v.tm)
  if (input === 'evangelisation') return sum(v.hours) * 60 + sum(v.tm)
  if (['nb_only', 'litterature', 'jeune_durations', 'gift'].includes(input)) return 0
  const t = sum(v.tm)
  return row?.tmUnit === 'h' ? t * 60 : t
}

/** Valeur affichée d'une rubrique dans les graphiques (heures pour la prière, sinon le nombre). */
export function rowChartValue(report, rowId) {
  if (rowInput(ROW_BY_ID[rowId]) === 'hm') return Math.round((rowTmMinutes(report, rowId) / 60) * 10) / 10
  return rowTotals(report, rowId).nb
}

export function indicatorTotals(report, indicator) {
  let nb = 0, minutes = 0, extra = 0
  for (const id of indicator.rows) {
    const t = rowTotals(report, id)
    minutes += rowTmMinutes(report, id)
    if (!indicator.timeFromHm) nb += t.nb
    if (rowInput(ROW_BY_ID[id]) === 'evangelisation') extra += t.won
  }
  if (indicator.timeFromHm) nb = Math.round((minutes / 60) * 10) / 10
  return { nb, minutes, extra: indicator.unitExtra ? extra : 0 }
}

export function totalTimeMinutes(report) {
  return ALL_ROWS.filter((r) => r.kind !== 'gift' && r.id !== 'sommeil').reduce((a, r) => a + rowTmMinutes(report, r.id), 0)
}

/** Progression (comme la maquette) : rubriques hors dons ayant au moins une activité renseignée. */
export function progress(report) {
  const rows = ALL_ROWS.filter((r) => r.kind !== 'gift')
  const done = rows.filter((r) => rowHasActivity(report, r)).length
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

/** Durée à partir d'heures et de minutes saisies séparément (les minutes peuvent dépasser 59). */
export function formatHmTotal(hours, minutes) {
  const total = Math.round((Number(hours) || 0) * 60 + (Number(minutes) || 0))
  return formatMinutes(total)
}

const cellText = (v) => (hasVal(v) ? String(v) : '')

/** Les deux colonnes d'une semaine sur la fiche et le PDF, selon le mode de saisie de la rubrique. */
export function recapWeekCells(row, v, w, { hideAmount } = {}) {
  const input = rowInput(row)
  if (input === 'gift') return [cellText(v?.nb?.[w]), hideAmount ? (hasVal(v?.nb?.[w]) || hasVal(v?.amount?.[w]) ? '•' : '') : cellText(v?.amount?.[w])]
  if (input === 'nb_only') return [cellText(v?.nb?.[w]), '']
  if (input === 'hm') {
    if (!hasVal(v?.nb?.[w]) && !hasVal(v?.tm?.[w])) return ['', '']
    const total = Math.round((Number(v.nb[w]) || 0) * 60 + (Number(v.tm[w]) || 0))
    return [String(Math.floor(total / 60)), String(total % 60)]
  }
  if (input === 'litterature') return [cellText(v?.nb?.[w]), String(v?.titles?.[w] || '').trim()]
  if (input === 'evangelisation') {
    const a = []
    if (hasVal(v?.nb?.[w])) a.push(`${v.nb[w]} sort.`)
    if (hasVal(v?.won?.[w])) a.push(`${v.won[w]} âme(s)`)
    const b = []
    if (hasVal(v?.hours?.[w])) b.push(`${v.hours[w]} h`)
    if (hasVal(v?.tm?.[w])) b.push(`${v.tm[w]} min`)
    return [a.join(' · '), b.join(' ')]
  }
  if (input === 'jeune_durations') {
    const n = jeuneWeekTotal(v, w)
    return [n ? String(n) : '', String(v?.durationsAutre?.[w] || '').trim()]
  }
  return [cellText(v?.nb?.[w]), cellText(v?.tm?.[w])]
}

/** Les deux colonnes « Total du mois » sur la fiche et le PDF. */
export function recapMonthTotals(row, t, { hideAmount, devise = 'FCFA', report } = {}) {
  const input = rowInput(row)
  if (input === 'gift') return [t.hasNb ? String(t.nb) : '', hideAmount ? '' : t.amount ? formatAmount(t.amount, devise) : '']
  if (input === 'nb_only' || input === 'jeune_durations') return [t.hasNb ? String(t.nb) : '', '']
  if (input === 'hm') {
    if (!t.hasNb && !t.hasTm) return ['', '']
    const total = Math.round(t.nb * 60 + t.tm)
    return [`${Math.floor(total / 60)} h`, `${total % 60} min`]
  }
  if (input === 'litterature') {
    const titles = (report?.values?.[row.id]?.titles || []).map((x) => String(x || '').trim()).filter(Boolean).join(' ; ')
    return [t.hasNb ? String(t.nb) : '', titles]
  }
  if (input === 'evangelisation') {
    const a = [t.hasNb ? `${t.nb} sort.` : '', t.hasWon ? `${t.won} âme(s)` : ''].filter(Boolean).join(' · ')
    return [a, t.hasTm && (t.hours || t.tm) ? formatHmTotal(t.hours, t.tm) : '']
  }
  return [t.hasNb ? String(t.nb) : '', t.hasTm ? (row.tmUnit === 'h' ? `${+t.tm.toFixed(1)} h` : formatMinutes(t.tm)) : '']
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
