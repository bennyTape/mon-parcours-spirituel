import { createContext, useContext, useEffect, useState } from 'react'
import {
  ActivityIndicator, FlatList, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  Switch as RNSwitch, Text, TextInput, View,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ICONS } from './icons'
import { C, F, GRAD, SHADOW } from '../theme'
import { STATUS } from '../data/rubriques'

// ---------------------------------------------------------------- Bases

// Anciens noms d'icônes → noms Lucide actuels.
const ALIAS = { FilePlus: 'FilePlus2', Files: 'FileText', ChartLine: 'TrendingUp', LockOpen: 'LockKeyholeOpen', Fingerprint: 'FingerprintPattern', Heart: 'HandHeart', FileDown: 'FileDown' }

export function Icon({ name, size = 18, color = C.blue, strokeWidth = 2 }) {
  const Cmp = ICONS[name] || ICONS[ALIAS[name]] || ICONS.Info
  return <Cmp size={size} color={color} strokeWidth={strokeWidth} />
}

const WEIGHT = { r: F.r, m: F.m, s: F.s, b: F.b }

/** Texte DM Sans. w : r | m | s | b. display : Libre Franklin (titres). */
export function T({ children, w = 'r', size = 14, color = C.ink, center, display, style, lh, ...rest }) {
  const fontFamily = display ? (w === 'b' ? F.db : F.ds) : WEIGHT[w] || F.r
  return (
    <Text
      style={[{ fontFamily, fontSize: size, color, lineHeight: lh || Math.round(size * 1.45) }, center && { textAlign: 'center' }, style]}
      {...rest}
    >
      {children}
    </Text>
  )
}

export function Eyebrow({ children, color = C.eyebrow, style }) {
  return <T w="b" size={10.5} color={color} style={[{ letterSpacing: 1.7, textTransform: 'uppercase' }, style]}>{children}</T>
}

export function Row({ children, style, wrap, between, gap = 10, align = 'center' }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: align, gap }, wrap && { flexWrap: 'wrap' }, between && { justifyContent: 'space-between' }, style]}>
      {children}
    </View>
  )
}

export function Gradient({ g, style, children, ...rest }) {
  return <LinearGradient colors={g.colors} locations={g.locations} start={g.start} end={g.end} style={style} {...rest}>{children}</LinearGradient>
}

/** Titre de page : surtitre, titre, description. */
export function PageTitle({ eyebrow, title, desc, children }) {
  return (
    <View style={{ gap: 4 }}>
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <T display w="b" size={23} color={C.title} lh={29} style={{ letterSpacing: -0.4 }}>{title}</T>
      {desc ? <T size={13.5} color={C.muted} style={{ marginTop: 2 }}>{desc}</T> : null}
      {children}
    </View>
  )
}

export function SectionHeading({ eyebrow, title, right }) {
  return (
    <Row between align="flex-end" gap={12}>
      <View style={{ flex: 1, gap: 3 }}>
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <T display w="s" size={16.5} color={C.heading}>{title}</T>
      </View>
      {right}
    </Row>
  )
}

/** Panneau blanc (.panel). */
export function Panel({ children, style, pad = 18 }) {
  return (
    <View style={[{ backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: pad }, SHADOW.card, style]}>
      {children}
    </View>
  )
}
export const Card = Panel

const TONES = {
  blue: [C.blue, C.blueSoft], gold: [C.gold, C.goldSoft], green: [C.green, C.greenSoft], violet: [C.violet, C.violetSoft],
  danger: [C.dangerIcon, C.dangerIconBg],
}

export function IconTile({ icon, tone = 'blue', size = 42, radius = 11, iconSize = 20 }) {
  const [fg, bg] = TONES[tone]
  return (
    <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={iconSize} color={fg} />
    </View>
  )
}

/** Carte résumé (.summary-card). */
export function SummaryCard({ icon, tone = 'blue', label, value, children }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.white, borderRadius: 14, borderWidth: 1, borderColor: '#e5ecef', padding: 17 }, SHADOW.card]}>
      <IconTile icon={icon} tone={tone} />
      <View style={{ flex: 1, minWidth: 0 }}>
        {children || (
          <>
            <T w="m" size={12} color={C.soft}>{label}</T>
            <T w="b" size={16} color={C.strong} style={{ marginTop: 1 }}>{value}</T>
          </>
        )}
      </View>
    </View>
  )
}

