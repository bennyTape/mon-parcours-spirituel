import { useEffect, useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import * as LocalAuthentication from 'expo-local-authentication'
import { useApp } from '../store'
import Screen from '../components/Screen'
import { Button, Card, Confirm, Field, H2, Input, Notice, Row, Select, Sheet, SwitchRow, T } from '../components/ui'
import { clearPin, repo, setPin } from '../data/storage'
import { buildDemoReports } from '../data/demo'
import { downloadPdf } from '../pdf/savePdf'
import { shareTextFile } from '../utils/files'
import { C } from '../theme'

const DEVISES = ['FCFA', 'XAF', 'EUR', 'USD', 'CDF', 'GHS', 'NGN', 'MAD', 'CHF', 'CAD', 'GBP']

function PinInput(props) {
  return (
    <TextInput
      secureTextEntry keyboardType="number-pad" maxLength={8}
      style={{ borderWidth: 1.5, borderColor: C.line, borderRadius: 12, minHeight: 52, textAlign: 'center', fontSize: 22, fontWeight: '700', letterSpacing: 8 }}
      {...props}
    />
  )
}

export default function Settings() {
  const { settings, saveSettings, reports, refresh, reload, profile, toast } = useApp()
  const [modal, setModal] = useState(null)
  const [pin, setPinV] = useState('')
  const [pin2, setPin2] = useState('')
  const [custom, setCustom] = useState(DEVISES.includes(settings.devise) ? '' : settings.devise)
  const [showCustom, setShowCustom] = useState(!DEVISES.includes(settings.devise))
  const [bioOk, setBioOk] = useState(false)
  const hasDemo = reports.some((r) => r.demo)
  const standard = DEVISES.includes(settings.devise)

  useEffect(() => {
    (async () => setBioOk((await LocalAuthentication.hasHardwareAsync().catch(() => false)) && (await LocalAuthentication.isEnrolledAsync().catch(() => false))))()
  }, [])

  const activatePin = async () => {
    await setPin(pin)
    await saveSettings({ pinEnabled: true })
    setModal(null); setPinV(''); setPin2('')
    toast('Code de verrouillage activé', 'Lock')
  }
  const exportJson = async () => {
    try {
      const data = await repo.exportAll()
      const ok = await shareTextFile(`sauvegarde_mon_parcours_spirituel_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2))
      if (!ok) toast('Le partage de fichiers est indisponible', 'CircleAlert')
    } catch (e) { toast(e.message, 'CircleAlert') }
  }

  return (
    <Screen>
      <Card style={{ gap: 12 }}>
        <H2>Dons à Dieu</H2>
        <Field label="Devise des montants">
          <Select label="Devise" value={standard && !showCustom ? settings.devise : 'autre'} onChange={(v) => { if (v === 'autre') { setShowCustom(true); setCustom('') } else { setShowCustom(false); saveSettings({ devise: v }) } }}
            options={[...DEVISES.map((d) => [d, d]), ['autre', 'Autre…']]} />
        </Field>
        {showCustom ? (
          <Row>
            <View style={{ flex: 1 }}><Input placeholder="Ex. GNF" value={custom} maxLength={6} autoCapitalize="characters" onChangeText={(t) => setCustom(t.toUpperCase())} /></View>
            <Button variant="secondary" onPress={() => custom && saveSettings({ devise: custom })}>Appliquer</Button>
          </Row>
        ) : null}
        <SwitchRow value={settings.maskAmounts} onChange={(v) => saveSettings({ maskAmounts: v })} label="Masquer les montants à l'écran" desc="Les montants s'affichent en •••• (bouton œil pour les révéler)." />
      </Card>

      <Card style={{ gap: 4 }}>
        <H2>Confidentialité</H2>
        <SwitchRow value={settings.pinEnabled} onChange={(v) => (v ? setModal('pin') : setModal('nopin'))} label="Verrouiller l'application par un code"
          desc="Le code est conservé dans le coffre sécurisé du téléphone. Verrouillage automatique au retour depuis l'arrière-plan." />
        {settings.pinEnabled && bioOk ? <SwitchRow value={settings.biometric} onChange={(v) => saveSettings({ biometric: v })} label="Déverrouiller avec la biométrie" desc="Empreinte digitale ou reconnaissance faciale ; le code reste disponible." /> : null}
        <SwitchRow value={settings.transmissionEnabled} onChange={(v) => saveSettings({ transmissionEnabled: v })} label="Activer la transmission au faiseur de disciple"
          desc="Ajoute un bouton « Transmettre » sur les comptes rendus complétés. Une confirmation est toujours demandée ; rien n'est partagé automatiquement." />
      </Card>

      <Card style={{ gap: 10 }}>
        <H2>Fiches</H2>
        <Button variant="secondary" icon="FileDown" onPress={() => downloadPdf(null, { blank: true, devise: settings.devise }).catch((e) => toast(e.message, 'CircleAlert'))}>Télécharger une fiche vierge (PDF)</Button>
      </Card>

      <Card style={{ gap: 10 }}>
        <H2>Données</H2>
        <Notice icon="Lock">
          Vos données sont enregistrées <Text style={{ fontWeight: '700' }}>localement sur ce téléphone</Text>. Il n'y a <Text style={{ fontWeight: '700' }}>pas de sauvegarde cloud</Text> : désinstaller l'application les efface. Exportez une sauvegarde régulièrement.
        </Notice>
        <Button variant="secondary" icon="Download" onPress={exportJson}>Exporter une sauvegarde (JSON)</Button>
        {hasDemo
          ? <Button variant="secondary" icon="Trash2" onPress={async () => { await repo.deleteDemoReports(); await refresh(); toast('Données de démonstration supprimées', 'Trash2') }}>Supprimer les données de démo</Button>
          : <Button variant="secondary" icon="Database" onPress={async () => { await repo.importReports(buildDemoReports(profile)); await refresh(); toast('Données de démonstration chargées', 'Database') }}>Charger des données de démonstration</Button>}
        <T muted size={12}>Les données de démonstration couvrent les 5 mois précédents (sans écraser un mois existant) et sont marquées « Démo ».</T>
        <Button variant="danger" icon="Trash2" onPress={() => setModal('wipe')}>Effacer toutes mes données</Button>
      </Card>

      <Card style={{ gap: 6 }}>
        <H2>À propos du prototype</H2>
        <T muted size={13}>
          Couche d'accès aux données isolée (remplaçable par une API et une base de données) et rôles prévus : disciple, faiseur de disciple, administrateur. Aucun compte rendu n'est affiché publiquement.
        </T>
        <T muted size={12}>Version 1.0 · Prototype Expo</T>
      </Card>

      <Sheet visible={modal === 'pin'} title="Définir un code" icon="Lock" onClose={() => setModal(null)}
        footer={<><Button variant="secondary" onPress={() => setModal(null)}>Annuler</Button><Button disabled={pin.length < 4 || pin !== pin2} onPress={activatePin}>Activer</Button></>}>
        <View style={{ padding: 16, gap: 12 }}>
          <Field label="Code (4 à 8 chiffres)"><PinInput value={pin} onChangeText={(t) => setPinV(t.replace(/\D/g, ''))} accessibilityLabel="Code" /></Field>
          <Field label="Confirmer le code" error={pin2 && pin !== pin2 ? 'Les codes ne correspondent pas' : null}><PinInput value={pin2} onChangeText={(t) => setPin2(t.replace(/\D/g, ''))} accessibilityLabel="Confirmation du code" /></Field>
          <T muted size={12}>En cas d'oubli du code, il faudra effacer les données de l'application.</T>
        </View>
      </Sheet>

      <Confirm visible={modal === 'nopin'} title="Désactiver le code ?" message="L'application ne demandera plus de code à l'ouverture." confirmLabel="Désactiver"
        onCancel={() => setModal(null)}
        onConfirm={async () => { await clearPin(); await saveSettings({ pinEnabled: false, biometric: false }); setModal(null); toast('Code désactivé', 'LockOpen') }} />

      <Confirm visible={modal === 'wipe'} danger title="Effacer toutes les données ?" confirmLabel="Tout effacer"
        message="Profil, comptes rendus et paramètres seront définitivement supprimés de ce téléphone. Pensez à exporter une sauvegarde avant."
        onCancel={() => setModal(null)} onConfirm={async () => { await repo.wipeAll(); setModal(null); await reload(); toast('Toutes les données ont été effacées', 'Trash2') }} />
    </Screen>
  )
}
