import { useState } from 'react'
import { useApp } from '../store'
import { Modal, Button, Notice } from './ui'
import { SECTIONS, MONTHS } from '../data/rubriques'
import { fmtShort, rowTotals, formatMinutes, fileName, missingRequired, formatAmount } from '../data/calc'
import { downloadPdf, pdfBlobUrl } from '../pdf/generatePdf'
import { repo } from '../data/storage'
import { canOpenInNewTab } from '../utils/saveFile'

/** Aperçu HTML fidèle de la fiche + téléchargement du VRAI PDF (jsPDF). */
export default function PreviewModal({ report, onClose }) {
  const { settings, toast, refresh } = useApp()
  const [includeAmounts, setIncludeAmounts] = useState(false)
  const opts = { includeAmounts, devise: settings.devise }
  const missing = missingRequired(report.profile)
  const p = report.profile || {}

  const download = async () => {
    try {
      const name = await downloadPdf(report, opts)
      if (!name) return
      if (report.id) await repo.saveReport({ ...report, downloadedAt: new Date().toISOString() })
      await refresh()
      toast(`Fiche téléchargée : ${name}`, 'FileDown')
    } catch (e) {
      toast(e.message || 'Échec du téléchargement du PDF', 'CircleAlert')
      console.error(e)
    }
  }
  const openTab = () => {
    const url = pdfBlobUrl(report, opts)
    const w = window.open(url, '_blank')
    if (!w) toast('Ouverture bloquée par le navigateur : utilisez « Télécharger ».', 'CircleAlert')
  }

  return (
    <Modal
      wide
      title="Aperçu de la fiche"
      icon="Eye"
      onClose={onClose}
      footer={
        <>
          {canOpenInNewTab() && <Button variant="secondary" icon="ExternalLink" onClick={openTab}>Ouvrir le PDF</Button>}
          <Button icon="Download" onClick={download}>Télécharger ma fiche</Button>
        </>
      }
    >
      <div className="stack">
        {missing.length > 0 && (
          <Notice tone="warn" icon="CircleAlert">
            Informations obligatoires manquantes sur la fiche : {missing.map((k) => ({ nom: 'nom', prenoms: 'prénoms', eglise: 'église locale' })[k]).join(', ')}.
          </Notice>
        )}
        {report.demo && <Notice tone="warn" icon="Database">Fiche de démonstration : le PDF portera la mention « Données de démonstration ».</Notice>}
        <label className="row small" style={{ alignItems: 'flex-start' }}>
          <input type="checkbox" checked={includeAmounts} onChange={(e) => setIncludeAmounts(e.target.checked)} style={{ width: 20, height: 20, marginTop: 1 }} />
          <span>
            Inclure les montants des dons dans le PDF <span className="muted">(désactivé par défaut : ces montants sont confidentiels)</span>
          </span>
        </label>
        <p className="xs muted">Nom du fichier : <code style={{ wordBreak: 'break-all' }}>{fileName(report)}</code> · Format A4</p>

        <div style={{ overflowX: 'auto' }}>
          <div className="sheet">
            <div className="goldline" />
            <h4>FICHE MENSUELLE D'ÉVALUATION DU TRAVAIL SPIRITUEL PERSONNEL</h4>
            <p className="center bold" style={{ marginTop: 4 }}>Mois de : {MONTHS[report.month - 1]} {report.year}</p>
            <div className="info">
              <span><b>Église locale :</b> {p.eglise || '…'}</span>
              <span><b>Zone :</b> {p.zone || '…'}</span>
              <span><b>Assemblée :</b> {p.assemblee || '…'}</span>
              <span><b>Nom et prénoms :</b> {[p.nom, p.prenoms].filter(Boolean).join(' ') || '…'}</span>
              <span><b>Nombre de disciples :</b> {p.nbDisciples || '…'}</span>
              <span><b>Contacts :</b> {p.contacts || '…'}</span>
              <span><b>E-mail :</b> {p.email || '…'}</span>
              <span><b>Faiseur de disciple :</b> {p.faiseur || '…'}</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th rowSpan={2}>N°</th>
                  <th rowSpan={2} style={{ textAlign: 'left' }}>Activités</th>
                  {report.weeks.map((w, i) => (
                    <th key={i} colSpan={2}>Semaine {i + 1}<br /><span style={{ fontWeight: 400 }}>Du {fmtShort(w.from)} au {fmtShort(w.to)}</span></th>
                  ))}
                  <th colSpan={2} className="g">Total</th>
                </tr>
                <tr>
                  {[0, 1, 2, 3].flatMap((i) => [<th key={`n${i}`}>Nb</th>, <th key={`t${i}`}>Tm</th>])}
                  <th className="g">Nb</th><th className="g">Tm</th>
                </tr>
              </thead>
              <tbody>
                {SECTIONS.map((s, si) => {
                  const seen = new Set()
                  return [
                    <tr className="s" key={s.id}><td colSpan={12}>{si + 1}. {s.title.toUpperCase()}</td></tr>,
                    ...s.rows.flatMap((r) => {
                      const out = []
                      if (r.parent && !seen.has(r.num)) {
                        seen.add(r.num)
                        out.push(<tr key={r.id + 'p'}><td>{r.num}</td><td className="l" colSpan={11}><b>{r.parent} :</b></td></tr>)
                      }
                      const v = report.values[r.id]
                      const t = rowTotals(report, r.id)
                      const gift = r.kind === 'gift'
                      out.push(
                        <tr key={r.id}>
                          <td>{r.parent ? '' : r.num}</td>
                          <td className="l">{r.parent ? '– ' : ''}{r.label}{!gift && r.tmUnit === 'h' ? ' (h)' : ''}</td>
                          {[0, 1, 2, 3].flatMap((w) => [
                            <td key={`n${w}`}>{v.nb[w] ?? ''}</td>,
                            <td key={`t${w}`}>{gift ? (includeAmounts ? v.amount[w] ?? '' : v.nb[w] ? '•' : '') : v.tm[w] ?? ''}</td>,
                          ])}
                          <td className="tot">{t.hasNb ? t.nb : ''}</td>
                          <td className="tot">
                            {gift ? (includeAmounts && t.amount ? formatAmount(t.amount, settings.devise) : '')
                              : t.hasTm ? (r.tmUnit === 'h' ? `${+t.tm.toFixed(1)} h` : formatMinutes(t.tm)) : ''}
                          </td>
                        </tr>,
                      )
                      return out
                    }),
                  ]
                })}
              </tbody>
            </table>
            <div className="boxes">
              <div><b style={{ color: 'var(--blue)' }}>Informations spéciales</b><br />{report.infosSpeciales}</div>
              <div><b style={{ color: 'var(--blue)' }}>Besoin de prière (confidentiel)</b><br />{report.besoinPriere}</div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}