/** Carte activité avec photo (.stat-card). */
export function StatCard({ image, label, value, detail }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.white, borderRadius: 14, borderWidth: 1, borderColor: '#e5ecef', padding: 15 }, SHADOW.card]}>
      <View style={[{ width: 60, height: 60, borderRadius: 14, borderWidth: 2, borderColor: '#fff', overflow: 'hidden', backgroundColor: '#eaf1f4' }, SHADOW.raised]}>
        <ImageFill source={image} />
      </View>
      <View style={{ flex: 1 }}>
        <T w="m" size={12.5} color="#64748b">{label}</T>
        <T w="b" size={23} color="#0f172a" lh={28} style={{ letterSpacing: -0.4 }}>{value}</T>
        <T size={11.5} color="#94a3b8">{detail}</T>
      </View>
    </View>
  )
}

// Image en couverture.
export function ImageFill({ source, style, contain, accessibilityLabel }) {
  return <Image source={source} resizeMode={contain ? 'contain' : 'cover'} accessibilityLabel={accessibilityLabel} accessible={!!accessibilityLabel} style={[{ width: '100%', height: '100%' }, style]} />
}

// ---------------------------------------------------------------- Boutons

const BTN = {
  primary: { bg: C.blue, fg: '#fff', border: C.blue, shadow: true },
  secondary: { bg: '#fff', fg: '#2d607e', border: '#d5e1e7' },
  ghost: { bg: 'transparent', fg: '#526976', border: '#e0e8ec' },
  danger: { bg: C.dangerBg, fg: C.danger, border: C.dangerLine },
  white: { bg: '#fff', fg: C.blueDeep, border: '#fff' },
  glass: { bg: 'transparent', fg: '#fff', border: 'rgba(255,255,255,0.25)' },
  soft: { bg: C.subtle, fg: '#557181', border: C.subtle },
}

export function Button({ variant = 'primary', size, icon, iconRight, block, children, onPress, disabled, loading, style, label }) {
  const v = BTN[variant]
  const sm = size === 'sm'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!(disabled || loading) }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: sm ? 38 : 46, paddingHorizontal: sm ? 12 : 16, borderRadius: sm ? 8 : 10, borderWidth: 1,
          backgroundColor: v.bg, borderColor: v.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
        },
        v.shadow && SHADOW.button, block && { alignSelf: 'stretch' }, style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : icon ? <Icon name={icon} size={sm ? 15 : 17} color={v.fg} /> : null}
      {children ? <T w="s" size={sm ? 12.5 : 14} color={v.fg} numberOfLines={2} style={{ flexShrink: 1, textAlign: 'center' }}>{children}</T> : null}
      {iconRight ? <Icon name={iconRight} size={sm ? 15 : 17} color={v.fg} /> : null}
    </Pressable>
  )
}

/** Bouton icône carré (.icon-button). plain : sans bordure. */
export function IconButton({ icon, label, onPress, plain, color = '#657985', size = 40, iconSize = 19, style }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
        !plain && { borderWidth: 1, borderColor: '#e6ecef', backgroundColor: '#fff' },
        pressed && { backgroundColor: '#f8fbfc' }, style,
      ]}
    >
      <Icon name={icon} size={iconSize} color={color} />
    </Pressable>
  )
}

export function TextLink({ children, onPress, icon = 'ChevronRight', color = C.blue }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      <T w="s" size={12.5} color={color}>{children}</T>
      {icon ? <Icon name={icon} size={15} color={color} /> : null}
    </Pressable>
  )
}

// ---------------------------------------------------------------- Pastilles

const STATUS_STYLE = {
  brouillon: [C.draft, C.draftBg], complete: [C.done, C.doneBg], transmis: [C.sent, C.sentBg],
}
export function StatusBadge({ status }) {
  const [fg, bg] = STATUS_STYLE[status] || STATUS_STYLE.brouillon
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: bg, alignSelf: 'flex-start' }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fg }} />
      <T w="s" size={11} color={fg} lh={15}>{STATUS[status]?.label || 'Brouillon'}</T>
    </View>
  )
}

export function Pill({ children, icon, fg = '#91702e', bg = '#fbf3e4', style }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: bg, alignSelf: 'flex-start' }, style]}>
      {icon ? <Icon name={icon} size={13} color={fg} /> : null}
      <T w="s" size={11} color={fg} lh={15}>{children}</T>
    </View>
  )
}
export const DemoPill = ({ children = 'Données de démonstration', style }) => <Pill icon="Info" style={style}>{children}</Pill>
export const Badge = ({ children, tone }) => tone === 'demo' ? <DemoPill>{children}</DemoPill> : <Pill>{children}</Pill>

