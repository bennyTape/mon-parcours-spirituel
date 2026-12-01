import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, AppState, Pressable, Text, TextInput, View } from 'react-native'
import { Stack, router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as LocalAuthentication from 'expo-local-authentication'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { AppProvider, useApp } from '../store'
import { Button, Card, Icon, Sheet, T, Notice, Row } from '../components/ui'
import { checkPin, repo } from '../data/storage'
import { buildDemoReports } from '../data/demo'
import { C, SERIF } from '../theme'

function Brand() {
  return (
    <Row gap={10} style={{ justifyContent: 'center' }}>
      <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="BookOpen" size={19} color="#fff" />
      </View>
      <Text style={{ fontFamily: SERIF, fontWeight: '600', fontSize: 18, color: C.blue700 }}>Mon Parcours Spirituel</Text>
    </Row>
  )
}

function LockScreen({ onUnlock }) {
  const { settings } = useApp()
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
    <SafeAreaView style={{ flex: 1, backgroundColor: C.blue50, justifyContent: 'center', padding: 20 }}>
      <Card style={{ gap: 14 }}>
        <Brand />
        <T muted center size={13.5}>Saisissez votre code pour accéder à vos comptes rendus.</T>
        <TextInput
          value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, ''))} secureTextEntry keyboardType="number-pad" maxLength={8} autoFocus
          onSubmitEditing={submit} accessibilityLabel="Code PIN"
          style={{ borderWidth: 1.5, borderColor: C.line, borderRadius: 12, minHeight: 54, textAlign: 'center', fontSize: 24, fontWeight: '700', letterSpacing: 8 }}
        />
        {err ? <T color={C.danger} size={13} center>{err}</T> : null}
        <Button icon="LockOpen" onPress={submit} disabled={pin.length < 4}>Déverrouiller</Button>
        {settings.biometric ? <Button variant="secondary" icon="Fingerprint" onPress={bio}>Utiliser la biométrie</Button> : null}
      </Card>
    </SafeAreaView>
  )
}

function Onboarding() {
  const { settings, saveSettings, refresh, profile, toast } = useApp()
  const close = () => saveSettings({ onboarded: true })
  return (
    <Sheet visible={!settings.onboarded} title="Bienvenue" icon="BookOpen" onClose={close}>
      <View style={{ padding: 16, gap: 12 }}>
        <T>
          <Text style={{ fontWeight: '700' }}>Mon Parcours Spirituel</Text> remplace la fiche papier mensuelle : notez vos activités chaque semaine,
          les totaux se calculent seuls, puis téléchargez votre fiche en PDF.
        </T>
        <Notice icon="ShieldCheck">Vos données restent sur cet appareil et ne sont partagées avec personne. Aucune note ni jugement n'est attribué.</Notice>
        <Button icon="User" onPress={async () => { await close(); router.push('/profil') }}>Compléter mon profil</Button>
        <Button variant="secondary" icon="Database" onPress={async () => {
          await repo.importReports(buildDemoReports(profile))
          await refresh(); await close(); toast('Données de démonstration chargées', 'Database')
        }}>Découvrir avec des données de démonstration</Button>
      </View>
    </Sheet>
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

  if (!settings || !profile) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.blue} /></View>
  if (settings.pinEnabled && !unlocked) return <LockScreen onUnlock={() => setUnlocked(true)} />

  return (
    <>
      <Stack screenOptions={{ headerTintColor: C.blue700, headerTitleStyle: { fontFamily: SERIF }, headerStyle: { backgroundColor: '#fff' }, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="parametres" options={{ title: 'Paramètres' }} />
        <Stack.Screen name="cr/[id]" options={{ title: 'Compte rendu' }} />
      </Stack>
      <Onboarding />
    </>
  )
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AppProvider>
        <Gate />
      </AppProvider>
    </SafeAreaProvider>
  )
}
