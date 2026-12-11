'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AddressBook, Briefcase, FileText, MagnifyingGlass, Tray } from '@phosphor-icons/react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import type { NavItem } from './AdminShell'

type Hit = { key: string; group: string; title: string; sub?: string; href: string; icon: React.ElementType }

// Strip characters that have meaning inside a PostgREST or() filter.
const clean = (q: string) => q.replace(/[,()*%]/g, ' ').trim()

export default function CommandSearch({ open, onClose, pages }: { open: boolean; onClose: () => void; pages: NavItem[] }) {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[]>([])
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const router = useRouter()

  useEffect(() => {
    if (open) { setQ(''); setHits([]); setActive(0); setTimeout(() => input.current?.focus(), 0) }
  }, [open])

  // Debounced lookup across leads, clients, projects and documents.
  useEffect(() => {
    const term = clean(q)
    if (!open || term.length < 2) { setHits([]); return }
    setLoading(true)
    const t = setTimeout(async () => {
      const like = `%${term}%`
      const [leads, clients, projects, docs] = await Promise.all([
        supabase.from('contacts').select('id,name,email').or(`name.ilike.${like},email.ilike.${like}`).limit(5),
        supabase.from('customers').select('id,display_name,email').or(`display_name.ilike.${like},email.ilike.${like}`).limit(5),
        supabase.from('client_projects').select('id,name,customer_id').ilike('name', like).limit(5),
        supabase.from('documents').select('id,kind,document_number').ilike('document_number', like).limit(5),
      ])
      const out: Hit[] = []
      for (const r of leads.data ?? []) out.push({ key: `l${r.id}`, group: 'Leads', title: r.name, sub: r.email, href: `/dashboard/contacts?id=${r.id}`, icon: Tray })
      for (const r of clients.data ?? []) out.push({ key: `c${r.id}`, group: 'Clients', title: r.display_name, sub: r.email ?? undefined, href: `/dashboard/clients/${r.id}`, icon: AddressBook })
      for (const r of projects.data ?? []) out.push({ key: `p${r.id}`, group: 'Client projects', title: r.name, href: `/dashboard/clients/${r.customer_id}`, icon: Briefcase })
      for (const r of docs.data ?? []) out.push({ key: `d${r.id}`, group: 'Documents', title: r.document_number ?? 'Draft', sub: r.kind === 'invoice' ? 'Invoice' : 'Quote', href: `/dashboard/documents?id=${r.id}`, icon: FileText })
      setHits(out)
      setActive(0)
      setLoading(false)
    }, 220)
    return () => clearTimeout(t)
  }, [q, open])

  const pageHits = useMemo<Hit[]>(() => {
    const term = q.trim().toLowerCase()
    return pages
      .filter(p => !term || p.label.toLowerCase().includes(term) || p.hint.toLowerCase().includes(term))
      .map(p => ({ key: p.href, group: 'Go to', title: p.label, sub: p.hint, href: p.href, icon: p.icon }))
  }, [q, pages])

  const all = [...hits, ...pageHits]

  if (!open) return null

  const go = (h: Hit) => { onClose(); router.push(h.href) }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, all.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && all[active]) go(all[active])
  }

  let lastGroup = ''
  return (
    <>
      <div className="ui-overlay" onClick={onClose} />
      <div className="cs" role="dialog" aria-modal="true" aria-label="Search" onKeyDown={onKey}>
        <div className="cs__input">
          <MagnifyingGlass size={20} aria-hidden="true" />
          <input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Search leads, clients, projects, documents or pages" aria-label="Search" />
        </div>
        <div className="cs__list" role="listbox">
          {loading && hits.length === 0 && clean(q).length >= 2 && <p className="cs__empty">Searching…</p>}
          {!loading && all.length === 0 && <p className="cs__empty">Nothing matches “{q}”.</p>}
          {all.map((h, i) => {
            const head = h.group !== lastGroup ? <p className="cs__group">{h.group}</p> : null
            lastGroup = h.group
            const Icon = h.icon
            return (
              <React.Fragment key={h.key}>
                {head}
                <button type="button" role="option" aria-selected={i === active} data-active={i === active} className="cs__item" onMouseEnter={() => setActive(i)} onClick={() => go(h)}>
                  <span className="cs__icon"><Icon size={18} aria-hidden="true" /></span>
                  <span>{h.title}{h.sub && <small>{h.sub}</small>}</span>
                </button>
              </React.Fragment>
            )
          })}
        </div>
      </div>
    </>
  )
}