export function Progress({ value, height = 6 }) {
  return (
    <View style={{ height, borderRadius: 20, backgroundColor: '#e8eff2', overflow: 'hidden' }}
      accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value) }}>
      {value > 0 ? <Gradient g={GRAD.progress} style={{ width: `${Math.min(100, value)}%`, height: '100%', borderRadius: 20 }} /> : null}
    </View>
  )
}

// ---------------------------------------------------------------- Encadrés

const NOTE = {
  gold: { fg: C.goldNote, bg: C.goldNoteBg, line: C.goldNoteLine, icon: C.goldIcon },
  green: { fg: C.greenText, bg: C.greenNote, line: C.greenNote, icon: C.greenText },
  blue: { fg: '#3d6380', bg: '#f4f8fa', line: '#e1ecf2', icon: C.blue },
  lock: { fg: '#96732f', bg: '#fdf8ed', line: '#eadcbf', icon: '#96732f' },
  danger: { fg: C.danger, bg: C.dangerBg, line: C.dangerLine, icon: C.danger },
}
/** Encadré doux : gold (gentle-note), green (privacy), blue, lock (date verrouillée), danger. */
export function Notice({ tone = 'blue', icon = 'Info', title, children, style }) {
  const n = NOTE[tone] || NOTE.blue
  return (
    <View style={[{ flexDirection: 'row', gap: 11, borderRadius: 12, borderWidth: 1, borderColor: n.line, backgroundColor: n.bg, paddingHorizontal: 14, paddingVertical: 12 }, style]}>
      <View style={{ paddingTop: 1 }}><Icon name={icon} size={18} color={n.icon} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <T w="b" size={13} color={n.fg}>{title}</T> : null}
        {typeof children === 'string' ? <T size={12.5} color={n.fg} lh={19}>{children}</T> : children}
      </View>
    </View>
  )
}

export function Empty({ icon = 'FileText', title, text, action }) {
  return (
    <View style={{ minHeight: 240, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: '#d9e4e8', borderRadius: 16, padding: 28, backgroundColor: '#fff', gap: 6 }}>
      <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: '#edf4f7', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
        <Icon name={icon} size={24} color="#4d7893" />
      </View>
      <T w="s" size={16} color="#1e293b" center>{title}</T>
      {text ? <T size={13.5} color="#64748b" center style={{ maxWidth: 300 }}>{text}</T> : null}
      {action ? <View style={{ marginTop: 14 }}>{action}</View> : null}
    </View>
  )
}

// ---------------------------------------------------------------- Formulaires

const FieldCtx = createContext(undefined)

export function Field({ label, required, optional, hint, error, children }) {
  return (
    <FieldCtx.Provider value={label}>
      <View style={{ gap: 6 }}>
        {label ? (
          <T w="s" size={12.5} color={C.label}>
            {label}
            {required ? <T w="b" size={12.5} color={C.required}> *</T> : null}
            {optional ? <T w="m" size={11} color="#99a5ab">  Facultatif</T> : null}
          </T>
        ) : null}
        {children}
        {error ? <T size={12} color={C.danger}>{error}</T> : hint ? <T size={12} color={C.faint}>{hint}</T> : null}
      </View>
    </FieldCtx.Provider>
  )
}

const inputBase = { minHeight: 46, borderWidth: 1, borderRadius: 9, backgroundColor: '#fff', paddingHorizontal: 12, fontSize: 15, color: '#3b515d', fontFamily: F.r }

export function Input({ invalid, multiline, style, ...rest }) {
  const [focus, setFocus] = useState(false)
  const fieldLabel = useContext(FieldCtx)
  return (
    <TextInput
      placeholderTextColor={C.placeholder}
      accessibilityLabel={fieldLabel}
      multiline={multiline}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      style={[
        inputBase,
        { borderColor: invalid ? C.danger : focus ? C.focus : C.input, paddingVertical: multiline ? 10 : 0 },
        multiline && { minHeight: 110, textAlignVertical: 'top', lineHeight: 22 },
        style,
      ]}
      {...rest}
    />
  )
}

