import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../../store'
import Screen from '../../components/Screen'
import { Button, Card, Chip, Confirm, Empty, H1, Icon, Input, Notice, Row, Select, T } from '../../components/ui'
import PreviewModal from '../../components/PreviewModal'
import ReportItem from '../../components/ReportItem'
import { STATUS } from '../../data/rubriques'
import { missingRequired, monthLabel } from '../../data/calc'
import { downloadPdf } from '../../pdf/savePdf'
import { C } from '../../theme'

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function Reports() {
  const { reports, deleteReport, saveReport, toast } = useApp()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [year, setYear] = useState('all')
  const [preview, setPreview] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [toTransmit, setToTransmit] = useState(null)

  const years = [...new Set(reports.map((r) => r.year))].sort((a, b) => b - a)
  const list = useMemo(() => reports.filter((r) => {
    if (status !== 'all' && r.status !== status) return false
    if (year !== 'all' && r.year !== year) return false
    if (q.trim()) {
      const hay = norm(`${monthLabel(r.month, r.year)} ${STATUS[r.status]?.label} ${r.infosSpeciales || ''} ${r.demo ? 'demo' : ''}`)
      if (!hay.includes(norm(q.trim()))) return false
    }
    return true
  }), [reports, q, status, year])

  const transmit = async () => {
    const r = toTransmit
    setToTransmit(null)
    if (missingRequired(r.profile).length) return toast('Informations obligatoires manquantes', 'CircleAlert')
    await saveReport({ ...r, status: 'transmis', transmittedAt: new Date().toISOString() })
    // Prototype : pas de serveur → le PDF est préparé pour être envoyé par l'utilisateur lui-même.
    await downloadPdf(r, {}).catch((e) => toast(e.message, 'CircleAlert'))
    toast('Statut « Transmis » enregistré', 'Send')
  }

  return (
    <Screen>
      <Row between>
        <View style={{ flex: 1 }}>
          <H1>Mes comptes rendus</H1>
          <T muted size={13.5}>{reports.length} enregistré(s)</T>
        </View>
        <Button icon="FilePlus" size="sm" onPress={() => router.push('/nouveau')}>Nouveau</Button>
      </Row>

      {reports.length > 0 ? (
        <Card style={{ gap: 10 }}>
          <View>
            <View style={{ position: 'absolute', left: 14, top: 16, zIndex: 1 }}><Icon name="Search" size={18} color={C.muted} /></View>
            <Input style={{ paddingLeft: 42 }} placeholder="Rechercher (ex. mars, 2026, brouillon)…" value={q} onChangeText={setQ} accessibilityLabel="Rechercher" autoCorrect={false} />
          </View>
          <Row wrap gap={8}>
            <Chip on={status === 'all'} onPress={() => setStatus('all')}>Tous</Chip>
            {Object.entries(STATUS).map(([k, s]) => <Chip key={k} on={status === k} onPress={() => setStatus(k)}>{s.label}</Chip>)}
          </Row>
          <Select label="Année" value={year} onChange={setYear} options={[['all', 'Toutes les années'], ...years.map((y) => [y, String(y)])]} />
        </Card>
      ) : null}

      <Card style={{ padding: 0 }}>
        {reports.length === 0 ? (
          <Empty icon="Files" title="Aucun compte rendu pour l'instant" text="Créez votre premier compte rendu mensuel : vos fiches apparaîtront ici."
            action={<Button icon="FilePlus" onPress={() => router.push('/nouveau')}>Remplir mon compte rendu</Button>} />
        ) : list.length === 0 ? (
          <Empty icon="Search" title="Aucun résultat" text="Modifiez la recherche ou les filtres." />
        ) : (
          list.map((r, i) => <ReportItem key={r.id} r={r} last={i === list.length - 1} onPreview={setPreview} onDelete={setToDelete} onTransmit={setToTransmit} />)
        )}
      </Card>

      {preview ? <PreviewModal visible report={preview} onClose={() => setPreview(null)} /> : null}

      <Confirm visible={!!toDelete} danger title="Supprimer ce compte rendu ?" confirmLabel="Supprimer définitivement"
        message={toDelete ? `Le compte rendu de ${monthLabel(toDelete.month, toDelete.year)} sera définitivement supprimé de cet appareil. Cette action est irréversible.` : ''}
        onCancel={() => setToDelete(null)}
        onConfirm={async () => { const r = toDelete; setToDelete(null); await deleteReport(r.id); toast('Compte rendu supprimé', 'Trash2') }} />

      <Confirm visible={!!toTransmit} title="Transmettre au faiseur de disciple ?" confirmLabel="Oui, transmettre"
        message={toTransmit ? `Vous êtes sur le point de transmettre le compte rendu de ${monthLabel(toTransmit.month, toTransmit.year)} à ${toTransmit.profile?.faiseur || 'votre faiseur de disciple'}.` : ''}
        onCancel={() => setToTransmit(null)} onConfirm={transmit}>
        <Notice tone="warn" icon="Info">
          Prototype : aucun envoi automatique (pas de serveur). Le statut passe à « Transmis » et le PDF est préparé pour que vous l'envoyiez vous-même. Les montants des dons ne sont pas inclus.
        </Notice>
      </Confirm>
    </Screen>
  )
}
