import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useApp } from '../../store'
import Screen from '../../components/Screen'
import ProfileFields, { validateProfile } from '../../components/ProfileFields'
import { Avatar, Button, Icon, PageTitle, Panel, T } from '../../components/ui'
import { initials } from '../../components/Shell'
import { repo } from '../../data/storage'
import { C } from '../../theme'

function Detail({ icon, label, value }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, alignSelf: 'stretch', marginBottom: 14 }}>
      <Icon name={icon} size={18} color="#47728d" />
      <View>
        <T size={11} color="#9aa6ac" lh={14}>{label}</T>
        <T w="s" size={13} color="#465b67">{value}</T>
      </View>
    </View>
  )
}

function Block({ title, desc, children, last }) {
  return (
    <View style={{ padding: 20, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.lineSoft }}>
      <T display w="s" size={15} color="#314954">{title}</T>
      <T size={12.5} color="#89979e" style={{ marginTop: 3 }}>{desc}</T>
      <View style={{ marginTop: 18 }}>{children}</View>
    </View>
  )
}

export default function Profile() {
  const { profile, saveProfile, toast, refresh } = useApp()
  const [form, setForm] = useState(profile)
  const [errors, setErrors] = useState({})
  useEffect(() => { setForm(profile) }, [profile])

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
  const name = [form.prenoms, form.nom].filter((x) => String(x || '').trim()).join(' ')

  return (
    <Screen>
      <PageTitle eyebrow="Informations réutilisables" title="Mon profil de disciple" desc="Ces informations préremplissent automatiquement vos prochaines fiches." />

      {/* Carte profil (.profile-card) */}
      <Panel style={{ alignItems: 'center', paddingTop: 28 }}>
        <Avatar initials={initials(form)} size={72} ring />
        <T display w="s" size={16} color="#29414f" style={{ marginTop: 14 }} center>{name || 'Votre nom'}</T>
        <T size={12.5} color="#84939b" center>{form.assemblee || form.eglise || 'Votre assemblée'}</T>
        <View style={{ alignSelf: 'stretch', height: 1, backgroundColor: C.lineSoft, marginVertical: 20 }} />
        <Detail icon="UsersRound" label="Disciples accompagnés" value={String(form.nbDisciples || 0)} />
        <Detail icon="HeartHandshake" label="Faiseur de disciple" value={form.faiseur || 'Non renseigné'} />
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 8, padding: 9, backgroundColor: '#eef7f3', marginTop: 4 }}>
          <Icon name="ShieldCheck" size={16} color="#4f7f71" />
          <T w="s" size={11.5} color="#4f7f71">Profil privé et confidentiel</T>
        </View>
      </Panel>

      {/* Formulaire */}
      <Panel pad={0} style={{ overflow: 'hidden' }}>
        <Block title="Identité" desc="Informations figurant sur votre fiche mensuelle.">
          <ProfileFields keys={['nom', 'prenoms', 'nbDisciples', 'contacts', 'email']} value={form} onChange={setForm} errors={errors} />
        </Block>
        <Block title="Rattachement à l'église" desc="Votre église locale et votre accompagnement." last>
          <ProfileFields keys={['eglise', 'zone', 'assemblee', 'faiseur']} value={form} onChange={setForm} errors={errors} />
        </Block>
        <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: C.lineSoft, padding: 15, backgroundColor: C.subtle3 }}>
          <T size={12} color="#94a3b8">* Champs obligatoires</T>
          <Button icon="Save" onPress={save}>Enregistrer mon profil</Button>
        </View>
      </Panel>
    </Screen>
  )
}
