// Couche d'accès aux données (« repository »).
// Toutes les fonctions sont asynchrones : pour brancher plus tard une base de données
// et une authentification, il suffit de remplacer cette implémentation par des appels
// API (ex. fetch('/api/reports')) sans toucher aux pages.
//
// Prototype : stockage LOCAL dans le navigateur (localStorage), propre à cet appareil.
// Aucune sauvegarde cloud n'existe. Si localStorage est indisponible, les données ne
// vivent qu'en mémoire pendant la session.

const PREFIX = 'mps.v1.'
const memory = new Map()

function detectStorage() {
  try {
    const k = PREFIX + '__test'
    window.localStorage.setItem(k, '1')
    window.localStorage.removeItem(k)
    return true
  } catch {
    return false
  }
}

export const storageMode = detectStorage() ? 'local' : 'memory'

function read(key, fallback) {
  try {
    const raw = storageMode === 'local' ? window.localStorage.getItem(PREFIX + key) : memory.get(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  const raw = JSON.stringify(value)
  try {
    if (storageMode === 'local') window.localStorage.setItem(PREFIX + key, raw)
    else memory.set(key, raw)
  } catch {
    memory.set(key, raw)
  }
}

export const DEFAULT_PROFILE = {
  eglise: '', zone: '', assemblee: '', nom: '', prenoms: '',
  nbDisciples: '', contacts: '', email: '', faiseur: '',
}

export const DEFAULT_SETTINGS = {
  devise: 'FCFA',
  transmissionEnabled: false,
  maskAmounts: true,
  pinHash: null,
  onboarded: false,
}

const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2))

export const repo = {
  async getProfile() { return { ...DEFAULT_PROFILE, ...read('profile', {}) } },
  async saveProfile(p) { write('profile', p); return p },

  async getSettings() { return { ...DEFAULT_SETTINGS, ...read('settings', {}) } },
  async saveSettings(s) { write('settings', s); return s },

  async listReports() {
    return read('reports', []).sort((a, b) => b.year - a.year || b.month - a.month)
  },
  async getReport(id) { return read('reports', []).find((r) => r.id === id) || null },
  async findByMonth(year, month) {
    return read('reports', []).find((r) => r.year === year && r.month === month) || null
  },
  async saveReport(report) {
    const all = read('reports', [])
    // Règle métier : un seul compte rendu par disciple et par mois.
    const clash = all.find((r) => r.year === report.year && r.month === report.month && r.id !== report.id)
    if (clash) throw new Error('Un compte rendu existe déjà pour ce mois.')
    const next = { ...report, id: report.id || uid(), updatedAt: new Date().toISOString() }
    if (!next.createdAt) next.createdAt = next.updatedAt
    const idx = all.findIndex((r) => r.id === next.id)
    if (idx >= 0) {
      // Conserve les horodatages de téléchargement/transmission si l'écran n'en a pas connaissance
      for (const k of ['downloadedAt', 'transmittedAt']) if (!next[k] && all[idx][k]) next[k] = all[idx][k]
      all[idx] = next
    }
    else all.push(next)
    write('reports', all)
    return next
  },
  async deleteReport(id) { write('reports', read('reports', []).filter((r) => r.id !== id)) },
  async deleteDemoReports() { write('reports', read('reports', []).filter((r) => !r.demo)) },
  async importReports(list) {
    const all = read('reports', [])
    for (const r of list) {
      if (!all.some((x) => x.year === r.year && x.month === r.month)) all.push({ ...r, id: uid() })
    }
    write('reports', all)
  },
  async wipeAll() {
    for (const k of ['profile', 'settings', 'reports']) {
      try { window.localStorage.removeItem(PREFIX + k) } catch { /* ignore */ }
      memory.delete(k)
    }
  },
  async exportAll() {
    return { profile: read('profile', {}), reports: read('reports', []), exportedAt: new Date().toISOString() }
  },
}

export async function hashPin(pin) {
  const data = new TextEncoder().encode('mps-salt:' + pin)
  if (crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data)
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  let h = 0
  for (const c of data) h = (h * 31 + c) | 0
  return String(h)
}
