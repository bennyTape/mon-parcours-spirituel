import { useEffect, useRef, useState } from 'react'
import { Animated, Modal, Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useApp } from '../store'
import { Gradient, Icon, T } from './ui'
import { MONTHS } from '../data/rubriques'
import { C, GRAD, SHADOW } from '../theme'

export const displayName = (p) => {
  const first = String(p?.prenoms || '').trim().split(/\s+/)[0] || ''
  const nom = String(p?.nom || '').trim()
  return `${first} ${nom}`.trim()
}
export const initials = (p) => {
  const a = String(p?.prenoms || '').trim()[0] || ''
  const b = String(p?.nom || '').trim()[0] || ''
  return (a + b).toUpperCase() || '?'
}
export const currentMonthLabel = () => {
  const d = new Date()
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

const NAV = [
  ['index', 'Tableau de bord', 'LayoutDashboard', '/'],
  ['nouveau', 'Nouveau compte rendu', 'FilePlus2', null],
  ['comptes-rendus', 'Mes comptes rendus', 'FileText', '/comptes-rendus'],
  ['historique', 'Historique & graphiques', 'ChartColumn', '/historique'],
  ['profil', 'Mon profil', 'CircleUserRound', '/profil'],
  ['parametres', 'Paramètres', 'Settings', '/parametres'],
]

export const TITLES = {
  index: 'Tableau de bord', 'comptes-rendus': 'Mes comptes rendus', historique: 'Historique & graphiques',
  profil: 'Mon profil', parametres: 'Paramètres', 'cr/[id]': 'Compte rendu mensuel',
}

/** Démarre (ou reprend) le compte rendu du mois en cours, comme le bouton « Nouveau » de la maquette. */
export function useStartReport() {
  const { openMonth } = useApp()
  return () => { const d = new Date(); openMonth(d.getFullYear(), d.getMonth() + 1) }
}

function SmallAvatar({ profile }) {
  return (
    <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#6b8fa6', alignItems: 'center', justifyContent: 'center' }}>
      <T w="b" size={11} color="#fff" lh={14}>{initials(profile)}</T>
    </View>
  )
}

// ---------------------------------------------------------------- En-tête (.topbar)

export function AppHeader({ routeName }) {
  const insets = useSafeAreaInsets()
  const { profile } = useApp()
  const [menu, setMenu] = useState(false)
  const name = displayName(profile)
  return (
    <>
      <View style={[{ paddingTop: insets.top, backgroundColor: 'rgba(255,255,255,0.97)', borderBottomWidth: 1, borderBottomColor: 'rgba(226,234,238,0.9)' }]}>
        <View style={{ height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1, minWidth: 0 }}>
            <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel="Ouvrir le menu"
              style={({ pressed }) => ({ width: 38, height: 38, borderRadius: 10, borderWidth: 1, borderColor: '#e6ecef', backgroundColor: pressed ? '#f8fbfc' : '#fff', alignItems: 'center', justifyContent: 'center' })}>
              <Icon name="Menu" size={20} color="#657985" />
            </Pressable>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T w="s" size={14.5} color="#334d5c" numberOfLines={1} lh={19}>{TITLES[routeName] || 'Mon Parcours Spirituel'}</T>
              <T size={11.5} color={C.faint} lh={15}>{currentMonthLabel()}</T>
            </View>
          </View>
          <Pressable onPress={() => router.navigate('/profil')} accessibilityRole="button" accessibilityLabel="Mon profil"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 9, borderLeftWidth: 1, borderLeftColor: '#edf1f3', paddingLeft: 12 }}>
            <SmallAvatar profile={profile} />
            <View style={{ maxWidth: 104 }}>
              <T w="s" size={12.5} color="#3b4e59" numberOfLines={1} lh={16}>{name || 'Mon profil'}</T>
              <T size={10.5} color="#97a4ab" lh={14}>{name ? 'Mon profil' : 'À compléter'}</T>
            </View>
          </Pressable>
        </View>
      </View>
      <Drawer visible={menu} onClose={() => setMenu(false)} active={routeName} />
    </>
  )
}

// ---------------------------------------------------------------- Menu latéral (.sidebar)

