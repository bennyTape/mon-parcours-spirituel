import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, AppState, Modal, ScrollView, TextInput, View } from 'react-native'
import { Stack, router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as LocalAuthentication from 'expo-local-authentication'
import { useFonts } from 'expo-font'
// Seules les graisses utilisées sont importées (application plus légère).
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular'
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium'
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold'
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold'
import { LibreFranklin_600SemiBold } from '@expo-google-fonts/libre-franklin/600SemiBold'
import { LibreFranklin_700Bold } from '@expo-google-fonts/libre-franklin/700Bold'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { AppProvider, useApp } from '../store'
import { Button, Eyebrow, Gradient, ImageFill, Notice, T } from '../components/ui'
import { checkPin, repo } from '../data/storage'
import { buildDemoReports } from '../data/demo'
import { C, F, GRAD, SHADOW } from '../theme'

const LOGO = require('../../assets/images/logo-cmci.png')

function Logo({ size = 104 }) {
  return (
    <View style={[{ width: size, height: size, borderRadius: 16, borderWidth: 4, borderColor: 'rgba(255,255,255,0.3)', backgroundColor: '#fff', overflow: 'hidden' }, SHADOW.logo]}>
      <ImageFill source={LOGO} contain />
    </View>
  )
}

function LockScreen({ onUnlock }) {
  const { settings } = useApp()
  const insets = useSafeAreaInsets()
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')

  const bio = useCallback(async () => {
    try {
      if (!(await LocalAuthentication.hasHardwareAsync()) || !(await LocalAuthentication.isEnrolledAsync())) return
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Déverrouiller Mon Parcours Spirituel', cancelLabel: 'Utiliser le code' })
      if (r.success) onUnlock()
    } catch { /* l'utilisateur saisira son code */ }
  }, [onUnlock])

  useEffect(() => { if (settings.biometric) bio() }, [settings.biometric, bio])

  const submit = async () => {
    if (await checkPin(pin)) onUnlock()
    else { setErr('Code incorrect.'); setPin('') }
  }
  return (
    <Gradient g={GRAD.welcome} style={{ flex: 1 }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 22, paddingTop: insets.top + 22, gap: 22 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 14 }}>
          <Logo />
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Eyebrow color="rgba(255,255,255,0.7)">Espace confidentiel</Eyebrow>
            <T display w="b" size={24} color="#fff">Mon Parcours Spirituel</T>
          </View>
        </View>
        <View style={[{ backgroundColor: '#fff', borderRadius: 16, padding: 20, gap: 14 }, SHADOW.raised]}>
          <T size={14} color={C.muted} center>Saisissez votre code pour accéder à vos comptes rendus.</T>
          <TextInput
            value={pin} onChangeText={(v) => { setErr(''); setPin(v.replace(/\D/g, '')) }} secureTextEntry keyboardType="number-pad" maxLength={8} autoFocus
            onSubmitEditing={submit} accessibilityLabel="Code de verrouillage"
            style={{ borderWidth: 1, borderColor: err ? C.danger : C.input, borderRadius: 10, minHeight: 54, textAlign: 'center', fontSize: 24, fontFamily: F.b, color: C.ink, letterSpacing: 8 }}
          />
          {err ? <T size={13} color={C.danger} center>{err}</T> : null}
          <Button icon="LockKeyholeOpen" onPress={submit} disabled={pin.length < 4}>Déverrouiller</Button>
          {settings.biometric ? <Button variant="secondary" icon="FingerprintPattern" onPress={bio}>Utiliser la biométrie</Button> : null}
        </View>
      </ScrollView>
    </Gradient>
  )
}

function Onboarding() {
  const { settings, saveSettings, refresh, profile, toast } = useApp()
  const close = () => saveSettings({ onboarded: true })
  return (
    <Modal visible={!settings.onboarded} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(15,33,44,0.62)', justifyContent: 'center', padding: 18 }}>
        <View style={[{ backgroundColor: '#fff', borderRadius: 18, overflow: 'hidden' }, SHADOW.raised]}>
          <Gradient g={GRAD.welcome} style={{ padding: 22, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Logo size={74} />
            <View style={{ flex: 1, gap: 3 }}>
              <Eyebrow color="rgba(255,255,255,0.7)">Bienvenue</Eyebrow>
              <T display w="b" size={20} color="#fff" lh={25}>Mon Parcours Spirituel</T>
            </View>
          </Gradient>
          <View style={{ padding: 20, gap: 14 }}>
            <T size={14} color={C.body} lh={21}>
              Cette application remplace la fiche papier mensuelle : notez vos activités jour par jour ou par semaine, les totaux se calculent seuls, puis téléchargez votre fiche en PDF.
            </T>
            <Notice tone="green" icon="ShieldCheck">Vos données restent sur cet appareil et ne sont partagées avec personne. Aucune note ni jugement n'est attribué.</Notice>
            <Button icon="CircleUserRound" onPress={async () => { await close(); router.navigate('/profil') }}>Compléter mon profil</Button>
            <Button variant="secondary" icon="Sparkles" onPress={async () => {
              await repo.importReports(buildDemoReports(profile))
              await refresh(); await close(); toast('Données de démonstration chargées')
            }}>Découvrir avec des données de démonstration</Button>
          </View>
        </View>
      </View>
    </Modal>
  )
}

function Gate() {
  const { settings, profile } = useApp()
  const [unlocked, setUnlocked] = useState(false)

  // Reverrouillage quand l'application passe en arrière-plan.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'background') setUnlocked(false) })
    return () => sub.remove()
  }, [])

  if (!settings || !profile) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}><ActivityIndicator color={C.blue} /></View>
  if (settings.pinEnabled && !unlocked) return <LockScreen onUnlock={() => setUnlocked(true)} />

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
      <Onboarding />
    </>
  )
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold, LibreFranklin_600SemiBold, LibreFranklin_700Bold,
  })
  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: C.bg }} />
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Gate />
      </AppProvider>
    </SafeAreaProvider>
  )
}
