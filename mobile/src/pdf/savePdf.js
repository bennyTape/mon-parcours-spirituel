import { Platform } from 'react-native'
import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { File, Paths } from 'expo-file-system'
import { buildFicheHtml, A4 } from './ficheHtml'
import { fileName } from '../data/calc'

/**
 * Génère le PDF réel (A4) puis ouvre la feuille de partage du système :
 * « Enregistrer dans Fichiers / Drive », WhatsApp, e-mail, impression…
 * Renvoie le nom du fichier, ou null si l'utilisateur n'a rien enregistré.
 */
export async function downloadPdf(report, opts = {}) {
  const html = buildFicheHtml(report, opts)
  const name = opts.blank ? 'Fiche_mensuelle_vierge.pdf' : fileName(report)

  if (Platform.OS === 'web') {
    // Web (tests uniquement) : boîte de dialogue d'impression du navigateur → « Enregistrer en PDF ».
    await Print.printAsync({ html })
    return name
  }

  const { uri } = await Print.printToFileAsync({ html, width: A4.width, height: A4.height })
  // Le fichier produit a un nom aléatoire : on le copie sous le nom normalisé demandé.
  const target = new File(Paths.cache, name)
  try { target.delete() } catch { /* absent */ }
  await new File(uri).copy(target)

  if (!(await Sharing.isAvailableAsync())) throw new Error("Le partage de fichiers n'est pas disponible sur cet appareil.")
  await Sharing.shareAsync(target.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: name })
  return name
}
