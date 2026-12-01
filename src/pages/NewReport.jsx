import { useState } from 'react'
import { useApp } from '../store'
import { Button, Field, Notice, StatusBadge } from '../components/ui'
import { MONTHS } from '../data/rubriques'
import { monthLabel, missingRequired, progress } from '../data/calc'

export default function NewReport() {
  const { reports, openMonth, profile, navigate } = useApp()
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const existing = reports.find((r) => r.year === year && r.month === month)
  const years = [now.getFullYear() - 2, now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]
  const missing = missingRequired(profile)

  return (
    <div className="stack" style={{ maxWidth: 560 }}>
      <div>
        <h1>Nouveau compte rendu</h1>
        <p className="muted">Choisissez le mois. Les dates des quatre semaines seront préremplies.</p>
      </div>

      <div className="card stack">
        <div className="grid grid-2">
          <Field label="Mois" required htmlFor="m">
            <select id="m" className="select" value={month} onChange={(e) => setMonth(+e.target.value)}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </Field>
          <Field label="Année" required htmlFor="y">
            <select id="y" className="select" value={year} onChange={(e) => setYear(+e.target.value)}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </Field>
        </div>

        {existing ? (
          <Notice icon="Info">
            Un compte rendu existe déjà pour <b>{monthLabel(month, year)}</b> ({progress(existing).percent} % rempli, <StatusBadge status={existing.status} />).
            Un seul compte rendu est possible par mois : vous pouvez le reprendre et le modifier.
          </Notice>
        ) : null}

        {missing.length > 0 && (
          <Notice tone="warn" icon="User">
            Votre profil est incomplet. Vos informations (nom, église…) seront reprises automatiquement sur la fiche.{' '}
            <button className="btn-ghost" style={{ border: 0, background: 'none', padding: 0, textDecoration: 'underline', fontWeight: 600, color: 'inherit' }} onClick={() => navigate('/profil')}>
              Compléter mon profil
            </button>
          </Notice>
        )}

        <Button icon={existing ? 'Pencil' : 'FilePlus'} block onClick={() => openMonth(year, month)}>
          {existing ? 'Reprendre ce compte rendu' : `Commencer ${monthLabel(month, year)}`}
        </Button>
      </div>
    </div>
  )
}
