import { useState } from 'react'
import { View } from 'react-native'
import Svg, { Circle, G, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg'
import { Gradient, T } from './ui'
import { C, CHART_COLORS, F, GRAD, SHADOW } from '../theme'
import { formatMinutes } from '../data/calc'

export { CHART_COLORS }

const PAD = { l: 34, r: 16, t: 16, b: 30 }

/**
 * Courbes mensuelles (maquette : grille pointillée, traits 2,5 px, points blancs).
 * data : [{ label, [clé]: nombre }] — series : [{ key, name, color }].
 * Toucher un mois affiche ses valeurs.
 */
export function LineChart({ data, series, height = 230 }) {
  const [w, setW] = useState(0)
  const [sel, setSel] = useState(null)
  // Échelle « ronde » : 4 intervalles égaux à valeurs entières (1, 2, 5, 10, 20, 25, 50…).
  const raw = Math.max(4, ...data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0)))
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((st) => st * 4 >= raw) || Math.ceil(raw / 4)
  const max = step * 4
  const ih = height - PAD.t - PAD.b
  const n = data.length
  const x = (i) => PAD.l + (n === 1 ? (w - PAD.l - PAD.r) / 2 : (i * (w - PAD.l - PAD.r)) / (n - 1))
  const y = (v) => PAD.t + ih - ((Number(v) || 0) / max) * ih
  const cur = sel != null ? data[sel] : null
  const every = Math.max(1, Math.ceil(n / 6))

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityRole="image"
      accessibilityLabel={`Évolution mensuelle : ${series.map((s) => s.name).join(', ')}`}>
      {w > 0 && (
        <Svg width={w} height={height}>
          {[0, 0.25, 0.5, 0.75, 1].map((p) => (
            <G key={p}>
              <Line x1={PAD.l} x2={w - PAD.r} y1={y(max * p)} y2={y(max * p)} stroke="#E8EEF1" strokeDasharray="3 4" />
              <SvgText x={PAD.l - 8} y={y(max * p) + 4} fontSize={10.5} fill="#82919B" textAnchor="end" fontFamily={F.r}>{Math.round(max * p)}</SvgText>
            </G>
          ))}
          {data.map((d, i) => (i % every === 0 || i === n - 1 ? (
            <SvgText key={i} x={x(i)} y={height - 9} fontSize={10.5} fill="#667985" textAnchor={i === 0 && n > 1 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle'} fontFamily={F.r}>{d.label}</SvgText>
          ) : null))}
          {cur ? <Line x1={x(sel)} x2={x(sel)} y1={PAD.t} y2={PAD.t + ih} stroke="#c9d6de" strokeDasharray="3 3" /> : null}
          {series.map((s) => (
            <G key={s.key}>
              {n > 1 ? <Polyline points={data.map((d, i) => `${x(i)},${y(d[s.key])}`).join(' ')} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" /> : null}
              {data.map((d, i) => <Circle key={i} cx={x(i)} cy={y(d[s.key])} r={sel === i ? 5.5 : 4} fill="#fff" stroke={s.color} strokeWidth={2.5} />)}
            </G>
          ))}
          {data.map((_, i) => (
            <Rect key={i} x={x(i) - Math.max(16, (w - PAD.l - PAD.r) / Math.max(1, n - 1) / 2)} y={0}
              width={Math.max(32, (w - PAD.l - PAD.r) / Math.max(1, n - 1))} height={height} fill="transparent"
              onPress={() => setSel(sel === i ? null : i)} />
          ))}
        </Svg>
      )}
      {cur ? (
        <View style={[{ alignSelf: 'center', marginTop: 4, backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 8, gap: 3, minWidth: 180 }, SHADOW.raised]}>
          <T w="b" size={12.5} color={C.heading}>{cur.full || cur.label}</T>
          {series.map((s) => (
            <View key={s.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: s.color }} />
              <T size={12.5} color={C.body} style={{ flex: 1 }}>{s.name}</T>
              <T w="b" size={12.5} color={C.strong}>{cur[s.key] ?? 0}</T>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}

/** Légende (.legend) : pastille de couleur + nom. */
export function Legend({ series, style }) {
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 6 }, style]}>
      {series.map((s) => (
        <View key={s.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: s.color }} />
          <T size={12} color="#72848e">{s.name}</T>
        </View>
      ))}
    </View>
  )
}

/** Colonnes (.bar-column) : valeur au-dessus, dégradé bleu, mois en dessous. data : [{ label, value }]. */
export function BarChart({ data, height = 150 }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 4, paddingTop: 20 }} accessibilityRole="image"
      accessibilityLabel={data.map((d) => `${d.label} : ${d.value}`).join(', ')}>
      {data.map((d, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 7 }}>
          <T w="s" size={12.5} color="#475569">{d.value}</T>
          <Gradient g={GRAD.bar} style={[{ width: '68%', maxWidth: 48, height: Math.max(5, (d.value / max) * height), borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 }, SHADOW.button]} />
          <T size={11} color="#64748b" numberOfLines={1}>{d.label}</T>
        </View>
      ))}
    </View>
  )
}

/** Barres horizontales du temps consacré (.mini-track). items : [{ key, label, minutes }]. */
export function TimeBars({ items }) {
  const max = Math.max(1, ...items.map((i) => i.minutes))
  return (
    <View style={{ gap: 17, marginTop: 18 }}>
      {items.map((it) => (
        <View key={it.key}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <T w="m" size={13} color="#475569">{it.label}</T>
            <T w="b" size={13} color="#334155">{formatMinutes(it.minutes)}</T>
          </View>
          <View style={{ height: 7, borderRadius: 10, backgroundColor: '#ecf1f3', overflow: 'hidden' }}>
            {it.minutes > 0 ? <Gradient g={GRAD.time} style={{ width: `${(it.minutes / max) * 100}%`, height: '100%', borderRadius: 10 }} /> : null}
          </View>
        </View>
      ))}
    </View>
  )
}

