import { useCallback, useEffect, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useApp } from '../../store'
import { repo } from '../../data/storage'
import { ALL_ROWS, MONTHS, SECTIONS } from '../../data/rubriques'
import { fmtDate, fmtShort, formatAmount, formatTm, missingRequired, monthLabel, progress, rowTotals, weekProgress, weeksFor } from '../../data/calc'
import { Badge, Button, Card, Confirm, Empty, Field, H1, Icon, IconButton, Input, NumberStepper, Notice, Progress, Row, Select, Sheet, StatusBadge, T } from '../../components/ui'
import ProfileFields, { validateProfile } from '../../components/ProfileFields'
import PreviewModal from '../../components/PreviewModal'
import { C } from '../../theme'

const clone = (o) => JSON.parse(JSON.stringify(o))
const filledNb = (v) => v !== null && v !== undefined && v !== ''

function ActivityRow({ row, report, w, setCell, settings, reveal }) {
  const v = report.values[row.id]
  const t = rowTotals(report, row.id)
  const gift = row.kind === 'gift'
  const hide = settings.maskAmounts && !reveal
  return (
    <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line, borderStyle: 'dashed' }}>
      <Row align="flex-start" style={{ marginBottom: 8 }}>
        <View style={{ backgroundColor: C.gold50, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1, marginTop: 2 }}>
          <Text style={{ color: C.gold600, fontWeight: '700', fontSize: 12 }}>{row.num}</Text>
        </View>
        <View style={{ flex: 1 }}>
          {row.parent ? <T muted size={11} style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>{row.parent}</T> : null}
          <T bold>{row.label}</T>
        </View>
      </Row>
      <Row align="flex-start">
        <NumberStepper label={`Nb${row.nbHint ? ` (${row.nbHint})` : ''}`} value={v.nb[w]} max={999} onChange={(n) => setCell(row.id, 'nb', w, n)} />
        {gift ? (
          <NumberStepper label={`Montant (${settings.devise})`} value={v.amount[w]} step={500} max={999999999} masked={hide} onChange={(n) => setCell(row.id, 'amount', w, n)} />
        ) : (
          <NumberStepper label={`Tm (${row.tmUnit === 'h' ? 'heures' : 'minutes'})`} value={v.tm[w]} decimals={row.tmUnit === 'h'} step={row.tmUnit === 'h' ? 1 : 5}
            max={row.tmUnit === 'h' ? 999 : 99999} onChange={(n) => setCell(row.id, 'tm', w, n)} />
        )}
      </Row>
      <T muted size={12} style={{ marginTop: 6 }}>
        Total du mois : <Text style={{ fontWeight: '700' }}>{t.nb}</Text> fois ·{' '}
        {gift ? (hide ? '•••••' : formatAmount(t.amount, settings.devise)) : <Text style={{ fontWeight: '700' }}>{formatTm(t.tm, row.tmUnit)}</Text>}
      </T>
    </View>
  )
}

