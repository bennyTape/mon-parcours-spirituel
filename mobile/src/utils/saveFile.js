// Téléchargement de fichiers compatible :
// - navigateur classique / application installée : lien <a download>
// - page hébergée comme artefact Claude : capacité « downloads » (confirmation du visiteur)
let dlPromise = null
const inClaudeFrame = () => typeof window !== 'undefined' && window.claude && typeof window.claude.use === 'function'

export function canOpenInNewTab() { return !inClaudeFrame() }

export async function saveFile(filename, blob) {
  if (inClaudeFrame()) {
    dlPromise ||= window.claude.use('downloads').catch(() => null)
    const d = await dlPromise
    if (d) {
      try {
        await d.save({ filename, data: blob })
        return 'saved'
      } catch (e) {
        if (e?.code === 'declined') return 'declined'
        throw new Error(e?.message || 'Téléchargement indisponible')
      }
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'saved'
}
