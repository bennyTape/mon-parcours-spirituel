import { useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../../store'
import Screen from '../../components/Screen'
import { Button, Card, Chip, Empty, H1, H2, Icon, Notice, Row, Segmented, Select, T } from '../../components/ui'
import { BarChartBox, INDICATOR_COLOR, LineChartBox, SERIES } from '../../components/charts'
import { CHARTABLE_ROWS, INDICATORS, ROW_BY_ID, rowFullLabel } from '../../data/rubriques'
import { formatMinutes, indicatorTotals, monthKey, monthLabel, monthShort, rowTmMinutes, rowTotals, totalTimeMinutes } from '../../data/calc'
import { C } from '../../theme'

const h1 = (min) => Math.round((min / 60) * 10) / 10

function Stat({ icon, value, label }) {
  return (
    <Card style={{ width: '48.5%', gap: 6, padding: 14 }}>
      <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: C.blue50, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={18} color={C.blue} />
      </View>
      <T bold size={21}>{value}</T>
      <T muted size={12.5}>{label}</T>
    </Card>
  )
}

export default function History() {
  const { reports } = useApp()
  const sorted = useMemo(() => [...reports].sort((a, b) => monthKey(a) - monthKey(b)), [reports])
  const keys = useMemo(() => sorted.map(monthKey), [sorted])
  const sig = keys.join(',')

  const [from, setFrom] = useState(keys[0])
  const [to, setTo] = useState(keys[keys.length - 1])
  const [metric, setMetric] = useState('nb')
  const [sel, setSel] = useState(['priere', 'meditation', 'lecture', 'evangelisation', 'reunions'])
  const [cmpMonths, setCmpMonths] = useState(keys.slice(-3))
  const [a, setA] = useState(keys[keys.length - 2])
  const [b, setB] = useState(keys[keys.length - 1])
  const [detail, setDetail] = useState('lecture')
  const [table, setTable] = useState(false)

  // Resynchronise les filtres quand les données changent (chargement, suppression…)
  useEffect(() => {
    setFrom(keys[0]); setTo(keys[keys.length - 1]); setCmpMonths(keys.slice(-3)); setA(keys[keys.length - 2]); setB(keys[keys.length - 1])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])

  if (sorted.length < 2) {
    return (
      <Screen>
        <H1>Historique et graphiques</H1>
        <Card>
          <Empty icon="ChartLine" title="Historique insuffisant"
            text={sorted.length === 0
              ? "Aucun compte rendu enregistré pour l'instant. Les graphiques utilisent uniquement vos données réelles."
              : 'Un seul compte rendu est enregistré. Il en faut au moins deux pour observer une évolution.'}
            action={<Button icon="FilePlus" onPress={() => router.push('/nouveau')}>Remplir un compte rendu</Button>} />
        </Card>
        <Notice icon="Info">Astuce : chargez des données de démonstration depuis les Paramètres pour découvrir les graphiques.</Notice>
      </Screen>
    )
  }

  const lo = Math.min(from ?? keys[0], to ?? keys.at(-1)), hi = Math.max(from ?? keys[0], to ?? keys.at(-1))
  const inRange = sorted.filter((r) => monthKey(r) >= lo && monthKey(r) <= hi)
  const byKey = Object.fromEntries(sorted.map((r) => [monthKey(r), r]))
  const unit = metric === 'nb' ? '' : 'h'
  const val = (r, ind) => { const t = indicatorTotals(r, ind); return metric === 'nb' ? t.nb : h1(t.minutes) }
  const monthOpts = sorted.map((r) => [monthKey(r), monthLabel(r.month, r.year)])
  const toggle = (arr, set, v, max) => set(arr.includes(v) ? arr.filter((x) => x !== v) : max && arr.length >= max ? arr : [...arr, v])

  const selInds = INDICATORS.filter((i) => sel.includes(i.id))
  const lineSeries = selInds.map((i) => ({ key: i.id, name: i.label, color: INDICATOR_COLOR[i.id] }))
  const lineData = inRange.map((r) => ({ label: monthShort(r.month, r.year), ...Object.fromEntries(selInds.map((i) => [i.id, val(r, i)])) }))

  const cmpReports = cmpMonths.filter((k) => byKey[k]).sort().map((k) => byKey[k])
  const barSeries = cmpReports.map((r, i) => ({ key: String(monthKey(r)), name: monthShort(r.month, r.year), color: SERIES[i] }))
  const barData = selInds.map((ind) => ({ label: ind.short, ...Object.fromEntries(cmpReports.map((r) => [String(monthKey(r)), val(r, ind)])) }))

  const totalMin = inRange.reduce((s, r) => s + totalTimeMinutes(r), 0)
  const prayerMin = inRange.reduce((s, r) => s + indicatorTotals(r, INDICATORS[0]).minutes, 0)
  const hasTime = totalMin > 0

  const dRow = ROW_BY_ID[detail]
  const detailNb = inRange.map((r) => ({ label: monthShort(r.month, r.year), nb: rowTotals(r, detail).nb }))
  const detailTm = inRange.map((r) => ({ label: monthShort(r.month, r.year), tm: dRow.tmUnit === 'h' ? rowTotals(r, detail).tm : h1(rowTmMinutes(r, detail)) }))

  const A = byKey[a], B = byKey[b]

  return (
    <Screen>
      <View>
        <H1>Historique et graphiques</H1>
        <T muted size={13.5}>Pour observer vos habitudes au fil des mois — sans note ni jugement.</T>
      </View>

      {sorted.some((r) => r.demo) ? <Notice tone="warn" icon="Database">Les graphiques incluent des données de démonstration.</Notice> : null}

      <Card style={{ gap: 12 }}>
        <Row align="flex-start">
          <View style={{ flex: 1, gap: 4 }}><T size={13} bold>Du</T><Select label="Du" value={lo} onChange={setFrom} options={monthOpts} /></View>
          <View style={{ flex: 1, gap: 4 }}><T size={13} bold>Au</T><Select label="Au" value={hi} onChange={setTo} options={monthOpts} /></View>
        </Row>
        <View style={{ gap: 6 }}>
          <T size={13} bold>Mesure</T>
          <Segmented value={metric} onChange={setMetric} options={[['nb', 'Nombre (Nb)'], ['tm', 'Temps (heures)']]} />
        </View>
        <T size={13} bold>Rubriques affichées</T>
        <Row wrap gap={8}>
          {INDICATORS.map((i) => <Chip key={i.id} on={sel.includes(i.id)} color={INDICATOR_COLOR[i.id]} onPress={() => toggle(sel, setSel, i.id)}>{i.label}</Chip>)}
        </Row>
      </Card>

      <Row wrap gap={10} style={{ justifyContent: 'space-between' }}>
        <Stat icon="Clock" value={hasTime ? formatMinutes(totalMin) : '—'} label="Temps total consacré (hors sommeil)" />
        <Stat icon="Calendar" value={hasTime ? formatMinutes(totalMin / inRange.length) : '—'} label={`Moyenne par mois · ${inRange.length} mois`} />
        <Stat icon="Heart" value={prayerMin ? formatMinutes(prayerMin) : '—'} label="Temps de prière sur la période" />
      </Row>
      {!hasTime ? <T muted size={12}>Aucun temps (Tm) n'a été renseigné sur cette période.</T> : null}

      <Card style={{ gap: 8 }}>
        <Row between>
          <H2>Évolution mensuelle</H2>
          <Button variant="ghost" size="sm" icon={table ? 'ChartLine' : 'FileText'} onPress={() => setTable((v) => !v)}>{table ? 'Graphique' : 'Tableau'}</Button>
        </Row>
        <T muted size={12}>{metric === 'nb' ? 'Nombre de fois par mois' : 'Temps consacré par mois, en heures'}</T>
        {selInds.length === 0 ? <Empty icon="ChartLine" title="Aucune rubrique sélectionnée" />
          : inRange.length < 2 ? <Empty icon="ChartLine" title="Période trop courte" text="Sélectionnez au moins deux mois." />
          : table ? (
            <View>
              <Row style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line }} gap={4}>
                <T bold size={12} style={{ flex: 1.2 }}>Mois</T>
                {selInds.map((i) => <T key={i.id} bold size={11} style={{ flex: 1, textAlign: 'right' }} numberOfLines={1}>{i.short}</T>)}
              </Row>
              {lineData.map((d) => (
                <Row key={d.label} style={{ paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: C.line }} gap={4}>
                  <T size={12.5} style={{ flex: 1.2 }}>{d.label}</T>
                  {selInds.map((i) => <T key={i.id} size={12.5} style={{ flex: 1, textAlign: 'right' }}>{d[i.id]}{unit}</T>)}
                </Row>
              ))}
            </View>
          ) : <LineChartBox data={lineData} series={lineSeries} unit={unit} />}
      </Card>

      <Card style={{ gap: 8 }}>
        <H2>Comparer plusieurs mois</H2>
        <T muted size={12}>Choisissez jusqu'à 4 mois · {metric === 'nb' ? 'nombre de fois' : 'heures'}</T>
        <Row wrap gap={8}>
          {sorted.map((r) => <Chip key={monthKey(r)} on={cmpMonths.includes(monthKey(r))} onPress={() => toggle(cmpMonths, setCmpMonths, monthKey(r), 4)}>{monthShort(r.month, r.year)}</Chip>)}
        </Row>
        {cmpReports.length === 0 || selInds.length === 0
          ? <Empty icon="ChartBar" title="Sélectionnez au moins un mois et une rubrique" />
          : <BarChartBox data={barData} series={barSeries} unit={unit} />}
      </Card>

      <Card style={{ gap: 10 }}>
        <H2>Comparer deux mois</H2>
        <Row><View style={{ flex: 1 }}><Select label="Premier mois" value={a} onChange={setA} options={monthOpts} /></View><View style={{ flex: 1 }}><Select label="Second mois" value={b} onChange={setB} options={monthOpts} /></View></Row>
        {A && B ? (
          <View>
            <Row style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line }} gap={4}>
              <T bold size={11.5} style={{ flex: 2.4 }}>Rubrique (Nb)</T>
              <T bold size={11.5} style={{ flex: 1, textAlign: 'right' }}>{monthShort(A.month, A.year)}</T>
              <T bold size={11.5} style={{ flex: 1, textAlign: 'right' }}>{monthShort(B.month, B.year)}</T>
              <T bold size={11.5} style={{ flex: 0.8, textAlign: 'right' }}>Écart</T>
            </Row>
            {CHARTABLE_ROWS.map((r) => {
              const ta = rowTotals(A, r.id), tb = rowTotals(B, r.id), d = tb.nb - ta.nb
              return (
                <Row key={r.id} style={{ paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: C.line }} gap={4}>
                  <T size={12.5} style={{ flex: 2.4 }}>{r.num}. {rowFullLabel(r)}</T>
                  <T size={12.5} style={{ flex: 1, textAlign: 'right' }}>{ta.nb}</T>
                  <T size={12.5} style={{ flex: 1, textAlign: 'right' }}>{tb.nb}</T>
                  <T size={12.5} muted style={{ flex: 0.8, textAlign: 'right' }}>{d > 0 ? `+${d}` : d}</T>
                </Row>
              )
            })}
          </View>
        ) : null}
      </Card>

      <Card style={{ gap: 10 }}>
        <H2>Vue détaillée par rubrique</H2>
        <Select label="Rubrique" value={detail} onChange={setDetail} options={CHARTABLE_ROWS.map((r) => [r.id, `${r.num}. ${rowFullLabel(r)}`])} />
        <T bold size={13}>Nombre de fois (Nb)</T>
        <LineChartBox data={detailNb} series={[{ key: 'nb', name: 'Nb', color: SERIES[0] }]} height={190} />
        <T bold size={13}>Temps consacré (heures)</T>
        {detailTm.some((d) => d.tm > 0)
          ? <LineChartBox data={detailTm} series={[{ key: 'tm', name: 'Tm', color: SERIES[0] }]} unit="h" height={190} />
          : <Empty icon="Clock" title="Aucun temps renseigné" text="Le temps n'a pas été saisi pour cette rubrique sur la période." />}
      </Card>

      <Notice icon="ShieldCheck">Les dons et les besoins de prière ne figurent jamais dans les graphiques.</Notice>
    </Screen>
  )
}
