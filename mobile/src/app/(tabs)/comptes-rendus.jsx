import { useMemo, useState } from 'react'
import { Pressable, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../../store'
import Screen from '../../components/Screen'
import { Button, Confirm, DemoPill, Empty, Icon, IconButton, Notice, PageTitle, Progress, Row, Select, Sheet, StatusBadge, T } from '../../components/ui'
import PreviewModal from '../../components/PreviewModal'
import { useStartReport } from '../../components/Shell'
import { MONTHS, STATUS } from '../../data/rubriques'
import { fmtStamp, missingRequired, monthLabel, progress } from '../../data/calc'
import { downloadPdf } from '../../pdf/savePdf'
import { C, F, SHADOW } from '../../theme'

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function ActionBtn({ icon, children, onPress, danger, label }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ flex: danger ? 0 : 1, width: danger ? 40 : undefined, minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 7, backgroundColor: pressed ? C.blueSoft : C.subtle })}>
      <Icon name={icon} size={16} color={danger ? '#a85b5b' : '#557181'} />
      {children ? <T w="s" size={12.5} color="#557181">{children}</T> : null}
    </Pressable>
  )
}

/** Carte d'un compte rendu (.report-card). */
function ReportCard({ r, onMore, onPreview, onDelete }) {
  const p = progress(r).percent
  return (
    <View style={[{ backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2eaee', borderRadius: 15, padding: 17 }, SHADOW.card]}>
      <Row align="flex-start" gap={8}>
        <View style={{ width: 50, height: 54, borderRadius: 9, backgroundColor: C.blueSofter, alignItems: 'center', justifyContent: 'center' }}>
          <T w="b" size={11} color="#2b688e" style={{ textTransform: 'uppercase' }} lh={14}>{MONTHS[r.month - 1].slice(0, 3)}</T>
          <T w="b" size={12} color="#2b688e" lh={16}>{r.year}</T>
        </View>
        <StatusBadge status={r.status} />
        <View style={{ marginLeft: 'auto' }}><IconButton icon="Ellipsis" label={`Plus d'actions pour ${monthLabel(r.month, r.year)}`} onPress={() => onMore(r)} size={38} /></View>
      </Row>
      <T display w="s" size={16} color="#2d444f" style={{ marginTop: 14 }}>{monthLabel(r.month, r.year)}</T>
      <T size={11.5} color="#8b989f" style={{ marginTop: 4 }}>
        Complété à {p}% • Modifié le {fmtStamp(r.updatedAt)}
      </T>
      {r.demo ? <DemoPill style={{ marginTop: 11 }}>Démonstration</DemoPill> : null}
      <View style={{ marginTop: 14 }}><Progress value={p} /></View>
      <Row gap={7} style={{ borderTopWidth: 1, borderTopColor: C.lineSoft, marginTop: 15, paddingTop: 13 }}>
        <ActionBtn icon="Pencil" onPress={() => router.navigate(`/cr/${r.id}`)}>Modifier</ActionBtn>
        <ActionBtn icon="Eye" onPress={() => onPreview(r)}>Ouvrir</ActionBtn>
        <ActionBtn icon="Trash2" danger label={`Supprimer ${monthLabel(r.month, r.year)}`} onPress={() => onDelete(r)} />
      </Row>
    </View>
  )
}

export default function Reports() {
  const { reports, deleteReport, saveReport, settings, toast } = useApp()
  const start = useStartReport()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [focus, setFocus] = useState(false)
  const [preview, setPreview] = useState(null)
  const [more, setMore] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [toTransmit, setToTransmit] = useState(null)

  const list = useMemo(() => reports.filter((r) => {
    if (status !== 'all' && r.status !== status) return false
    if (q.trim()) {
      const hay = norm(`${monthLabel(r.month, r.year)} ${STATUS[r.status]?.label} ${r.demo ? 'demo' : ''}`)
      if (!hay.includes(norm(q.trim()))) return false
    }
    return true
  }), [reports, q, status])

  const transmit = async () => {
    const r = toTransmit
    setToTransmit(null)
    if (missingRequired(r.profile).length) return toast('Informations obligatoires manquantes', 'CircleAlert')
    await saveReport({ ...r, status: 'transmis', transmittedAt: new Date().toISOString() })
    // Prototype : pas de serveur → le PDF est préparé pour être envoyé par l'utilisateur lui-même.
    await downloadPdf(r, { devise: settings.devise }).catch((e) => toast(e.message, 'CircleAlert'))
    toast('Statut « Transmis » enregistré')
  }

  return (
    <Screen>
      <PageTitle eyebrow="Vos documents" title="Mes comptes rendus" desc="Consultez, modifiez et téléchargez vos fiches mensuelles." />
      <Button icon="Plus" onPress={start}>Nouveau compte rendu</Button>

      {/* Filtres (.filter-bar) */}
      <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 13, padding: 10, backgroundColor: '#fff', gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: focus ? C.focus : C.input, borderRadius: 9, paddingHorizontal: 11 }}>
          <Icon name="Search" size={18} color="#93a1a8" />
          <TextInput value={q} onChangeText={setQ} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
            placeholder="Rechercher un mois ou une année…" placeholderTextColor={C.placeholder} accessibilityLabel="Rechercher un mois ou une année" autoCorrect={false}
            style={{ flex: 1, height: 44, fontSize: 14.5, color: '#475d69', fontFamily: F.r }} />
          {q ? <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityLabel="Effacer la recherche"><Icon name="X" size={16} color="#93a1a8" /></Pressable> : null}
        </View>
        <Select label="Statut" value={status} onChange={setStatus} options={[['all', 'Tous'], ...Object.entries(STATUS).map(([k, s]) => [k, s.label])]} />
      </View>

      {reports.length === 0 ? (
        <Empty icon="FileText" title="Aucun compte rendu pour l'instant" text="Créez votre première fiche mensuelle : elle apparaîtra ici."
          action={<Button icon="Plus" onPress={start}>Créer une fiche</Button>} />
      ) : list.length === 0 ? (
        <Empty icon="FileText" title="Aucun compte rendu trouvé" text="Modifiez vos filtres ou créez une nouvelle fiche mensuelle."
          action={<Button icon="Plus" onPress={start}>Créer une fiche</Button>} />
      ) : (
        <View style={{ gap: 15 }}>
          {list.map((r) => <ReportCard key={r.id} r={r} onMore={setMore} onPreview={setPreview} onDelete={setToDelete} />)}
        </View>
      )}

      {preview ? <PreviewModal visible report={preview} onClose={() => setPreview(null)} /> : null}

      <Sheet visible={!!more} title={more ? monthLabel(more.month, more.year) : ''} eyebrow="Actions" onClose={() => setMore(null)}>
        {more ? (
          <View style={{ padding: 16, gap: 10 }}>
            <Button variant="secondary" icon="Pencil" onPress={() => { const r = more; setMore(null); router.navigate(`/cr/${r.id}`) }}>Modifier</Button>
            <Button variant="secondary" icon="Download" onPress={() => { const r = more; setMore(null); setPreview(r) }}>Aperçu et téléchargement (PDF)</Button>
            {settings.transmissionEnabled && more.status === 'complete' && !more.demo
              ? <Button variant="secondary" icon="Send" onPress={() => { const r = more; setMore(null); setToTransmit(r) }}>Transmettre au faiseur de disciple</Button> : null}
            <Button variant="danger" icon="Trash2" onPress={() => { const r = more; setMore(null); setToDelete(r) }}>Supprimer</Button>
          </View>
        ) : null}
      </Sheet>

      <Confirm visible={!!toDelete} danger title="Supprimer ce compte rendu ?" confirmLabel="Supprimer"
        message={toDelete ? `La fiche de ${monthLabel(toDelete.month, toDelete.year)} sera définitivement supprimée de cet appareil.` : ''}
        onCancel={() => setToDelete(null)}
        onConfirm={async () => { const r = toDelete; setToDelete(null); await deleteReport(r.id); toast('Compte rendu supprimé') }} />

      <Confirm visible={!!toTransmit} icon="Send" title="Transmettre au faiseur de disciple ?" confirmLabel="Oui, transmettre"
        message={toTransmit ? `Vous êtes sur le point de transmettre le compte rendu de ${monthLabel(toTransmit.month, toTransmit.year)} à ${toTransmit.profile?.faiseur || 'votre faiseur de disciple'}.` : ''}
        onCancel={() => setToTransmit(null)} onConfirm={transmit}>
        <Notice tone="gold" icon="Info" style={{ marginTop: 14 }}>
          Prototype : aucun envoi automatique (pas de serveur). Le statut passe à « Transmis » et le PDF est préparé pour que vous l'envoyiez vous-même. Les montants des dons ne sont pas inclus.
        </Notice>
      </Confirm>
    </Screen>
  )
}
