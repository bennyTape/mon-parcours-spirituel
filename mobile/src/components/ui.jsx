import { createContext, useContext, useEffect, useState } from 'react'
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Switch as RNSwitch,
  Text, TextInput, View,
} from 'react-native'
import { Feather } from '@expo/vector-icons'
import { C, R, SERIF, shadow } from '../theme'
import { STATUS } from '../data/rubriques'

// Correspondance des icônes (noms Lucide du web → Feather)
const FEATHER = {
  House: 'home', LayoutDashboard: 'grid', FilePlus: 'file-plus', FileText: 'file-text', Files: 'copy', ChartLine: 'trending-up',
  ChartBar: 'bar-chart-2', User: 'user', Settings: 'settings', Download: 'download', Eye: 'eye', EyeOff: 'eye-off', Save: 'save',
  ChevronDown: 'chevron-down', ChevronLeft: 'chevron-left', ChevronRight: 'chevron-right', Trash2: 'trash-2', Send: 'send',
  Search: 'search', Lock: 'lock', LockOpen: 'unlock', Plus: 'plus', Minus: 'minus', Check: 'check', X: 'x', BookOpen: 'book-open',
  Heart: 'heart', Users: 'users', Megaphone: 'volume-2', Calendar: 'calendar', HandHeart: 'gift', Church: 'home', Sparkles: 'star',
  Pencil: 'edit-2', CircleCheck: 'check-circle', CircleAlert: 'alert-circle', Info: 'info', ShieldCheck: 'shield', Clock: 'clock',
  UtensilsCrossed: 'coffee', FileDown: 'file-text', Database: 'database', ExternalLink: 'external-link', RotateCcw: 'rotate-ccw',
  Upload: 'upload', CloudOff: 'cloud-off', Fingerprint: 'smartphone',
}

export function Icon({ name, size = 20, color = C.ink }) {
  return <Feather name={FEATHER[name] || 'circle'} size={size} color={color} />
}

export function T({ children, style, size = 15, bold, color = C.ink, serif, muted, center, ...rest }) {
  return (
    <Text
      style={[{ fontSize: size, color: muted ? C.muted : color, fontWeight: bold ? '700' : '400', lineHeight: size * 1.4 },
        serif && { fontFamily: SERIF, fontWeight: '600' }, center && { textAlign: 'center' }, style]}
      {...rest}
    >
      {children}
    </Text>
  )
}

export const H1 = ({ children, style }) => <T serif size={26} style={[{ lineHeight: 32 }, style]}>{children}</T>
export const H2 = ({ children, style }) => <T serif size={19} style={style}>{children}</T>

export function Card({ children, style, flat, hero }) {
  return (
    <View
      style={[
        { backgroundColor: hero ? C.blue : C.white, borderRadius: R, padding: 16, borderWidth: hero ? 0 : 1, borderColor: C.line },
        !flat && !hero && shadow, hero && { backgroundColor: C.blue700 }, style,
      ]}
    >
      {children}
    </View>
  )
}

export function Row({ children, style, wrap, between, gap = 10, align = 'center' }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: align, gap }, wrap && { flexWrap: 'wrap' }, between && { justifyContent: 'space-between' }, style]}>
      {children}
    </View>
  )
}

const BTN = {
  primary: { bg: C.blue, fg: '#fff', border: C.blue },
  gold: { bg: C.gold, fg: '#fff', border: C.gold },
  secondary: { bg: '#fff', fg: C.blue700, border: C.line },
  ghost: { bg: 'transparent', fg: C.blue700, border: 'transparent' },
  danger: { bg: C.danger, fg: '#fff', border: C.danger },
  white: { bg: '#fff', fg: C.blue700, border: '#fff' },
  light: { bg: 'rgba(255,255,255,.16)', fg: '#fff', border: 'rgba(255,255,255,.35)' },
}

export function Button({ variant = 'primary', size, icon, block, children, onPress, disabled, loading, style }) {
  const v = BTN[variant]
  const sm = size === 'sm'
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: sm ? 40 : 50, paddingHorizontal: sm ? 12 : 18, borderRadius: sm ? 10 : 12, borderWidth: 1,
          backgroundColor: v.bg, borderColor: v.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        block && { alignSelf: 'stretch' }, style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : icon ? <Icon name={icon} size={sm ? 16 : 18} color={v.fg} /> : null}
      <Text style={{ color: v.fg, fontWeight: '600', fontSize: sm ? 13.5 : 15, flexShrink: 1, textAlign: 'center' }} numberOfLines={2}>{children}</Text>
    </Pressable>
  )
}

export function IconButton({ icon, label, onPress, plain, color = C.blue700 }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => [
        { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 },
        !plain && { borderWidth: 1, borderColor: C.line, backgroundColor: '#fff' },
      ]}
    >
      <Icon name={icon} size={20} color={color} />
    </Pressable>
  )
}

