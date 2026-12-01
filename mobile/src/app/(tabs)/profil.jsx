import { useState } from 'react'
import { useApp } from '../../store'
import Screen from '../../components/Screen'
import ProfileFields, { validateProfile } from '../../components/ProfileFields'
import { Button, Card, H1, Notice, T } from '../../components/ui'
import { repo } from '../../data/storage'

export default function Profile() {
  const { profile, saveProfile, toast, refresh } = useApp()
  const [form, setForm] = useState(profile)
  const [errors, setErrors] = useState({})

  const save = async () => {
    const errs = validateProfile(form)
    setErrors(errs)
    if (Object.keys(errs).length) return toast('Veuillez corriger les champs signalés', 'CircleAlert')
    await saveProfile(form)
    // Les brouillons reprennent automatiquement le profil à jour.
    for (const r of await repo.listReports()) {
      if (r.status === 'brouillon' && !r.demo) await repo.saveReport({ ...r, profile: { ...form } })
    }
    await refresh()
    toast('Profil enregistré')
  }

  return (
    <Screen>
      <H1>Mon profil</H1>
      <T muted>Ces informations sont reprises automatiquement sur chaque nouveau compte rendu.</T>
      <Card style={{ gap: 14 }}>
        <ProfileFields value={form} onChange={setForm} errors={errors} />
        <T muted size={12}>* Champs obligatoires</T>
        <Button icon="Save" onPress={save}>Enregistrer mon profil</Button>
      </Card>
      <Notice icon="ShieldCheck">
        Votre profil est conservé uniquement sur cet appareil. Il n'apparaît jamais dans les graphiques et n'est transmis à personne sans votre confirmation explicite.
      </Notice>
    </Screen>
  )
}