/** Champ numérique de la maquette (.number-wrap) : chiffres uniquement, jamais négatif, suffixe d'unité. */
export function NumberInput({ value, onChange, suffix, label, decimals, disabled, masked, max = 999999 }) {
  const [text, setText] = useState(value == null ? '' : String(value))
  const [focus, setFocus] = useState(false)
  useEffect(() => { if (!focus) setText(value == null ? '' : String(value)) }, [value, focus])
  const commit = (raw) => {
    let s = String(raw).replace(',', '.')
    s = decimals ? s.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1') : s.replace(/[^0-9]/g, '')
    setText(s)
    if (s === '' || s === '.') return onChange(null)
    const n = Math.min(max, Math.max(0, decimals ? parseFloat(s) : parseInt(s, 10)))
    if (!Number.isNaN(n)) onChange(n)
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, borderWidth: 1, borderColor: focus ? C.focus : C.input, borderRadius: 8, backgroundColor: disabled ? '#f3f6f7' : '#fff', overflow: 'hidden' }}>
      <TextInput
        value={text}
        onChangeText={commit}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        editable={!disabled}
        placeholder="0"
        placeholderTextColor={C.placeholder}
        keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
        secureTextEntry={!!masked}
        accessibilityLabel={label}
        selectTextOnFocus
        style={{ flex: 1, minWidth: 0, height: 44, paddingHorizontal: 11, fontSize: 15, color: '#3c5360', fontFamily: F.m }}
      />
      {suffix ? <T size={11.5} color="#98a5ac" style={{ paddingRight: 11 }}>{suffix}</T> : null}
    </View>
  )
}

/** Liste déroulante : ouvre une feuille avec les choix. options : [[valeur, libellé]]. */
export function Select({ value, onChange, options, label, compact, style }) {
  const [open, setOpen] = useState(false)
  const cur = options.find(([v]) => v === value)
  return (
    <>
      <Pressable
        accessibilityRole="button" accessibilityLabel={`${label} : ${cur ? cur[1] : 'aucun'}`} onPress={() => setOpen(true)}
        style={[{ minHeight: compact ? 38 : 46, borderWidth: 1, borderColor: C.input, borderRadius: 9, backgroundColor: '#fff', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }, style]}
      >
        <T size={compact ? 13 : 15} color="#3b515d" numberOfLines={1} style={{ flex: 1 }}>{cur ? cur[1] : '—'}</T>
        <Icon name="ChevronDown" size={16} color="#6b7f8a" />
      </Pressable>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        <FlatList
          data={options}
          keyExtractor={([v]) => String(v)}
          initialNumToRender={20}
          renderItem={({ item: [v, l] }) => (
            <Pressable onPress={() => { onChange(v); setOpen(false) }}
              style={{ paddingVertical: 14, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: v === value ? C.blueSoft : '#fff' }}>
              <T w={v === value ? 's' : 'r'} size={15} color={v === value ? C.blueText : C.ink} style={{ flex: 1 }}>{l}</T>
              {v === value ? <Icon name="Check" color={C.blue} /> : null}
            </Pressable>
          )}
        />
      </Sheet>
    </>
  )
}

export function Switch({ value, onChange, label }) {
  return (
    <RNSwitch
      value={!!value} onValueChange={onChange} accessibilityLabel={label}
      trackColor={{ true: C.blue, false: '#d3dde2' }} thumbColor="#fff" activeThumbColor="#fff" ios_backgroundColor="#d3dde2"
    />
  )
}

export function SwitchRow({ value, onChange, label, desc }) {
  return (
    <Row between style={{ paddingVertical: 10 }} gap={14}>
      <View style={{ flex: 1 }}>
        <T w="s" size={14} color={C.heading}>{label}</T>
        {desc ? <T size={12.5} color={C.muted} style={{ marginTop: 2 }}>{desc}</T> : null}
      </View>
      <Switch value={value} onChange={onChange} label={label} />
    </Row>
  )
}

/** Sélecteur à deux ou trois boutons (.entry-mode-toggle). options : [[valeur, libellé, icône]]. */
export function Segmented({ value, onChange, options }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4, borderWidth: 1, borderColor: '#dce6ea', borderRadius: 10, padding: 3, backgroundColor: '#fff' }}>
      {options.map(([v, l, icon]) => {
        const on = v === value
        return (
          <Pressable key={String(v)} onPress={() => onChange(v)} accessibilityRole="button" accessibilityState={{ selected: on }}
            style={[{ flex: 1, minHeight: 38, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8, backgroundColor: on ? C.blue : 'transparent' }, on && SHADOW.button]}>
            {icon ? <Icon name={icon} size={15} color={on ? '#fff' : '#778993'} /> : null}
            <T w="s" size={12.5} color={on ? '#fff' : '#778993'} numberOfLines={1}>{l}</T>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Puce de filtre (.metric-chips). */
export function Chip({ active, onPress, children, dot, check }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: !!active }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, borderWidth: 1, borderColor: active ? '#bcd2df' : '#e2e9ed', backgroundColor: active ? C.blueSofter : '#fff', paddingHorizontal: 11, paddingVertical: 7 }}>
      {dot ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} /> : null}
      <T w={active ? 's' : 'r'} size={12} color={active ? '#315d78' : '#788892'}>{children}</T>
      {check && active ? <Icon name="Check" size={13} color="#315d78" /> : null}
    </Pressable>
  )
}

