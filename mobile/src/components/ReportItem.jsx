import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../store'
import { Badge, IconButton, Progress, Row, StatusBadge, T } from './ui'
import { MONTHS } from '../data/rubriques'
import { monthLabel, monthShort, progress } from '../data/calc'
import { C } from '../theme'

export default function ReportItem({ r, onPreview, onDelete, onTransmit, compact, last }) {
  const { settings } = useApp()
  const prog = progress(r)
  return (
    <Row style={{ padding: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }} gap={12}>
      <View style={{ width: 48, height: 52, borderRadius: 12, backgroundColor: C.blue50, alignItems: 'center', justifyContent: 'center' }}>
        <T bold size={14.5} color={C.blue700}>{monthShort(r.month, r.year).split(' ')[0].replace('.', '')}</T>
        <T size={11} color={C.blue700}>{r.year}</T>
      </View>
      <Pressable style={{ flex: 1, gap: 6 }} onPress={() => router.push(`/cr/${r.id}`)} accessibilityRole="button" accessibilityLabel={`Ouvrir ${MONTHS[r.month - 1]} ${r.year}`}>
        <Row wrap gap={6}>
          <T bold>{monthLabel(r.month, r.year)}</T>
          <StatusBadge status={r.status} />
          {r.demo ? <Badge tone="demo">Démo</Badge> : null}
          {r.downloadedAt && !compact ? <Badge tone="ok">Téléchargée</Badge> : null}
        </Row>
        <Row gap={8}>
          <View style={{ width: 80 }}><Progress value={prog.percent} /></View>
          <T muted size={12}>{prog.percent} %</T>
        </Row>
      </Pressable>
      <Row gap={0}>
        {onPreview ? <IconButton plain icon="Eye" label="Aperçu et PDF" onPress={() => onPreview(r)} /> : null}
        {onTransmit && settings.transmissionEnabled && r.status === 'complete' && !r.demo
          ? <IconButton plain icon="Send" label="Transmettre au faiseur de disciple" onPress={() => onTransmit(r)} /> : null}
        {onDelete ? <IconButton plain icon="Trash2" label="Supprimer" onPress={() => onDelete(r)} /> : null}
      </Row>
    </Row>
  )
}