function Recap({ report, settings, reveal }) {
  const W = { label: 170, cell: 44, tnb: 52, ttm: 78 }
  const Cell = ({ w, children, bold, bg, head }) => (
    <View style={{ width: w, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, borderBottomWidth: 1, borderBottomColor: C.line }}>
      <Text style={{ fontSize: head ? 11 : 12.5, fontWeight: bold || head ? '700' : '400', color: head ? C.blue700 : C.ink }}>{children}</Text>
    </View>
  )
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: '#fff' }}>
      <View>
        <Row gap={0} align="stretch" style={{ backgroundColor: C.blue50 }}>
          <Cell w={W.label} head>Rubrique</Cell>
          {[1, 2, 3, 4].flatMap((i) => [<Cell key={`n${i}`} w={W.cell} head>{`S${i} Nb`}</Cell>, <Cell key={`t${i}`} w={W.cell} head>{`S${i} Tm`}</Cell>])}
          <Cell w={W.tnb} head bg={C.gold50}>Total Nb</Cell>
          <Cell w={W.ttm} head bg={C.gold50}>Total Tm</Cell>
        </Row>
        {SECTIONS.map((s, si) => (
          <View key={s.id}>
            <View style={{ backgroundColor: '#f7f9fd', paddingVertical: 6, paddingHorizontal: 10 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: C.blue700 }}>{si + 1}. {s.title}</Text>
            </View>
            {s.rows.map((r) => {
              const v = report.values[r.id], t = rowTotals(report, r.id), gift = r.kind === 'gift', hide = settings.maskAmounts && !reveal
              return (
                <Row key={r.id} gap={0} align="stretch">
                  <View style={{ width: W.label, paddingVertical: 8, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: C.line, justifyContent: 'center' }}>
                    <Text style={{ fontSize: 12.5 }}>{r.num}. {r.parent ? `${r.parent} : ` : ''}{r.label}{!gift && r.tmUnit === 'h' ? ' (h)' : ''}</Text>
                  </View>
                  {[0, 1, 2, 3].flatMap((w) => [
                    <Cell key={`n${w}`} w={W.cell}>{v.nb[w] ?? '–'}</Cell>,
                    <Cell key={`t${w}`} w={W.cell}>{gift ? (hide ? '•••' : v.amount[w] ?? '–') : v.tm[w] ?? '–'}</Cell>,
                  ])}
                  <Cell w={W.tnb} bold bg={C.gold50}>{t.nb}</Cell>
                  <Cell w={W.ttm} bold bg={C.gold50}>{gift ? (hide ? '•••' : formatAmount(t.amount, settings.devise)) : formatTm(t.tm, r.tmUnit)}</Cell>
                </Row>
              )
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  )
}

function InfoSheet({ visible, report, profile, onClose, onSave }) {
  const { reports } = useApp()
  const [p, setP] = useState(report.profile)
  const [month, setMonth] = useState(report.month)
  const [year, setYear] = useState(report.year)
  const [errors, setErrors] = useState({})
  const clash = reports.some((r) => r.id !== report.id && r.year === year && r.month === month)
  const now = new Date().getFullYear()

  const save = () => {
    const e = validateProfile(p)
    setErrors(e)
    if (Object.keys(e).length || clash) return
    const patch = { profile: p, month, year }
    if (month !== report.month || year !== report.year) patch.weeks = weeksFor(year, month)
    onSave(patch)
  }
  return (
    <Sheet visible={visible} full title="Informations du compte rendu" icon="User" onClose={onClose}
      footer={<><Button variant="secondary" onPress={onClose}>Annuler</Button><Button icon="Check" onPress={save}>Valider</Button></>}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Row align="flex-start">
          <View style={{ flex: 1 }}><Field label="Mois" required><Select label="Mois" value={month} onChange={setMonth} options={MONTHS.map((m, i) => [i + 1, m])} /></Field></View>
          <View style={{ flex: 1 }}><Field label="Année" required><Select label="Année" value={year} onChange={setYear} options={[now - 2, now - 1, now, now + 1].map((y) => [y, String(y)])} /></Field></View>
        </Row>
        {clash ? <Notice tone="danger" icon="CircleAlert">Un compte rendu existe déjà pour ce mois.</Notice> : null}
        <Button variant="ghost" size="sm" icon="RotateCcw" onPress={() => setP({ ...profile })}>Reprendre les informations de mon profil</Button>
        <ProfileFields value={p} onChange={setP} errors={errors} />
      </ScrollView>
    </Sheet>
  )
}

export default function ReportForm() {
  const { id } = useLocalSearchParams()
  const { settings, toast, refresh, deleteReport, profile } = useApp()
  const insets = useSafeAreaInsets()
  const [report, setReport] = useState(undefined)
  const [tab, setTab] = useState('w0')
  const [open, setOpen] = useState({ perso: true })
  const [saveState, setSaveState] = useState('saved')
  const [modal, setModal] = useState(null)
  const [reveal, setReveal] = useState(false)
  const dirty = useRef(false)
  const timer = useRef(null)
  const latest = useRef(null)

  useEffect(() => { repo.getReport(id).then((r) => { latest.current = r; setReport(r) }) }, [id])
  useEffect(() => { latest.current = report }, [report])

  const persist = useCallback(async (r) => {
    setSaveState('saving')
    try {
      await repo.saveReport(r)
      dirty.current = false
      await refresh()
      setSaveState('saved')
    } catch (e) {
      setSaveState('error')
      toast(e.message || "Erreur d'enregistrement", 'CircleAlert')
    }
  }, [refresh, toast])

  // Enregistrement automatique (anti-rebond 700 ms)
  useEffect(() => {
    if (!report || !dirty.current) return
    setSaveState('saving')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => persist(report), 700)
    return () => clearTimeout(timer.current)
  }, [report, persist])

  // Dernier enregistrement en quittant l'écran, pour ne perdre aucune saisie.
  useEffect(() => () => {
    if (dirty.current && latest.current) repo.saveReport(latest.current).catch(() => {})
  }, [])

  const update = (fn) => { dirty.current = true; setReport((r) => fn(clone(r))) }
  const setCell = (rowId, field, w, val) => update((r) => { r.values[rowId][field][w] = val; return r })

  if (report === undefined) return null
  if (report === null) {
    return <Empty icon="FileText" title="Compte rendu introuvable" text="Il a peut-être été supprimé." action={<Button onPress={() => router.replace('/comptes-rendus')}>Mes comptes rendus</Button>} />
  }

  const prog = progress(report)
  const missing = missingRequired(report.profile)
  const wi = tab.startsWith('w') ? +tab[1] : -1

  const fillZeros = (w) => update((r) => {
    for (const row of ALL_ROWS) {
      const v = r.values[row.id]
      if (!filledNb(v.nb[w])) v.nb[w] = 0
      if (row.kind === 'gift') { if (v.amount[w] === null) v.amount[w] = 0 } else if (!filledNb(v.tm[w])) v.tm[w] = 0
    }
    return r
  })

  const saveDraft = async () => {
    clearTimeout(timer.current)
    await persist(report)
    toast('Brouillon enregistré', 'Save')
  }

  const markComplete = async (zeros) => {
    clearTimeout(timer.current)
    const r = clone(report)
    if (zeros) for (let w = 0; w < 4; w++) for (const row of ALL_ROWS) {
      const v = r.values[row.id]
      if (v.nb[w] === null) v.nb[w] = 0
      if (row.kind === 'gift') { if (v.amount[w] === null) v.amount[w] = 0 } else if (v.tm[w] === null) v.tm[w] = 0
    }
    r.status = 'complete'
    setReport(r)
    await persist(r)
    setModal(null)
    toast('Compte rendu marqué comme complété')
  }

  const tryComplete = () => {
    if (missing.length) { setModal('info'); return toast("Complétez d'abord les informations obligatoires", 'CircleAlert') }
    setModal('complete')
  }

  const TabBtn = ({ t, title, sub, pct }) => (
    <Pressable onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: tab === t }}
      style={{ minWidth: 100, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: tab === t ? C.blue50 : '#fff', borderColor: tab === t ? C.blue : C.line }}>
      <Text style={{ fontWeight: '700', fontSize: 13.5, color: tab === t ? C.blue700 : C.ink }}>{title}</Text>
      <Text style={{ fontSize: 11, color: C.muted }}>{sub}</Text>
      {pct !== undefined ? (
        <View style={{ height: 3, backgroundColor: C.blue50, borderRadius: 3, marginTop: 5, overflow: 'hidden' }}>
          <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: C.gold }} />
        </View>
      ) : null}
    </Pressable>
  )

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }} keyboardVerticalOffset={90}>
      <View style={{ backgroundColor: C.bg, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, padding: 10 }}>
          {report.weeks.map((w, i) => <TabBtn key={i} t={`w${i}`} title={`Semaine ${i + 1}`} sub={`${fmtShort(w.from)} → ${fmtShort(w.to)}`} pct={weekProgress(report, i)} />)}
          <TabBtn t="recap" title="Totaux" sub="du mois" />
          <TabBtn t="notes" title="Notes" sub="& prière" />
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Row between align="flex-start">
          <View style={{ flex: 1, gap: 4 }}>
            <Row wrap gap={8}>
              <H1>{monthLabel(report.month, report.year)}</H1>
              <StatusBadge status={report.status} />
              {report.demo ? <Badge tone="demo">Démo</Badge> : null}
            </Row>
            <Row gap={6}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: saveState === 'error' ? C.danger : saveState === 'saving' ? C.gold : C.ok }} />
              <T muted size={12}>{saveState === 'saving' ? 'Enregistrement…' : saveState === 'error' ? 'Non enregistré' : 'Enregistré automatiquement'}</T>
            </Row>
          </View>
          <IconButton icon="Trash2" label="Supprimer ce compte rendu" onPress={() => setModal('delete')} />
        </Row>

        <Card style={{ gap: 8 }}>
          <Row between>
            <T bold size={13.5}>Remplissage : {prog.percent} %</T>
            <T muted size={12}>{prog.rowsDone}/{prog.rowsTotal} lignes complètes</T>
          </Row>
          <Progress value={prog.percent} />
          <View style={{ height: 1, backgroundColor: C.line }} />
          <Row between>
            <View style={{ flex: 1 }}>
              <T bold size={14}>{[report.profile.nom, report.profile.prenoms].filter(Boolean).join(' ') || 'Nom et prénoms non renseignés'}</T>
              <T muted size={12}>{report.profile.eglise || 'Église locale non renseignée'}{report.profile.faiseur ? ` · Faiseur : ${report.profile.faiseur}` : ''}</T>
            </View>
            <Button variant="secondary" size="sm" icon="Pencil" onPress={() => setModal('info')}>Infos</Button>
          </Row>
          {missing.length > 0 ? <Notice tone="warn" icon="CircleAlert">Nom, prénoms et église locale sont requis pour finaliser.</Notice> : null}
        </Card>

        {wi >= 0 ? (
          <>
            <Card style={{ gap: 10 }}>
              <Row between>
                <T bold size={13.5}>Période de la semaine {wi + 1}</T>
                <Button variant="ghost" size="sm" icon="Check" onPress={() => fillZeros(wi)}>Cases vides → 0</Button>
              </Row>
              <Row align="flex-start">
                <View style={{ flex: 1 }}><Field label="Du (AAAA-MM-JJ)"><Input value={report.weeks[wi].from} onChangeText={(t) => update((r) => { r.weeks[wi].from = t; return r })} maxLength={10} keyboardType="numbers-and-punctuation" /></Field></View>
                <View style={{ flex: 1 }}><Field label="Au (AAAA-MM-JJ)"><Input value={report.weeks[wi].to} onChangeText={(t) => update((r) => { r.weeks[wi].to = t; return r })} maxLength={10} keyboardType="numbers-and-punctuation" /></Field></View>
              </Row>
              <T muted size={12}>Du {fmtDate(report.weeks[wi].from)} au {fmtDate(report.weeks[wi].to)}. Nb = nombre de fois · Tm = temps consacré. Toutes les rubriques sont facultatives.</T>
            </Card>

            {SECTIONS.map((s, si) => {
              const isOpen = !!open[s.id]
              const n = s.rows.filter((r) => filledNb(report.values[r.id].nb[wi])).length
              return (
                <View key={s.id} style={{ backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 16, overflow: 'hidden' }}>
                  <Pressable onPress={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 62 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: C.blue50, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name={s.icon} color={C.blue} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <T bold>{si + 1}. {s.title}</T>
                      <T muted size={12}>{n}/{s.rows.length} renseigné(s){s.confidential ? ' · confidentiel' : ''}</T>
                    </View>
                    {s.confidential ? (
                      <Pressable onPress={() => setReveal((v) => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel={reveal ? 'Masquer les montants' : 'Afficher les montants'}>
                        <Icon name={reveal ? 'EyeOff' : 'Eye'} size={19} color={C.muted} />
                      </Pressable>
                    ) : null}
                    <Icon name={isOpen ? 'ChevronDown' : 'ChevronRight'} color={C.muted} />
                  </Pressable>
                  {isOpen ? (
                    <View style={{ paddingHorizontal: 14, paddingBottom: 6, borderTopWidth: 1, borderTopColor: C.line }}>
                      {s.confidential ? <T muted size={12} style={{ marginTop: 10 }}>Montants masqués à l'écran, exclus des graphiques et du PDF par défaut.</T> : null}
                      {s.rows.map((r) => <ActivityRow key={r.id} row={{ kind: 'activity', ...r }} report={report} w={wi} setCell={setCell} settings={settings} reveal={reveal} />)}
                    </View>
                  ) : null}
                </View>
              )
            })}

            <Row between>
              <Button variant="secondary" icon="ChevronLeft" disabled={wi === 0} onPress={() => setTab(`w${wi - 1}`)}>Semaine {wi}</Button>
              <Button variant="secondary" onPress={() => setTab(wi === 3 ? 'recap' : `w${wi + 1}`)}>{wi === 3 ? 'Voir les totaux' : `Semaine ${wi + 2}`}</Button>
            </Row>
          </>
        ) : null}

        {tab === 'recap' ? (
          <View style={{ gap: 8 }}>
            <T muted size={13}>Totaux calculés automatiquement à partir des quatre semaines (Tm en minutes, sauf mention (h)). Faites défiler horizontalement.</T>
            <Recap report={report} settings={settings} reveal={reveal} />
            <Button variant="ghost" size="sm" icon={reveal ? 'EyeOff' : 'Eye'} onPress={() => setReveal((v) => !v)}>{reveal ? 'Masquer les montants' : 'Afficher les montants'}</Button>
          </View>
        ) : null}

        {tab === 'notes' ? (
          <Card style={{ gap: 14 }}>
            <Field label="Informations spéciales" optional hint="Événements, difficultés, joies du mois…">
              <Input multiline value={report.infosSpeciales} onChangeText={(t) => update((r) => { r.infosSpeciales = t; return r })} />
            </Field>
            <Field label="Besoin de prière" optional>
              <Input multiline value={report.besoinPriere} onChangeText={(t) => update((r) => { r.besoinPriere = t; return r })} />
            </Field>
            <Notice icon="Lock">Votre besoin de prière est confidentiel : il n'apparaît ni sur le tableau de bord, ni dans les graphiques, uniquement sur votre fiche.</Notice>
          </Card>
        ) : null}
      </ScrollView>

      <Row style={{ padding: 10, paddingBottom: 10 + insets.bottom, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line }} gap={8}>
        <View style={{ flex: 1 }}><Button variant="secondary" icon="Save" onPress={saveDraft}>Brouillon</Button></View>
        <View style={{ flex: 1 }}><Button variant="secondary" icon="Eye" onPress={() => setModal('preview')}>Aperçu</Button></View>
        <View style={{ flex: 1 }}>
          {report.status === 'brouillon'
            ? <Button icon="CircleCheck" onPress={tryComplete}>Terminer</Button>
            : <Button variant="gold" icon="Download" onPress={() => setModal('preview')}>PDF</Button>}
        </View>
      </Row>

      {modal === 'preview' ? <PreviewModal visible report={report} onClose={() => setModal(null)} /> : null}

      <Confirm visible={modal === 'complete'} title="Marquer comme complété ?" confirmLabel="Marquer complété"
        message={prog.percent < 100
          ? `Le compte rendu est rempli à ${prog.percent} %. Les cases vides resteront vides sur la fiche. Vous pourrez toujours le modifier ensuite.`
          : 'Toutes les cases sont renseignées. Vous pourrez toujours le modifier ensuite.'}
        onCancel={() => setModal(null)} onConfirm={() => markComplete(false)}>
        {prog.percent < 100 ? <Button variant="secondary" icon="Check" onPress={() => markComplete(true)}>Remplacer les cases vides par 0 et terminer</Button> : null}
      </Confirm>

      <Confirm visible={modal === 'delete'} danger title="Supprimer ce compte rendu ?" confirmLabel="Supprimer définitivement"
        message={`Le compte rendu de ${monthLabel(report.month, report.year)} sera définitivement supprimé de cet appareil. Cette action est irréversible.`}
        onCancel={() => setModal(null)}
        onConfirm={async () => {
          clearTimeout(timer.current); dirty.current = false
          setModal(null)
          await deleteReport(report.id)
          toast('Compte rendu supprimé', 'Trash2')
          router.replace('/comptes-rendus')
        }} />

      {modal === 'info' ? (
        <InfoSheet visible report={report} profile={profile} onClose={() => setModal(null)}
          onSave={(patch) => { update((r) => ({ ...r, ...patch })); setModal(null); toast('Informations mises à jour') }} />
      ) : null}
    </KeyboardAvoidingView>
  )
}
