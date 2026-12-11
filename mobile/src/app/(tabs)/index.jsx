import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import Svg, { Circle, Polygon } from 'react-native-svg'
import { useState } from 'react'
import { useApp } from '../../store'
import Screen from '../../components/Screen'
import {
  Button, DemoPill, Eyebrow, Gradient, Icon, ImageFill, Panel, Progress, SectionHeading, StatCard, StatusBadge, SummaryCard, T, TextLink,
} from '../../components/ui'
import { Legend, LineChart } from '../../components/charts'
import { useStartReport } from '../../components/Shell'
import { CHART_COLORS, C, GRAD, SHADOW } from '../../theme'
import { CHART_METRICS, INDICATORS, MONTHS } from '../../data/rubriques'
import { fmtStamp, indicatorTotals, monthKey, monthShort, progress, rowChartValue } from '../../data/calc'

const LOGO = require('../../../assets/images/logo-cmci.png')
const PHOTOS = {
  priere: require('../../../assets/images/activity-prayer.jpg'),
  meditation: require('../../../assets/images/activity-meditation.jpg'),
  lecture: require('../../../assets/images/activity-bible.jpg'),
  evangelisation: require('../../../assets/images/activity-evangelism.jpg'),
  jeune: require('../../../assets/images/activity-fasting.jpg'),
  reunions: require('../../../assets/images/activity-meetings.jpg'),
}

