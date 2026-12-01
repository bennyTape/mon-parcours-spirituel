import { useState } from 'react'
import { Text, View } from 'react-native'
import Svg, { Circle, G, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg'
import { C } from '../theme'

// Palette catégorielle validée (séparation daltonisme), ordre fixe : la couleur suit l'entité.
export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17']
export const INDICATOR_COLOR = {
  priere: SERIES[0], meditation: SERIES[1], lecture: SERIES[2], evangelisation: SERIES[3], jeune: SERIES[4], reunions: SERIES[5],
}

function niceScale(max) {
  if (!max || max <= 0) return { top: 4, step: 1 }
  const raw = max / 4
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) || raw
  return { top: Math.ceil(max / step) * step, step }
}

const PAD = { l: 36, r: 22, t: 10, b: 26 }

function Legend({ series }) {
  if (series.length < 2) return null
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6, justifyContent: 'center' }}>
      {series.map((s) => (
        <View key={s.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s.color }} />
          <Text style={{ fontSize: 12, color: C.ink }}>{s.name}</Text>
        </View>
      ))}
    </View>
  )
}

function Axes({ w, h, top, step, labels, unit }) {
  const ticks = []
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v)
  const ih = h - PAD.t - PAD.b
  const y = (v) => PAD.t + ih - (v / top) * ih
  return (
    <>
      {ticks.map((v) => (
        <G key={v}>
          <Line x1={PAD.l} x2={w - PAD.r} y1={y(v)} y2={y(v)} stroke="#eef1f6" strokeWidth={1} />
          <SvgText x={PAD.l - 6} y={y(v) + 4} fontSize={10.5} fill="#8a96ab" textAnchor="end">{`${+v.toFixed(1)}${unit ? '' : ''}`}</SvgText>
        </G>
      ))}
      {labels}
    </>
  )
}

/** series: [{ key, name, color }] ; data: [{ label, [key]: nombre }] */
export function LineChartBox({ data, series, unit = '', height = 240 }) {
  const [w, setW] = useState(0)
  const [sel, setSel] = useState(null)
  const max = Math.max(0, ...data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0)))
  const { top, step } = niceScale(max)
  const ih = height - PAD.t - PAD.b
  const n = data.length
  const x = (i) => PAD.l + (n === 1 ? (w - PAD.l - PAD.r) / 2 : (i * (w - PAD.l - PAD.r)) / (n - 1))
  const y = (v) => PAD.t + ih - (v / top) * ih
  const skip = n > 6 ? Math.ceil(n / 6) : 1
  const cur = sel !== null && data[sel] ? data[sel] : null

  return (
    <View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
        {w > 0 && (
          <Svg width={w} height={height}>
            <Axes
              w={w} h={height} top={top} step={step} unit={unit}
              labels={data.map((d, i) => (i % skip === 0
                ? <SvgText key={i} x={x(i)} y={height - 8} fontSize={10.5} fill="#8a96ab" textAnchor="middle">{d.label}</SvgText> : null))}
            />
            {cur ? <Line x1={x(sel)} x2={x(sel)} y1={PAD.t} y2={PAD.t + ih} stroke="#c9d3e2" strokeDasharray="3 3" /> : null}
            {series.map((s) => (
              <G key={s.key}>
                <Polyline fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round"
                  points={data.map((d, i) => `${x(i)},${y(Number(d[s.key]) || 0)}`).join(' ')} />
                {data.map((d, i) => (
                  <Circle key={i} cx={x(i)} cy={y(Number(d[s.key]) || 0)} r={sel === i ? 5.5 : 4} fill="#fff" stroke={s.color} strokeWidth={2} />
                ))}
              </G>
            ))}
            {data.map((d, i) => (
              <Rect key={i} x={x(i) - Math.max(14, (w - PAD.l - PAD.r) / n / 2)} y={0} width={Math.max(28, (w - PAD.l - PAD.r) / n)} height={height}
                fill="transparent" onPress={() => setSel(sel === i ? null : i)} />
            ))}
          </Svg>
        )}
      </View>
      {cur ? (
        <View style={{ backgroundColor: C.blue50, borderRadius: 10, padding: 8, marginTop: 4, gap: 2 }}>
          <Text style={{ fontWeight: '700', fontSize: 12.5, color: C.blue700 }}>{cur.label}</Text>
          {series.map((s) => (
            <View key={s.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: s.color }} />
              <Text style={{ fontSize: 12.5, color: C.muted, flex: 1 }}>{s.name}</Text>
              <Text style={{ fontSize: 12.5, fontWeight: '700' }}>{`${cur[s.key] ?? '—'}${unit ? ` ${unit}` : ''}`}</Text>
            </View>
          ))}
        </View>
      ) : <Text style={{ fontSize: 11.5, color: C.muted, textAlign: 'center', marginTop: 2 }}>Touchez un mois pour voir les valeurs</Text>}
      <Legend series={series} />
    </View>
  )
}

