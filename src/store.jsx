import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { repo } from './data/storage'
import { createEmptyReport } from './data/calc'
import { Icon } from './components/ui'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

/** Mini-routeur basé sur le hash (#/historique) : le bouton retour du téléphone fonctionne. */
// Chemins internes ('/historique', '/cr/<id>') <-> hash simple ('#historique', '#cr-<id>').
const toHash = (p) => (p === '/' ? '' : p.replace(/^\/cr\//, 'cr-').replace(/^\//, ''))
const fromHash = (h) => {
  const s = h.replace(/^#\/?/, '')
  if (!s || s === 'tableau') return '/'
  if (s.startsWith('cr-')) return '/cr/' + s.slice(3)
  if (s.startsWith('cr/')) return '/cr/' + s.slice(3)
  return '/' + s
}

function useHashRoute() {
  const get = () => fromHash(window.location.hash)
  const [path, setPath] = useState(get)
  useEffect(() => {
    const on = () => { setPath(get()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const navigate = useCallback((to) => { window.location.hash = toHash(to) || 'tableau' }, [])
  return [path, navigate]
}

export function AppProvider({ children }) {
  const [path, navigate] = useHashRoute()
  const [profile, setProfile] = useState(null)
  const [settings, setSettings] = useState(null)
  const [reports, setReports] = useState([])
  const [toasts, setToasts] = useState([])

  const refresh = useCallback(async () => setReports(await repo.listReports()), [])

  useEffect(() => {
    (async () => {
      await refresh()
      setProfile(await repo.getProfile())
      setSettings(await repo.getSettings())
    })()
  }, [refresh])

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
    navigate(`/cr/${r.id}`)
  }, [navigate, refresh])

  const value = useMemo(() => ({
    path, navigate, profile, settings, reports, refresh, toast,
    saveProfile, saveSettings, saveReport, deleteReport, openMonth,
  }), [path, navigate, profile, settings, reports, refresh, toast, saveProfile, saveSettings, saveReport, deleteReport, openMonth])

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toast-wrap" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast"><Icon name={t.icon} size={18} />{t.msg}</div>
        ))}
      </div>
    </Ctx.Provider>
  )
}
