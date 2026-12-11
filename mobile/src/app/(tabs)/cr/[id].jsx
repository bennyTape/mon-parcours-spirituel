import { useCallback, useEffect, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native'
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useApp } from '../../../store'
import { repo } from '../../../data/storage'
import { FORM_LABEL, JEUNE_DURATIONS, MONTHS, SECTIONS } from '../../../data/rubriques'
import {
  formatAmount, formatHmTotal, formatTm, jeuneWeekTotal, missingRequired, monthLabel, patchReportValues, progress, rowHasActivity, rowInput, rowTotals,
  setDailyValue, weekDays, weekOfDay, weeksFor,
} from '../../../data/calc'
import {
  Button, Confirm, Empty, Eyebrow, Field, Icon, Input, Notice, NumberInput, Panel, Progress, Row, Segmented, Select, T,
} from '../../../components/ui'
import PreviewModal from '../../../components/PreviewModal'
import Screen from '../../../components/Screen'
import { C, SHADOW } from '../../../theme'

const clone = (o) => JSON.parse(JSON.stringify(o))
const pad = (n) => String(n).padStart(2, '0')
const WEEKDAY = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam']
const WEEKDAY_LONG = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const today0 = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) }

const FieldLabel = ({ children }) => <T w="s" size={11.5} color="#8a989f">{children}</T>

/** Un champ de saisie avec son libellé. `half` : deux par ligne. */
function Cell({ label, half, children }) {
  return (
    <View style={[{ gap: 5 }, half ? { flexBasis: '46%', flexGrow: 1 } : { flex: 1 }]}>
      <FieldLabel>{label}</FieldLabel>
      {children}
    </View>
  )
}

/** Résumé du mois d'une rubrique, selon son mode de saisie : [valeur principale, détail]. */
function monthSummary(row, report, t, settings, hide) {
  const v = report.values[row.id]
  switch (rowInput(row)) {
    case 'gift': return [`${t.nb} fois`, hide ? '•••••' : formatAmount(t.amount, settings.devise)]
    case 'hm': return [formatHmTotal(t.nb, t.tm), '']
    case 'nb_only': return [`${t.nb} ${t.nb > 1 ? row.nbHint || '' : (row.nbHint || '').replace(/s$/, '')}`.trim(), '']
    case 'litterature': return [`${t.nb} livre${t.nb > 1 ? 's' : ''}`, '']
    case 'evangelisation': return [`${t.nb} sortie${t.nb > 1 ? 's' : ''}`, [t.hasWon ? `${t.won} âme(s) gagnée(s)` : '', t.hours || t.tm ? formatHmTotal(t.hours, t.tm) : ''].filter(Boolean).join(' · ')]
    case 'jeune_durations': return [`${t.nb} jeûne${t.nb > 1 ? 's' : ''}`, (v.durationsAutre || []).some((x) => String(x || '').trim()) ? 'avec précisions' : '']
    default: return [`${t.nb} fois`, formatTm(t.tm, row.tmUnit)]
  }
}

/** Jeûne : nombre de jeûnes par durée (3, 5, 7… 40 jours), saisi pour la semaine. */
function JeuneDurations({ row, v, week, disabled, onDuration, onText, daily }) {
  const [open, setOpen] = useState(false)
  const n = jeuneWeekTotal(v, week)
  const kind = row.label.toLowerCase()
  return (
    <View style={{ borderWidth: 1, borderColor: '#e1e8eb', borderRadius: 10, overflow: 'hidden' }}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 11, backgroundColor: '#f7f9fa' }}>
        <View style={{ flex: 1 }}>
          <T w="s" size={13} color="#3c5360">Préciser la durée du jeûne {kind}</T>
          <T size={11.5} color="#8a989f">{n} jeûne{n > 1 ? 's' : ''} cette semaine{daily ? ' · saisie pour toute la semaine' : ''}</T>
        </View>
        <Icon name={open ? 'ChevronUp' : 'ChevronDown'} size={18} color="#78909e" />
      </Pressable>
      {open ? (
        <View style={{ padding: 12, gap: 12 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {JEUNE_DURATIONS.filter((d) => d.key !== 'autre').map((d) => (
              <Cell key={d.key} half label={d.label}>
                <NumberInput value={v.durations?.[d.key]?.[week]} onChange={(x) => onDuration(d.key, x)} disabled={disabled} max={99}
                  label={`Jeûne ${kind} de ${d.label}, nombre`} />
              </Cell>
            ))}
            <Cell half label="Autre durée">
              <NumberInput value={v.durations?.autre?.[week]} onChange={(x) => onDuration('autre', x)} disabled={disabled} max={99}
                label={`Jeûne ${kind} d'une autre durée, nombre`} />
            </Cell>
          </View>
          <Cell label="Précision (autre durée)">
            <Input value={v.durationsAutre?.[week] || ''} onChangeText={onText} editable={!disabled} placeholder="Ex. : 15 jours"
              accessibilityLabel={`Jeûne ${kind}, précision sur la durée`} />
          </Cell>
        </View>
      ) : null}
    </View>
  )
}

