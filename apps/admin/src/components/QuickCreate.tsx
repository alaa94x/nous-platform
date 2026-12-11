'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { AddressBook, BellSimple, FilePlus, Kanban, Plus, Receipt, Wallet } from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import { useCloseOnScroll } from '@/hooks/useCloseOnScroll'
import { loadDocuments, money, type DocRow } from '@/lib/balances'
import { Drawer, SearchInput, formatDate } from './ui'
import { ClientDrawer } from './forms/ClientDrawer'
import { ProjectDrawer } from './forms/ProjectDrawer'
import { ReminderDrawer } from './forms/ReminderDrawer'
import { PaymentDrawer, type PayTarget } from './forms/PaymentDrawer'

type Kind = 'client' | 'project' | 'quote' | 'invoice' | 'payment' | 'reminder'
const ITEMS: { kind: Kind; label: string; hint: string; icon: React.ElementType; key: string }[] = [
  { kind: 'quote', label: 'Quote', hint: 'Price a project', icon: FilePlus, key: 'Q' },
  { kind: 'invoice', label: 'Invoice', hint: 'Bill a client', icon: Receipt, key: 'I' },
  { kind: 'payment', label: 'Payment received', hint: 'Mark money in', icon: Wallet, key: 'P' },
  { kind: 'project', label: 'Project', hint: 'Track work and billing', icon: Kanban, key: 'J' },
  { kind: 'client', label: 'Client', hint: 'Add a company or person', icon: AddressBook, key: 'C' },
  { kind: 'reminder', label: 'Reminder', hint: 'Get a Telegram nudge', icon: BellSimple, key: 'R' },
]

/** The "+ New" button. Knows which client or project you are looking at and fills it in. */
export function QuickCreate({ compact }: { compact?: boolean | undefined }) {
  const router = useRouter()
  const pathname = usePathname()
  const [menu, setMenu] = useState(false)
  const [open, setOpen] = useState<Kind | null>(null)
  const [ctx, setCtx] = useState<{ customerId?: string | undefined; projectId?: string | undefined }>({})
  const [invoices, setInvoices] = useState<DocRow[] | null>(null)
  const [names, setNames] = useState<Record<string, string>>({})
  const [q, setQ] = useState('')
  const [pay, setPay] = useState<PayTarget | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  useCloseOnScroll(menu, () => setMenu(false))

  // Work out the client or project on screen.
  useEffect(() => {
    const proj = pathname.match(/^\/dashboard\/clients\/projects\/([0-9a-f-]{36})/)?.[1]
    const cust = pathname.match(/^\/dashboard\/clients\/([0-9a-f-]{36})/)?.[1]
    if (proj) void supabase.from('client_projects').select('customer_id').eq('id', proj).maybeSingle().then(r => setCtx({ projectId: proj, customerId: r.data?.customer_id }))
    else setCtx({ customerId: cust })
  }, [pathname])

  const choose = (k: Kind) => {
    setMenu(false)
    const qs = new URLSearchParams()
    if (ctx.customerId) qs.set('customer', ctx.customerId)
    if (ctx.projectId) qs.set('project', ctx.projectId)
    if (k === 'quote' || k === 'invoice') {
      qs.set('kind', k === 'quote' ? 'quotation' : 'invoice')
      // Same page: a full load so the documents page reads the new query.
      if (pathname === '/dashboard/documents') window.location.assign(`/dashboard/documents?${qs}`)
      else router.push(`/dashboard/documents?${qs}`)
      return
    }
    if (k === 'payment') {
      setInvoices(null); setQ('')
      void Promise.all([loadDocuments(supabase, { customerId: ctx.customerId, projectId: ctx.projectId }), supabase.from('customers').select('id,display_name')])
        .then(([d, c]) => { setInvoices(d.filter(x => x.balance > 0)); setNames(Object.fromEntries((c.data ?? []).map(x => [x.id, x.display_name]))) })
    }
    setOpen(k)
  }

  // N opens the menu; letters pick an item.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      // Two copies exist (sidebar, phone top bar): only the visible one listens.
      if (!wrap.current || wrap.current.offsetParent === null) return
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest('input,textarea,select,[contenteditable=true]') || document.querySelector('.ui-drawer,.ui-dialog')) return
      if (e.key.toLowerCase() === 'n' && !menu) { e.preventDefault(); setMenu(true); return }
      if (menu) {
        const hit = ITEMS.find(i => i.key.toLowerCase() === e.key.toLowerCase())
        if (hit) { e.preventDefault(); choose(hit.kind) }
        if (e.key === 'Escape') setMenu(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (!menu) return
    const off = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setMenu(false) }
    document.addEventListener('mousedown', off)
    return () => document.removeEventListener('mousedown', off)
  }, [menu])

  const refresh = () => { router.refresh(); window.dispatchEvent(new Event('nous:data')) }
  const shown = (invoices ?? []).filter(d => {
    const s = q.trim().toLowerCase()
    return !s || (d.document_number ?? '').toLowerCase().includes(s) || (names[d.customer_id] ?? '').toLowerCase().includes(s)
  })

  return (
    <div className="qc" ref={wrap}>
      <button type="button" className={compact ? 'sh-icon' : 'qc-btn'} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(m => !m)} aria-label="Create new">
        <Plus size={compact ? 20 : 16} weight="bold" aria-hidden="true" />{!compact && <><span>New</span><kbd>N</kbd></>}
      </button>
      {menu && (
        <div className="qc-menu" role="menu">
          {ITEMS.map(i => {
            const Icon = i.icon
            return (
              <button key={i.kind} type="button" role="menuitem" className="qc-item" onClick={() => choose(i.kind)}>
                <Icon size={19} aria-hidden="true" />
                <span><strong>{i.label}</strong><small>{i.hint}</small></span>
                <kbd>{i.key}</kbd>
              </button>
            )
          })}
        </div>
      )}

      <ClientDrawer open={open === 'client'} onClose={() => setOpen(null)} onSaved={id => id && router.push(`/dashboard/clients/${id}`)} />
      <ProjectDrawer open={open === 'project'} customerId={ctx.customerId} onClose={() => setOpen(null)} onSaved={id => id && router.push(`/dashboard/clients/projects/${id}`)} />
      <ReminderDrawer open={open === 'reminder'} customerId={ctx.customerId} projectId={ctx.projectId} onClose={() => setOpen(null)} onSaved={refresh} />

      <Drawer open={open === 'payment'} title="Which invoice was paid?" onClose={() => setOpen(null)}>
        {invoices === null ? <p className="ui-field__help">Loading…</p> : invoices.length === 0 ? <p className="ui-field__help">No unpaid invoices{ctx.customerId ? ' for this client' : ''}. Issue an invoice first.</p> : <>
          {invoices.length > 5 && <SearchInput label="Search invoices" value={q} onChange={setQ} placeholder="Number or client" />}
          <div className="qc-list">
            {shown.map(d => (
              <button key={d.id} type="button" className="qc-row" onClick={() => { setOpen(null); setPay({ id: d.id, number: d.document_number, balance: d.balance, currency: d.currency, client: names[d.customer_id] }) }}>
                <span><strong>{d.document_number}</strong><small>{names[d.customer_id] ?? ''}{d.due_date ? `, due ${formatDate(d.due_date)}` : ''}</small></span>
                <span className={d.late ? 'qc-late' : ''}>{money(d.balance, d.currency)}</span>
              </button>
            ))}
          </div>
        </>}
      </Drawer>
      <PaymentDrawer target={pay} onClose={() => setPay(null)} onDone={refresh} />
    </div>
  )
}