/** Barres groupées : data: [{ label, [key]: nombre }] ; une barre par série dans chaque groupe. */
export function BarChartBox({ data, series, unit = '', height = 260 }) {
  const [w, setW] = useState(0)
  const [sel, setSel] = useState(null)
  const max = Math.max(0, ...data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0)))
  const { top, step } = niceScale(max)
  const ih = height - PAD.t - PAD.b
  const gw = (w - PAD.l - PAD.r) / Math.max(1, data.length)
  const bw = Math.max(6, Math.min(22, (gw * 0.78) / Math.max(1, series.length) - 2))
  const y = (v) => PAD.t + ih - (v / top) * ih
  const cur = sel !== null && data[sel] ? data[sel] : null

  return (
    <View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
        {w > 0 && (
          <Svg width={w} height={height}>
            <Axes
              w={w} h={height} top={top} step={step} unit={unit}
              labels={data.map((d, i) => (
                <SvgText key={i} x={PAD.l + gw * i + gw / 2} y={height - 8} fontSize={10} fill="#8a96ab" textAnchor="middle">{d.label}</SvgText>
              ))}
            />
            {data.map((d, i) => {
              const total = series.length * (bw + 2) - 2
              const x0 = PAD.l + gw * i + (gw - total) / 2
              return (
                <G key={i}>
                  {series.map((s, j) => {
                    const v = Number(d[s.key]) || 0
                    const hh = Math.max(v > 0 ? 2 : 0, (v / top) * ih)
                    return <Rect key={s.key} x={x0 + j * (bw + 2)} y={PAD.t + ih - hh} width={bw} height={hh} rx={3} fill={s.color} />
                  })}
                  <Rect x={PAD.l + gw * i} y={0} width={gw} height={height} fill="transparent" onPress={() => setSel(sel === i ? null : i)} />
                </G>
              )
            })}
          </Svg>
        )}
      </View>
      {cur ? (
        <View style={{ backgroundColor: C.blue50, borderRadius: 10, padding: 8, marginTop: 4, gap: 2 }}>
          <Text style={{ fontWeight: '700', fontSize: 12.5, color: C.blue700 }}>{cur.label}</Text>
          {series.map((s) => (
            <View key={s.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: s.color }} />
              <Text style={{ fontSize: 12.5, color: C.muted, flex: 1 }}>{s.name}</Text>
              <Text style={{ fontSize: 12.5, fontWeight: '700' }}>{`${cur[s.key] ?? '—'}${unit ? ` ${unit}` : ''}`}</Text>
            </View>
          ))}
        </View>
      ) : <Text style={{ fontSize: 11.5, color: C.muted, textAlign: 'center', marginTop: 2 }}>Touchez un groupe pour voir les valeurs</Text>}
      <Legend series={series} />
    </View>
  )
}