/** Carte d'accueil : dégradé bleu, cercle lumineux, orbites et logo CMCI (.welcome-card). */
function Welcome({ firstName, hasCurrent }) {
  const start = useStartReport()
  const [box, setBox] = useState({ w: 0, h: 0 })
  return (
    <View style={[{ borderRadius: 19, overflow: 'hidden' }, { boxShadow: '0 15px 40px rgba(28,75,108,0.14)' }]}>
      <Gradient g={GRAD.welcome} style={{ minHeight: 290, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 30 }}
        onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {box.w > 0 && (
          <Svg width={box.w} height={box.h} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
            {/* radial-gradient(circle at 88% 30%, blanc 9 %) */}
            <Circle cx={box.w * 0.88} cy={box.h * 0.3} r={0.18 * Math.hypot(box.w * 0.88, box.h * 0.7)} fill="#fff" fillOpacity={0.09} />
            {/* ::before — bande diagonale du bas */}
            <Polygon points={`0,${box.h} ${box.w},${box.h} ${box.w},${box.h * 0.56 + box.w * 0.106} 0,${box.h * 0.56 + box.w * 0.212}`} fill="#fff" fillOpacity={0.02} />
          </Svg>
        )}

        {/* Orbites + logo (version mobile : en bas à droite, débordant) */}
        <View pointerEvents="none" style={{ position: 'absolute', right: -25, bottom: -55, width: 150, height: 150, borderRadius: 75, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
          <View style={{ position: 'absolute', top: 24, left: 24, right: 24, bottom: 24, borderRadius: 60, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }} />
          <View style={[{ position: 'absolute', top: 24, left: 24, right: 24, bottom: 24, borderRadius: 14, borderWidth: 4, borderColor: 'rgba(255,255,255,0.3)', backgroundColor: '#fff', overflow: 'hidden' }, SHADOW.logo]}>
            <ImageFill source={LOGO} contain accessibilityLabel="Logo CMCI Côte d'Ivoire" />
          </View>
        </View>

        <View style={{ maxWidth: 560 }}>
          <Eyebrow color="rgba(255,255,255,0.7)">Votre espace personnel</Eyebrow>
          <T display w="s" size={26} color="#fff" lh={32} style={{ marginTop: 8, letterSpacing: -0.4 }}>
            Bonjour{firstName ? ` ${firstName}` : ''},
          </T>
          <T size={14} color="rgba(239,246,255,0.82)" lh={22} style={{ marginTop: 8, paddingRight: 8 }}>
            Prenez quelques minutes pour noter votre cheminement de {MONTHS[new Date().getMonth()].toLowerCase()}. Vos données restent sur cet appareil.
          </T>
          <View style={{ marginTop: 22, gap: 11, alignItems: 'flex-start' }}>
            <Button variant="white" icon="Pencil" onPress={start}>{hasCurrent ? 'Continuer mon compte rendu' : 'Remplir mon compte rendu'}</Button>
            <Button variant="glass" iconRight="ChevronRight" onPress={() => router.navigate('/historique')}>Voir mon évolution</Button>
          </View>
        </View>
      </Gradient>
    </View>
  )
}

export default function Dashboard() {
  const { profile, reports } = useApp()
  const now = new Date()
  const y = now.getFullYear(), m = now.getMonth() + 1
  const current = reports.find((r) => r.year === y && r.month === m)
  const sorted = [...reports].sort((a, b) => monthKey(b) - monthKey(a))
  const shown = current || sorted[0]
  const completion = current ? progress(current).percent : 0
  const firstName = String(profile.prenoms || '').trim().split(/\s+/)[0]

  const trendSeries = CHART_METRICS.slice(0, 3).map((s, i) => ({ ...s, color: CHART_COLORS[i] }))
  const trendData = [...reports].sort((a, b) => monthKey(a) - monthKey(b)).slice(-6).map((r) => ({
    label: monthShort(r.month, r.year), full: `${MONTHS[r.month - 1]} ${r.year}`,
    ...Object.fromEntries(trendSeries.map((s) => [s.key, rowChartValue(r, s.key)])),
  }))

  return (
    <Screen>
      <Welcome firstName={firstName} hasCurrent={!!current} />

      <View style={{ gap: 14 }}>
        <SummaryCard icon="CalendarDays" tone="blue" label="Mois en cours" value={`${MONTHS[m - 1]} ${y}`} />
        <SummaryCard icon="FileClock" tone="gold" label="Comptes rendus" value={`${reports.length} enregistré${reports.length > 1 ? 's' : ''}`} />
        <SummaryCard icon="Check" tone="green">
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <T w="m" size={12} color={C.soft}>Complétion du mois</T>
            <T w="b" size={15} color={C.blue}>{completion}%</T>
          </View>
          <View style={{ marginTop: 9 }}><Progress value={completion} /></View>
        </SummaryCard>
      </View>

      <View style={{ gap: 12 }}>
        <SectionHeading eyebrow="Ce mois-ci" title="Aperçu de vos activités" />
        {shown?.demo ? <DemoPill /> : null}
        {shown && shown !== current ? <T size={12.5} color={C.faint}>Dernier compte rendu : {MONTHS[shown.month - 1]} {shown.year}</T> : null}
        {INDICATORS.map((ind) => {
          const t = shown ? indicatorTotals(shown, ind) : { nb: 0, extra: 0 }
          return (
            <StatCard key={ind.id} image={PHOTOS[ind.id]} label={ind.label}
              value={String(t.nb).replace('.', ',')}
              detail={t.extra ? `${ind.detail} · ${t.extra} ${ind.unitExtra}` : ind.detail} />
          )
        })}
      </View>

      <Panel>
        <SectionHeading eyebrow="Tendances" title="Votre évolution récente" right={<TextLink onPress={() => router.navigate('/historique')}>Tout voir</TextLink>} />
        {trendData.length >= 2 ? (
          <>
            <Legend series={trendSeries} style={{ paddingVertical: 12 }} />
            <LineChart data={trendData} series={trendSeries} />
          </>
        ) : (
          <View style={{ alignItems: 'center', paddingVertical: 28, gap: 6 }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#edf4f7', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="TrendingUp" size={24} color="#4d7893" />
            </View>
            <T w="s" size={15} color="#1e293b">Historique insuffisant</T>
            <T size={13} color="#64748b" center>Au moins deux comptes rendus sont nécessaires pour afficher une évolution.</T>
          </View>
        )}
      </Panel>

      <Panel>
        <SectionHeading eyebrow="Accès rapide" title="Fiches récentes" />
        <View style={{ marginTop: 6 }}>
          {sorted.slice(0, 3).map((r, i) => (
            <Pressable key={r.id} onPress={() => router.navigate(`/cr/${r.id}`)} accessibilityRole="button"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderTopColor: '#f1f5f9' }}>
              <View style={{ width: 38, height: 42, borderRadius: 8, backgroundColor: C.blueTile, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="FileText" size={19} color={C.blueIcon} />
              </View>
              <View style={{ flex: 1 }}>
                <T w="s" size={14} color="#334155">{MONTHS[r.month - 1]} {r.year}</T>
                <T size={12} color="#94a3b8">Modifié le {fmtStamp(r.updatedAt)}</T>
              </View>
              <StatusBadge status={r.status} />
            </Pressable>
          ))}
          {!sorted.length ? <T size={13} color={C.muted} style={{ paddingVertical: 12 }}>Aucune fiche pour le moment.</T> : null}
        </View>
        <Button variant="secondary" style={{ marginTop: 14 }} onPress={() => router.navigate('/comptes-rendus')}>Voir toutes mes fiches</Button>
      </Panel>
    </Screen>
  )
}