/** Une rubrique : nom, champs selon son mode de saisie, total du mois (.activity-row, version mobile). */
function ActivityRow({ row, report, get, setNum, setWeekText, setDuration, week, daily, disabled, settings, first, showAmounts }) {
  const t = rowTotals(report, row.id)
  const input = rowInput(row)
  const v = report.values[row.id]
  const hide = settings.maskAmounts && !showAmounts
  const name = FORM_LABEL[row.id]
  const num = (key, props) => <NumberInput value={get(row.id, key)} onChange={(x) => setNum(row.id, key, x)} disabled={disabled} {...props} />
  const [main, detail] = monthSummary(row, report, t, settings, hide)

  let fields
  if (input === 'hm') {
    fields = (
      <Row gap={10} align="flex-start">
        <Cell label="Heures">{num('nb', { suffix: 'h', max: 999, label: `${name}, heures` })}</Cell>
        <Cell label="Minutes">{num('tm', { suffix: 'min', max: 99999, label: `${name}, minutes` })}</Cell>
      </Row>
    )
  } else if (input === 'nb_only') {
    fields = <Cell label={`Nombre${row.nbHint ? ` de ${row.nbHint}` : ''}`}>{num('nb', { max: 999, suffix: row.nbHint, label: `${name}, nombre` })}</Cell>
  } else if (input === 'litterature') {
    fields = (
      <View style={{ gap: 10 }}>
        <Cell label="Nombre de livres">{num('nb', { max: 99, label: `${name}, nombre de livres` })}</Cell>
        <Cell label={`Titres des livres lus${daily ? ' (pour la semaine)' : ''}`}>
          <Input value={v.titles?.[week] || ''} onChangeText={(x) => setWeekText(row.id, 'titles', x)} editable={!disabled}
            placeholder="Ex. : Les Actes, Discipline spirituelle…" accessibilityLabel={`${name}, titres des livres lus`} />
        </Cell>
      </View>
    )
  } else if (input === 'evangelisation') {
    fields = (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Cell half label="Sorties">{num('nb', { max: 999, label: `${name}, sorties` })}</Cell>
        <Cell half label="Âmes gagnées à Christ">{num('won', { max: 999, label: `${name}, personnes gagnées à Christ` })}</Cell>
        <Cell half label="Heures">{num('hours', { suffix: 'h', max: 999, label: `${name}, heures` })}</Cell>
        <Cell half label="Minutes">{num('tm', { suffix: 'min', max: 99999, label: `${name}, minutes` })}</Cell>
      </View>
    )
  } else if (input === 'jeune_durations') {
    fields = (
      <JeuneDurations row={row} v={v} week={week} disabled={disabled} daily={daily}
        onDuration={(k, x) => setDuration(row.id, k, x)} onText={(x) => setWeekText(row.id, 'durationsAutre', x)} />
    )
  } else {
    const gift = input === 'gift'
    const hours = row.tmUnit === 'h'
    fields = (
      <Row gap={10} align="flex-start">
        <Cell label={`Nombre (Nb)${row.nbHint ? ` · ${row.nbHint}` : ''}`}>{num('nb', { max: 999, label: `${name}, nombre` })}</Cell>
        <Cell label={gift ? 'Montant' : 'Temps (Tm)'}>
          {gift
            ? num('amount', { suffix: settings.devise, masked: hide, max: 999999999, label: `${name}, montant` })
            : num('tm', { suffix: hours ? 'h' : 'min', decimals: hours, max: hours ? 999 : 99999, label: `${name}, temps en ${hours ? 'heures' : 'minutes'}` })}
        </Cell>
      </Row>
    )
  }

  return (
    <View style={{ paddingHorizontal: 14, paddingVertical: 15, borderTopWidth: first ? 0 : 1, borderTopColor: C.lineSoft, gap: 10 }}>
      <View>
        <T w="s" size={14} color={C.body}>{name}</T>
        {input === 'gift' ? (
          <Row gap={4} style={{ marginTop: 3 }}>
            <Icon name="LockKeyhole" size={12} color="#a18b61" />
            <T w="m" size={11.5} color="#a18b61">montant privé</T>
          </Row>
        ) : null}
      </View>
      {fields}
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 9, rowGap: 2, borderRadius: 7, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#f4f8fa' }}>
        <T w="b" size={13} color="#2c607f">{main}</T>
        {detail ? <T size={12} color="#94a0a6">{detail}</T> : null}
        <T size={11.5} color="#b0bbc0" style={{ marginLeft: 'auto' }}>total du mois</T>
      </View>
    </View>
  )
}

