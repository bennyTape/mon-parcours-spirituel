import { useState } from 'react'
import { useApp } from '../store'
import { Button, Empty, Icon, Notice, Progress, StatusBadge } from '../components/ui'
import { LineChartBox, INDICATOR_COLOR } from '../components/charts'
import PreviewModal from '../components/PreviewModal'
import { ReportItem } from './Reports'
import { INDICATORS } from '../data/rubriques'
import { monthLabel, monthShort, progress, indicatorTotals, formatMinutes, monthKey } from '../data/calc'
import { downloadPdf } from '../pdf/generatePdf'

export default function Dashboard() {
  const { profile, reports, openMonth, navigate, settings } = useApp()
  const [preview, setPreview] = useState(null)
  const now = new Date()
  const y = now.getFullYear(), m = now.getMonth() + 1
  const current = reports.find((r) => r.year === y && r.month === m)
  const prog = current ? progress(current) : { percent: 0 }
  const done = reports.filter((r) => r.status !== 'brouillon').length
  const hasDemo = reports.some((r) => r.demo)

  const last6 = [...reports].sort((a, b) => monthKey(a) - monthKey(b)).slice(-6)
  const chartSeries = ['priere', 'lecture', 'reunions'].map((id) => {
    const ind = INDICATORS.find((i) => i.id === id)
    return { key: id, name: ind.label, color: INDICATOR_COLOR[id] }
  })
  const chartData = last6.map((r) => ({
    label: monthShort(r.month, r.year),
    ...Object.fromEntries(chartSeries.map((s) => [s.key, indicatorTotals(r, INDICATORS.find((i) => i.id === s.key)).nb])),
  }))

  const hello = profile.prenoms ? `Bonjour, ${profile.prenoms.split(' ')[0]}` : 'Bienvenue'

  return (
    <div className="stack">
      <div className="card hero stack">
        <div style={{ position: 'relative' }}>
          <p className="muted small">{monthLabel(m, y)}</p>
          <h1 style={{ color: '#fff' }}>{hello}</h1>
          <p className="muted small" style={{ marginTop: 4 }}>« Approchez-vous de Dieu, et il s'approchera de vous. » — Jacques 4.8</p>
        </div>
        <div className="stack-sm" style={{ position: 'relative' }}>
          <div className="row between small">
            <span>Compte rendu de {monthLabel(m, y).toLowerCase()}</span>
            <b>{prog.percent} %</b>
          </div>
          <Progress value={prog.percent} />
          {current && <span className="xs muted">Statut : {current.status === 'brouillon' ? 'brouillon' : current.status === 'complete' ? 'complété' : 'transmis'}</span>}
        </div>
        <div className="row wrap" style={{ position: 'relative' }}>
          <Button variant="white" icon="Pencil" onClick={() => openMonth(y, m)}>Remplir mon compte rendu</Button>
          <Button variant="light" icon="ChartLine" onClick={() => navigate('/historique')}>Consulter mon historique</Button>
        </div>
      </div>

      {hasDemo && (
        <Notice tone="warn" icon="Database">
          Des <b>données de démonstration</b> sont affichées (marquées « Démo »). Supprimez-les depuis les Paramètres.
        </Notice>
      )}

      <div className="grid grid-3">
        <div className="card stat">
          <span className="ico"><Icon name="Files" size={18} /></span>
          <span className="val">{done}<span className="muted small" style={{ fontWeight: 500 }}> / {reports.length}</span></span>
          <span className="lbl">Comptes rendus complétés</span>
        </div>
        <div className="card stat">
          <span className="ico"><Icon name="CircleCheck" size={18} /></span>
          <span className="val">{prog.percent} %</span>
          <span className="lbl">Complétion du mois en cours</span>
        </div>
        <div className="card stat">
          <span className="ico"><Icon name="FileDown" size={18} /></span>
          <span className="val">{reports.filter((r) => r.downloadedAt).length}</span>
          <span className="lbl">Fiches téléchargées</span>
        </div>
      </div>

      <div className="section-title">
        <h2>Activités de {monthLabel(m, y).toLowerCase()}</h2>
        {current && <StatusBadge status={current.status} />}
      </div>
      {current ? (
        <div className="grid grid-3">
          {INDICATORS.map((ind) => {
            const t = indicatorTotals(current, ind)
            return (
              <div className="card stat" key={ind.id}>
                <span className="ico" style={{ background: 'var(--blue-50)', color: 'var(--blue)' }}><Icon name={ind.icon} size={18} /></span>
                <span className="val">{t.nb} <span className="small muted" style={{ fontWeight: 500 }}>{ind.unitNb}</span>
                  {t.extra ? <> · {t.extra} <span className="small muted" style={{ fontWeight: 500 }}>{ind.unitExtra}</span></> : null}
                </span>
                <span className="lbl">{ind.label}</span>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card">
          <Empty icon="Calendar" title="Pas encore de compte rendu ce mois-ci"
            text="Commencez dès maintenant : vous pourrez compléter au fil des semaines, tout est enregistré automatiquement."
            action={<Button icon="FilePlus" onClick={() => openMonth(y, m)}>Commencer {monthLabel(m, y)}</Button>} />
        </div>
      )}

      <div className="section-title"><h2>Évolution sur les derniers mois</h2></div>
      <div className="card">
        {last6.length >= 2 ? (
          <>
            <p className="xs muted" style={{ marginBottom: 8 }}>Nombre d'activités par mois (Nb) — prière, chapitres lus, réunions.</p>
            <LineChartBox data={chartData} series={chartSeries} />
          </>
        ) : (
          <Empty icon="ChartLine" title="Historique insuffisant"
            text="Le graphique apparaîtra dès que deux comptes rendus mensuels seront enregistrés. Aucune donnée n'est inventée." />
        )}
      </div>

      <div className="section-title">
        <h2>Fiches récentes</h2>
        {reports.length > 0 && <Button variant="ghost" size="sm" onClick={() => navigate('/comptes-rendus')}>Tout voir</Button>}
      </div>
      <div className="card" style={{ padding: 0 }}>
        {reports.length === 0 ? (
          <Empty icon="Files" title="Aucune fiche enregistrée" text="Vos comptes rendus et fiches téléchargées apparaîtront ici." />
        ) : (
          reports.slice(0, 3).map((r) => <ReportItem key={r.id} r={r} compact onPreview={setPreview} />)
        )}
      </div>

      <div className="row wrap">
        <Button variant="secondary" size="sm" icon="FileDown" onClick={() => downloadPdf(null, { blank: true, devise: settings.devise }).catch(() => null)}>
          Télécharger une fiche vierge
        </Button>
      </div>

      {preview && <PreviewModal report={preview} onClose={() => setPreview(null)} />}
    </div>
  )
}
