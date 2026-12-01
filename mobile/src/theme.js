import { Platform } from 'react-native'

// Mêmes couleurs que la version web : blanc, bleu doux, touches de doré.
export const C = {
  blue: '#2f5ea0', blue700: '#234a82', blue100: '#dce8f7', blue50: '#eef4fb',
  gold: '#c49a2c', gold600: '#a47f1d', gold50: '#fbf5e6',
  ink: '#1f2937', muted: '#64708a', line: '#e3e9f2', bg: '#f6f8fc', white: '#ffffff',
  danger: '#b4443c', danger50: '#fbeceb', ok: '#2f7d5b', ok50: '#e7f4ee', orange50: '#fff1e6', orange: '#b45f12',
}

export const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' })
export const R = 16
export const shadow = Platform.select({
  ios: { shadowColor: '#2f5ea0', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
  android: { elevation: 2 },
  default: { boxShadow: '0 4px 16px rgba(47,94,160,.08)' },
})
