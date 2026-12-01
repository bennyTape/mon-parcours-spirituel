import { Platform } from 'react-native'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'

/**
 * Enregistre un fichier texte (ex. sauvegarde JSON) dans le cache puis ouvre la feuille de partage
 * du système (« Enregistrer dans Fichiers », WhatsApp, e-mail…). Renvoie false si l'action est impossible.
 */
export async function shareTextFile(filename, content, mimeType = 'application/json') {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([content], { type: mimeType }))
    const a = document.createElement('a')
    a.href = url; a.download = filename; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 3000)
    return true
  }
  const f = new File(Paths.cache, filename)
  f.create({ overwrite: true })
  await f.write(content)
  if (!(await Sharing.isAvailableAsync())) return false
  await Sharing.shareAsync(f.uri, { mimeType, dialogTitle: filename })
  return true
}
