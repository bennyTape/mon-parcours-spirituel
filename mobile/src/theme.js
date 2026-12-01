import { Platform } from 'react-native'

// Jetons repris de la maquette Figma « Suivi mensuel du disciple » (src/index.css).
export const C = {
  // Bleu principal et ses nuances
  blue: '#21618c', blueDark: '#184f76', blueDeep: '#174b72', blueText: '#205a82',
  blueSoft: '#eaf3f8', blueSofter: '#edf5f9', blueTile: '#edf4f8', blueIcon: '#477a9c',
  focus: '#72a4c2',
  // Encres
  ink: '#273944', title: '#203b4a', heading: '#293f4b', strong: '#2b414d', body: '#425864',
  label: '#536975', muted: '#778892', soft: '#84939b', faint: '#95a3ab', eyebrow: '#7390a1',
  placeholder: '#a8b4ba',
  // Surfaces et bordures
  bg: '#f5f8f9', white: '#ffffff', line: '#e3ebef', lineSoft: '#edf1f3', input: '#dce5e9',
  subtle: '#f5f8f9', subtle2: '#f8fbfc', subtle3: '#fbfcfc',
  // Doré
  gold: '#aa7b26', goldText: '#a77c2f', goldBrand: '#c0923b', goldSoft: '#fbf4e6', goldNum: '#fbf2df',
  goldNote: '#816d49', goldNoteBg: '#fdf9f0', goldNoteLine: '#eee2c9', goldIcon: '#bf9340',
  // Vert (confidentialité, succès)
  green: '#4d887c', greenSoft: '#eaf5f2', greenText: '#4f7a6e', greenNote: '#ecf6f2', greenSave: '#568678', greenSaveBg: '#e6f3ee',
  toastIcon: '#5a927f', toastText: '#45685e', toastLine: '#dbe7e2',
  // Violet
  violet: '#765b91', violetSoft: '#f0eaf5',
  // Danger
  danger: '#a14747', dangerLine: '#f0d8d8', dangerBg: '#fff5f5', dangerIcon: '#a94f4f', dangerIconBg: '#fdecec', required: '#bc5a5a',
  // Statuts
  draft: '#a0782d', draftBg: '#fbf4e6', done: '#4a8173', doneBg: '#eaf5f1', sent: '#4c7292', sentBg: '#eaf2f8',
}

// Dégradés de la maquette (angle CSS converti en points de départ / fin).
const deg = (a) => {
  const r = ((a - 90) * Math.PI) / 180
  const dx = Math.cos(r) / 2, dy = Math.sin(r) / 2
  return { start: { x: 0.5 - dx, y: 0.5 - dy }, end: { x: 0.5 + dx, y: 0.5 + dy } }
}
export const GRAD = {
  welcome: { colors: ['#164a70', '#21668f', '#3c7d9f'], locations: [0, 0.62, 1], ...deg(120) },
  progress: { colors: ['#21618c', '#59a39a'], ...deg(90) },
  bar: { colors: ['#4d87aa', '#21618c'], ...deg(180) },
  time: { colors: ['#6ba69c', '#347d77'], ...deg(90) },
  avatar: { colors: ['#6c98b2', '#315f7c'], ...deg(145) },
  brand: { colors: ['#2a6c98', '#174a70'], ...deg(145) },
}

export const CHART_COLORS = ['#21618C', '#D5A94E', '#68A89E', '#8A6FA8', '#D97B66', '#6B86B3']

// Polices : DM Sans (texte) et Libre Franklin (titres).
export const F = {
  r: 'DMSans_400Regular', m: 'DMSans_500Medium', s: 'DMSans_600SemiBold', b: 'DMSans_700Bold',
  ds: 'LibreFranklin_600SemiBold', db: 'LibreFranklin_700Bold',
}

const sh = (color, opacity, radius, y, elevation) => Platform.select({
  ios: { shadowColor: color, shadowOpacity: opacity, shadowRadius: radius, shadowOffset: { width: 0, height: y } },
  android: { elevation },
  default: { boxShadow: `0 ${y}px ${radius * 2}px rgba(${color === '#21618c' ? '33,97,140' : color === '#0a2f48' ? '10,47,72' : '46,72,87'},${opacity})` },
})
export const SHADOW = {
  card: sh('#2e4857', 0.04, 7, 4, 1),
  raised: sh('#2e4857', 0.1, 14, 8, 4),
  button: sh('#21618c', 0.16, 6, 5, 2),
  logo: sh('#0a2f48', 0.25, 15, 12, 6),
}
// Compatibilité avec l'ancien nom.
export const shadow = SHADOW.card
