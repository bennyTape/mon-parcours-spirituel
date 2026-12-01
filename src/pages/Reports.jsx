import { useMemo, useState } from 'react'
import { useApp } from '../store'
import { Button, Confirm, Empty, Icon, IconButton, Notice, Progress, StatusBadge } from '../components/ui'
import PreviewModal from '../components/PreviewModal'
import { STATUS } from '../data/rubriques'
import { monthLabel, monthShort, progress, missingRequired } from '../data/calc'
import { downloadPdf } from '../pdf/generatePdf'

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function ReportItem({ r, onPreview, onDelete, onTransmit, compact }) {
  const { navigate, settings } = useApp()
  const prog = progress(r)
  return (
    <div className="listitem">
      <div className="mo"><b>{monthShort(r.month, r.year).split(' ')[0].replace('.', '')}</b><span>{r.year}</span></div>
      <button className="grow" style={{ border: 0, background: 'none', textAlign: 'left', padding: 0 }} onClick={() => navigate(`/cr/${r.id}`)}>
        <div className="row wrap" style={{ gap: 6 }}>
          <span className="bold">{monthLabel(r.month, r.year)}</span>
          <StatusBadge status={r.status} />
          {r.demo && <span className="badge demo">Démo</span>}
          {r.downloadedAt && !compact && <span className="badge ok"><Icon name="FileDown" size={12} />Téléchargée</span>}
        </div>
        <div className="row" style={{ marginTop: 6, gap: 8 }}>
          <div style={{ width: 90 }}><Progress value={prog.percent} /></div>
          <span className="xs muted">{prog.percent} % rempli</span>
        </div>
      </button>
      <div className="row" style={{ gap: 4 }}>
        {onPreview && <IconButton icon="Eye" label="Aperçu et PDF" plain onClick={() => onPreview(r)} />}
        {!onPreview && <IconButton icon="Download" label="Télécharger le PDF" plain onClick={() => downloadPdf(r, { devise: settings.devise }).catch(() => null)} />}
        {onTransmit && settings.transmissionEnabled && r.status === 'complete' && !r.demo && (
          <IconButton icon="Send" label="Transmettre au faiseur de disciple" plain onClick={() => onTransmit(r)} />
        )}
        {onDelete && <IconButton icon="Trash2" label="Supprimer" plain onClick={() => onDelete(r)} />}
      </div>
    </div>
  )
}

export default function Reports() {
  const { reports, navigate, deleteReport, saveReport, toast } = useApp()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [year, setYear] = useState('all')
  const [preview, setPreview] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [toTransmit, setToTransmit] = useState(null)

  const years = [...new Set(reports.map((r) => r.year))].sort((a, b) => b - a)
  const list = useMemo(() => reports.filter((r) => {
    if (status !== 'all' && r.status !== status) return false
    if (year !== 'all' && r.year !== +year) return false
    if (q.trim()) {
      const hay = norm(`${monthLabel(r.month, r.year)} ${STATUS[r.status]?.label} ${r.infosSpeciales || ''} ${r.demo ? 'demo' : ''}`)
      if (!hay.includes(norm(q.trim()))) return false
    }
    return true
  }), [reports, q, status, year])

  return (
    <div className="stack">
      <div className="row between wrap">
        <div>
          <h1>Mes comptes rendus</h1>
          <p className="muted">{reports.length} compte(s) rendu(s) enregistré(s)</p>
        </div>
        <Button icon="FilePlus" onClick={() => navigate('/nouveau')}>Nouveau</Button>
      </div>

      {reports.length > 0 && (
        <div className="card stack-sm">
          <div className="row" style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: 14, color: 'var(--muted)', display: 'flex' }}><Icon name="Search" size={18} /></span>
            <input className="input" style={{ paddingLeft: 42 }} placeholder="Rechercher (ex. mars, 2026, brouillon)…" value={q}
              onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
          </div>
          <div className="grid grid-2">
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrer par statut">
              <option value="all">Tous les statuts</option>
              {Object.entries(STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
            <select className="select" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Filtrer par année">
              <option value="all">Toutes les années</option>
              {years.map((y) => <option key={y}>{y}</option>)}
            </select>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        {reports.length === 0 ? (
          <Empty icon="Files" title="Aucun compte rendu pour l'instant"
            text="Créez votre premier compte rendu mensuel : vos fiches apparaîtront ici."
            action={<Button icon="FilePlus" onClick={() => navigate('/nouveau')}>Remplir mon compte rendu</Button>} />
        ) : list.length === 0 ? (
          <Empty icon="Search" title="Aucun résultat" text="Modifiez la recherche ou les filtres." />
        ) : (
          list.map((r) => <ReportItem key={r.id} r={r} onPreview={setPreview} onDelete={setToDelete} onTransmit={setToTransmit} />)
        )}
      </div>

      {preview && <PreviewModal report={preview} onClose={() => setPreview(null)} />}
      {toDelete && (
        <Confirm danger title="Supprimer ce compte rendu ?"
          message={`Le compte rendu de ${monthLabel(toDelete.month, toDelete.year)} sera définitivement supprimé de cet appareil. Cette action est irréversible.`}
          confirmLabel="Supprimer définitivement" onCancel={() => setToDelete(null)}
          onConfirm={async () => { await deleteReport(toDelete.id); setToDelete(null); toast('Compte rendu supprimé', 'Trash2') }} />
      )}
      {toTransmit && (
        <Confirm title="Transmettre au faiseur de disciple ?"
          message={`Vous êtes sur le point de transmettre le compte rendu de ${monthLabel(toTransmit.month, toTransmit.year)} à ${toTransmit.profile?.faiseur || 'votre faiseur de disciple'}.`}
          confirmLabel="Oui, transmettre"
          onCancel={() => setToTransmit(null)}
          onConfirm={async () => {
            if (missingRequired(toTransmit.profile).length) { toast('Informations obligatoires manquantes', 'CircleAlert'); return setToTransmit(null) }
            await saveReport({ ...toTransmit, status: 'transmis', transmittedAt: new Date().toISOString() })
            setToTransmit(null)
            await downloadPdf(toTransmit, {}).catch(() => null)
            toast('Statut « Transmis » enregistré, PDF téléchargé', 'Send')
          }}>
          <Notice tone="warn" icon="Info">
            Prototype : aucun envoi automatique n'est effectué (pas de serveur). Le statut passe à « Transmis » et le PDF est
            téléchargé pour que vous l'envoyiez vous-même. Les montants des dons ne sont pas inclus.
          </Notice>
        </Confirm>
      )}
    </div>
  )
}
