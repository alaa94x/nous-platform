'use client'

import { use, useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowCounterClockwise, ArrowLeft, BellRinging, CheckCircle, Copy, DownloadSimple, EnvelopeSimple,
  FileText, PencilSimple, Prohibit, Receipt, Stamp, Trash, WhatsappLogo, XCircle,
} from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import { DOC_STATUS, money } from '@/lib/balances'
import { loadBundle, type Bundle } from '@/lib/document-bundle'
import { Badge, Button, Card, EmptyState, Skeleton, formatDate, timeAgo, useUI, useDataRefresh } from '@/components/ui'
import { PaymentDrawer, type PayTarget } from '@/components/forms/PaymentDrawer'
import { SendDrawer, type SendTarget } from '@/components/forms/SendDrawer'
import '../../clients/[id]/profile.css'
import './doc.css'

type Reminder = { id: string; title: string; due_at: string; status: string }

const dayDiff = (d: string) => Math.round((new Date(`${d}T12:00:00`).getTime() - new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Qatar' }) + 'T12:00:00').getTime()) / 86400000)

export default function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { confirm, toast } = useUI()
  const [b, setB] = useState<Bundle | null>(null)
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading')
  const [busy, setBusy] = useState(false)
  const [pay, setPay] = useState<PayTarget | null>(null)
  const [send, setSend] = useState<SendTarget | null>(null)
  const [pdfKey, setPdfKey] = useState(0)

  const load = useCallback(async () => {
    const [bundle, rem] = await Promise.all([
      loadBundle(supabase, id),
      supabase.from('reminders').select('id,title,due_at,status').eq('document_id', id).in('status', ['scheduled', 'snoozed']).order('due_at').limit(3),
    ])
    if (!bundle) return setState('missing')
    setB(bundle); setReminders((rem.data ?? []) as Reminder[]); setState('ok'); setPdfKey(k => k + 1)
  }, [id])
  useEffect(() => { void load() }, [load])
  useDataRefresh(load)

  const rpc = async (fn: string, args: Record<string, unknown>, ok: string) => {
    setBusy(true)
    const { data, error } = await supabase.rpc(fn, args)
    setBusy(false)
    if (error) { toast(error.message, 'error'); return null }
    toast(ok); await load(); return data
  }

  const info = useMemo(() => {
    if (!b) return null
    const invoice = b.doc.kind === 'invoice'
    const total = b.revision?.total_minor ?? 0
    const s = b.doc.status
    const open = invoice && ['issued', 'sent', 'partially_paid', 'overdue'].includes(s)
    const late = open && !!b.doc.due_date && dayDiff(b.doc.due_date) < 0
    return { invoice, total, s, open, late, draft: s === 'draft' || s === 'internal_review' }
  }, [b])

  if (state === 'missing') return <div className="ui-page"><EmptyState icon={<FileText size={28} />} title="Document not found" text="It may have been deleted." action={<Link className="ui-btn ui-btn--secondary" href="/dashboard/documents">All documents</Link>} /></div>
  if (!b || !info) return <div className="ui-page"><Skeleton h={28} w={240} /><Skeleton h={120} /><Skeleton h={480} /></div>

  const { invoice, total, s, open, late, draft } = info
  const cur = b.doc.currency
  const label = `${invoice ? 'Invoice' : 'Quote'} ${b.doc.document_number ?? '(draft)'}`
  const st = DOC_STATUS[s] ?? { label: s }
  const sendTarget = (mode: 'send' | 'follow_up', channel?: 'email' | 'whatsapp'): SendTarget => ({
    id: b.doc.id, kind: b.doc.kind, number: b.doc.document_number, client: b.customer.display_name,
    email: b.customer.email ?? null, phone: b.customer.phone ?? null, project: b.project?.name, total, balance: b.balance,
    currency: cur, due: b.doc.due_date, validUntil: b.doc.valid_until, late, mode, channel,
  })

  const issue = async () => {
    const ok = await confirm({
      title: `Issue this ${invoice ? 'invoice' : 'quote'}?`,
      text: `It gets its official number and can no longer be edited. ${invoice ? 'Follow-up reminders are set from the due date.' : 'A follow-up reminder is set for 5 days after it is sent.'}`,
      confirm: 'Issue',
    })
    if (!ok) return
    const data = await rpc('issue_document', { p_document_id: b.doc.id, p_mark_sent: false }, 'Issued.') as { number?: string } | null
    if (data?.number) setSend({ ...sendTarget('send'), number: data.number })
  }
  const setStatus = async (to: string, text: string, ok: string, danger = false) => {
    if (!(await confirm({ title: text, confirm: ok, danger }))) return
    await rpc('set_document_status', { p_document_id: b.doc.id, p_status: to, p_note: null }, 'Updated.')
  }
  const accept = async () => {
    if (!(await confirm({ title: 'Mark this quote as accepted?', text: 'Next you can turn it into an invoice, or split it into payment milestones on the project.', confirm: 'Accepted' }))) return
    await rpc('set_document_status', { p_document_id: b.doc.id, p_status: 'accepted', p_note: 'Client accepted' }, 'Quote accepted.')
  }
  const toInvoice = async () => {
    setBusy(true)
    const { data, error } = await supabase.rpc('create_invoice_from_quote', { p_quote_id: b.doc.id })
    setBusy(false)
    if (error) return toast(error.message, 'error')
    toast('Invoice draft created from the quote.')
    router.push(`/dashboard/documents/${data as string}`)
  }
  const removeDraft = async () => {
    if (!(await confirm({ title: 'Delete this draft?', text: 'It was never issued, so nothing is lost from your records.', confirm: 'Delete', danger: true }))) return
    setBusy(true)
    const { error } = await supabase.rpc('delete_document_draft', { p_document_id: b.doc.id })
    setBusy(false)
    if (error) return toast(error.message, 'error')
    toast('Draft deleted.'); router.push('/dashboard/documents')
  }
  const reverse = async (pid: string, amt: number) => {
    if (!(await confirm({ title: `Undo the ${money(amt, cur)} payment?`, text: 'Use this if it was recorded by mistake. The invoice balance goes back up.', confirm: 'Undo payment', danger: true }))) return
    await rpc('reverse_payment', { p_payment_id: pid }, 'Payment undone.')
  }

  const pdfUrl = `/api/documents/${b.doc.id}/pdf`
  const headline = (() => {
    if (draft) return `Draft. Check it, then issue it to give it a number.`
    if (invoice) {
      if (s === 'paid') return `Paid in full${b.payments.length ? ` on ${formatDate(b.payments[b.payments.length - 1]!.payment_date)}` : ''}.`
      if (!open) return st.label + '.'
      const d = b.doc.due_date ? dayDiff(b.doc.due_date) : null
      const when = d === null ? '' : d < 0 ? `${-d} day${d === -1 ? '' : 's'} late` : d === 0 ? 'due today' : `due in ${d} day${d === 1 ? '' : 's'}`
      return `${money(b.balance, cur)} still to collect${when ? `, ${when}` : ''}.`
    }
    if (s === 'accepted') return 'Accepted. Turn it into an invoice or set up milestones.'
    if (s === 'sent' || s === 'viewed') return `Waiting for the client's answer${b.doc.valid_until ? `. Valid until ${formatDate(b.doc.valid_until)}` : ''}.`
    if (s === 'approved') return 'Issued and ready to send.'
    return st.label + '.'
  })()

  return (
    <div className="ui-page dc">
      <Link href="/dashboard/documents" className="pf-back dc-back"><ArrowLeft size={16} /> All documents</Link>

      <header className="dc-head">
        <div className="dc-head__main">
          <div className="ui-row"><h1 className="ui-page__title">{label}</h1><Badge tone={late ? 'danger' : st.tone}>{late && s !== 'overdue' ? 'Late' : st.label}</Badge></div>
          <p className="ui-page__sub">
            <Link href={`/dashboard/clients/${b.customer.id}`}>{b.customer.display_name}</Link>
            {b.project && <> · <Link href={`/dashboard/clients/projects/${b.project.id}`}>{b.project.name}</Link></>}
          </p>
          <p className="dc-headline">{headline}</p>
        </div>
        <div className="dc-actions">
          {draft && <>
            <Button variant="primary" disabled={busy} onClick={() => void issue()}><Stamp size={18} />Issue {invoice ? 'invoice' : 'quote'}</Button>
            <Button onClick={() => router.push(`/dashboard/documents?id=${b.doc.id}`)}><PencilSimple size={18} />Edit</Button>
          </>}
          {invoice && open && <Button variant="primary" disabled={busy} onClick={() => setPay({ id: b.doc.id, number: b.doc.document_number, balance: b.balance, currency: cur, client: b.customer.display_name })}><Receipt size={18} />Record payment</Button>}
          {!draft && ['issued', 'approved'].includes(s) && <Button variant={invoice ? 'secondary' : 'primary'} onClick={() => setSend(sendTarget('send'))}><EnvelopeSimple size={18} />Send to client</Button>}
          {invoice && ['sent', 'partially_paid', 'overdue'].includes(s) && <Button onClick={() => setSend(sendTarget('follow_up'))}><BellRinging size={18} />Send reminder</Button>}
          {!invoice && ['sent', 'viewed'].includes(s) && <>
            <Button variant="primary" disabled={busy} onClick={() => void accept()}><CheckCircle size={18} />Client accepted</Button>
            <Button disabled={busy} onClick={() => void setStatus('rejected', 'Mark this quote as declined?', 'Declined')}><XCircle size={18} />Declined</Button>
          </>}
          {!invoice && s === 'accepted' && <>
            <Button variant="primary" disabled={busy} onClick={() => void toInvoice()}><Copy size={18} />Create invoice</Button>
            {b.project && <Button onClick={() => router.push(`/dashboard/clients/projects/${b.project!.id}?milestones=1`)}>Split into milestones</Button>}
          </>}
          <a className="ui-btn ui-btn--secondary" href={pdfUrl}><DownloadSimple size={18} />PDF</a>
        </div>
      </header>

      <div className="dc-stats ui-card">
        <div className="ui-stat"><span className="ui-stat__label">Total</span><span className="ui-stat__value">{money(total, cur)}</span></div>
        {invoice ? <>
          <div className="ui-stat"><span className="ui-stat__label">Paid</span><span className="ui-stat__value">{money(b.paid, cur)}</span></div>
          <div className="ui-stat"><span className="ui-stat__label">Still owed</span><span className={`ui-stat__value${late ? ' dc-late' : ''}`}>{money(b.balance, cur)}</span></div>
          <div className="ui-stat"><span className="ui-stat__label">Due</span><span className="ui-stat__value">{b.doc.due_date ? formatDate(b.doc.due_date) : 'On issue'}</span></div>
        </> : <>
          <div className="ui-stat"><span className="ui-stat__label">Issued</span><span className="ui-stat__value">{b.doc.issue_date && !draft ? formatDate(b.doc.issue_date) : 'Not yet'}</span></div>
          <div className="ui-stat"><span className="ui-stat__label">Valid until</span><span className="ui-stat__value">{b.doc.valid_until ? formatDate(b.doc.valid_until) : '30 days after issue'}</span></div>
        </>}
      </div>

      <div className="dc-grid">
        <section className="dc-preview ui-card" aria-label="Preview">
          <iframe key={pdfKey} title={`${label} preview`} src={`${pdfUrl}?view=1#toolbar=0&navpanes=0`} />
        </section>

        <div className="dc-side">
          {invoice && !draft && (
            <Card title="Payments">
              {b.payments.length === 0 ? <p className="pf-none">Nothing received yet.</p> : (
                <ul className="pf-list">
                  {b.payments.map(p => (
                    <li key={p.id}>
                      <div><strong>{money(p.amount_minor, cur)}</strong><small>{formatDate(p.payment_date)}{p.method ? ` · ${p.method}` : ''}{p.reference ? ` · ${p.reference}` : ''}</small></div>
                      <Button size="sm" variant="ghost" icon aria-label="Undo this payment" onClick={() => void reverse(p.id, p.amount_minor)}><ArrowCounterClockwise size={16} /></Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {reminders.length > 0 && (
            <Card title="Your next follow-ups" action={<Link className="today__link" href="/dashboard/clients?tab=reminders">All</Link>}>
              <ul className="pf-list">
                {reminders.map(r => <li key={r.id}><div><strong>{r.title.split(':')[0]}</strong><small>{formatDate(r.due_at)}</small></div></li>)}
              </ul>
            </Card>
          )}

          <Card title="History">
            <ol className="dc-timeline">
              <li><span>Created</span><small>{timeAgo(b.doc.created_at)}</small></li>
              {[...b.events.map(e => ({ at: e.created_at, text: e.note || `${DOC_STATUS[e.to_status]?.label ?? e.to_status}` })),
                ...b.deliveries.map(d => ({ at: d.created_at, text: d.channel === 'email' ? `Emailed to ${d.recipient ?? 'client'}` : d.channel === 'share_link' ? 'Shared on WhatsApp' : 'Downloaded' }))]
                .sort((x, y) => x.at.localeCompare(y.at))
                .map((e, i) => <li key={i}><span>{e.text}</span><small>{timeAgo(e.at)}</small></li>)}
            </ol>
          </Card>

          <div className="dc-more">
            {draft && <Button size="sm" variant="ghost" disabled={busy} onClick={() => void removeDraft()}><Trash size={16} />Delete draft</Button>}
            {invoice && ['issued', 'sent', 'overdue'].includes(s) && b.paid === 0 && <Button size="sm" variant="ghost" disabled={busy} onClick={() => void setStatus('void', 'Void this invoice?', 'Void invoice', true)}><Prohibit size={16} />Void invoice</Button>}
            {!invoice && ['approved'].includes(s) && <Button size="sm" variant="ghost" disabled={busy} onClick={() => void setStatus('cancelled', 'Cancel this quote?', 'Cancel quote', true)}><Prohibit size={16} />Cancel quote</Button>}
            {!draft && <Button size="sm" variant="ghost" onClick={() => setSend(sendTarget(invoice && open && ['sent', 'partially_paid', 'overdue'].includes(s) ? 'follow_up' : 'send', 'whatsapp'))}><WhatsappLogo size={16} />WhatsApp</Button>}
          </div>
        </div>
      </div>

      <PaymentDrawer target={pay} onClose={() => setPay(null)} onDone={() => void load()} />
      <SendDrawer target={send} onClose={() => setSend(null)} onDone={() => void load()} />
    </div>
  )
}
