import { useEffect, useState } from 'react'
import { ICONS as L } from './icons'
import { STATUS } from '../data/rubriques'

export function Icon({ name, size = 20, ...rest }) {
  const C = L[name] || L.Circle
  return <C size={size} strokeWidth={1.9} aria-hidden="true" {...rest} />
}

export function Button({ variant = 'primary', size, icon, block, children, className = '', ...rest }) {
  const cls = ['btn', `btn-${variant}`, size === 'sm' && 'btn-sm', block && 'btn-block', className].filter(Boolean).join(' ')
  return (
    <button type="button" className={cls} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {children}
    </button>
  )
}

export function IconButton({ icon, label, plain, ...rest }) {
  return (
    <button type="button" className={`icon-btn ${plain ? 'plain' : ''}`} aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  )
}

export function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.brouillon
  return <span className={`badge ${s.tone}`}>{s.label}</span>
}

export function Progress({ value }) {
  return (
    <div className="progress" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

export function Modal({ title, icon, onClose, children, footer, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          {icon && <Icon name={icon} color="var(--blue)" />}
          <h2 className="grow">{title}</h2>
          {onClose && <IconButton icon="X" label="Fermer" plain onClick={onClose} />}
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Confirm({ title, message, confirmLabel = 'Confirmer', danger, onConfirm, onCancel, children }) {
  return (
    <Modal
      title={title}
      icon={danger ? 'CircleAlert' : 'Info'}
      onClose={onCancel}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>Annuler</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="stack">
        <p>{message}</p>
        {children}
      </div>
    </Modal>
  )
}

export function Empty({ icon = 'FileText', title, text, action }) {
  return (
    <div className="empty">
      <div className="ico"><Icon name={icon} size={26} /></div>
      <h3>{title}</h3>
      {text && <p className="muted small" style={{ maxWidth: 380 }}>{text}</p>}
      {action}
    </div>
  )
}

export function Notice({ tone = 'info', icon = 'Info', children }) {
  return (
    <div className={`notice ${tone}`}>
      <Icon name={icon} size={18} />
      <div>{children}</div>
    </div>
  )
}

export function Field({ label, required, optional, hint, error, children, htmlFor }) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>
        {label}
        {required && <span className="req" aria-label="obligatoire">*</span>}
        {optional && <span className="opt">(facultatif)</span>}
      </label>
      {children}
      {error ? <span className="error">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  )
}

export function Switch({ checked, onChange, label, desc }) {
  return (
    <label className="toggle">
      <div>
        <div className="bold">{label}</div>
        {desc && <div className="muted small">{desc}</div>}
      </div>
      <span className="switch">
        <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
        <span />
      </span>
    </label>
  )
}

/** Saisie numérique avec boutons –/+ ; refuse les valeurs négatives et les caractères non numériques. */
export function NumberStepper({ label, value, onChange, decimals = false, step = 1, max = 99999, masked, placeholder = '–' }) {
  const [text, setText] = useState(value ?? '')
  useEffect(() => { setText(value ?? '') }, [value])

  const commit = (raw) => {
    let s = String(raw).replace(',', '.')
    s = decimals ? s.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1') : s.replace(/[^0-9]/g, '')
    setText(s)
    if (s === '' || s === '.') return onChange(null)
    const n = Math.min(max, Math.max(0, decimals ? parseFloat(s) : parseInt(s, 10)))
    if (!Number.isNaN(n)) onChange(n)
  }
  const bump = (d) => {
    const cur = Number(value) || 0
    const n = Math.min(max, Math.max(0, +(cur + d).toFixed(2)))
    onChange(n)
  }
  return (
    <div className="stepper">
      <span className="cap">{label}</span>
      <div className="box">
        <button type="button" onClick={() => bump(-step)} aria-label={`Diminuer ${label}`} tabIndex={-1}>
          <Icon name="Minus" size={16} />
        </button>
        <input
          inputMode={decimals ? 'decimal' : 'numeric'}
          value={text}
          placeholder={placeholder}
          aria-label={label}
          className={masked ? 'masked' : ''}
          autoComplete="off"
          onChange={(e) => commit(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        <button type="button" onClick={() => bump(step)} aria-label={`Augmenter ${label}`} tabIndex={-1}>
          <Icon name="Plus" size={16} />
        </button>
      </div>
    </div>
  )
}
