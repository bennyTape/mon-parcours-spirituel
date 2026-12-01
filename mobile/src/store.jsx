import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { repo } from './data/storage'
import { createEmptyReport } from './data/calc'
import { Icon, T } from './components/ui'
import { C, SHADOW } from './theme'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

function ToastHost({ toasts }) {
  const insets = useSafeAreaInsets()
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 14, right: 14, bottom: 82 + insets.bottom, alignItems: 'center', gap: 8 }}>
      {toasts.map((t) => <ToastItem key={t.id} {...t} />)}
    </View>
  )
}
function ToastItem({ msg, icon }) {
  const o = useRef(new Animated.Value(0)).current
  useEffect(() => { Animated.timing(o, { toValue: 1, duration: 220, useNativeDriver: true }).start() }, [o])
  const y = o.interpolate({ inputRange: [0, 1], outputRange: [10, 0] })
  const warn = icon === 'CircleAlert' || icon === 'TriangleAlert'
  return (
    <Animated.View accessibilityLiveRegion="polite" style={[{ opacity: o, transform: [{ translateY: y }], backgroundColor: '#fff', borderWidth: 1, borderColor: warn ? C.dangerLine : C.toastLine, borderRadius: 11, paddingLeft: 10, paddingRight: 15, paddingVertical: 10, flexDirection: 'row', gap: 9, alignItems: 'center', maxWidth: '100%' }, SHADOW.raised]}>
      <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: warn ? C.dangerIcon : C.toastIcon, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={warn ? 'CircleAlert' : 'Check'} size={15} color="#fff" />
      </View>
      <T w="s" size={13.5} color={warn ? C.danger : C.toastText} style={{ flexShrink: 1 }}>{msg}</T>
    </Animated.View>
  )
}

export function AppProvider({ children }) {
  const [profile, setProfile] = useState(null)
  const [settings, setSettings] = useState(null)
  const [reports, setReports] = useState([])
  const [toasts, setToasts] = useState([])

  const refresh = useCallback(async () => setReports(await repo.listReports()), [])

  const reload = useCallback(async () => {
    await refresh()
    setProfile(await repo.getProfile())
    setSettings(await repo.getSettings())
  }, [refresh])

  useEffect(() => { reload() }, [reload])

  const toast = useCallback((msg, icon = 'CircleCheck') => {
    const id = Math.random()
    setToasts((t) => [...t, { id, msg, icon }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const saveProfile = useCallback(async (p) => { setProfile(await repo.saveProfile(p)) }, [])
  const saveSettings = useCallback(async (patch) => {
    const next = await repo.saveSettings({ ...(await repo.getSettings()), ...patch })
    setSettings(next)
  }, [])
  const saveReport = useCallback(async (r) => {
    const saved = await repo.saveReport(r)
    await refresh()
    return saved
  }, [refresh])
  const deleteReport = useCallback(async (id) => { await repo.deleteReport(id); await refresh() }, [refresh])

  /** Ouvre le compte rendu du mois s'il existe, sinon le crée (un seul par mois). */
  const openMonth = useCallback(async (year, month) => {
    let r = await repo.findByMonth(year, month)
    if (!r) r = await repo.saveReport(createEmptyReport(year, month, await repo.getProfile()))
    await refresh()
    router.navigate(`/cr/${r.id}`)
  }, [refresh])

  const value = useMemo(() => ({
    profile, settings, reports, refresh, reload, toast, saveProfile, saveSettings, saveReport, deleteReport, openMonth,
  }), [profile, settings, reports, refresh, reload, toast, saveProfile, saveSettings, saveReport, deleteReport, openMonth])

  return (
    <Ctx.Provider value={value}>
      {children}
      <ToastHost toasts={toasts} />
    </Ctx.Provider>
  )
}

export { C }
