import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../../store'
import Screen from '../../components/Screen'
import { Button, Card, Empty, H1, H2, Icon, Notice, Progress, Row, StatusBadge, T } from '../../components/ui'
import { LineChartBox, INDICATOR_COLOR } from '../../components/charts'
import PreviewModal from '../../components/PreviewModal'
import ReportItem from '../../components/ReportItem'
import { INDICATORS } from '../../data/rubriques'
import { formatMinutes, indicatorTotals, monthKey, monthLabel, monthShort, progress } from '../../data/calc'
import { downloadPdf } from '../../pdf/savePdf'
import { C } from '../../theme'

function Stat({ icon, value, unit, label }) {
  return (
    <Card style={{ width: '48.5%', gap: 6, padding: 14 }}>
      <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: C.blue50, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={18} color={C.blue} />
      </View>
      <Row gap={4} align="baseline">
        <T bold size={23}>{value}</T>
        {unit ? <T muted size={13}>{unit}</T> : null}
      </Row>
      <T muted size={12.5}>{label}</T>
    </Card>
  )
}

export default function Dashboard() {
  const { profile, reports, openMonth, settings, toast } = useApp()
  const [preview, setPreview] = useState(null)
  const now = new Date()
  const y = now.getFullYear(), m = now.getMonth() + 1
  const current = reports.find((r) => r.year === y && r.month === m)
  const prog = current ? progress(current) : { percent: 0 }
  const done = reports.filter((r) => r.status !== 'brouillon').length
  const hasDemo = reports.some((r) => r.demo)

  const last6 = [...reports].sort((a, b) => monthKey(a) - monthKey(b)).slice(-6)
  const chartSeries = ['priere', 'lecture', 'reunions'].map((id) => ({ key: id, name: INDICATORS.find((i) => i.id === id).label, color: INDICATOR_COLOR[id] }))
  const chartData = last6.map((r) => ({
    label: monthShort(r.month, r.year),
    ...Object.fromEntries(chartSeries.map((s) => [s.key, indicatorTotals(r, INDICATORS.find((i) => i.id === s.key)).nb])),
  }))
  const hello = profile.prenoms ? `Bonjour, ${profile.prenoms.split(' ')[0]}` : 'Bienvenue'

  return (
    <Screen>
      <Card hero style={{ gap: 14 }}>
        <View>
          <T color="rgba(255,255,255,.8)" size={13.5}>{monthLabel(m, y)}</T>
          <H1 style={{ color: '#fff' }}>{hello}</H1>
          <T color="rgba(255,255,255,.8)" size={13} style={{ marginTop: 4 }}>« Approchez-vous de Dieu, et il s'approchera de vous. » — Jacques 4.8</T>
        </View>
        <View style={{ gap: 6 }}>
          <Row between>
            <T color="#fff" size={13.5}>Compte rendu de {monthLabel(m, y).toLowerCase()}</T>
            <T color="#fff" bold size={13.5}>{prog.percent} %</T>
          </Row>
          <Progress value={prog.percent} onDark />
        </View>
        <View style={{ gap: 8 }}>
          <Button variant="white" icon="Pencil" onPress={() => openMonth(y, m)}>Remplir mon compte rendu</Button>
          <Button variant="light" icon="ChartLine" onPress={() => router.push('/historique')}>Consulter mon historique</Button>
        </View>
      </Card>

      {hasDemo ? <Notice tone="warn" icon="Database">Des données de démonstration sont affichées (marquées « Démo »). Supprimez-les depuis les Paramètres.</Notice> : null}

      <Row wrap gap={10} style={{ justifyContent: 'space-between' }}>
        <Stat icon="Files" value={done} unit={`/ ${reports.length}`} label="Comptes rendus complétés" />
        <Stat icon="CircleCheck" value={`${prog.percent} %`} label="Complétion du mois en cours" />
        <Stat icon="FileDown" value={reports.filter((r) => r.downloadedAt).length} label="Fiches téléchargées" />
      </Row>

      <Row between>
        <H2>Activités de {monthLabel(m, y).toLowerCase()}</H2>
        {current ? <StatusBadge status={current.status} /> : null}
      </Row>
      {current ? (
        <Row wrap gap={10} style={{ justifyContent: 'space-between' }}>
          {INDICATORS.map((ind) => {
            const t = indicatorTotals(current, ind)
            const time = t.minutes ? (ind.id === 'jeune' ? `${Math.round(t.minutes / 60)} h` : formatMinutes(t.minutes)) : ''
            return <Stat key={ind.id} icon={ind.icon} value={t.nb} unit={ind.unitNb} label={`${ind.label}${time ? ` · ${time}` : ''}`} />
          })}
        </Row>
      ) : (
        <Card>
          <Empty icon="Calendar" title="Pas encore de compte rendu ce mois-ci"
            text="Commencez dès maintenant : tout est enregistré automatiquement au fil des semaines."
            action={<Button icon="FilePlus" onPress={() => openMonth(y, m)}>Commencer {monthLabel(m, y)}</Button>} />
        </Card>
      )}

      <H2>Évolution sur les derniers mois</H2>
      <Card>
        {last6.length >= 2 ? (
          <>
            <T muted size={12} style={{ marginBottom: 6 }}>Nombre d'activités par mois (Nb) — prière, chapitres lus, réunions.</T>
            <LineChartBox data={chartData} series={chartSeries} />
          </>
        ) : (
          <Empty icon="ChartLine" title="Historique insuffisant" text="Le graphique apparaîtra dès que deux comptes rendus mensuels seront enregistrés. Aucune donnée n'est inventée." />
        )}
      </Card>

      <Row between>
        <H2>Fiches récentes</H2>
        {reports.length > 0 ? <Button variant="ghost" size="sm" onPress={() => router.push('/comptes-rendus')}>Tout voir</Button> : null}
      </Row>
      <Card style={{ padding: 0 }}>
        {reports.length === 0 ? (
          <Empty icon="Files" title="Aucune fiche enregistrée" text="Vos comptes rendus et fiches téléchargées apparaîtront ici." />
        ) : (
          reports.slice(0, 3).map((r, i, a) => <ReportItem key={r.id} r={r} compact last={i === a.length - 1} onPreview={setPreview} />)
        )}
      </Card>

      <Button variant="secondary" size="sm" icon="FileDown"
        onPress={() => downloadPdf(null, { blank: true, devise: settings.devise }).catch((e) => toast(e.message, 'CircleAlert'))}>
        Télécharger une fiche vierge
      </Button>

      {preview ? <PreviewModal visible report={preview} onClose={() => setPreview(null)} /> : null}
    </Screen>
  )
}