export default function ReportForm() {
  const { id } = useLocalSearchParams()
  const { settings, toast, refresh, reports } = useApp()
  const [report, setReport] = useState(undefined)
  const [section, setSection] = useState(0)
  const [mode, setMode] = useState('daily')
  const [week, setWeek] = useState(0)
  const [day, setDay] = useState(1)
  const [savedAt, setSavedAt] = useState(null)
  const [saveError, setSaveError] = useState(false)
  const [modal, setModal] = useState(null)
  const [showAmounts, setShowAmounts] = useState(false)
  const dirty = useRef(false)
  const timer = useRef(null)
  const latest = useRef(null)
  const scroll = useRef(null)
  const titleY = useRef(0)
  const panelY = useRef(0)

  const load = useCallback(async () => {
    const r = patchReportValues(await repo.getReport(id))
    latest.current = r
    setReport(r)
    if (r) {
      const now = new Date()
      const isCurrent = r.year === now.getFullYear() && r.month === now.getMonth() + 1
      const d = isCurrent ? now.getDate() : 1
      setDay(d); setWeek(weekOfDay(d))
      setSavedAt(r.updatedAt ? new Date(r.updatedAt) : null)
    }
  }, [id])

  useEffect(() => { setSection(0); scroll.current?.scrollTo({ y: 0, animated: false }); load() }, [id, load])
  useEffect(() => { latest.current = report }, [report])

  const persist = useCallback(async (r) => {
    try {
      const saved = await repo.saveReport(r)
      dirty.current = false
      setSaveError(false)
      setSavedAt(new Date(saved.updatedAt))
      await refresh()
      return saved
    } catch (e) {
      setSaveError(true)
      toast(e.message || "Erreur d'enregistrement", 'CircleAlert')
      return null
    }
  }, [refresh, toast])

  // Enregistrement automatique (700 ms après la dernière saisie).
  useEffect(() => {
    if (!report || !dirty.current) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => persist(report), 700)
    return () => clearTimeout(timer.current)
  }, [report, persist])

  // L'écran reste monté entre deux onglets : on enregistre en le quittant et on relit en y revenant.
  useFocusEffect(useCallback(() => {
    if (!dirty.current) load()
    return () => { if (dirty.current && latest.current) { clearTimeout(timer.current); persist(latest.current) } }
  }, [load, persist]))

  const update = (fn) => { dirty.current = true; setReport((r) => fn(clone(r))) }

  if (report === undefined) return <View style={{ flex: 1, backgroundColor: C.bg }} />
  if (report === null) {
    return (
      <Screen>
        <Empty icon="FileText" title="Compte rendu introuvable" text="Il a peut-être été supprimé de cet appareil."
          action={<Button onPress={() => router.navigate('/comptes-rendus')}>Mes comptes rendus</Button>} />
      </Screen>
    )
  }

  const prog = progress(report)
  const missing = missingRequired(report.profile)
  const sec = SECTIONS[section]
  const last = section === SECTIONS.length - 1
  const isAvailable = (d) => new Date(report.year, report.month - 1, d) <= today0()
  const weekAvailable = (w) => isAvailable([1, 8, 15, 22][w])
  const locked = mode === 'weekly' ? !weekAvailable(week) : !isAvailable(day)
  const days = weekDays(report.year, report.month, week)
  const wk = report.weeks[week]
  const range = `Du ${wk.from.slice(8)} au ${wk.to.slice(8)}`
  const dateObj = new Date(report.year, report.month - 1, day)
  const isNew = report.status === 'brouillon' && prog.percent === 0 && !report.infosSpeciales && !report.besoinPriere

  // Champs numériques : semaine (mode « toute la semaine ») ou jour (mode « jour par jour »).
  const get = (rowId, key) => (mode === 'weekly' ? report.values[rowId][key]?.[week] : report.daily?.[rowId]?.[day]?.[key]) ?? null
  const setNum = (rowId, key, value) => update((r) => {
    if (mode === 'weekly') { r.values[rowId][key][week] = value; return r }
    return setDailyValue(r, rowId, day, key, value)
  })
  // Titres de livres, précision du jeûne et durées de jeûne : toujours saisis pour la semaine.
  const setWeekText = (rowId, key, value) => update((r) => { r.values[rowId][key][week] = value; return r })
  const setDuration = (rowId, k, value) => update((r) => { r.values[rowId].durations[k][week] = value; return r })

  const goWeek = (w) => {
    setWeek(w)
    const first = [1, 8, 15, 22][w]
    const now = new Date()
    const isCurrent = report.year === now.getFullYear() && report.month === now.getMonth() + 1
    setDay(isCurrent && weekOfDay(now.getDate()) === w ? now.getDate() : first)
  }

  const changeMonth = (month, year) => {
    if (reports.some((r) => r.id !== report.id && r.year === year && r.month === month)) {
      return toast(`Un compte rendu existe déjà pour ${monthLabel(month, year)}.`, 'CircleAlert')
    }
    update((r) => ({ ...r, month, year, weeks: weeksFor(year, month), daily: {} }))
    const now = new Date()
    const d = year === now.getFullYear() && month === now.getMonth() + 1 ? now.getDate() : 1
    setDay(d); setWeek(weekOfDay(d))
  }

  const goSection = (i) => {
    setSection(i)
    setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, panelY.current + titleY.current - 12), animated: true }), 30)
  }

  const saveDraft = async () => {
    clearTimeout(timer.current)
    if (await persist({ ...report, status: report.status === 'transmis' ? 'transmis' : 'brouillon' })) toast('Brouillon enregistré')
  }
  const complete = async () => {
    setModal(null)
    clearTimeout(timer.current)
    const r = { ...report, status: 'complete' }
    setReport(r)
    if (await persist(r)) { toast('Compte rendu marqué comme complété'); setModal('preview') }
  }

  const now = new Date()
  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]
  if (!years.includes(report.year)) years.unshift(report.year)

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <Screen scrollRef={scroll}>
        {/* En-tête de page */}
        <View style={{ gap: 6 }}>
          <Pressable onPress={() => router.navigate('/comptes-rendus')} accessibilityRole="link" hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-start' }}>
            <Icon name="ChevronLeft" size={16} color="#71828c" />
            <T w="s" size={12} color="#71828c">Retour aux comptes rendus</T>
          </Pressable>
          <T display w="b" size={23} color={C.title} lh={29} style={{ letterSpacing: -0.4 }}>{isNew ? 'Nouveau compte rendu' : `Compte rendu de ${monthLabel(report.month, report.year).toLowerCase()}`}</T>
          <T size={13.5} color={C.muted}>Renseignez vos activités à votre rythme. Chaque modification est sauvegardée sur cet appareil.</T>
          <Row gap={7} style={{ marginTop: 4 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: saveError ? C.dangerIconBg : C.greenSaveBg, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={saveError ? 'CircleAlert' : 'Check'} size={13} color={saveError ? C.danger : C.greenSave} />
            </View>
            <T size={12} color={saveError ? C.danger : C.greenSave}>
              {saveError ? 'Non enregistré' : savedAt ? `Sauvegardé ${savedAt.toDateString() === new Date().toDateString() ? '' : `le ${pad(savedAt.getDate())}/${pad(savedAt.getMonth() + 1)} `}à ${pad(savedAt.getHours())}:${pad(savedAt.getMinutes())}` : 'Sauvegarde automatique'}
            </T>
            {report.demo ? <T w="s" size={11} color="#91702e" style={{ marginLeft: 6 }}>· Démonstration</T> : null}
          </Row>
        </View>

        {/* Progression */}
        <View style={{ borderWidth: 1, borderColor: '#dce8ed', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 15, backgroundColor: '#fff' }}>
          <Row between gap={14}>
            <View style={{ flex: 1 }}>
              <T w="s" size={14.5} color="#1e293b">Progression du compte rendu</T>
              <T size={12} color="#64748b" style={{ marginTop: 2 }}>{prog.percent < 100 ? 'Continuez, vous pourrez revenir à tout moment.' : 'Toutes les rubriques ont été renseignées.'}</T>
            </View>
            <T w="b" size={21} color={C.blue}>{prog.percent}%</T>
          </Row>
          <View style={{ marginTop: 12 }}><Progress value={prog.percent} /></View>
        </View>

        {missing.length > 0 ? (
          <Notice tone="gold" icon="CircleUserRound" title="Profil incomplet">
            <T size={12.5} color={C.goldNote} lh={19}>Nom, prénoms et église locale figurent sur la fiche et sont requis pour la terminer.</T>
            <View style={{ marginTop: 8, alignSelf: 'flex-start' }}><Button size="sm" variant="secondary" icon="Pencil" onPress={() => router.navigate('/profil')}>Compléter mon profil</Button></View>
          </Notice>
        ) : null}

        {/* Rubriques (.section-nav) */}
        <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 14, backgroundColor: '#fff' }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 7, gap: 4 }}>
            {SECTIONS.map((s, i) => {
              const on = i === section
              const has = s.rows.some((r) => rowHasActivity(report, { kind: 'activity', ...r }))
              return (
                <Pressable key={s.id} onPress={() => goSection(i)} accessibilityRole="tab" accessibilityState={{ selected: on }}
                  style={{ minWidth: 170, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 9, backgroundColor: on ? C.blueSoft : 'transparent' }}>
                  <View style={{ width: 26, height: 26, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.blue : '#f2f5f6' }}>
                    <T w="b" size={10} color={on ? '#fff' : '#82929b'} lh={13}>{pad(i + 1)}</T>
                  </View>
                  <T w={on ? 's' : 'r'} size={12.5} color={on ? C.blueText : '#6e7f89'} numberOfLines={2} style={{ flexShrink: 1, maxWidth: 150 }}>{s.title}</T>
                  {has ? <Icon name="Check" size={14} color={on ? C.blueText : C.green} /> : null}
                </Pressable>
              )
            })}
          </ScrollView>
        </View>

        {/* Formulaire (.form-panel) */}
        <View onLayout={(e) => { panelY.current = e.nativeEvent.layout.y }} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 15, backgroundColor: '#fff', padding: 15, overflow: 'hidden' }}>
          <Field label="Mois du compte rendu" required>
            <Row gap={8}>
              <View style={{ flex: 1.5 }}><Select label="Mois" value={report.month} onChange={(v) => changeMonth(v, report.year)} options={MONTHS.map((mo, i) => [i + 1, mo])} /></View>
              <View style={{ flex: 1 }}><Select label="Année" value={report.year} onChange={(v) => changeMonth(report.month, v)} options={years.map((y) => [y, String(y)])} /></View>
            </Row>
          </Field>

          {/* Mode de saisie */}
          <View style={{ borderWidth: 1, borderColor: '#dbe7ec', borderRadius: 12, padding: 13, backgroundColor: C.subtle2, gap: 12, marginTop: 18 }}>
            <View>
              <T w="s" size={13.5} color="#334155">Comment souhaitez-vous saisir ?</T>
              <T size={12} color="#64748b" style={{ marginTop: 3 }}>La saisie journalière est recommandée pour un suivi plus simple et plus précis.</T>
            </View>
            <Segmented value={mode} onChange={setMode} options={[['daily', 'Jour par jour', 'CalendarDays'], ['weekly', 'Toute la semaine', 'CalendarDays']]} />
          </View>

          {/* Semaine (.week-switcher) */}
          <View style={{ flexDirection: 'row', alignItems: 'stretch', borderWidth: 1, borderColor: '#e1e8eb', borderRadius: 11, backgroundColor: '#f7f9fa', overflow: 'hidden', marginTop: 14 }}>
            <Pressable onPress={() => goWeek(week - 1)} disabled={week === 0} accessibilityRole="button" accessibilityLabel="Semaine précédente"
              style={{ width: 44, alignItems: 'center', justifyContent: 'center', opacity: week === 0 ? 0.35 : 1 }}>
              <Icon name="ChevronLeft" size={19} color="#78909e" />
            </Pressable>
            <View style={{ flex: 1, alignItems: 'center', paddingVertical: 10, backgroundColor: weekAvailable(week) ? C.blue : '#f1f4f5' }}>
              <T w="s" size={13} color={weekAvailable(week) ? '#fff' : '#9ba8ae'}>Semaine {week + 1}</T>
              <Row gap={3}>
                {!weekAvailable(week) ? <Icon name="LockKeyhole" size={10} color="#a0abb1" /> : null}
                <T size={11} color={weekAvailable(week) ? '#d9e8f1' : '#a0abb1'}>{range}</T>
              </Row>
            </View>
            <Pressable onPress={() => goWeek(week + 1)} disabled={week === 3 || !weekAvailable(week + 1)} accessibilityRole="button" accessibilityLabel="Semaine suivante"
              style={{ width: 44, alignItems: 'center', justifyContent: 'center', opacity: week === 3 || !weekAvailable(week + 1) ? 0.35 : 1 }}>
              <Icon name="ChevronRight" size={19} color="#78909e" />
            </Pressable>
          </View>

          {/* Jours (.day-picker) */}
          {mode === 'daily' ? (
            <View style={{ borderWidth: 1, borderColor: '#e2eaed', borderRadius: 11, marginTop: 11, padding: 12, backgroundColor: C.subtle3 }}>
              <T w="s" size={12} color="#4d6470">Choisissez le jour à renseigner</T>
              <T size={11} color="#9aa7ad" style={{ marginBottom: 9 }}>Les dates à venir sont verrouillées</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {days.map((d) => {
                  const ok = isAvailable(d)
                  const on = d === day
                  const wd = new Date(report.year, report.month - 1, d).getDay()
                  return (
                    <Pressable key={d} disabled={!ok} onPress={() => setDay(d)} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !ok }}
                      accessibilityLabel={`${WEEKDAY_LONG[wd]} ${d}${ok ? '' : ', verrouillé'}`}
                      style={[{ width: '23.3%', minHeight: 58, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center',
                        borderColor: on ? C.blue : '#e0e8ec', backgroundColor: on ? C.blue : ok ? '#fff' : '#f0f3f4' }, on && SHADOW.button]}>
                      <T size={11} color={on ? '#fff' : ok ? '#5e7480' : '#a8b2b7'} style={{ textTransform: 'capitalize' }}>{WEEKDAY[wd]}</T>
                      <T w="b" size={16} color={on ? '#fff' : ok ? '#5e7480' : '#a8b2b7'} lh={20}>{d}</T>
                      {!ok ? <View style={{ position: 'absolute', top: 5, right: 5 }}><Icon name="LockKeyhole" size={10} color="#a8b2b7" /></View> : null}
                    </Pressable>
                  )
                })}
              </View>
            </View>
          ) : null}

          {/* Titre de rubrique */}
          <View onLayout={(e) => { titleY.current = e.nativeEvent.layout.y }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24, marginBottom: 13 }}>
            <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: C.goldNum, alignItems: 'center', justifyContent: 'center' }}>
              <T display w="b" size={15} color={C.goldText}>{section + 1}</T>
            </View>
            <View style={{ flex: 1 }}>
              <Eyebrow>{mode === 'daily' ? `${WEEKDAY_LONG[dateObj.getDay()]} ${day} ${MONTHS[report.month - 1].toLowerCase()} • Semaine ${week + 1}` : `Semaine ${week + 1} • ${range}`}</Eyebrow>
              <T display w="s" size={17} color="#2b424f" style={{ marginTop: 2 }}>{sec.title}</T>
            </View>
            {sec.confidential ? (
              <Pressable onPress={() => setShowAmounts((v) => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel={showAmounts ? 'Masquer les montants' : 'Afficher les montants'}>
                <Icon name={showAmounts ? 'EyeOff' : 'Eye'} size={20} color="#78909e" />
              </Pressable>
            ) : null}
          </View>

          {locked ? (
            <Notice tone="lock" icon="LockKeyhole" title="Cette période n'est pas encore disponible" style={{ marginBottom: 12 }}>
              <T size={11.5} color="#a59168">Vous pourrez la renseigner à partir de sa date de début.</T>
            </Notice>
          ) : null}
          {sec.confidential ? (
            <T size={12} color="#a18b61" style={{ marginBottom: 10 }}>Montants confidentiels : masqués à l'écran, exclus des graphiques et absents du PDF sauf choix explicite.</T>
          ) : null}

          <View style={{ borderWidth: 1, borderColor: '#e5ebee', borderRadius: 11, overflow: 'hidden' }}>
            {sec.rows.map((r, i) => (
              <ActivityRow key={r.id} first={i === 0} row={{ kind: 'activity', ...r }} report={report} get={get} setNum={setNum}
                setWeekText={setWeekText} setDuration={setDuration} week={week} daily={mode === 'daily'}
                disabled={locked} settings={settings} showAmounts={showAmounts} />
            ))}
          </View>

          {last ? (
            <View style={{ gap: 18, marginTop: 24 }}>
              <Field label="Informations spéciales" optional>
                <Input multiline placeholder="Une information utile à mentionner…" value={report.infosSpeciales} onChangeText={(t) => update((r) => { r.infosSpeciales = t; return r })} />
              </Field>
              <View style={{ borderRadius: 11, padding: 12, backgroundColor: '#fbf8f2', gap: 6 }}>
                <Row gap={5}>
                  <Icon name="LockKeyhole" size={14} color={C.label} />
                  <T w="s" size={12.5} color={C.label}>Besoin de prière</T>
                  <T w="m" size={11} color="#99a5ab">  Confidentiel</T>
                </Row>
                <Input multiline placeholder="Exprimez ici votre besoin de prière…" value={report.besoinPriere} accessibilityLabel="Besoin de prière"
                  onChangeText={(t) => update((r) => { r.besoinPriere = t; return r })} style={{ backgroundColor: '#fffdfa' }} />
              </View>
            </View>
          ) : null}

          {/* Actions (.form-actions) */}
          <View style={{ gap: 9, borderTopWidth: 1, borderTopColor: C.lineSoft, marginTop: 22, marginHorizontal: -15, marginBottom: -15, padding: 15, backgroundColor: C.subtle3 }}>
            <Button variant="ghost" icon="Eye" onPress={() => setModal('preview')}>Prévisualiser la fiche</Button>
            {!last ? (
              <Button iconRight="ChevronRight" onPress={() => goSection(section + 1)}>Rubrique suivante</Button>
            ) : report.status === 'brouillon' ? (
              <Button icon="Check" onPress={() => (missing.length ? toast("Complétez d'abord votre profil (nom, prénoms, église)", 'CircleAlert') : setModal('complete'))}>Marquer comme complété</Button>
            ) : (
              <Button icon="Download" onPress={() => setModal('preview')}>Télécharger ma fiche</Button>
            )}
            <Button variant="secondary" icon="Save" onPress={saveDraft}>Enregistrer comme brouillon</Button>
          </View>
        </View>
      </Screen>

      {modal === 'preview' ? <PreviewModal visible report={report} onClose={() => setModal(null)} /> : null}

      <Confirm visible={modal === 'complete'} icon="Check" title="Marquer comme complété ?" confirmLabel="Marquer complété"
        message={prog.percent < 100
          ? `${prog.rowsDone} rubriques sur ${prog.rowsTotal} sont renseignées. Les cases vides resteront vides sur la fiche. Vous pourrez toujours le modifier ensuite.`
          : 'Toutes les rubriques sont renseignées. Vous pourrez toujours le modifier ensuite.'}
        onCancel={() => setModal(null)} onConfirm={complete} />
    </KeyboardAvoidingView>
  )
}
