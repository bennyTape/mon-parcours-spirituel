// Couche d'accès aux données (« repository ») — même interface que la version web.
// Toutes les fonctions sont asynchrones : pour brancher une base de données et une
// authentification (ex. Supabase), il suffit de remplacer ce fichier par des appels API.
//
// Prototype : stockage LOCAL sur le téléphone (AsyncStorage). Aucune sauvegarde cloud.
// Le code PIN est conservé dans le coffre sécurisé du système (expo-secure-store).

import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import * as Crypto from 'expo-crypto'
import { patchReportValues } from './calc'
import { Platform } from 'react-native'

const PREFIX = 'mps.v1.'

export const DEFAULT_PROFILE = {
  eglise: '', zone: '', assemblee: '', nom: '', prenoms: '',
  nbDisciples: '', contacts: '', email: '', faiseur: '',
}

export const DEFAULT_SETTINGS = {
  devise: 'FCFA',
  transmissionEnabled: false,
  maskAmounts: true,
  pinEnabled: false,
  biometric: false,
  onboarded: false,
}

async function read(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}
const write = (key, value) => AsyncStorage.setItem(PREFIX + key, JSON.stringify(value))

// Les lectures-modifications-écritures sont sérialisées pour éviter les écrasements
// (ex. enregistrement automatique + bouton « brouillon » presque simultanés).
let chain = Promise.resolve()
const serial = (fn) => {
  const run = chain.then(fn, fn)
  chain = run.catch(() => {})
  return run
}

const uid = () => Crypto.randomUUID()

export const repo = {
  async getProfile() { return { ...DEFAULT_PROFILE, ...(await read('profile', {})) } },
  async saveProfile(p) { await write('profile', p); return p },

  async getSettings() { return { ...DEFAULT_SETTINGS, ...(await read('settings', {})) } },
  async saveSettings(s) { await write('settings', s); return s },

  // Les fiches enregistrées avec une ancienne structure de rubriques sont remises au format actuel à la lecture.
  async listReports() {
    return (await read('reports', [])).map(patchReportValues).sort((a, b) => b.year - a.year || b.month - a.month)
  },
  async getReport(id) { return patchReportValues((await read('reports', [])).find((r) => r.id === id) || null) },
  async findByMonth(year, month) {
    return patchReportValues((await read('reports', [])).find((r) => r.year === year && r.month === month) || null)
  },
  saveReport(report) {
    return serial(async () => {
      const all = await read('reports', [])
      // Règle métier : un seul compte rendu par disciple et par mois.
      const clash = all.find((r) => r.year === report.year && r.month === report.month && r.id !== report.id)
      if (clash) throw new Error('Un compte rendu existe déjà pour ce mois.')
      const next = { ...report, id: report.id || uid(), updatedAt: new Date().toISOString() }
      if (!next.createdAt) next.createdAt = next.updatedAt
      const idx = all.findIndex((r) => r.id === next.id)
      if (idx >= 0) {
        for (const k of ['downloadedAt', 'transmittedAt']) if (!next[k] && all[idx][k]) next[k] = all[idx][k]
        all[idx] = next
      } else all.push(next)
      await write('reports', all)
      return next
    })
  },
  deleteReport(id) {
    return serial(async () => write('reports', (await read('reports', [])).filter((r) => r.id !== id)))
  },
  deleteDemoReports() {
    return serial(async () => write('reports', (await read('reports', [])).filter((r) => !r.demo)))
  },
  importReports(list) {
    return serial(async () => {
      const all = await read('reports', [])
      for (const r of list) {
        if (all.some((x) => x.year === r.year && x.month === r.month)) continue
        // Date de modification plausible : le 25 du mois concerné (fiches d'exemple).
        const when = r.updatedAt || new Date(r.year, r.month - 1, 25, 20, 0).toISOString()
        all.push({ ...r, id: uid(), updatedAt: when, createdAt: r.createdAt || when })
      }
      await write('reports', all)
    })
  },
  async wipeAll() {
    await AsyncStorage.multiRemove(['profile', 'settings', 'reports'].map((k) => PREFIX + k))
    await secure.del('pin')
  },
  async exportAll() {
    return { profile: await read('profile', {}), reports: await read('reports', []), exportedAt: new Date().toISOString() }
  },
}

// ---- Code PIN : haché (SHA-256 + sel) et stocké dans le coffre sécurisé du système.
// Sur le web (utilisé seulement pour tester), le coffre n'existe pas : repli sur AsyncStorage.
export const secure = {
  async get(k) {
    try { return Platform.OS === 'web' ? await AsyncStorage.getItem(PREFIX + 'sec.' + k) : await SecureStore.getItemAsync(PREFIX + k) } catch { return null }
  },
  async set(k, v) {
    if (Platform.OS === 'web') return AsyncStorage.setItem(PREFIX + 'sec.' + k, v)
    return SecureStore.setItemAsync(PREFIX + k, v)
  },
  async del(k) {
    try { Platform.OS === 'web' ? await AsyncStorage.removeItem(PREFIX + 'sec.' + k) : await SecureStore.deleteItemAsync(PREFIX + k) } catch { /* ignore */ }
  },
}

export const hashPin = (pin) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, 'mps-salt:' + pin)
export const setPin = async (pin) => secure.set('pin', await hashPin(pin))
export const checkPin = async (pin) => (await secure.get('pin')) === (await hashPin(pin))
export const clearPin = () => secure.del('pin')
