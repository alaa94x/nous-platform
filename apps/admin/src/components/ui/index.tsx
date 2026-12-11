'use client'

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { CheckCircle, MagnifyingGlass, WarningCircle, X } from '@phosphor-icons/react'

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nous.qa'

/* ── Button ─────────────────────────────────────────────── */
type BtnProps = React.ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | undefined
  size?: 'md' | 'sm' | undefined
  icon?: boolean | undefined
}
export function Button({ variant = 'secondary', size = 'md', icon, className = '', ...rest }: BtnProps) {
  const cls = ['ui-btn', `ui-btn--${variant}`, size === 'sm' && 'ui-btn--sm', icon && 'ui-btn--icon', className].filter(Boolean).join(' ')
  return <button type="button" className={cls} {...rest} />
}
export function LinkButton({ variant = 'secondary', size = 'md', className = '', ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: BtnProps['variant']; size?: 'md' | 'sm' | undefined }) {
  const cls = ['ui-btn', `ui-btn--${variant}`, size === 'sm' && 'ui-btn--sm', className].filter(Boolean).join(' ')
  return <a className={cls} {...rest} />
}

/* ── Layout ─────────────────────────────────────────────── */
export function Page({ title, subtitle, actions, children }: { title: string; subtitle?: React.ReactNode | undefined; actions?: React.ReactNode | undefined; children: React.ReactNode }) {
  return (
    <div className="ui-page">
      <header className="ui-page__head">
        <div>
          <h1 className="ui-page__title">{title}</h1>
          {subtitle && <p className="ui-page__sub">{subtitle}</p>}
        </div>
        {actions && <div className="ui-row">{actions}</div>}
      </header>
      {children}
    </div>
  )
}

export function Card({ title, action, children, className = '', bodyClassName = '' }: { title?: React.ReactNode | undefined; action?: React.ReactNode | undefined; children: React.ReactNode; className?: string | undefined; bodyClassName?: string | undefined }) {
  return (
    <section className={`ui-card ${className}`}>
      {(title || action) && (
        <div className="ui-card__head">
          {title && <h2 className="ui-card__title">{title}</h2>}
          {action}
        </div>
      )}
      <div className={`ui-card__body ${bodyClassName}`}>{children}</div>
    </section>
  )
}

export function Badge({ tone, children }: { tone?: 'ok' | 'warn' | 'danger' | 'accent' | undefined; children: React.ReactNode }) {
  return <span className={`ui-badge${tone ? ` ui-badge--${tone}` : ''}`}>{children}</span>
}

export function Stat({ label, value, note, trend }: { label: string; value: React.ReactNode; note?: React.ReactNode | undefined; trend?: 'up' | 'down' | undefined }) {
  return (
    <div className="ui-stat">
      <span className="ui-stat__label">{label}</span>
      <span className="ui-stat__value">{value}</span>
      {note && <span className={`ui-stat__note${trend ? ` ui-stat__note--${trend}` : ''}`}>{note}</span>}
    </div>
  )
}

export function EmptyState({ icon, title, text, action }: { icon?: React.ReactNode | undefined; title: string; text?: React.ReactNode | undefined; action?: React.ReactNode | undefined }) {
  return (
    <div className="ui-empty">
      {icon && <span className="ui-empty__icon" aria-hidden="true">{icon}</span>}
      <p className="ui-empty__title">{title}</p>
      {text && <p className="ui-empty__text">{text}</p>}
      {action}
    </div>
  )
}

export function Skeleton({ h = 16, w = '100%', style }: { h?: number | undefined; w?: number | string | undefined; style?: React.CSSProperties | undefined }) {
  return <div className="ui-skel" style={{ height: h, width: w, ...style }} aria-hidden="true" />
}

