import { useState } from 'react'
import { useApp } from '../store'
import { Button, Field, Notice } from '../components/ui'
import { repo } from '../data/storage'
import { REQUIRED_PROFILE } from '../data/calc'

export const PROFILE_FIELDS = [
  { k: 'nom', label: 'Nom', auto: 'family-name' },
  { k: 'prenoms', label: 'Prénoms', auto: 'given-name' },
  { k: 'eglise', label: 'Église locale' },
  { k: 'zone', label: 'Zone' },
  { k: 'assemblee', label: 'Assemblée' },
  { k: 'faiseur', label: 'Nom du faiseur de disciple' },
  { k: 'nbDisciples', label: 'Nombre de disciples', type: 'number' },
  { k: 'contacts', label: 'Contacts (téléphone)', type: 'tel', auto: 'tel' },
  { k: 'email', label: 'Adresse e-mail', type: 'email', auto: 'email' },
]

const emailOk = (e) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

export function ProfileFields({ value, onChange, errors = {} }) {
  return (
    <div className="grid md-2" style={{ gap: 14 }}>
      {PROFILE_FIELDS.map((f) => (
        <Field key={f.k} label={f.label} htmlFor={`p-${f.k}`} required={REQUIRED_PROFILE.includes(f.k)}
          optional={!REQUIRED_PROFILE.includes(f.k)} error={errors[f.k]}>
          <input
            id={`p-${f.k}`}
            className={`input ${errors[f.k] ? 'invalid' : ''}`}
            type={f.type === 'number' ? 'text' : f.type || 'text'}
            inputMode={f.type === 'number' ? 'numeric' : undefined}
            autoComplete={f.auto || 'off'}
            value={value[f.k] ?? ''}
            onChange={(e) => onChange({ ...value, [f.k]: f.type === 'number' ? e.target.value.replace(/\D/g, '') : e.target.value })}
          />
        </Field>
      ))}
    </div>
  )
}

export function validateProfile(p) {
  const errors = {}
  for (const k of REQUIRED_PROFILE) if (!String(p[k] || '').trim()) errors[k] = 'Champ obligatoire'
  if (!emailOk(p.email)) errors.email = 'Adresse e-mail invalide'
  return errors
}

export default function Profile() {
  const { profile, saveProfile, toast, refresh } = useApp()
  const [form, setForm] = useState(profile)
  const [errors, setErrors] = useState({})

  const save = async () => {
    const errs = validateProfile(form)
    setErrors(errs)
    if (Object.keys(errs).length) return toast('Veuillez corriger les champs signalés', 'CircleAlert')
    await saveProfile(form)
    // Les comptes rendus encore en brouillon reprennent automatiquement le profil à jour.
    for (const r of await repo.listReports()) {
      if (r.status === 'brouillon' && !r.demo) await repo.saveReport({ ...r, profile: { ...form } })
    }
    await refresh()
    toast('Profil enregistré')
  }

  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <div>
        <h1>Mon profil</h1>
        <p className="muted">Ces informations sont reprises automatiquement sur chaque nouveau compte rendu.</p>
      </div>
      <div className="card stack">
        <ProfileFields value={form} onChange={setForm} errors={errors} />
        <p className="xs muted"><span className="req">*</span> Champs obligatoires</p>
        <Button icon="Save" onClick={save}>Enregistrer mon profil</Button>
      </div>
      <Notice icon="ShieldCheck">
        Votre profil est conservé uniquement sur cet appareil. Il n'apparaît jamais dans les graphiques
        et n'est transmis à personne sans votre confirmation explicite.
      </Notice>
    </div>
  )
}
