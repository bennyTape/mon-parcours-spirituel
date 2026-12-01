import { useMemo, useState } from 'react'
import { Platform, View } from 'react-native'
import { WebView } from 'react-native-webview'
import { useApp } from '../store'
import { Button, DemoPill, Notice, Sheet, SwitchRow, T } from './ui'
import { buildFicheHtml, A4 } from '../pdf/ficheHtml'
import { downloadPdf } from '../pdf/savePdf'
import { fileName, missingRequired, monthLabel } from '../data/calc'
import { repo } from '../data/storage'
import { C } from '../theme'

/** Aperçu fidèle de la fiche (même document que le PDF) + téléchargement du PDF A4. */
export default function PreviewModal({ report, visible, onClose }) {
  const { settings, toast, refresh } = useApp()
  const [includeAmounts, setIncludeAmounts] = useState(false)
  const [busy, setBusy] = useState(false)
  const [boxW, setBoxW] = useState(0)
  const scale = boxW ? boxW / A4.width : 1
  const opts = useMemo(() => ({ includeAmounts, devise: settings.devise }), [includeAmounts, settings.devise])
  const html = useMemo(() => (visible ? buildFicheHtml(report, opts) : ''), [visible, report, opts])
  const missing = missingRequired(report.profile)

  const download = async () => {
    setBusy(true)
    try {
      const name = await downloadPdf(report, opts)
      if (name && report.id) {
        await repo.saveReport({ ...report, downloadedAt: new Date().toISOString() })
        await refresh()
        toast('Fiche prête : choisissez où l\'enregistrer')
      }
    } catch (e) {
      toast(e?.message || 'Échec de la génération du PDF', 'CircleAlert')
    } finally { setBusy(false) }
  }

  return (
    <Sheet visible={visible} full eyebrow="Aperçu de la fiche" title={report ? monthLabel(report.month, report.year) : 'Fiche vierge'} onClose={onClose}
      headerRight={<Button size="sm" icon="Download" loading={busy} onPress={download} label="Télécharger ma fiche en PDF">Télécharger</Button>}>
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6, gap: 8, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#dfe7ea' }}>
          {missing.length > 0 && <Notice tone="gold" icon="CircleAlert">Informations obligatoires manquantes : nom, prénoms et église locale.</Notice>}
          {report.demo ? <DemoPill>Fiche de démonstration : le PDF le mentionne</DemoPill> : null}
          <SwitchRow value={includeAmounts} onChange={setIncludeAmounts} label="Inclure les montants des dons" desc="Désactivé par défaut : ces montants sont confidentiels." />
          <T size={11.5} color={C.faint}>{fileName(report)} · A4</T>
        </View>
        <View
          onLayout={(e) => setBoxW(e.nativeEvent.layout.width)}
          style={{ flex: 1, backgroundColor: '#f2f5f6', overflow: 'hidden' }}
        >
          {Platform.OS === 'web'
            ? (boxW > 0 && (
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
                <iframe
                  title="Aperçu de la fiche" srcDoc={html}
                  style={{ width: A4.width, height: `calc(100% / ${scale})`, border: 0, background: '#fff', transform: `scale(${scale})`, transformOrigin: '0 0', display: 'block' }}
                />
              </div>
            ))
            : <WebView originWhitelist={['*']} source={{ html }} style={{ flex: 1 }} scalesPageToFit />}
        </View>
      </View>
    </Sheet>
  )
}
