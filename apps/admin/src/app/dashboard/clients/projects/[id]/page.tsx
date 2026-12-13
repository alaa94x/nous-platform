'use client'

import { use, useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle, FilePlus, Kanban, PencilSimple, Plus, Receipt, Trash, Warning } from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import { DOC_STATUS, loadDocuments, money, PROJECT_STATUS, type DocRow } from '@/lib/balances'
import { friendlyError, fromMinor, toMinor } from '@/lib/db-errors'
import { Badge, Button, Card, Drawer, EmptyState, Field, Select, Skeleton, formatDate, timeAgo, useUI, useDataRefresh } from '@/components/ui'
import { ProjectDrawer, SPLITS, splitRows, type ProjectRecord } from '@/components/forms/ProjectDrawer'
import { PaymentDrawer, type PayTarget } from '@/components/forms/PaymentDrawer'
import { PartnerPaymentDrawer, type PartnerPayTarget } from '@/components/forms/PartnerPaymentDrawer'
import '../../[id]/profile.css'
import './project.css'

type Project = ProjectRecord & { progress_pct: number; currency: string; created_at: string }
type Milestone = { id: string; title: string; sort_order: number; amount_minor: number; due_date: string | null; status: 'upcoming' | 'ready' | 'invoiced' | 'paid'; invoice_document_id: string | null }
type Reminder = { id: string; title: string; due_at: string; status: string }
type Payment = { id: string; amount_minor: number; payment_date: string; method: string | null }
type Cost = { id: string; description: string; cost_type: string; status: string; total_minor: number; expense_date: string; vendor_id: string | null }
type Partner = { id: string; display_name: string; kind: string; active: boolean }
type PartnerPayment = { id: string; status: string; amount_minor: number; payment_date: string; method: string | null; reference: string | null; outgoing_payment_allocations: { project_cost_id: string; amount_minor: number }[] }

const COST_TYPES = [{ value: 'freelancer', label: 'Freelancer' }, { value: 'vendor', label: 'Supplier' }, { value: 'expense', label: 'Expense' }, { value: 'internal', label: 'Internal' }]
const COST_STATUS: Record<string, { label: string; tone?: 'ok' | 'warn' | 'accent' }> = {
  draft: { label: 'Estimate' }, submitted: { label: 'To pay', tone: 'warn' }, approved: { label: 'To pay', tone: 'warn' },
  partially_paid: { label: 'Part paid', tone: 'warn' }, paid: { label: 'Paid', tone: 'ok' }, void: { label: 'Void' },
}
const COST_STATUS_PICK = [{ value: 'approved', label: 'To pay' }, { value: 'paid', label: 'Paid' }, { value: 'draft', label: 'Estimate (not counted yet)' }]
const countsAsCost = (c: Cost) => !['draft', 'void'].includes(c.status)

