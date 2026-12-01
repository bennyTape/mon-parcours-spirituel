import { useEffect, useState } from 'react'
import { TextInput, View } from 'react-native'
import * as LocalAuthentication from 'expo-local-authentication'
import { useApp } from '../../store'
import Screen from '../../components/Screen'
import { Button, Confirm, Field, Input, PageTitle, Pill, Row, Select, SettingRow, Sheet, Switch, T } from '../../components/ui'
import { clearPin, repo, setPin } from '../../data/storage'
import { buildDemoReports } from '../../data/demo'
import { downloadPdf } from '../../pdf/savePdf'
import { shareTextFile } from '../../utils/files'
import { C, F } from '../../theme'

const DEVISES = ['FCFA', 'XAF', 'EUR', 'USD', 'CDF', 'GHS', 'NGN', 'MAD', 'CHF', 'CAD', 'GBP']

function PinInput(props) {
  return (
    <TextInput
      secureTextEntry keyboardType="number-pad" maxLength={8}
      style={{ borderWidth: 1, borderColor: C.input, borderRadius: 10, minHeight: 52, textAlign: 'center', fontSize: 22, fontFamily: F.b, color: C.ink, letterSpacing: 8 }}
      {...props}
    />
  )
}

const OnPill = ({ on, onLabel = 'Activé', offLabel = 'Désactivé' }) => (
  on ? <Pill fg="#4d8274" bg={C.greenSoft}>{onLabel}</Pill> : <Pill fg="#7f8d94" bg="#f0f3f4">{offLabel}</Pill>
)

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
    toast('Code de verrouillage activé')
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
      <PageTitle eyebrow="Préférences" title="Paramètres" desc="Gérez la confidentialité et les options de votre espace." />

      <View style={{ gap: 12 }}>
        <SettingRow icon="LockKeyhole" title="Stockage local" right={<Pill fg="#4d8274" bg={C.greenSoft}>Actif</Pill>}
          desc="Vos fiches sont conservées sur ce téléphone uniquement. Elles ne sont ni synchronisées dans le cloud ni partagées : désinstaller l'application les efface." />

        <SettingRow icon="Download" title="Sauvegarde" desc="Exportez vos données (profil, fiches, réglages) dans un fichier à conserver en lieu sûr.">
          <Button variant="secondary" icon="Download" onPress={exportJson}>Exporter une sauvegarde (JSON)</Button>
        </SettingRow>

        <SettingRow icon="KeyRound" title="Verrouillage par code" right={<Switch value={settings.pinEnabled} onChange={(v) => setModal(v ? 'pin' : 'nopin')} label="Verrouillage par code" />}
          desc="Code conservé dans le coffre sécurisé du téléphone. L'application se verrouille au retour depuis l'arrière-plan.">
          {settings.pinEnabled && bioOk ? (
            <Row between style={{ borderTopWidth: 1, borderTopColor: C.lineSoft, paddingTop: 12 }}>
              <T w="m" size={13.5} color={C.body} style={{ flex: 1 }}>Déverrouiller avec la biométrie</T>
              <Switch value={settings.biometric} onChange={(v) => saveSettings({ biometric: v })} label="Déverrouiller avec la biométrie" />
            </Row>
          ) : null}
        </SettingRow>

        <SettingRow icon="HandCoins" tone="gold" title="Dons à Dieu" desc="Devise des montants et affichage à l'écran. Les montants n'apparaissent jamais dans les graphiques.">
          <Field label="Devise des montants">
            <Select label="Devise" value={standard && !showCustom ? settings.devise : 'autre'}
              onChange={(v) => { if (v === 'autre') { setShowCustom(true); setCustom('') } else { setShowCustom(false); saveSettings({ devise: v }) } }}
              options={[...DEVISES.map((d) => [d, d]), ['autre', 'Autre…']]} />
          </Field>
          {showCustom ? (
            <Row>
              <View style={{ flex: 1 }}><Input placeholder="Ex. GNF" value={custom} maxLength={6} autoCapitalize="characters" onChangeText={(t) => setCustom(t.toUpperCase())} accessibilityLabel="Autre devise" /></View>
              <Button variant="secondary" onPress={() => custom && saveSettings({ devise: custom })}>Appliquer</Button>
            </Row>
          ) : null}
          <Row between style={{ borderTopWidth: 1, borderTopColor: C.lineSoft, paddingTop: 12 }}>
            <View style={{ flex: 1 }}>
              <T w="m" size={13.5} color={C.body}>Masquer les montants à l'écran</T>
              <T size={12} color="#89979e">Affichés en ••••• ; l'icône œil les révèle.</T>
            </View>
            <Switch value={settings.maskAmounts} onChange={(v) => saveSettings({ maskAmounts: v })} label="Masquer les montants à l'écran" />
          </Row>
        </SettingRow>

        <SettingRow icon="FileDown" title="Fiche mensuelle vierge" desc="Téléchargez une fiche A4 sans données, prête à être imprimée et remplie à la main.">
          <Button variant="secondary" icon="Download" onPress={() => downloadPdf(null, { blank: true, devise: settings.devise }).catch((e) => toast(e.message, 'CircleAlert'))}>Télécharger</Button>
        </SettingRow>

        <SettingRow icon="UsersRound" title="Transmission au faiseur de disciple" right={<OnPill on={settings.transmissionEnabled} />}
          desc="Désactivée par défaut. Une fois activée, un bouton « Transmettre » apparaît sur les fiches complétées ; une confirmation est toujours demandée, rien n'est envoyé automatiquement.">
          <Row between style={{ borderTopWidth: 1, borderTopColor: C.lineSoft, paddingTop: 12 }}>
            <T w="m" size={13.5} color={C.body} style={{ flex: 1 }}>Activer la transmission</T>
            <Switch value={settings.transmissionEnabled} onChange={(v) => saveSettings({ transmissionEnabled: v })} label="Activer la transmission" />
          </Row>
        </SettingRow>

        <SettingRow icon="Sparkles" tone="gold" title="Données de démonstration"
          desc={hasDemo ? "Supprimez les fiches d'exemple pour démarrer avec un espace vide." : 'Ajoutez 5 mois d’exemple (sans écraser un mois existant), marqués « Démonstration ».'}>
          {hasDemo
            ? <Button variant="danger" icon="Trash2" onPress={async () => { await repo.deleteDemoReports(); await refresh(); toast('Données de démonstration retirées') }}>Retirer les données démo</Button>
            : <Button variant="secondary" icon="Sparkles" onPress={async () => { await repo.importReports(buildDemoReports(profile)); await refresh(); toast('Données de démonstration chargées') }}>Charger les données démo</Button>}
        </SettingRow>

        <SettingRow icon="Trash2" tone="danger" title="Effacer toutes mes données" desc="Profil, comptes rendus et réglages seront supprimés de ce téléphone. Pensez à exporter une sauvegarde avant.">
          <Button variant="danger" icon="Trash2" onPress={() => setModal('wipe')}>Tout effacer</Button>
        </SettingRow>

        <T size={11.5} color={C.faint} center style={{ marginTop: 4 }}>Mon Parcours Spirituel · version 1.0 (prototype)</T>
      </View>

      <Sheet visible={modal === 'pin'} title="Définir un code" icon="KeyRound" onClose={() => setModal(null)}
        footer={<><Button variant="ghost" onPress={() => setModal(null)}>Annuler</Button><Button disabled={pin.length < 4 || pin !== pin2} onPress={activatePin}>Activer</Button></>}>
        <View style={{ padding: 18, gap: 14 }}>
          <Field label="Code (4 à 8 chiffres)"><PinInput value={pin} onChangeText={(t) => setPinV(t.replace(/\D/g, ''))} accessibilityLabel="Code" /></Field>
          <Field label="Confirmer le code" error={pin2 && pin !== pin2 ? 'Les codes ne correspondent pas' : null}><PinInput value={pin2} onChangeText={(t) => setPin2(t.replace(/\D/g, ''))} accessibilityLabel="Confirmation du code" /></Field>
          <T size={12} color={C.muted}>En cas d'oubli du code, il faudra effacer les données de l'application.</T>
        </View>
      </Sheet>

      <Confirm visible={modal === 'nopin'} icon="KeyRound" title="Désactiver le code ?" message="L'application ne demandera plus de code à l'ouverture." confirmLabel="Désactiver"
        onCancel={() => setModal(null)}
        onConfirm={async () => { await clearPin(); await saveSettings({ pinEnabled: false, biometric: false }); setModal(null); toast('Code désactivé') }} />

      <Confirm visible={modal === 'wipe'} danger title="Effacer toutes les données ?" confirmLabel="Tout effacer"
        message="Profil, comptes rendus et paramètres seront définitivement supprimés de ce téléphone. Pensez à exporter une sauvegarde avant."
        onCancel={() => setModal(null)} onConfirm={async () => { await repo.wipeAll(); setModal(null); await reload(); toast('Toutes les données ont été effacées') }} />
    </Screen>
  )
}
