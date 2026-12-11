'use client'

import { use, useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, BellRinging, EnvelopeSimple, FilePlus, PencilSimple, Phone, Plus, WhatsappLogo } from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import { DOC_STATUS, loadDocuments, money, PROJECT_STATUS, type DocRow } from '@/lib/balances'
import { Badge, Button, Card, EmptyState, Skeleton, formatDate, timeAgo, useDataRefresh } from '@/components/ui'
import { ClientDrawer } from '@/components/forms/ClientDrawer'
import { ProjectDrawer } from '@/components/forms/ProjectDrawer'
import '../clients.css'
import './profile.css'

type Customer = { id: string; display_name: string; legal_name: string | null; email: string | null; phone: string | null; payment_terms_days: number; tax_number: string | null; notes: string | null; source_contact_id: string | null; created_at: string }
type Project = { id: string; name: string; status: string; target_end_date: string | null; start_date: string | null }
type Payment = { id: string; amount_minor: number; payment_date: string; method: string | null; reference: string | null; currency: string; status: string }
type Reminder = { id: string; title: string; due_at: string; status: string }

export default function ClientProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [c, setC] = useState<Customer | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [docs, setDocs] = useState<DocRow[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading')
  const [drawer, setDrawer] = useState<'client' | 'project' | null>(null)
  const router = useRouter()

  const load = useCallback(async () => {
    {
      const [cust, proj, pay, rem, d] = await Promise.all([
        supabase.from('customers').select('id,display_name,legal_name,email,phone,payment_terms_days,tax_number,notes,source_contact_id,created_at').eq('id', id).maybeSingle(),
        supabase.from('client_projects').select('id,name,status,target_end_date,start_date').eq('customer_id', id).order('created_at', { ascending: false }),
        supabase.from('customer_payments').select('id,amount_minor,payment_date,method,reference,currency,status').eq('customer_id', id).order('payment_date', { ascending: false }),
        supabase.from('reminders').select('id,title,due_at,status').eq('customer_id', id).in('status', ['scheduled', 'snoozed']).order('due_at'),
        loadDocuments(supabase, { customerId: id }),
      ])
      if (!cust.data) return setState('missing')
      setC(cust.data as Customer)
      setProjects((proj.data ?? []) as Project[])
      setPayments((pay.data ?? []) as Payment[])
      setReminders((rem.data ?? []) as Reminder[])
      setDocs(d)
      setState('ok')
    }
  }, [id])
  useEffect(() => { void load() }, [load])
  useDataRefresh(load)

  if (state === 'loading') return <div className="ui-page"><Skeleton h={34} w={260} /><Skeleton h={120} /><Skeleton h={220} /></div>
  if (state === 'missing' || !c) return <div className="ui-page"><Link href="/dashboard/clients" className="today__link"><ArrowLeft size={16} /> Clients</Link><div className="ui-card"><EmptyState title="Client not found" text="It may have been removed." /></div></div>

  const owed = docs.reduce((s, d) => s + d.balance, 0)
  const late = docs.filter(d => d.late).reduce((s, d) => s + d.balance, 0)
  const paidTotal = payments.filter(p => p.status === 'confirmed').reduce((s, p) => s + Number(p.amount_minor), 0)
  const quotesOpen = docs.filter(d => d.kind === 'quotation' && ['sent', 'viewed'].includes(d.status))
  const statusLabel = (s: string) => PROJECT_STATUS.find(x => x.value === s)?.label ?? s.replace(/_/g, ' ')
  const phone = c.phone?.replace(/[^\d+]/g, '')

  return (
    <div className="ui-page">
      <Link href="/dashboard/clients" className="pf-back"><ArrowLeft size={16} /> All clients</Link>
      <header className="pf-head">
        <span className="cl-avatar pf-avatar" aria-hidden="true">{c.display_name.slice(0, 2).toUpperCase()}</span>
        <div className="pf-head__main">
          <h1 className="ui-page__title">{c.display_name}</h1>
          <p className="ui-page__sub">{[c.legal_name !== c.display_name ? c.legal_name : null, `Client since ${formatDate(c.created_at)}`, `${c.payment_terms_days} days to pay`].filter(Boolean).join('. ')}</p>
        </div>
        <div className="ui-row">
          {c.email && <a className="ui-btn ui-btn--secondary ui-btn--sm" href={`mailto:${c.email}`}><EnvelopeSimple size={16} /> Email</a>}
          {phone && <a className="ui-btn ui-btn--secondary ui-btn--sm" href={`https://wa.me/${phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"><WhatsappLogo size={16} /> WhatsApp</a>}
          {phone && <a className="ui-btn ui-btn--secondary ui-btn--sm" href={`tel:${phone}`}><Phone size={16} /> Call</a>}
          <Button size="sm" onClick={() => setDrawer('client')}><PencilSimple size={16} /> Edit</Button>
          <Link className="ui-btn ui-btn--primary ui-btn--sm" href={`/dashboard/documents?customer=${c.id}`}><FilePlus size={16} /> New quote</Link>
        </div>
      </header>

      <div className="ui-card pf-stats">
        <div className="ui-stat"><span className="ui-stat__label">Owes you</span><span className="ui-stat__value" style={late ? { color: 'var(--danger)' } : undefined}>{money(owed)}</span><span className={`ui-stat__note${late ? ' ui-stat__note--down' : ''}`}>{late ? `${money(late)} is late` : owed ? 'Nothing late' : 'All settled'}</span></div>
        <div className="ui-stat"><span className="ui-stat__label">Paid to date</span><span className="ui-stat__value">{money(paidTotal)}</span><span className="ui-stat__note">{payments.length} payment{payments.length === 1 ? '' : 's'}</span></div>
        <div className="ui-stat"><span className="ui-stat__label">Open quotes</span><span className="ui-stat__value">{money(quotesOpen.reduce((s, d) => s + d.total, 0))}</span><span className="ui-stat__note">{quotesOpen.length} waiting for an answer</span></div>
        <div className="ui-stat"><span className="ui-stat__label">Projects</span><span className="ui-stat__value">{projects.length}</span><span className="ui-stat__note">{projects.filter(p => p.status === 'active').length} active</span></div>
      </div>

      <div className="ui-grid2">
        <Card title="Projects" action={<Button size="sm" onClick={() => setDrawer('project')}><Plus size={16} /> Project</Button>}>
          {projects.length === 0 ? <p className="pf-none">No projects yet.</p> : (
            <ul className="pf-list">{projects.map(p => (
              <li key={p.id}><Link href={`/dashboard/clients/projects/${p.id}`}><strong>{p.name}</strong><small>{p.target_end_date ? `Delivery ${formatDate(p.target_end_date)}` : 'No delivery date'}</small></Link><Badge tone={p.status === 'active' ? 'ok' : p.status === 'on_hold' ? 'warn' : undefined}>{statusLabel(p.status)}</Badge></li>
            ))}</ul>
          )}
        </Card>

        <Card title="Quotes and invoices" action={<Link href={`/dashboard/documents?customer=${c.id}`} className="today__link">Open</Link>}>
          {docs.length === 0 ? <p className="pf-none">No documents yet.</p> : (
            <ul className="pf-list">{docs.slice(0, 8).map(d => {
              const st = d.late ? { label: 'Late', tone: 'danger' as const } : DOC_STATUS[d.status] ?? { label: d.status }
              return (
                <li key={d.id}>
                  <Link href={`/dashboard/documents/${d.id}`}><strong>{d.kind === 'invoice' ? 'Invoice' : 'Quote'} {d.document_number ?? '(draft)'}</strong><small>{money(d.total, d.currency)}{d.balance && d.balance !== d.total ? `, ${money(d.balance, d.currency)} left to pay` : ''}{d.due_date && d.balance ? `, due ${formatDate(d.due_date)}` : ''}</small></Link>
                  <Badge tone={st.tone}>{st.label}</Badge>
                </li>
              )
            })}</ul>
          )}
        </Card>

        <Card title="Payments received">
          {payments.length === 0 ? <p className="pf-none">No payments recorded yet.</p> : (
            <ul className="pf-list">{payments.slice(0, 8).map(p => (
              <li key={p.id}><div><strong>{money(Number(p.amount_minor), p.currency)}</strong><small>{formatDate(p.payment_date)}{p.method ? `, ${p.method.replace(/_/g, ' ')}` : ''}{p.reference ? `, ref ${p.reference}` : ''}</small></div>{p.status !== 'confirmed' && <Badge tone="warn">{p.status}</Badge>}</li>
            ))}</ul>
          )}
        </Card>

        <Card title="Reminders" action={<Link href="/dashboard/clients?tab=reminders" className="today__link">Add</Link>}>
          {reminders.length === 0 ? <p className="pf-none">Nothing scheduled for this client.</p> : (
            <ul className="pf-list">{reminders.map(r => (
              <li key={r.id}><div><strong><BellRinging size={15} style={{ verticalAlign: '-2px' }} /> {r.title}</strong><small>{new Date(r.due_at) < new Date() ? `Overdue, ${timeAgo(r.due_at)}` : formatDate(r.due_at)}</small></div></li>
            ))}</ul>
          )}
        </Card>
      </div>

      {(c.notes || c.source_contact_id) && (
        <Card title="Notes">
          {c.notes && <p className="pf-notes" dir="auto">{c.notes}</p>}
          {c.source_contact_id && <p className="pf-none" style={{ marginTop: 8 }}><a className="today__link" href={`/dashboard/contacts?id=${c.source_contact_id}`}>See the original brief</a></p>}
        </Card>
      )}

      <ClientDrawer open={drawer === 'client'} client={c} onClose={() => setDrawer(null)} onSaved={nid => nid ? void load() : router.push('/dashboard/clients')} />
      <ProjectDrawer open={drawer === 'project'} customerId={c.id} onClose={() => setDrawer(null)} onSaved={nid => nid && router.push(`/dashboard/clients/projects/${nid}`)} />
    </div>
  )
}
