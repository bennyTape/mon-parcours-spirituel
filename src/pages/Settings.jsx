import { useState } from 'react'
import { useApp } from '../store'
import { Button, Confirm, Field, Icon, Modal, Notice, Switch } from '../components/ui'
import { repo, hashPin, storageMode } from '../data/storage'
import { buildDemoReports } from '../data/demo'
import { downloadPdf } from '../pdf/generatePdf'
import { saveFile } from '../utils/saveFile'

const DEVISES = ['FCFA', 'XAF', 'EUR', 'USD', 'CDF', 'GHS', 'NGN', 'MAD', 'CHF', 'CAD', 'GBP']

export default function Settings() {
  const { settings, saveSettings, reports, refresh, profile, toast } = useApp()
  const [modal, setModal] = useState(null)
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [custom, setCustom] = useState(DEVISES.includes(settings.devise) ? '' : settings.devise)
  const hasDemo = reports.some((r) => r.demo)

  const loadDemo = async () => {
    await repo.importReports(buildDemoReports(profile))
    await refresh()
    toast('Données de démonstration chargées', 'Database')
  }
  const removeDemo = async () => { await repo.deleteDemoReports(); await refresh(); toast('Données de démonstration supprimées', 'Trash2') }
  const exportJson = async () => {
    const data = await repo.exportAll()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    try {
      const st = await saveFile(`sauvegarde_mon_parcours_spirituel_${new Date().toISOString().slice(0, 10)}.json`, blob)
      if (st === 'saved') toast('Sauvegarde téléchargée', 'Download')
    } catch (e) { toast(e.message, 'CircleAlert') }
  }
  const setPinCode = async () => {
    await saveSettings({ pinHash: await hashPin(pin) })
    setModal(null); setPin(''); setPin2('')
    toast('Code de verrouillage activé', 'Lock')
  }

  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <h1>Paramètres</h1>

      <div className="card">
        <h2 style={{ marginBottom: 8 }}>Dons à Dieu</h2>
        <Field label="Devise des montants" htmlFor="dev">
          <select id="dev" className="select" value={DEVISES.includes(settings.devise) ? settings.devise : 'autre'}
            onChange={(e) => e.target.value !== 'autre' ? saveSettings({ devise: e.target.value }) : setCustom(settings.devise)}>
            {DEVISES.map((d) => <option key={d}>{d}</option>)}
            <option value="autre">Autre…</option>
          </select>
        </Field>
        {!DEVISES.includes(settings.devise) || custom ? (
          <div className="row mt">
            <input className="input" placeholder="Ex. GNF" value={custom} maxLength={6} onChange={(e) => setCustom(e.target.value.toUpperCase())} />
            <Button variant="secondary" onClick={() => custom && saveSettings({ devise: custom })}>Appliquer</Button>
          </div>
        ) : null}
        <div className="divider mt" />
        <Switch checked={settings.maskAmounts} onChange={(v) => saveSettings({ maskAmounts: v })}
          label="Masquer les montants à l'écran" desc="Les montants s'affichent en •••• (bouton œil pour les révéler)." />
      </div>

      <div className="card">
        <h2 style={{ marginBottom: 4 }}>Confidentialité</h2>
        <Switch checked={!!settings.pinHash} onChange={(v) => v ? setModal('pin') : setModal('nopin')}
          label="Verrouiller l'application par un code"
          desc="Protection simple de l'accès sur cet appareil (ce n'est pas un chiffrement des données)." />
        <div className="divider" />
        <Switch checked={settings.transmissionEnabled} onChange={(v) => saveSettings({ transmissionEnabled: v })}
          label="Activer la transmission au faiseur de disciple"
          desc="Ajoute un bouton « Transmettre » sur les comptes rendus complétés. Une confirmation est toujours demandée ; rien n'est partagé automatiquement." />
      </div>

      <div className="card stack-sm">
        <h2>Fiches</h2>
        <Button variant="secondary" icon="FileDown" onClick={() => downloadPdf(null, { blank: true, devise: settings.devise }).catch((e) => toast(e.message, 'CircleAlert'))}>Télécharger une fiche vierge (PDF)</Button>
      </div>

      <div className="card stack-sm">
        <h2>Données</h2>
        <Notice icon={storageMode === 'local' ? 'Lock' : 'CloudOff'}>
          {storageMode === 'local'
            ? <>Vos données sont enregistrées <b>localement dans ce navigateur</b>, sur cet appareil uniquement. Il n'y a <b>pas de sauvegarde cloud</b> : vider les données du navigateur les efface. Exportez une sauvegarde régulièrement.</>
            : <>Le stockage du navigateur est indisponible : les données disparaîtront à la fermeture de la page.</>}
        </Notice>
        <div className="row wrap">
          <Button variant="secondary" icon="Download" onClick={exportJson}>Exporter une sauvegarde (JSON)</Button>
          {hasDemo
            ? <Button variant="secondary" icon="Trash2" onClick={removeDemo}>Supprimer les données de démo</Button>
            : <Button variant="secondary" icon="Database" onClick={loadDemo}>Charger des données de démonstration</Button>}
        </div>
        <p className="xs muted">Les données de démonstration couvrent les 5 mois précédents (sans écraser un mois existant) et sont marquées « Démo ».</p>
        <div className="divider" />
        <Button variant="danger" icon="Trash2" onClick={() => setModal('wipe')}>Effacer toutes mes données</Button>
      </div>

      <div className="card stack-sm">
        <h2>À propos du prototype</h2>
        <p className="small muted">
          Architecture prête pour une évolution : couche d'accès aux données isolée (remplaçable par une API et une base de données),
          et rôles prévus — disciple, faiseur de disciple, administrateur. Aucun compte rendu n'est affiché publiquement.
        </p>
        <p className="xs muted"><Icon name="Info" size={12} /> Version 1.0 · Prototype</p>
      </div>

      {modal === 'pin' && (
        <Modal title="Définir un code" icon="Lock" onClose={() => setModal(null)}
          footer={<><Button variant="secondary" onClick={() => setModal(null)}>Annuler</Button>
            <Button disabled={pin.length < 4 || pin !== pin2} onClick={setPinCode}>Activer</Button></>}>
          <div className="stack">
            <Field label="Code (4 à 8 chiffres)" htmlFor="p1">
              <input id="p1" className="input pin" type="password" inputMode="numeric" maxLength={8} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
            </Field>
            <Field label="Confirmer le code" htmlFor="p2" error={pin2 && pin !== pin2 ? 'Les codes ne correspondent pas' : null}>
              <input id="p2" className="input pin" type="password" inputMode="numeric" maxLength={8} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} />
            </Field>
            <p className="xs muted">En cas d'oubli, il faudra effacer les données du navigateur.</p>
          </div>
        </Modal>
      )}
      {modal === 'nopin' && (
        <Confirm title="Désactiver le code ?" message="L'application ne demandera plus de code à l'ouverture." confirmLabel="Désactiver"
          onCancel={() => setModal(null)} onConfirm={async () => { await saveSettings({ pinHash: null }); setModal(null); toast('Code désactivé', 'LockOpen') }} />
      )}
      {modal === 'wipe' && (
        <Confirm danger title="Effacer toutes les données ?" confirmLabel="Tout effacer"
          message="Profil, comptes rendus et paramètres seront définitivement supprimés de cet appareil. Pensez à exporter une sauvegarde avant."
          onCancel={() => setModal(null)}
          onConfirm={async () => { await repo.wipeAll(); window.location.hash = ''; window.location.reload() }} />
      )}
    </div>
  )
}