/** Ligne de réglage (.setting-row) dans un panneau. */
export function SettingRow({ icon, tone = 'blue', title, desc, right, children }) {
  return (
    <Panel style={{ gap: 12 }}>
      <Row align="flex-start" gap={14}>
        <IconTile icon={icon} tone={tone} />
        <View style={{ flex: 1, gap: 3 }}>
          <T display w="s" size={14.5} color="#314954">{title}</T>
          {desc ? <T size={12.5} color="#89979e" lh={19}>{desc}</T> : null}
        </View>
        {right}
      </Row>
      {children}
    </Panel>
  )
}

export function Avatar({ initials, size = 36, ring }) {
  return (
    <View style={ring ? { padding: 5, borderRadius: size, backgroundColor: '#edf4f7' } : null}>
      <Gradient g={GRAD.avatar} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
        <T w="b" size={size * 0.3} color="#fff" lh={size * 0.4}>{initials}</T>
      </Gradient>
    </View>
  )
}

// ---------------------------------------------------------------- Fenêtres

/** Feuille montante. full : plein écran (aperçu, formulaires longs). */
export function Sheet({ visible, onClose, title, eyebrow, icon, children, footer, full, headerRight }) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(15,33,44,0.55)' }} onPress={onClose} accessibilityLabel="Fermer" />
        <View style={{ backgroundColor: full ? '#f2f5f6' : '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: full ? '94%' : '85%', height: full ? '94%' : undefined, overflow: 'hidden' }}>
          <Row between style={{ paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#dfe7ea', backgroundColor: '#fff' }}>
            <Row gap={10} style={{ flex: 1 }}>
              {icon ? <IconTile icon={icon} size={36} radius={10} iconSize={18} /> : null}
              <View style={{ flex: 1 }}>
                {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
                <T display w="s" size={16.5} color="#29424f" numberOfLines={1}>{title}</T>
              </View>
            </Row>
            <Row gap={8}>
              {headerRight}
              <IconButton icon="X" label="Fermer" onPress={onClose} />
            </Row>
          </Row>
          <View style={full ? { flex: 1 } : { flexShrink: 1 }}>{children}</View>
          {footer ? (
            <Row gap={10} style={{ padding: 14, paddingBottom: 14 + insets.bottom, borderTopWidth: 1, borderTopColor: C.lineSoft, backgroundColor: C.subtle3, justifyContent: 'flex-end' }}>
              {footer}
            </Row>
          ) : <View style={{ height: insets.bottom, backgroundColor: full ? '#f2f5f6' : '#fff' }} />}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

/** Confirmation centrée (.confirm-modal). */
export function Confirm({ visible, title, message, confirmLabel = 'Confirmer', onConfirm, onCancel, danger, icon, children }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(15,33,44,0.62)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <View style={[{ width: '100%', maxWidth: 430, backgroundColor: '#fff', borderRadius: 16, padding: 24 }, SHADOW.raised]} accessibilityRole="alert">
          <IconTile icon={icon || (danger ? 'Trash2' : 'Info')} tone={danger ? 'danger' : 'blue'} size={46} radius={23} iconSize={22} />
          <T display w="s" size={18} color="#2d424d" style={{ marginTop: 16 }}>{title}</T>
          {message ? <T size={13.5} color="#74858e" lh={21} style={{ marginTop: 7 }}>{message}</T> : null}
          {children}
          <Row gap={8} style={{ marginTop: 22, justifyContent: 'flex-end' }} wrap>
            <Button variant="ghost" onPress={onCancel}>Annuler</Button>
            <Button variant={danger ? 'danger' : 'primary'} onPress={onConfirm}>{confirmLabel}</Button>
          </Row>
        </View>
      </View>
    </Modal>
  )
}

export function ScrollSheetBody({ children, style }) {
  return <ScrollView contentContainerStyle={[{ padding: 18, gap: 14 }, style]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
}

// Anciens composants conservés pour compatibilité.
export const H1 = ({ children }) => <T display w="b" size={23} color={C.title}>{children}</T>
export const H2 = ({ children }) => <T display w="s" size={16.5} color={C.heading}>{children}</T>
