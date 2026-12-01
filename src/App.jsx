import { useState } from 'react'
import { useApp } from './store'
import { Icon, IconButton, Button, Modal } from './components/ui'
import { hashPin, storageMode } from './data/storage'
import { buildDemoReports } from './data/demo'
import { repo } from './data/storage'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'
import ReportForm from './pages/ReportForm'
import Reports from './pages/Reports'
import History from './pages/History'
import Settings from './pages/Settings'
import NewReport from './pages/NewReport'

const NAV = [
  { to: '/', label: 'Tableau de bord', short: 'Accueil', icon: 'LayoutDashboard' },
  { to: '/nouveau', label: 'Nouveau compte rendu', short: 'Nouveau', icon: 'FilePlus' },
  { to: '/comptes-rendus', label: 'Mes comptes rendus', short: 'Fiches', icon: 'Files' },
  { to: '/historique', label: 'Historique et graphiques', short: 'Historique', icon: 'ChartLine' },
  { to: '/profil', label: 'Mon profil', short: 'Profil', icon: 'User' },
  { to: '/parametres', label: 'Paramètres', short: 'Paramètres', icon: 'Settings' },
]

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark"><Icon name="BookOpen" size={18} /></div>
      <span>Mon Parcours Spirituel</span>
    </div>
  )
}

function LockScreen({ onUnlock }) {
  const { settings } = useApp()
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    if ((await hashPin(pin)) === settings.pinHash) onUnlock()
    else { setErr('Code incorrect.'); setPin('') }
  }
  return (
    <div className="lock">
      <form className="card stack center" style={{ width: '100%', maxWidth: 360 }} onSubmit={submit}>
        <div className="row" style={{ justifyContent: 'center' }}><Brand /></div>
        <p className="muted small">Saisissez votre code pour accéder à vos comptes rendus.</p>
        <input className="input pin" type="password" inputMode="numeric" autoFocus maxLength={8}
          value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} aria-label="Code PIN" />
        {err && <p className="error">{err}</p>}
        <Button type="submit" icon="LockOpen" block disabled={pin.length < 4}>Déverrouiller</Button>
      </form>
    </div>
  )
}

function Onboarding() {
  const { saveSettings, navigate, refresh, profile, toast } = useApp()
  const close = () => saveSettings({ onboarded: true })
  const demo = async () => {
    await repo.importReports(buildDemoReports(profile))
    await refresh()
    await close()
    toast('Données de démonstration chargées', 'Database')
  }
  return (
    <Modal title="Bienvenue" icon="BookOpen" onClose={close}>
      <div className="stack">
        <p>
          <b>Mon Parcours Spirituel</b> remplace la fiche papier mensuelle : notez vos activités chaque semaine,
          les totaux se calculent seuls, puis téléchargez votre fiche en PDF.
        </p>
        <div className="notice info">
          <Icon name="ShieldCheck" size={18} />
          <div>Vos données restent <b>sur cet appareil</b> et ne sont partagées avec personne. Aucune note ni jugement n'est attribué.</div>
        </div>
        <Button icon="User" block onClick={async () => { await close(); navigate('/profil') }}>Compléter mon profil</Button>
        <Button variant="secondary" icon="Database" block onClick={demo}>Découvrir avec des données de démonstration</Button>
      </div>
    </Modal>
  )
}

export default function App() {
  const { path, navigate, settings, profile } = useApp()
  const [unlocked, setUnlocked] = useState(false)

  if (!settings || !profile) return null
  if (settings.pinHash && !unlocked) return <LockScreen onUnlock={() => setUnlocked(true)} />

  let page
  const crMatch = path.match(/^\/cr\/([^/]+)/)
  if (crMatch) page = <ReportForm id={crMatch[1]} key={crMatch[1]} />
  else if (path === '/nouveau') page = <NewReport />
  else if (path === '/comptes-rendus') page = <Reports />
  else if (path === '/historique') page = <History />
  else if (path === '/profil') page = <Profile />
  else if (path === '/parametres') page = <Settings />
  else page = <Dashboard />

  const active = (to) => (to === '/' ? path === '/' : path.startsWith(to)) || (to === '/comptes-rendus' && !!crMatch)
  const mobileNav = [NAV[0], NAV[2], NAV[1], NAV[3], NAV[4]]

  return (
    <div className="app">
      <aside className="sidebar" aria-label="Navigation principale">
        <Brand />
        {NAV.map((n) => (
          <button key={n.to} className={`navitem ${active(n.to) ? 'active' : ''}`} onClick={() => navigate(n.to)}>
            <Icon name={n.icon} /> {n.label}
          </button>
        ))}
        <div className="foot">
          <div className="row"><Icon name={storageMode === 'local' ? 'Lock' : 'CloudOff'} size={14} />
            {storageMode === 'local' ? 'Stockage local sur cet appareil' : 'Stockage temporaire (session)'}</div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <Brand />
          <div className="grow" />
          {settings.pinHash && <IconButton icon="Lock" label="Verrouiller" plain onClick={() => setUnlocked(false)} />}
          <span className="hide-desktop">
            <IconButton icon="Settings" label="Paramètres" plain onClick={() => navigate('/parametres')} />
          </span>
        </header>
        {storageMode === 'memory' && (
          <div className="notice warn" style={{ borderRadius: 0 }}>
            <Icon name="CloudOff" size={18} />
            <div>Le stockage du navigateur est indisponible : vos saisies seront perdues à la fermeture de la page. Téléchargez vos fiches en PDF.</div>
          </div>
        )}
        <main className="content">{page}</main>
      </div>

      <nav className="bottomnav" aria-label="Navigation">
        {mobileNav.map((n) => n.to === '/nouveau' ? (
          <button key={n.to} onClick={() => navigate(n.to)} aria-label={n.label}>
            <span className="fab"><Icon name="Plus" size={24} /></span>
          </button>
        ) : (
          <button key={n.to} className={active(n.to) ? 'active' : ''} onClick={() => navigate(n.to)}>
            <Icon name={n.icon} size={22} />
            {n.short}
          </button>
        ))}
      </nav>

      {!settings.onboarded && <Onboarding />}
    </div>
  )
}
