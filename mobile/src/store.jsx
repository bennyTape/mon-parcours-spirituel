import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Text, View } from 'react-native'
import { router } from 'expo-router'
import { repo } from './data/storage'
import { createEmptyReport } from './data/calc'
import { Icon } from './components/ui'
import { C } from './theme'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

function ToastHost({ toasts }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 110, alignItems: 'center', gap: 8, paddingHorizontal: 16 }}>
      {toasts.map((t) => <ToastItem key={t.id} {...t} />)}
    </View>
  )
}
function ToastItem({ msg, icon }) {
  const o = useRef(new Animated.Value(0)).current
  useEffect(() => { Animated.timing(o, { toValue: 1, duration: 180, useNativeDriver: true }).start() }, [o])
  return (
    <Animated.View style={{ opacity: o, backgroundColor: '#1f2937', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 11, flexDirection: 'row', gap: 8, alignItems: 'center', maxWidth: '100%' }}>
      <Icon name={icon} size={18} color="#fff" />
      <Text style={{ color: '#fff', fontSize: 14, flexShrink: 1 }}>{msg}</Text>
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
    router.push(`/cr/${r.id}`)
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
