import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../store'
import { Button, Empty, Icon, Notice } from '../components/ui'
import { LineChartBox, BarChartBox, INDICATOR_COLOR, SERIES } from '../components/charts'
import { INDICATORS, CHARTABLE_ROWS, rowFullLabel, ROW_BY_ID } from '../data/rubriques'
import { monthKey, monthLabel, monthShort, indicatorTotals, rowTotals, rowTmMinutes, totalTimeMinutes, formatMinutes } from '../data/calc'

const h1 = (min) => Math.round((min / 60) * 10) / 10

function Seg({ value, onChange, options }) {
  return (
    <div className="seg" role="group">
      {options.map(([v, l]) => (
        <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)} aria-pressed={value === v}>{l}</button>
      ))}
    </div>
  )
}

export default function History() {
  const { reports, navigate } = useApp()
  const sorted = useMemo(() => [...reports].sort((a, b) => monthKey(a) - monthKey(b)), [reports])
  const keys = sorted.map(monthKey)

  const [from, setFrom] = useState(keys[0])
  const [to, setTo] = useState(keys[keys.length - 1])
  const [metric, setMetric] = useState('nb')
  const [sel, setSel] = useState(['priere', 'meditation', 'lecture', 'evangelisation', 'reunions'])
  const [cmpMonths, setCmpMonths] = useState(keys.slice(-3))
  const [a, setA] = useState(keys[keys.length - 2])
  const [b, setB] = useState(keys[keys.length - 1])
  const [detail, setDetail] = useState('lecture')
  const [showTable, setShowTable] = useState(false)
  const sig = keys.join(',')
  useEffect(() => {
    setFrom(keys[0]); setTo(keys[keys.length - 1]); setCmpMonths(keys.slice(-3))
    setA(keys[keys.length - 2]); setB(keys[keys.length - 1])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])

  if (sorted.length < 2) {
    return (
      <div className="stack">
        <h1>Historique et graphiques</h1>
        <div className="card">
          <Empty icon="ChartLine" title="Historique insuffisant"
            text={sorted.length === 0
              ? 'Aucun compte rendu enregistré pour l\'instant. Les graphiques utilisent uniquement vos données réelles.'
              : 'Un seul compte rendu est enregistré. Il en faut au moins deux pour observer une évolution.'}
            action={<Button icon="FilePlus" onClick={() => navigate('/nouveau')}>Remplir un compte rendu</Button>} />
        </div>
        <Notice icon="Info">Astuce : vous pouvez charger des données de démonstration depuis les Paramètres pour découvrir les graphiques.</Notice>
      </div>
    )
  }

  const lo = Math.min(from ?? keys[0], to ?? keys.at(-1)), hi = Math.max(from ?? keys[0], to ?? keys.at(-1))
  const inRange = sorted.filter((r) => monthKey(r) >= lo && monthKey(r) <= hi)
  const byKey = Object.fromEntries(sorted.map((r) => [monthKey(r), r]))
  const unit = metric === 'nb' ? '' : 'h'
  const val = (r, ind) => { const t = indicatorTotals(r, ind); return metric === 'nb' ? t.nb : h1(t.minutes) }

  const selInds = INDICATORS.filter((i) => sel.includes(i.id))
  const lineSeries = selInds.map((i) => ({ key: i.id, name: i.label, color: INDICATOR_COLOR[i.id] }))
  const lineData = inRange.map((r) => ({ label: monthShort(r.month, r.year), ...Object.fromEntries(selInds.map((i) => [i.id, val(r, i)])) }))

  const cmpReports = cmpMonths.filter((k) => byKey[k]).sort().map((k) => byKey[k])
  const barSeries = cmpReports.map((r, i) => ({ key: String(monthKey(r)), name: monthLabel(r.month, r.year), color: SERIES[i] }))
  const barData = selInds.map((ind) => ({ label: ind.short, ...Object.fromEntries(cmpReports.map((r) => [String(monthKey(r)), val(r, ind)])) }))

  const totalMin = inRange.reduce((s, r) => s + totalTimeMinutes(r), 0)
  const prayerMin = inRange.reduce((s, r) => s + indicatorTotals(r, INDICATORS[0]).minutes, 0)
  const hasTime = totalMin > 0

  const dRow = ROW_BY_ID[detail]
  const detailNb = inRange.map((r) => ({ label: monthShort(r.month, r.year), nb: rowTotals(r, detail).nb }))
  const detailTm = inRange.map((r) => ({ label: monthShort(r.month, r.year), tm: dRow.tmUnit === 'h' ? rowTotals(r, detail).tm : h1(rowTmMinutes(r, detail)) }))

  const A = byKey[a], B = byKey[b]
  const toggle = (arr, set, v, max) => set(arr.includes(v) ? arr.filter((x) => x !== v) : max && arr.length >= max ? arr : [...arr, v])
  const monthOpt = sorted.map((r) => <option key={monthKey(r)} value={monthKey(r)}>{monthLabel(r.month, r.year)}{r.demo ? ' (démo)' : ''}</option>)

  return (
    <div className="stack">
      <div>
        <h1>Historique et graphiques</h1>
        <p className="muted">Pour observer vos habitudes au fil des mois — sans note ni jugement.</p>
      </div>

      {sorted.some((r) => r.demo) && <Notice tone="warn" icon="Database">Les graphiques incluent des données de démonstration.</Notice>}

      {/* Filtres */}
      <div className="card stack-sm">
        <div className="grid grid-2">
          <div className="field"><label htmlFor="hf">Du</label><select id="hf" className="select" value={lo} onChange={(e) => setFrom(+e.target.value)}>{monthOpt}</select></div>
          <div className="field"><label htmlFor="ht">Au</label><select id="ht" className="select" value={hi} onChange={(e) => setTo(+e.target.value)}>{monthOpt}</select></div>
        </div>
        <div className="row wrap between">
          <span className="label">Mesure</span>
          <Seg value={metric} onChange={setMetric} options={[['nb', 'Nombre (Nb)'], ['tm', 'Temps (heures)']]} />
        </div>
        <span className="label">Rubriques affichées</span>
        <div className="chips">
          {INDICATORS.map((i) => (
            <button key={i.id} className={`chip ${sel.includes(i.id) ? 'on' : ''}`} onClick={() => toggle(sel, setSel, i.id)} aria-pressed={sel.includes(i.id)}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: INDICATOR_COLOR[i.id] }} />{i.label}
            </button>
          ))}
        </div>
      </div>

      {/* Indicateurs de temps */}
      <div className="grid grid-3">
        <div className="card stat">
          <span className="ico"><Icon name="Clock" size={18} /></span>
          <span className="val">{hasTime ? formatMinutes(totalMin) : '—'}</span>
          <span className="lbl">Temps total consacré (hors sommeil)</span>
        </div>
        <div className="card stat">
          <span className="ico"><Icon name="Calendar" size={18} /></span>
          <span className="val">{hasTime ? formatMinutes(totalMin / inRange.length) : '—'}</span>
          <span className="lbl">Moyenne par mois · {inRange.length} mois</span>
        </div>
        <div className="card stat">
          <span className="ico"><Icon name="Heart" size={18} /></span>
          <span className="val">{prayerMin ? formatMinutes(prayerMin) : '—'}</span>
          <span className="lbl">Temps de prière sur la période</span>
        </div>
      </div>
      {!hasTime && <p className="xs muted">Aucun temps (Tm) n'a été renseigné sur cette période.</p>}

      {/* Évolution */}
      <div className="card stack-sm">
        <div className="row between wrap">
          <h2>Évolution mensuelle</h2>
          <Button variant="ghost" size="sm" icon={showTable ? 'ChartLine' : 'FileText'} onClick={() => setShowTable((v) => !v)}>
            {showTable ? 'Voir le graphique' : 'Voir en tableau'}
          </Button>
        </div>
        <p className="xs muted">{metric === 'nb' ? 'Nombre de fois par mois' : 'Temps consacré par mois, en heures'}</p>
        {selInds.length === 0 ? <Empty icon="Filter" title="Aucune rubrique sélectionnée" /> : inRange.length < 2 ? (
          <Empty icon="ChartLine" title="Période trop courte" text="Sélectionnez au moins deux mois." />
        ) : showTable ? (
          <div className="tablewrap">
            <table className="t">
              <thead><tr><th>Mois</th>{selInds.map((i) => <th key={i.id}>{i.label}</th>)}</tr></thead>
              <tbody>{lineData.map((d) => <tr key={d.label}><td>{d.label}</td>{selInds.map((i) => <td key={i.id}>{d[i.id]}{unit && ` ${unit}`}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : <LineChartBox data={lineData} series={lineSeries} unit={unit} />}
      </div>

      {/* Comparaison barres */}
      <div className="card stack-sm">
        <h2>Comparer plusieurs mois</h2>
        <p className="xs muted">Choisissez jusqu'à 4 mois · {metric === 'nb' ? 'nombre de fois' : 'heures'}</p>
        <div className="chips">
          {sorted.map((r) => {
            const k = monthKey(r)
            return <button key={k} className={`chip ${cmpMonths.includes(k) ? 'on' : ''}`} onClick={() => toggle(cmpMonths, setCmpMonths, k, 4)}>{monthShort(r.month, r.year)}</button>
          })}
        </div>
        {cmpReports.length === 0 || selInds.length === 0
          ? <Empty icon="ChartBar" title="Sélectionnez au moins un mois et une rubrique" />
          : <BarChartBox data={barData} series={barSeries} unit={unit} />}
      </div>

      {/* Comparer deux mois */}
      <div className="card stack-sm">
        <h2>Comparer deux mois</h2>
        <div className="grid grid-2">
          <select className="select" value={a} onChange={(e) => setA(+e.target.value)} aria-label="Premier mois">{monthOpt}</select>
          <select className="select" value={b} onChange={(e) => setB(+e.target.value)} aria-label="Second mois">{monthOpt}</select>
        </div>
        {A && B && (
          <div className="tablewrap">
            <table className="t">
              <thead>
                <tr><th>Rubrique</th><th>{monthShort(A.month, A.year)} Nb</th><th>{monthShort(B.month, B.year)} Nb</th><th>Écart</th><th>{monthShort(A.month, A.year)} Tm</th><th>{monthShort(B.month, B.year)} Tm</th></tr>
              </thead>
              <tbody>
                {CHARTABLE_ROWS.map((r) => {
                  const ta = rowTotals(A, r.id), tb = rowTotals(B, r.id)
                  const d = tb.nb - ta.nb
                  const fm = (t) => (r.tmUnit === 'h' ? `${+t.toFixed(1)} h` : formatMinutes(t))
                  return (
                    <tr key={r.id}>
                      <td><span className="xs muted">{r.num}. </span>{rowFullLabel(r)}</td>
                      <td>{ta.nb}</td><td>{tb.nb}</td>
                      <td className="muted">{d > 0 ? `+${d}` : d}</td>
                      <td>{fm(ta.tm)}</td><td>{fm(tb.tm)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Vue détaillée */}
      <div className="card stack-sm">
        <h2>Vue détaillée par rubrique</h2>
        <select className="select" value={detail} onChange={(e) => setDetail(e.target.value)} aria-label="Rubrique">
          {CHARTABLE_ROWS.map((r) => <option key={r.id} value={r.id}>{r.num}. {rowFullLabel(r)}</option>)}
        </select>
        <div className="grid md-2">
          <div>
            <p className="small bold">Nombre de fois (Nb)</p>
            <LineChartBox data={detailNb} series={[{ key: 'nb', name: 'Nb', color: SERIES[0] }]} height={200} />
          </div>
          <div>
            <p className="small bold">Temps consacré (heures)</p>
            {detailTm.some((d) => d.tm > 0)
              ? <LineChartBox data={detailTm} series={[{ key: 'tm', name: 'Tm', color: SERIES[0] }]} unit="h" height={200} />
              : <Empty icon="Clock" title="Aucun temps renseigné" text="Le temps n'a pas été saisi pour cette rubrique sur la période." />}
          </div>
        </div>
      </div>

      <Notice icon="ShieldCheck">Les dons et les besoins de prière ne figurent jamais dans les graphiques.</Notice>
    </div>
  )
}
