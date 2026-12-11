import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { useApp } from '../../store'
import Screen from '../../components/Screen'
import { Chip, DemoPill, Empty, Icon, Notice, PageTitle, Panel, Row, SectionHeading, Select, SummaryCard, T } from '../../components/ui'
import { BarChart, LineChart, TimeBars } from '../../components/charts'
import { CHART_METRICS, CHARTABLE_ROWS, MONTHS, ROW_BY_ID, SHORT_LABEL } from '../../data/rubriques'
import { monthKey, monthShort, rowChartValue, rowHasActivity, rowInput, rowTmMinutes, totalTimeMinutes } from '../../data/calc'
import { C, CHART_COLORS } from '../../theme'

const hm = (min) => `${Math.floor(min / 60)} h ${Math.round(min % 60)} min`
// Rubriques dont on saisit un temps (la lecture biblique se compte en chapitres).
const TIME_ROWS = ['priere_seul', 'priere_autres', 'meditation', 'evangelisation', 'reunion_prieres']
// Ce que mesure la colonne, selon le mode de saisie de la rubrique.
const barUnit = (row) => ({ hm: 'Heures', nb_only: `Nombre de ${row.nbHint || 'fois'}`, litterature: 'Nombre de livres', evangelisation: 'Nombre de sorties', jeune_durations: 'Nombre de jeûnes' }[rowInput(row)] || 'Nombre de fois')
const COLOR = Object.fromEntries(CHART_METRICS.map((m, i) => [m.key, CHART_COLORS[i]]))

export default function History() {
  const { reports } = useApp()
  const nowY = new Date().getFullYear()
  const years = useMemo(() => {
    const min = Math.min(nowY, ...reports.map((r) => r.year))
    return Array.from({ length: nowY - min + 1 }, (_, i) => min + i)
  }, [reports, nowY])
  const [fromYear, setFromYear] = useState(null)
  const from = fromYear ?? years[0]
  const [selected, setSelected] = useState(CHART_METRICS.slice(0, 3).map((m) => m.key))
  const [barRow, setBarRow] = useState('meditation')

  const filtered = useMemo(() => reports.filter((r) => r.year >= from).sort((a, b) => monthKey(a) - monthKey(b)), [reports, from])
  const totalMin = filtered.reduce((a, r) => a + totalTimeMinutes(r), 0)
  const followed = CHARTABLE_ROWS.filter((row) => filtered.some((r) => rowHasActivity(r, row))).length
  const hasDemo = filtered.some((r) => r.demo)

  const toggle = (k) => setSelected((cur) => (cur.includes(k) ? (cur.length > 1 ? cur.filter((x) => x !== k) : cur) : [...cur.slice(-4), k]))
  const series = CHART_METRICS.filter((m) => selected.includes(m.key)).map((m) => ({ ...m, color: COLOR[m.key] }))
  const lineData = filtered.map((r) => ({
    label: monthShort(r.month, r.year), full: `${MONTHS[r.month - 1]} ${r.year}`,
    ...Object.fromEntries(series.map((s) => [s.key, rowChartValue(r, s.key)])),
  }))
  const barData = filtered.slice(-6).map((r) => ({ label: monthShort(r.month, r.year).split(' ')[0], value: rowChartValue(r, barRow) }))
  const timeItems = TIME_ROWS.map((k) => ({ key: k, label: SHORT_LABEL[k], minutes: filtered.reduce((a, r) => a + rowTmMinutes(r, k), 0) }))

  return (
    <Screen>
      <PageTitle eyebrow="Observer sans juger" title="Historique & évolution" desc="Ces graphiques reflètent uniquement les activités que vous avez enregistrées.">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: C.greenNote, alignSelf: 'flex-start', marginTop: 10 }}>
          <Icon name="ShieldCheck" size={18} color={C.greenText} />
          <View>
            <T w="s" size={12} color={C.greenText} lh={16}>Données privées</T>
            <T size={11} color="#75958c" lh={15}>Visibles par vous uniquement</T>
          </View>
        </View>
      </PageTitle>

      {/* Période (.filter-bar) */}
      <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 13, padding: 12, backgroundColor: '#fff', gap: 10 }}>
        <Row gap={8}>
          <Icon name="CalendarDays" size={18} color="#475569" />
          <T w="m" size={14} color="#475569">Période</T>
        </Row>
        <Select label="Période" value={from} onChange={setFromYear} options={years.map((y) => [y, `Depuis ${y}`])} />
        <T size={12} color="#94a3b8">{filtered.length} mois avec des données</T>
      </View>

      {hasDemo ? <DemoPill>Les graphiques incluent des données de démonstration</DemoPill> : null}

      <View style={{ gap: 14 }}>
        <SummaryCard icon="FileText" tone="blue" label="Mois suivis" value={String(filtered.length)} />
        <SummaryCard icon="Clock3" tone="gold" label="Temps total renseigné (hors sommeil)" value={hm(totalMin)} />
        <SummaryCard icon="Activity" tone="green" label="Rubriques suivies" value={String(followed)} />
      </View>

      <Panel>
        <SectionHeading eyebrow="Graphique linéaire" title="Évolution mensuelle par rubrique" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 16, marginBottom: 8 }}>
          {CHART_METRICS.map((m) => (
            <Chip key={m.key} active={selected.includes(m.key)} onPress={() => toggle(m.key)} dot={COLOR[m.key]} check>{m.name}</Chip>
          ))}
        </View>
        {filtered.length >= 2 ? <LineChart data={lineData} series={series} /> : (
          <Empty icon="TrendingUp" title="Historique insuffisant" text="Au moins deux comptes rendus sont nécessaires pour afficher une évolution." />
        )}
        <Row gap={6} style={{ borderTopWidth: 1, borderTopColor: C.lineSoft, marginTop: 6, paddingTop: 11 }}>
          <Icon name="Info" size={14} color="#89979e" />
          <T size={11.5} color="#89979e" style={{ flex: 1 }}>Les courbes affichent le nombre d'activités, jamais le temps consacré. Touchez un mois pour voir ses valeurs.</T>
        </Row>
      </Panel>

      <Panel>
        <SectionHeading eyebrow="Comparaison" title="Activité entre les mois" />
        <View style={{ marginTop: 12 }}>
          <Select compact label="Rubrique comparée" value={barRow} onChange={setBarRow} options={CHARTABLE_ROWS.map((r) => [r.id, SHORT_LABEL[r.id] || r.label])} />
        </View>
        {filtered.length ? <BarChart data={barData} /> : <T size={13} color={C.muted} style={{ marginTop: 16 }}>Aucune donnée sur cette période.</T>}
        <T size={11.5} color="#89979e" style={{ marginTop: 12 }}>{barUnit(ROW_BY_ID[barRow])}, sur les {Math.min(6, filtered.length)} derniers mois de la période.</T>
      </Panel>

      <Panel>
        <SectionHeading eyebrow="Détail" title="Temps consacré" />
        <TimeBars items={timeItems} />
      </Panel>

      <Notice tone="gold" icon="HandHeart">
        <T size={12.5} color={C.goldNote} lh={20}>
          <T w="b" size={12.5} color={C.goldNote}>Un outil d'observation, pas d'évaluation. </T>
          Votre évolution vous aide à observer vos habitudes personnelles. Elle n'attribue aucune note à votre foi ou à votre valeur spirituelle. Les dons et les sujets de prière n'apparaissent jamais ici.
        </T>
      </Notice>
    </Screen>
  )
}