const TONES = {
  neutral: { bg: '#eef0f4', fg: '#4b5568' }, blue: { bg: C.blue50, fg: C.blue700 }, gold: { bg: C.gold50, fg: C.gold600 },
  demo: { bg: C.orange50, fg: C.orange }, ok: { bg: C.ok50, fg: C.ok },
}
export function Badge({ tone = 'neutral', children }) {
  const t = TONES[tone]
  return (
    <View style={{ backgroundColor: t.bg, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' }}>
      <Text style={{ color: t.fg, fontSize: 11.5, fontWeight: '700' }}>{children}</Text>
    </View>
  )
}
export const StatusBadge = ({ status }) => <Badge tone={(STATUS[status] || STATUS.brouillon).tone}>{(STATUS[status] || STATUS.brouillon).label}</Badge>

export function Progress({ value, onDark }) {
  return (
    <View
      accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: value }}
      style={{ height: 8, borderRadius: 8, backgroundColor: onDark ? 'rgba(255,255,255,.2)' : C.blue50, overflow: 'hidden' }}
    >
      <View style={{ width: `${Math.max(0, Math.min(100, value))}%`, height: '100%', borderRadius: 8, backgroundColor: onDark ? C.gold : C.blue }} />
    </View>
  )
}

export function Notice({ tone = 'info', icon = 'Info', children }) {
  const t = { info: [C.blue50, C.blue700], warn: [C.gold50, '#7a5d10'], danger: [C.danger50, C.danger] }[tone]
  return (
    <View style={{ backgroundColor: t[0], borderRadius: 12, padding: 12, flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <Icon name={icon} size={18} color={t[1]} />
      <Text style={{ flex: 1, color: t[1], fontSize: 13.5, lineHeight: 19 }}>{children}</Text>
    </View>
  )
}

export function Empty({ icon = 'FileText', title, text, action }) {
  return (
    <View style={{ alignItems: 'center', padding: 24, gap: 10 }}>
      <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: C.blue50, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={26} color={C.blue} />
      </View>
      <H2 style={{ textAlign: 'center' }}>{title}</H2>
      {text ? <T muted size={13.5} center style={{ maxWidth: 320 }}>{text}</T> : null}
      {action}
    </View>
  )
}

const FieldCtx = createContext(undefined)

export function Field({ label, required, optional, hint, error, children }) {
  return (
    <FieldCtx.Provider value={label}>
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 13.5, fontWeight: '600', color: '#374151' }}>
        {label}
        {required ? <Text style={{ color: C.danger }}> *</Text> : null}
        {optional ? <Text style={{ color: C.muted, fontWeight: '400', fontSize: 12 }}> (facultatif)</Text> : null}
      </Text>
      {children}
      {error ? <Text style={{ color: C.danger, fontSize: 12.5 }}>{error}</Text> : hint ? <Text style={{ color: C.muted, fontSize: 12.5 }}>{hint}</Text> : null}
    </View>
    </FieldCtx.Provider>
  )
}

export function Input({ invalid, multiline, style, ...rest }) {
  const [focus, setFocus] = useState(false)
  const fieldLabel = useContext(FieldCtx)
  return (
    <TextInput
      placeholderTextColor="#b6bfcd"
      accessibilityLabel={fieldLabel}
      multiline={multiline}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      style={[
        {
          minHeight: multiline ? 110 : 50, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1.5, borderRadius: 12, backgroundColor: '#fff',
          fontSize: 16, color: C.ink, borderColor: invalid ? C.danger : focus ? C.blue : C.line,
        },
        multiline && { textAlignVertical: 'top' }, style,
      ]}
      {...rest}
    />
  )
}

export function SwitchRow({ value, onChange, label, desc }) {
  return (
    <Row between style={{ paddingVertical: 12 }} gap={14}>
      <View style={{ flex: 1 }}>
        <T bold>{label}</T>
        {desc ? <T muted size={13}>{desc}</T> : null}
      </View>
      <RNSwitch value={!!value} onValueChange={onChange} trackColor={{ true: C.blue, false: '#cfd6e2' }} thumbColor="#fff" activeThumbColor="#fff" />
    </Row>
  )
}

export function Chip({ on, children, onPress, color }) {
  return (
    <Pressable
      onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1.5,
        borderColor: on ? C.blue : C.line, backgroundColor: on ? C.blue50 : '#fff',
      }}
    >
      {color ? <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} /> : null}
      <Text style={{ fontSize: 13.5, fontWeight: on ? '700' : '500', color: on ? C.blue700 : C.ink }}>{children}</Text>
    </Pressable>
  )
}

export function Segmented({ value, onChange, options }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: '#eef1f6', borderRadius: 12, padding: 4, gap: 2, alignSelf: 'flex-start' }}>
      {options.map(([v, l]) => (
        <Pressable key={v} onPress={() => onChange(v)} accessibilityRole="button" accessibilityState={{ selected: value === v }}
          style={{ paddingHorizontal: 14, minHeight: 38, justifyContent: 'center', borderRadius: 9, backgroundColor: value === v ? '#fff' : 'transparent' }}>
          <Text style={{ fontWeight: '600', fontSize: 13.5, color: value === v ? C.blue700 : C.muted }}>{l}</Text>
        </Pressable>
      ))}
    </View>
  )
}