function Drawer({ visible, onClose, active }) {
  const insets = useSafeAreaInsets()
  const { profile } = useApp()
  const start = useStartReport()
  const x = useRef(new Animated.Value(-300)).current
  const [shown, setShown] = useState(visible)

  useEffect(() => {
    if (visible) {
      setShown(true)
      Animated.timing(x, { toValue: 0, duration: 220, useNativeDriver: true }).start()
    } else {
      Animated.timing(x, { toValue: -300, duration: 180, useNativeDriver: true }).start(() => setShown(false))
    }
  }, [visible, x])

  const go = (key, path) => {
    onClose()
    if (key === 'nouveau') start()
    else router.navigate(path)
  }
  const activeKey = active === 'cr/[id]' ? 'nouveau' : active

  return (
    <Modal visible={shown} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <Animated.View style={[{ width: 286, backgroundColor: '#fff', borderRightWidth: 1, borderRightColor: C.line, paddingTop: insets.top, paddingBottom: insets.bottom, transform: [{ translateX: x }] }, SHADOW.raised]}>
          {/* Marque */}
          <View style={{ minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: '#eef2f4', paddingHorizontal: 20 }}>
            <Gradient g={GRAD.brand} style={[{ width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, SHADOW.button]}>
              <Icon name="BookOpen" size={23} color="#fff" />
            </Gradient>
            <View style={{ flex: 1 }}>
              <T display w="b" size={15} color="#183b52" lh={18}>Mon Parcours</T>
              <T w="s" size={12} color={C.goldBrand} lh={16} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Spirituel</T>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Fermer le menu" hitSlop={10}>
              <Icon name="X" size={21} color="#657985" />
            </Pressable>
          </View>

          {/* Navigation */}
          <View style={{ flex: 1, paddingHorizontal: 13, paddingTop: 22 }}>
            <T w="b" size={10} color="#a1adb4" style={{ letterSpacing: 2, textTransform: 'uppercase', marginLeft: 11, marginBottom: 10 }}>Navigation</T>
            {NAV.map(([key, label, icon, path]) => {
              const on = activeKey === key
              return (
                <Pressable key={key} onPress={() => go(key, path)} accessibilityRole="button" accessibilityState={{ selected: on }}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, marginBottom: 4, backgroundColor: on ? C.blueSoft : pressed ? '#f4f8fa' : 'transparent' })}>
                  {on ? <View style={{ position: 'absolute', left: -13, width: 3, height: 25, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: C.blue }} /> : null}
                  <Icon name={icon} size={19} color={on ? '#174f77' : '#647681'} strokeWidth={1.8} />
                  <T w={on ? 's' : 'm'} size={14} color={on ? '#174f77' : '#647681'}>{label}</T>
                </Pressable>
              )
            })}
          </View>

          {/* Bas du menu */}
          <View style={{ borderTopWidth: 1, borderTopColor: '#eef2f4', padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 11, padding: 11, backgroundColor: '#eef7f2' }}>
              <Icon name="ShieldCheck" size={20} color="#477463" />
              <View>
                <T w="b" size={12.5} color="#477463" lh={16}>Espace confidentiel</T>
                <T size={11} color="#749386" lh={15}>Données stockées sur cet appareil</T>
              </View>
            </View>
            <Pressable onPress={() => go('profil', '/profil')} accessibilityRole="button"
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 10, borderRadius: 10, padding: 9, backgroundColor: pressed ? '#f6f8f9' : 'transparent' })}>
              <SmallAvatar profile={profile} />
              <View style={{ flex: 1 }}>
                <T w="s" size={12.5} color="#3b4e59" numberOfLines={1}>{displayName(profile) || 'Mon profil'}</T>
                <T size={11} color="#97a4ab">Disciple</T>
              </View>
              <Icon name="ChevronRight" size={16} color="#97a4ab" />
            </Pressable>
          </View>
        </Animated.View>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(19,36,46,0.45)' }} onPress={onClose} accessibilityLabel="Fermer le menu" />
      </View>
    </Modal>
  )
}

// ---------------------------------------------------------------- Barre du bas (.mobile-bottom-nav)

const TABS = [
  ['index', 'Accueil', 'House', '/'],
  ['nouveau', 'Nouveau', 'Plus', null],
  ['comptes-rendus', 'Fiches', 'FileText', '/comptes-rendus'],
  ['historique', 'Évolution', 'TrendingUp', '/historique'],
  ['profil', 'Profil', 'CircleUserRound', '/profil'],
]

export function TabBar({ state }) {
  const insets = useSafeAreaInsets()
  const start = useStartReport()
  const current = state.routes[state.index]?.name
  const activeKey = current === 'cr/[id]' ? 'nouveau' : current
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', height: 68 + insets.bottom, paddingBottom: insets.bottom, borderTopWidth: 1, borderTopColor: '#e2e9ed', backgroundColor: 'rgba(255,255,255,0.97)' }, { boxShadow: '0 -8px 25px rgba(42,65,78,0.07)' }]}>
      {TABS.map(([key, label, icon, path]) => {
        const on = activeKey === key
        const color = on ? C.blue : '#8a989f'
        const center = key === 'nouveau'
        return (
          <Pressable key={key} onPress={() => (center ? start() : router.navigate(path))}
            accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={center ? 'Nouveau compte rendu' : label}
            style={{ minWidth: 60, alignItems: 'center', gap: 4 }}>
            {center ? (
              <View style={[{ width: 48, height: 48, borderRadius: 24, borderWidth: 4, borderColor: C.bg, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center', marginTop: -22 }, SHADOW.button]}>
                <Icon name="Plus" size={22} color="#fff" />
              </View>
            ) : <Icon name={icon} size={22} color={color} />}
            <T w={on ? 's' : 'r'} size={10.5} color={color} lh={13}>{label}</T>
          </Pressable>
        )
      })}
    </View>
  )
}