export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { value: T; label: string; count?: number | undefined }[]; label: string }) {
  return (
    <div className="ui-tabs" role="tablist" aria-label={label}>
      {items.map(i => (
        <button key={i.value} type="button" role="tab" aria-selected={value === i.value} className="ui-tab" onClick={() => onChange(i.value)}>
          {i.label}
          {i.count !== undefined && <span className="ui-tab__count">{i.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean | undefined }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="ui-switch" disabled={disabled} onClick={() => onChange(!checked)} />
}

export function SearchInput({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder?: string | undefined; label: string }) {
  return (
    <label className="ui-search">
      <span className="sr-only">{label}</span>
      <MagnifyingGlass size={16} />
      <input type="search" value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
    </label>
  )
}

/* ── Field: label above, help and error below, optional counter ── */
type FieldProps = {
  label: string
  value: string
  onChange: (v: string) => void
  help?: string | undefined
  error?: string | undefined
  maxChars?: number | undefined
  multiline?: boolean | undefined
  rows?: number | undefined
  rtl?: boolean | undefined
  placeholder?: string | undefined
  type?: string | undefined
  required?: boolean | undefined
  id?: string | undefined
}
export function Field({ label, value, onChange, help, error, maxChars, multiline, rows = 3, rtl, placeholder, type = 'text', required, id }: FieldProps) {
  const autoId = React.useId()
  const fid = id ?? autoId
  const len = value?.length ?? 0
  const props = {
    id: fid,
    value: value ?? '',
    placeholder,
    dir: rtl ? 'rtl' as const : undefined,
    lang: rtl ? 'ar' : undefined,
    required,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': help || error ? `${fid}-desc` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
  }
  return (
    <div className="ui-field">
      <div className="ui-field__top">
        <label className="ui-field__label" htmlFor={fid}>{label}</label>
        {maxChars && <span className={`ui-field__count${len > maxChars ? ' ui-field__count--over' : ''}`}>{len}/{maxChars}</span>}
      </div>
      {multiline ? <textarea rows={rows} {...props} /> : <input type={type} {...props} />}
      {(error || help) && <span id={`${fid}-desc`} className={error ? 'ui-field__error' : 'ui-field__help'}>{error || help}</span>}
    </div>
  )
}

/* ── Select: same look as Field ─────────────────────────── */
export function Select({ label, value, onChange, options, help, error, placeholder, disabled }: {
  label: string; value: string; onChange: (v: string) => void
  options: { value: string; label: string }[]
  help?: string | undefined; error?: string | undefined; placeholder?: string | undefined; disabled?: boolean | undefined
}) {
  const fid = React.useId()
  return (
    <div className="ui-field">
      <div className="ui-field__top"><label className="ui-field__label" htmlFor={fid}>{label}</label></div>
      <select id={fid} value={value} disabled={disabled} onChange={e => onChange(e.target.value)} aria-invalid={error ? true : undefined}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {(error || help) && <span className={error ? 'ui-field__error' : 'ui-field__help'}>{error || help}</span>}
    </div>
  )
}

/* ── Drawer ─────────────────────────────────────────────── */
export function Drawer({ open, title, onClose, children, footer }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode | undefined }) {
  useEscape(open, onClose)
  if (!open) return null
  return (
    <>
      <div className="ui-overlay" onClick={onClose} />
      <aside className="ui-drawer" role="dialog" aria-modal="true" aria-label={title}>
        <div className="ui-drawer__head">
          <h2 className="ui-drawer__title">{title}</h2>
          <Button variant="ghost" icon onClick={onClose} aria-label="Close"><X size={18} /></Button>
        </div>
        <div className="ui-drawer__body">{children}</div>
        {footer && <div className="ui-drawer__foot">{footer}</div>}
      </aside>
    </>
  )
}

function useEscape(active: boolean, fn: () => void) {
  useEffect(() => {
    if (!active) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') fn() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [active, fn])
}

/* ── Confirm dialog (promise based) ─────────────────────── */
type ConfirmOpts = { title: string; text?: string | undefined; confirm?: string; danger?: boolean }
type ToastKind = 'ok' | 'error'
type Ctx = { confirm: (o: ConfirmOpts) => Promise<boolean>; toast: (msg: string, kind?: ToastKind) => void }
const UICtx = createContext<Ctx>({ confirm: async () => window.confirm('Are you sure?'), toast: () => {} })
export const useUI = () => useContext(UICtx)

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null)
  const [toasts, setToasts] = useState<{ id: number; msg: string; kind: ToastKind }[]>([])
  const seq = useRef(0)
  const confirmBtn = useRef<HTMLButtonElement>(null)

  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>(resolve => setDialog({ ...o, resolve })), [])
  const toast = useCallback((msg: string, kind: ToastKind = 'ok') => {
    const id = ++seq.current
    setToasts(t => [...t, { id, msg, kind }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200)
  }, [])
  const close = useCallback((v: boolean) => { dialog?.resolve(v); setDialog(null) }, [dialog])
  useEscape(!!dialog, () => close(false))
  useEffect(() => { if (dialog) confirmBtn.current?.focus() }, [dialog])

  return (
    <UICtx.Provider value={{ confirm, toast }}>
      {children}
      {dialog && (
        <>
          <div className="ui-overlay" onClick={() => close(false)} />
          <div className="ui-dialog" role="alertdialog" aria-modal="true" aria-labelledby="ui-dialog-title">
            <h2 id="ui-dialog-title" className="ui-dialog__title">{dialog.title}</h2>
            {dialog.text && <p className="ui-dialog__text">{dialog.text}</p>}
            <div className="ui-dialog__actions">
              <Button variant="ghost" onClick={() => close(false)}>Cancel</Button>
              <Button ref={confirmBtn} variant={dialog.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{dialog.confirm ?? 'Confirm'}</Button>
            </div>
          </div>
        </>
      )}
      <div className="ui-toasts" role="status" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`ui-toast${t.kind === 'error' ? ' ui-toast--error' : ''}`}>
            {t.kind === 'error' ? <WarningCircle size={18} /> : <CheckCircle size={18} weight="fill" />}
            {t.msg}
          </div>
        ))}
      </div>
    </UICtx.Provider>
  )
}

/** Re-run a loader when something is created from the + New menu. */
export function useDataRefresh(fn: () => unknown) {
  useEffect(() => {
    const h = () => { void fn() }
    window.addEventListener('nous:data', h)
    return () => window.removeEventListener('nous:data', h)
  }, [fn])
}

export { timeAgo, formatDate } from './format'