/** Fenêtre (feuille du bas sur mobile). */
export function Sheet({ visible, title, icon, onClose, children, footer, full }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(17,24,39,.45)', justifyContent: 'flex-end' }} onPress={onClose}>
          <Pressable
            onPress={() => {}}
            style={{ backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: full ? '94%' : '88%', ...(full ? { height: '94%' } : null) }}
          >
            <Row style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: C.line }}>
              {icon ? <Icon name={icon} color={C.blue} /> : null}
              <H2 style={{ flex: 1 }}>{title}</H2>
              <IconButton icon="X" label="Fermer" plain onPress={onClose} />
            </Row>
            <View style={{ flexShrink: 1, flexGrow: full ? 1 : 0 }}>{children}</View>
            {footer ? <Row wrap style={{ padding: 12, borderTopWidth: 1, borderTopColor: C.line, justifyContent: 'flex-end', paddingBottom: 20 }}>{footer}</Row> : null}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  )
}

export function Confirm({ visible = true, title, message, confirmLabel = 'Confirmer', danger, onConfirm, onCancel, children }) {
  return (
    <Sheet visible={visible} title={title} icon={danger ? 'CircleAlert' : 'Info'} onClose={onCancel}
      footer={<><Button variant="secondary" onPress={onCancel}>Annuler</Button><Button variant={danger ? 'danger' : 'primary'} onPress={onConfirm}>{confirmLabel}</Button></>}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <T>{message}</T>
        {children}
      </ScrollView>
    </Sheet>
  )
}

/** Liste déroulante native : ouvre une feuille avec les choix. options: [[valeur, libellé]] */
export function Select({ value, onChange, options, label }) {
  const [open, setOpen] = useState(false)
  const cur = options.find(([v]) => v === value)
  return (
    <>
      <Pressable
        accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)}
        style={{ minHeight: 50, borderWidth: 1.5, borderColor: C.line, borderRadius: 12, backgroundColor: '#fff', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Text style={{ fontSize: 16, color: C.ink, flex: 1 }} numberOfLines={1}>{cur ? cur[1] : '—'}</Text>
        <Icon name="ChevronDown" size={18} color={C.muted} />
      </Pressable>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        <FlatList
          data={options}
          keyExtractor={([v]) => String(v)}
          initialNumToRender={20}
          renderItem={({ item: [v, l] }) => (
            <Pressable onPress={() => { onChange(v); setOpen(false) }} style={{ paddingVertical: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: v === value ? C.blue50 : '#fff' }}>
              <Text style={{ fontSize: 16, color: C.ink, fontWeight: v === value ? '700' : '400', flex: 1 }}>{l}</Text>
              {v === value ? <Icon name="Check" color={C.blue} /> : null}
            </Pressable>
          )}
        />
      </Sheet>
    </>
  )
}

/** Saisie numérique avec boutons –/+ ; refuse négatifs et caractères non numériques. */
export function NumberStepper({ label, value, onChange, decimals = false, step = 1, max = 99999, masked }) {
  const [text, setText] = useState(value == null ? '' : String(value))
  useEffect(() => { setText(value == null ? '' : String(value)) }, [value])

  const commit = (raw) => {
    let s = String(raw).replace(',', '.')
    s = decimals ? s.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1') : s.replace(/[^0-9]/g, '')
    setText(s)
    if (s === '' || s === '.') return onChange(null)
    const n = Math.min(max, Math.max(0, decimals ? parseFloat(s) : parseInt(s, 10)))
    if (!Number.isNaN(n)) onChange(n)
  }
  const bump = (d) => onChange(Math.min(max, Math.max(0, +((Number(value) || 0) + d).toFixed(2))))
  const Btn = ({ icon, d, lab }) => (
    <Pressable onPress={() => bump(d)} accessibilityRole="button" accessibilityLabel={`${lab} ${label}`}
      style={({ pressed }) => ({ width: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.blue100 : C.blue50 })}>
      <Icon name={icon} size={16} color={C.blue700} />
    </Pressable>
  )
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={{ fontSize: 12, color: C.muted, fontWeight: '600' }}>{label}</Text>
      <View style={{ flexDirection: 'row', height: 48, borderWidth: 1.5, borderColor: C.line, borderRadius: 12, overflow: 'hidden', backgroundColor: '#fff' }}>
        <Btn icon="Minus" d={-step} lab="Diminuer" />
        <TextInput
          value={text}
          onChangeText={commit}
          placeholder="–"
          placeholderTextColor="#b6bfcd"
          keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
          secureTextEntry={!!masked}
          accessibilityLabel={label}
          selectTextOnFocus
          style={{ flex: 1, minWidth: 0, textAlign: 'center', fontWeight: '700', fontSize: 16, color: C.ink, padding: 0 }}
        />
        <Btn icon="Plus" d={step} lab="Augmenter" />
      </View>
    </View>
  )
}
