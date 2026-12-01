import { View } from 'react-native'
import { Field, Input } from './ui'
import { REQUIRED_PROFILE } from '../data/calc'

export const PROFILE_FIELDS = [
  { k: 'nom', label: 'Nom', auto: 'family-name', cap: 'characters' },
  { k: 'prenoms', label: 'Prénoms', auto: 'given-name', cap: 'words' },
  { k: 'eglise', label: 'Église locale', cap: 'words' },
  { k: 'zone', label: 'Zone', cap: 'words' },
  { k: 'assemblee', label: 'Assemblée', cap: 'words' },
  { k: 'faiseur', label: 'Nom du faiseur de disciple', cap: 'words' },
  { k: 'nbDisciples', label: 'Nombre de disciples', type: 'number' },
  { k: 'contacts', label: 'Contacts (téléphone)', type: 'tel', auto: 'tel' },
  { k: 'email', label: 'Adresse e-mail', type: 'email', auto: 'email' },
]

const emailOk = (e) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

export function validateProfile(p) {
  const errors = {}
  for (const k of REQUIRED_PROFILE) if (!String(p[k] || '').trim()) errors[k] = 'Champ obligatoire'
  if (!emailOk(p.email)) errors.email = 'Adresse e-mail invalide'
  return errors
}

export default function ProfileFields({ value, onChange, errors = {}, keys }) {
  const fields = keys ? keys.map((k) => PROFILE_FIELDS.find((f) => f.k === k)) : PROFILE_FIELDS
  return (
    <View style={{ gap: 17 }}>
      {fields.map((f) => (
        <Field key={f.k} label={f.label} required={REQUIRED_PROFILE.includes(f.k)} error={errors[f.k]}>
          <Input
            invalid={!!errors[f.k]}
            value={String(value[f.k] ?? '')}
            onChangeText={(t) => onChange({ ...value, [f.k]: f.type === 'number' ? t.replace(/\D/g, '') : t })}
            keyboardType={f.type === 'number' ? 'number-pad' : f.type === 'tel' ? 'phone-pad' : f.type === 'email' ? 'email-address' : 'default'}
            autoCapitalize={f.type === 'email' ? 'none' : f.cap || 'sentences'}
            autoComplete={f.auto || 'off'}
            autoCorrect={false}
          />
        </Field>
      ))}
    </View>
  )
}
