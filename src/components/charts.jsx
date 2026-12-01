import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'

// Palette catégorielle validée (contraste daltonisme) — ordre fixe, couleur liée à l'entité.
export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17']
export const INDICATOR_COLOR = {
  priere: SERIES[0], meditation: SERIES[1], lecture: SERIES[2], evangelisation: SERIES[3], jeune: SERIES[4], reunions: SERIES[5],
}

const axis = { stroke: '#9aa6b8', fontSize: 12, tickLine: false, axisLine: { stroke: '#e3e9f2' } }

function Tip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#fff', border: '1px solid #e3e9f2', borderRadius: 10, padding: '8px 12px', boxShadow: '0 6px 18px rgba(0,0,0,.08)', fontSize: 13 }}>
      <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: p.color }} />
          <span style={{ color: '#64708a' }}>{p.name}</span>
          <b style={{ marginLeft: 'auto' }}>{p.value === null ? '—' : `${p.value}${unit ? ` ${unit}` : ''}`}</b>
        </div>
      ))}
    </div>
  )
}

/** series: [{ key, name, color }] ; data: [{ label, [key]: number }] */
export function LineChartBox({ data, series, unit, height = 260 }) {
  return (
    <div className="chartbox" style={{ height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
          <CartesianGrid stroke="#eef1f6" vertical={false} />
          <XAxis dataKey="label" {...axis} />
          <YAxis {...axis} allowDecimals={false} width={48} />
          <Tooltip content={<Tip unit={unit} />} cursor={{ stroke: '#c9d3e2', strokeDasharray: '3 3' }} />
          {series.length > 1 && <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: 12, color: '#1f2937' }} />}
          {series.map((s) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2}
              dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }} connectNulls={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function BarChartBox({ data, series, unit, height = 280 }) {
  return (
    <div className="chartbox" style={{ height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 12, left: -14, bottom: 0 }} barGap={2} barCategoryGap="22%">
          <CartesianGrid stroke="#eef1f6" vertical={false} />
          <XAxis dataKey="label" {...axis} interval={0} fontSize={11} />
          <YAxis {...axis} allowDecimals={false} width={48} />
          <Tooltip content={<Tip unit={unit} />} cursor={{ fill: 'rgba(47,94,160,.06)' }} />
          {series.length > 1 && <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: 12, color: '#1f2937' }} />}
          {series.map((s) => (
            <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={28} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