const MS_STATUS: Record<Milestone['status'], { label: string; tone?: 'ok' | 'warn' | 'accent' }> = {
  upcoming: { label: 'Later' }, ready: { label: 'Ready to invoice', tone: 'accent' }, invoiced: { label: 'Invoiced', tone: 'warn' }, paid: { label: 'Paid', tone: 'ok' },
}
const todayQa = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Qatar' })
const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { toast, confirm } = useUI()
  const [p, setP] = useState<Project | null>(null)
  const [client, setClient] = useState<{ id: string; display_name: string } | null>(null)
  const [ms, setMs] = useState<Milestone[]>([])
  const [docs, setDocs] = useState<DocRow[]>([])
  const [periods, setPeriods] = useState<Record<string, string>>({})
  const [payments, setPayments] = useState<Payment[]>([])
  const [costRows, setCostRows] = useState<Cost[]>([])
  const [costEdit, setCostEdit] = useState<Partial<Cost> | null>(null)
  const [partners, setPartners] = useState<Partner[]>([])
  const [partnerPays, setPartnerPays] = useState<PartnerPayment[]>([])
  const [payOut, setPayOut] = useState<PartnerPayTarget | null>(null)
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [state, setState] = useState<'loading' | 'ok' | 'missing' | 'migrate'>('loading')
  const [edit, setEdit] = useState(false)
  const [msEdit, setMsEdit] = useState<Partial<Milestone> | null>(null)
  const [pay, setPay] = useState<PayTarget | null>(null)
  const [busy, setBusy] = useState(false)
  const [notes, setNotes] = useState('')

  const load = useCallback(async () => {
    const proj = await supabase.from('client_projects')
      .select('id,customer_id,name,description,status,start_date,target_end_date,billing_type,contract_value_minor,retainer_amount_minor,retainer_day,progress_pct,notes,currency,created_at')
      .eq('id', id).maybeSingle()
    if (proj.error) return setState(friendlyError(proj.error).includes('migration') ? 'migrate' : 'missing')
    if (!proj.data) return setState('missing')
    const [c, m, d, per, pa, co, r, ve, op] = await Promise.all([
      supabase.from('customers').select('id,display_name').eq('id', proj.data.customer_id).maybeSingle(),
      supabase.from('project_milestones').select('*').eq('client_project_id', id).order('sort_order'),
      loadDocuments(supabase, { projectId: id }),
      supabase.from('documents').select('id,billing_period').eq('client_project_id', id).not('billing_period', 'is', null).not('status', 'in', '(void,cancelled)'),
      supabase.from('customer_payments').select('id,amount_minor,payment_date,method').eq('client_project_id', id).eq('status', 'confirmed').order('payment_date', { ascending: false }),
      supabase.from('project_costs').select('id,description,cost_type,status,total_minor,expense_date,vendor_id').eq('client_project_id', id).order('expense_date', { ascending: false }),
      supabase.from('reminders').select('id,title,due_at,status').eq('client_project_id', id).in('status', ['scheduled', 'snoozed']).order('due_at').limit(5),
      supabase.from('vendors').select('id,display_name,kind,active').order('display_name'),
      supabase.from('outgoing_payments').select('id,status,amount_minor,payment_date,method,reference,outgoing_payment_allocations(project_cost_id,amount_minor)').eq('client_project_id', id).order('payment_date', { ascending: false }),
    ])
    setP({ ...(proj.data as Project), contract_value_minor: Number(proj.data.contract_value_minor) || 0, retainer_amount_minor: Number(proj.data.retainer_amount_minor) || 0 })
    setNotes(proj.data.notes ?? '')
    setClient(c.data)
    setMs(((m.data ?? []) as Milestone[]).map(x => ({ ...x, amount_minor: Number(x.amount_minor) })))
    setDocs(d)
    setPeriods(Object.fromEntries((per.data ?? []).map(x => [x.billing_period as string, x.id as string])))
    setPayments(((pa.data ?? []) as Payment[]).map(x => ({ ...x, amount_minor: Number(x.amount_minor) })))
    setCostRows(((co.data ?? []) as Cost[]).map(x => ({ ...x, total_minor: Number(x.total_minor) })))
    setReminders((r.data ?? []) as Reminder[])
    setPartners((ve.data ?? []) as Partner[])
    setPartnerPays(((op.data ?? []) as PartnerPayment[]).map(x => ({ ...x, amount_minor: Number(x.amount_minor) })))
    setState('ok')
  }, [id])

  useDataRefresh(load)

  useEffect(() => {
    void load().then(() => { if (new URLSearchParams(window.location.search).get('milestones')) document.getElementById('billing')?.scrollIntoView({ block: 'start' }) })
  }, [load])

  const fin = useMemo(() => {
    const invoices = docs.filter(d => d.kind === 'invoice' && !['draft', 'internal_review', 'approved', 'void', 'written_off'].includes(d.status))
    const invoiced = invoices.reduce((s, d) => s + d.total, 0)
    const collected = invoices.reduce((s, d) => s + d.paid, 0)
    const owed = invoices.reduce((s, d) => s + d.balance, 0)
    const late = invoices.filter(d => d.late).reduce((s, d) => s + d.balance, 0)
    const contract = p?.contract_value_minor ?? 0
    return { invoiced, collected, owed, late, contract, left: Math.max(contract - invoiced, 0) }
  }, [docs, p])

  if (state === 'migrate') return <div className="ui-page"><Link href="/dashboard/clients?tab=projects" className="pf-back"><ArrowLeft size={16} /> Projects</Link><EmptyState icon={<Warning size={28} />} title="One database update is needed" text="Run migration 020_projects_billing_payments.sql in the Supabase SQL editor, then reload this page." /></div>
  if (state === 'missing') return <div className="ui-page"><EmptyState icon={<Kanban size={28} />} title="Project not found" action={<Link className="ui-btn ui-btn--secondary" href="/dashboard/clients?tab=projects">All projects</Link>} /></div>
  if (!p) return <div className="ui-page"><Skeleton h={28} w={260} /><Skeleton h={100} /><Skeleton h={260} /></div>

  const cur = p.currency
  const billing = p.billing_type ?? 'fixed'
  const update = async (patch: Partial<Project>, ok?: string) => {
    setP(x => x ? { ...x, ...patch } : x)
    const { error } = await supabase.from('client_projects').update(patch).eq('id', p.id)
    if (error) { toast(friendlyError(error), 'error'); void load() } else if (ok) toast(ok)
  }
  const invoiceFrom = async (args: Record<string, unknown>) => {
    setBusy(true)
    const { data, error } = await supabase.rpc('create_project_invoice', { p_project_id: p.id, ...args })
    setBusy(false)
    if (error) return toast(friendlyError(error), 'error')
    toast('Invoice draft ready. Check it, then issue it.')
    router.push(`/dashboard/documents/${data as string}`)
  }
  const saveMilestone = async () => {
    if (!msEdit?.title?.trim()) return toast('Name this part.', 'error')
    const row = { title: msEdit.title.trim(), amount_minor: msEdit.amount_minor ?? 0, due_date: msEdit.due_date || null, status: msEdit.status ?? 'upcoming' }
    const res = msEdit.id
      ? await supabase.from('project_milestones').update(row).eq('id', msEdit.id)
      : await supabase.from('project_milestones').insert({ ...row, client_project_id: p.id, sort_order: ms.length })
    if (res.error) return toast(friendlyError(res.error), 'error')
    setMsEdit(null); toast('Saved'); void load()
  }
  const deleteMilestone = async (m: Milestone) => {
    if (m.invoice_document_id) return toast('This part already has an invoice. Void the invoice first.', 'error')
    if (!(await confirm({ title: `Remove "${m.title}"?`, confirm: 'Remove', danger: true }))) return
    const { error } = await supabase.from('project_milestones').delete().eq('id', m.id)
    if (error) return toast(friendlyError(error), 'error')
    void load()
  }
  const applySplit = async (key: string) => {
    if (!fin.contract) return toast('Set the agreed price first (Edit project).', 'error')
    const { error } = await supabase.from('project_milestones').insert(splitRows(p.id, key, fin.contract, p.target_end_date))
    if (error) return toast(friendlyError(error), 'error')
    toast('Payment parts added'); void load()
  }

  const paidOn = (costId?: string) => partnerPays.filter(x => x.status === 'confirmed')
    .reduce((s, x) => s + x.outgoing_payment_allocations.filter(a => a.project_cost_id === costId).reduce((t, a) => t + Number(a.amount_minor), 0), 0)
  const paymentsOn = (costId?: string) => partnerPays.filter(x => x.outgoing_payment_allocations.some(a => a.project_cost_id === costId))
  const partnerName = (vid?: string | null) => partners.find(v => v.id === vid)?.display_name
  const reversePartnerPayment = async (pid: string) => {
    if (!(await confirm({ title: 'Reverse this payment?', text: 'Use this if it was recorded by mistake. The cost goes back to To pay.', confirm: 'Reverse', danger: true }))) return
    const { error } = await supabase.rpc('reverse_partner_payment', { p_payment_id: pid })
    if (error) return toast(friendlyError(error), 'error')
    setCostEdit(null); toast('Payment reversed'); void load()
  }
  const saveCost = async () => {
    if (!costEdit?.description?.trim()) return toast('Say what this cost is for.', 'error')
    if (!costEdit.total_minor) return toast('Enter the amount.', 'error')
    const paid = paidOn(costEdit.id)
    if (paid > costEdit.total_minor) return toast(`You have already paid ${money(paid, cur)} on this cost. The amount cannot be lower.`, 'error')
    const row = { description: costEdit.description.trim(), cost_type: costEdit.cost_type ?? 'expense', vendor_id: costEdit.vendor_id || null,
      subtotal_minor: costEdit.total_minor, tax_minor: 0, total_minor: costEdit.total_minor, expense_date: costEdit.expense_date || todayQa(),
      // Once payments exist the status follows them; otherwise it is set by hand.
      ...(paid > 0 ? { status: paid >= costEdit.total_minor ? 'paid' : 'partially_paid' } : { status: costEdit.status ?? 'approved' }) }
    const res = costEdit.id
      ? await supabase.from('project_costs').update(row).eq('id', costEdit.id)
      : await supabase.from('project_costs').insert({ ...row, client_project_id: p.id, currency: cur })
    if (res.error) return toast(friendlyError(res.error), 'error')
    setCostEdit(null); toast('Cost saved'); void load()
  }
  const voidCost = async (c: Partial<Cost>) => {
    if (!c.id || !(await confirm({ title: `Void "${c.description}"?`, text: 'It stays on record but no longer counts against profit.', confirm: 'Void' }))) return
    const { error } = await supabase.from('project_costs').update({ status: 'void' }).eq('id', c.id)
    if (error) return toast(friendlyError(error), 'error')
    setCostEdit(null); toast('Cost voided'); void load()
  }
  const deleteCost = async (c: Cost) => {
    if (paymentsOn(c.id).length) return toast('Payments are recorded on this cost. Void it instead.', 'error')
    if (!(await confirm({ title: `Delete "${c.description}"?`, confirm: 'Delete', danger: true }))) return
    const { error } = await supabase.from('project_costs').delete().eq('id', c.id)
    if (error) return toast(error.code === '23503' ? 'A payment is linked to this cost. Void it instead.' : friendlyError(error), 'error')
    toast('Cost deleted'); void load()
  }
  const costs = costRows.filter(countsAsCost).reduce((s, c) => s + c.total_minor, 0)
  const planned = costRows.filter(c => c.status === 'draft').reduce((s, c) => s + c.total_minor, 0)
  const newCost = () => setCostEdit({ description: '', cost_type: 'expense', status: 'approved', total_minor: 0, expense_date: todayQa(), vendor_id: null })
  const partnerOwed = costRows.filter(c => countsAsCost(c) && c.status !== 'paid').reduce((s, c) => s + Math.max(c.total_minor - paidOn(c.id), 0), 0)

  const msTotal = ms.reduce((s, m) => s + m.amount_minor, 0)
  const nextReady = ms.find(m => !m.invoice_document_id && (m.status === 'ready' || (m.due_date && m.due_date <= todayQa())))
  const unbilledWork = billing !== 'retainer' && fin.contract > 0 && p.progress_pct > 0 && fin.invoiced < fin.contract * p.progress_pct / 100 - 1

  const insight = (() => {
    if (fin.late) return { tone: 'danger', text: `${money(fin.late, cur)} is late. Open the invoice and send a reminder.` }
    if (nextReady) return { tone: 'accent', text: `"${nextReady.title}" is ready to invoice (${money(nextReady.amount_minor, cur)}).` }
    if (unbilledWork) return { tone: 'accent', text: `The work is ${p.progress_pct}% done but only ${Math.round(fin.invoiced / fin.contract * 100)}% is invoiced. Consider invoicing the next part.` }
    if (billing === 'milestones' && fin.contract && msTotal !== fin.contract) return { tone: 'warn', text: `The parts add up to ${money(msTotal, cur)}, but the agreed price is ${money(fin.contract, cur)}.` }
    if (fin.owed) return { tone: 'ok', text: `${money(fin.owed, cur)} invoiced and not yet due.` }
    if (fin.contract && fin.collected >= fin.contract) return { tone: 'ok', text: 'Fully paid.' }
    return null
  })()

  const months = (() => {
    if (billing !== 'retainer') return []
    const now = new Date(); const list: { key: string; label: string; doc: DocRow | undefined }[] = []
    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = monthKey(d)
      list.push({ key, label: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), doc: docs.find(x => x.id === periods[key]) })
    }
    return list
  })()

  return (
    <div className="ui-page pj">
      <Link href={client ? `/dashboard/clients/${client.id}` : '/dashboard/clients?tab=projects'} className="pf-back"><ArrowLeft size={16} /> {client?.display_name ?? 'Clients'}</Link>

      <header className="pj-head">
        <div className="pj-head__main">
          <h1 className="ui-page__title">{p.name}</h1>
          <div className="pj-meta">
            <label className="pj-inline"><span className="sr-only">Stage</span>
              <select value={p.status} onChange={e => void update({ status: e.target.value, completed_at: e.target.value === 'completed' ? new Date().toISOString() : null } as Partial<Project>, 'Stage updated')}>
                {[...PROJECT_STATUS, { value: 'cancelled', label: 'Cancelled' }].map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
            {p.target_end_date && <span>Delivery {formatDate(p.target_end_date)}</span>}
            <span>{billing === 'retainer' ? `Monthly, ${money(p.retainer_amount_minor ?? 0, cur)} on day ${p.retainer_day}` : billing === 'milestones' ? 'Paid in parts' : 'One invoice'}</span>
          </div>
        </div>
        <div className="ui-row">
          <Button onClick={() => setEdit(true)}><PencilSimple size={18} />Edit</Button>
          <Button onClick={() => router.push(`/dashboard/documents?customer=${p.customer_id}&project=${p.id}`)}><FilePlus size={18} />New quote</Button>
        </div>
      </header>

      {billing !== 'retainer' && (
        <div className="pj-progress ui-card">
          <label htmlFor="pj-prog">Work done</label>
          <input id="pj-prog" type="range" min={0} max={100} step={10} value={p.progress_pct}
            onChange={e => setP(x => x ? { ...x, progress_pct: Number(e.target.value) } : x)}
            onPointerUp={e => void update({ progress_pct: Number((e.target as HTMLInputElement).value) })}
            onKeyUp={e => void update({ progress_pct: Number((e.target as HTMLInputElement).value) })} />
          <strong>{p.progress_pct}%</strong>
        </div>
      )}

      <div className="pj-money ui-card">
        {billing !== 'retainer' && <div className="ui-stat"><span className="ui-stat__label">Agreed price</span><span className="ui-stat__value">{fin.contract ? money(fin.contract, cur) : 'Not set'}</span></div>}
        <div className="ui-stat"><span className="ui-stat__label">Invoiced</span><span className="ui-stat__value">{money(fin.invoiced, cur)}</span></div>
        <div className="ui-stat"><span className="ui-stat__label">Collected</span><span className="ui-stat__value">{money(fin.collected, cur)}</span></div>
        <div className="ui-stat"><span className="ui-stat__label">Still owed</span><span className={`ui-stat__value${fin.late ? ' dc-late' : ''}`}>{money(fin.owed, cur)}</span>{fin.late > 0 && <span className="ui-stat__note">{money(fin.late, cur)} late</span>}</div>
        {billing !== 'retainer' && <div className="ui-stat"><span className="ui-stat__label">Left to invoice</span><span className="ui-stat__value">{money(fin.left, cur)}</span></div>}
        <div className="ui-stat"><span className="ui-stat__label">Costs</span><span className="ui-stat__value">{money(costs, cur)}</span>{planned > 0 && <span className="ui-stat__note">+ {money(planned, cur)} estimated</span>}</div>
        <div className="ui-stat"><span className="ui-stat__label">Profit so far</span><span className={`ui-stat__value${fin.collected - costs < 0 ? ' dc-late' : ''}`}>{money(fin.collected - costs, cur)}</span>
          {billing !== 'retainer' && fin.contract > 0 && <span className="ui-stat__note">Expected {money(fin.contract - costs - planned, cur)}</span>}</div>
      </div>

      {insight && <p className={`pj-insight pj-insight--${insight.tone}`}>{insight.text}</p>}

      <div className="pj-grid">
        <div className="pj-col">
          <Card title={billing === 'retainer' ? 'Monthly invoices' : billing === 'milestones' ? 'Payment parts' : 'Invoicing'} className="pj-billing"
            action={billing === 'milestones' && ms.length > 0 ? <Button size="sm" onClick={() => setMsEdit({ title: '', amount_minor: 0, status: 'upcoming' })}><Plus size={16} />Add part</Button> : undefined}>
            <span id="billing" />
            {billing === 'milestones' && (ms.length === 0 ? (
              <div className="pj-splits">
                <p className="pf-none">Split {fin.contract ? money(fin.contract, cur) : 'the price'} into payments. Each part becomes an invoice in one click.</p>
                <div className="ui-row">
                  {Object.entries(SPLITS).filter(([k]) => k !== 'none').map(([k, s]) => <Button key={k} size="sm" onClick={() => void applySplit(k)}>{s.label}</Button>)}
                  <Button size="sm" variant="ghost" onClick={() => setMsEdit({ title: '', amount_minor: 0, status: 'upcoming' })}>Add one myself</Button>
                </div>
              </div>
            ) : (
              <ul className="pj-ms">
                {ms.map(m => {
                  const st = MS_STATUS[m.status]
                  const doc = docs.find(d => d.id === m.invoice_document_id)
                  return (
                    <li key={m.id}>
                      <button type="button" className="pj-ms__main" onClick={() => setMsEdit(m)}>
                        <strong>{m.title}</strong>
                        <small>{money(m.amount_minor, cur)}{m.due_date ? ` · ${formatDate(m.due_date)}` : ''}</small>
                      </button>
                      <Badge tone={doc?.late ? 'danger' : st.tone}>{doc?.late ? 'Late' : doc && doc.status === 'draft' ? 'Draft invoice' : st.label}</Badge>
                      {doc ? <Link className="ui-btn ui-btn--sm ui-btn--secondary" href={`/dashboard/documents/${doc.id}`}>Open invoice</Link>
                        : <Button size="sm" variant={m.status === 'ready' ? 'primary' : 'secondary'} disabled={busy || !m.amount_minor} onClick={() => void invoiceFrom({ p_milestone_id: m.id })}><Receipt size={16} />Invoice</Button>}
                      {!doc && <Button size="sm" variant="ghost" icon aria-label={`Remove ${m.title}`} onClick={() => void deleteMilestone(m)}><Trash size={16} /></Button>}
                    </li>
                  )
                })}
                <li className="pj-ms__sum"><span>Total of parts</span><strong className={fin.contract && msTotal !== fin.contract ? 'dc-late' : ''}>{money(msTotal, cur)}</strong></li>
              </ul>
            ))}

            {billing === 'fixed' && (
              fin.left > 0 ? (
                <div className="pj-splits">
                  <p className="pf-none">{money(fin.left, cur)} of the agreed price is not invoiced yet.</p>
                  <div className="ui-row"><Button variant="primary" disabled={busy} onClick={() => void invoiceFrom({ p_amount_minor: fin.left, p_line_title: p.name })}><Receipt size={16} />Invoice {money(fin.left, cur)}</Button></div>
                </div>
              ) : <p className="pf-none">{fin.contract ? 'Everything agreed has been invoiced.' : 'Set the agreed price (Edit) to invoice it in one click.'}</p>
            )}

            {billing === 'retainer' && (
              <ul className="pj-ms">
                {months.map((mo, i) => (
                  <li key={mo.key}>
                    <div className="pj-ms__main"><strong>{mo.label}</strong><small>{money(p.retainer_amount_minor ?? 0, cur)}</small></div>
                    {mo.doc ? <>
                      <Badge tone={mo.doc.late ? 'danger' : DOC_STATUS[mo.doc.status]?.tone}>{mo.doc.late ? 'Late' : DOC_STATUS[mo.doc.status]?.label ?? mo.doc.status}</Badge>
                      <Link className="ui-btn ui-btn--sm ui-btn--secondary" href={`/dashboard/documents/${mo.doc.id}`}>Open</Link>
                    </> : i === 0 || i === 1 ? <>
                      <Badge tone="accent">Not invoiced</Badge>
                      <Button size="sm" variant={i === 0 ? 'primary' : 'secondary'} disabled={busy} onClick={() => void invoiceFrom({ p_period: mo.key })}><Receipt size={16} />Invoice</Button>
                    </> : <Badge>Not invoiced</Badge>}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Quotes and invoices" action={<Button size="sm" onClick={() => router.push(`/dashboard/documents?customer=${p.customer_id}&project=${p.id}&kind=invoice`)}><Plus size={16} />Invoice</Button>}>
            {docs.length === 0 ? <p className="pf-none">None yet. Start with a quote, or invoice a payment part above.</p> : (
              <ul className="pf-list">
                {docs.map(d => {
                  const st = d.late ? { label: 'Late', tone: 'danger' as const } : DOC_STATUS[d.status] ?? { label: d.status }
                  return (
                    <li key={d.id}>
                      <Link href={`/dashboard/documents/${d.id}`}><strong>{d.kind === 'invoice' ? 'Invoice' : 'Quote'} {d.document_number ?? 'draft'}</strong><small>{money(d.total, d.currency)}{d.balance > 0 ? `, ${money(d.balance, d.currency)} owed` : ''}</small></Link>
                      <span className="ui-row">
                        <Badge tone={st.tone}>{st.label}</Badge>
                        {d.balance > 0 && <Button size="sm" onClick={() => setPay({ id: d.id, number: d.document_number, balance: d.balance, currency: d.currency, client: client?.display_name })}>Paid</Button>}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card title="Costs" action={costRows.length > 0 ? <Button size="sm" onClick={newCost}><Plus size={16} />Add cost</Button> : undefined}>
            {costRows.length === 0 ? (
              <div className="pj-splits">
                <p className="pf-none">Record what this project costs you (freelancers, suppliers, expenses) to see your real profit.</p>
                <div className="ui-row"><Button size="sm" onClick={newCost}><Plus size={16} />Add cost</Button></div>
              </div>
            ) : (
              <ul className="pj-ms">
                {costRows.map(c => {
                  const st = COST_STATUS[c.status] ?? { label: c.status }
                  const paid = paidOn(c.id)
                  const owed = countsAsCost(c) && c.status !== 'paid' ? Math.max(c.total_minor - paid, 0) : 0
                  const who = partnerName(c.vendor_id) ?? COST_TYPES.find(t => t.value === c.cost_type)?.label ?? c.cost_type
                  return (
                    <li key={c.id} className={c.status === 'void' ? 'pj-void' : undefined}>
                      <button type="button" className="pj-ms__main" onClick={() => setCostEdit(c)}>
                        <strong>{c.description}</strong>
                        <small>{money(c.total_minor, cur)} · {who}, {formatDate(c.expense_date)}{paid > 0 && owed > 0 ? `. Paid ${money(paid, cur)}, ${money(owed, cur)} to go` : ''}</small>
                      </button>
                      <Badge tone={st.tone}>{st.label}</Badge>
                      {owed > 0 && <Button size="sm" onClick={() => setPayOut({ costId: c.id, description: c.description, owed, currency: cur, partner: partnerName(c.vendor_id) })}>Pay</Button>}
                      <Button size="sm" variant="ghost" icon aria-label={`Delete ${c.description}`} onClick={() => void deleteCost(c)}><Trash size={16} /></Button>
                    </li>
                  )
                })}
                <li className="pj-ms__sum"><span>Counted against profit{partnerOwed > 0 ? `, ${money(partnerOwed, cur)} still to pay` : ''}</span><strong>{money(costs, cur)}</strong></li>
              </ul>
            )}
          </Card>
        </div>

        <div className="pj-col">
          <Card title="Coming up" action={<Link className="today__link" href="/dashboard/clients?tab=reminders">All reminders</Link>}>
            {reminders.length === 0 ? <p className="pf-none">Nothing scheduled. Reminders are added for you from due dates.</p> : (
              <ul className="pf-list">
                {reminders.map(r => (
                  <li key={r.id}>
                    <div><strong>{r.title}</strong><small>{formatDate(r.due_at)}</small></div>
                    <Button size="sm" variant="ghost" icon aria-label="Mark done" onClick={async () => {
                      await supabase.from('reminders').update({ status: 'completed', completed_at: new Date().toISOString(), snoozed_until: null }).eq('id', r.id)
                      setReminders(x => x.filter(y => y.id !== r.id))
                    }}><CheckCircle size={18} /></Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Payments received">
            {payments.length === 0 ? <p className="pf-none">None yet.</p> : (
              <ul className="pf-list">{payments.map(x => <li key={x.id}><div><strong>{money(x.amount_minor, cur)}</strong><small>{formatDate(x.payment_date)}{x.method ? ` · ${x.method}` : ''}</small></div></li>)}</ul>
            )}
          </Card>

          <Card title="Notes">
            <Field label="Notes for this project" value={notes} onChange={setNotes} multiline rows={5} help={notes !== (p.notes ?? '') ? 'Saves when you click away.' : `Started ${timeAgo(p.created_at)}.`} />
            {notes !== (p.notes ?? '') && <div className="ui-row"><Button size="sm" variant="primary" onClick={() => void update({ notes: notes || null }, 'Notes saved')}>Save notes</Button></div>}
          </Card>
        </div>
      </div>

      <ProjectDrawer open={edit} project={p} onClose={() => setEdit(false)} onSaved={nid => nid ? void load() : router.push('/dashboard/clients?tab=projects')} />
      <PaymentDrawer target={pay} onClose={() => setPay(null)} onDone={() => void load()} />
      <PartnerPaymentDrawer target={payOut} onClose={() => setPayOut(null)} onDone={() => void load()} />

      <Drawer open={!!costEdit} title={costEdit?.id ? 'Edit cost' : 'Add cost'} onClose={() => setCostEdit(null)}
        footer={<>{costEdit?.id && costEdit.status !== 'void' && <Button variant="ghost" onClick={() => void voidCost(costEdit)}>Void</Button>}<Button variant="ghost" onClick={() => setCostEdit(null)}>Cancel</Button><Button variant="primary" onClick={() => void saveCost()}>Save</Button></>}>
        {costEdit && <>
          <Field label="What is it for" value={costEdit.description ?? ''} onChange={v => setCostEdit(x => ({ ...x, description: v }))} placeholder="e.g. Photographer day rate" />
          <Field label={`Amount (${cur})`} type="number" value={fromMinor(costEdit.total_minor)} onChange={v => setCostEdit(x => ({ ...x, total_minor: toMinor(v) }))} />
          <Select label="Partner" value={costEdit.vendor_id ?? ''} placeholder="No partner" disabled={paidOn(costEdit.id) > 0}
            onChange={v => setCostEdit(x => { const k = partners.find(pp => pp.id === v)?.kind; return { ...x, vendor_id: v || null, ...(k ? { cost_type: k === 'freelancer' ? 'freelancer' : 'vendor' } : {}) } })}
            options={partners.filter(v => v.active || v.id === costEdit.vendor_id).map(v => ({ value: v.id, label: v.display_name }))}
            help={paidOn(costEdit.id) > 0 ? 'Payments are recorded to this partner, so it cannot change.' : partners.length === 0 ? 'Add partners under Clients, Partners.' : undefined} />
          <Select label="Type" value={costEdit.cost_type ?? 'expense'} onChange={v => setCostEdit(x => ({ ...x, cost_type: v }))} options={COST_TYPES} />
          {paidOn(costEdit.id) > 0 ? <p className="ui-field__help">Status follows the payments below: {COST_STATUS[costEdit.status ?? '']?.label ?? costEdit.status}.</p> : (
          <Select label="Status" value={costEdit.status ?? 'approved'} onChange={v => setCostEdit(x => ({ ...x, status: v }))}
            options={COST_STATUS_PICK.some(o => o.value === costEdit.status) || !costEdit.status ? COST_STATUS_PICK : [{ value: costEdit.status, label: COST_STATUS[costEdit.status]?.label ?? costEdit.status }, ...COST_STATUS_PICK]}
            help="Estimates show as expected costs but don't reduce profit so far. Use Pay on the cost to record a payment." />)}
          <Field label="Date" type="date" value={costEdit.expense_date ?? ''} onChange={v => setCostEdit(x => ({ ...x, expense_date: v }))} />
          {paymentsOn(costEdit.id).length > 0 && (
            <div>
              <p className="ui-field__label">Payments made</p>
              <ul className="pj-ms">
                {paymentsOn(costEdit.id).map(x => (
                  <li key={x.id} className={x.status === 'reversed' ? 'pj-void' : undefined}>
                    <div className="pj-ms__main"><strong>{money(x.amount_minor, cur)}</strong><small>{formatDate(x.payment_date)}{x.method ? `, ${x.method}` : ''}{x.reference ? ` (${x.reference})` : ''}</small></div>
                    {x.status === 'reversed' ? <Badge>Reversed</Badge> : <Button size="sm" variant="ghost" onClick={() => void reversePartnerPayment(x.id)}>Reverse</Button>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>}
      </Drawer>

      <Drawer open={!!msEdit} title={msEdit?.id ? 'Edit payment part' : 'Add payment part'} onClose={() => setMsEdit(null)}
        footer={<><Button variant="ghost" onClick={() => setMsEdit(null)}>Cancel</Button><Button variant="primary" onClick={() => void saveMilestone()}>Save</Button></>}>
        {msEdit && <>
          <Field label="Name" value={msEdit.title ?? ''} onChange={v => setMsEdit(x => ({ ...x, title: v }))} placeholder="e.g. Design approved" />
          <Field label={`Amount (${cur})`} type="number" value={fromMinor(msEdit.amount_minor)} onChange={v => setMsEdit(x => ({ ...x, amount_minor: toMinor(v) }))}
            help={fin.contract ? `${Math.round(((msEdit.amount_minor ?? 0) / fin.contract) * 100)}% of the agreed price` : undefined} />
          <Field label="When to invoice it" type="date" value={msEdit.due_date ?? ''} onChange={v => setMsEdit(x => ({ ...x, due_date: v }))} help="You get a reminder the day before." />
          {!msEdit.invoice_document_id && (
            <label className="pj-check"><input type="checkbox" checked={msEdit.status === 'ready'} onChange={e => setMsEdit(x => ({ ...x, status: e.target.checked ? 'ready' : 'upcoming' }))} /> Ready to invoice now</label>
          )}
        </>}
      </Drawer>
    </div>
  )
}
