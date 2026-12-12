'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, ArrowSquareOut, CheckCircle, DownloadSimple, EnvelopeSimple, Phone, Trash,
  Tray, UserPlus, WhatsappLogo,
} from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import { Badge, Button, EmptyState, Page, SearchInput, Skeleton, Tabs, timeAgo, formatDate, useUI } from '@/components/ui'
import LeadJourney from './LeadJourney'
import './leads.css'

type Status = 'new' | 'in_review' | 'closed'
type Lead = {
  id: string
  name: string
  email: string
  phone: string | null
  services: string[] | null
  message: string | null
  status: Status
  created_at: string
}
type Filter = 'all' | Status

const STATUS_LABEL: Record<Status, string> = { new: 'New', in_review: 'In progress', closed: 'Closed' }
const STATUS_TONE: Record<Status, 'accent' | 'warn' | undefined> = { new: 'accent', in_review: 'warn', closed: undefined }

export default function LeadsPage() {
  const { confirm, toast } = useUI()
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('new')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [clientOf, setClientOf] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('contacts').select('id,name,email,phone,services,message,status,created_at').order('created_at', { ascending: false })
    const list = (data as Lead[]) ?? []
    setLeads(list)
    setLoading(false)
    const ids = list.map(l => l.id)
    if (ids.length) {
      const { data: cust } = await supabase.from('customers').select('id,source_contact_id').in('source_contact_id', ids)
      setClientOf(Object.fromEntries((cust ?? []).map(c => [c.source_contact_id, c.id])))
    }
  }, [])

  useEffect(() => {
    void load()
    const params = new URLSearchParams(window.location.search)
    const id = params.get('id')
    if (id) { setSelectedId(id); setFilter('all') }
  }, [load])

  // New briefs appear without refreshing.
  useEffect(() => {
    const channel = supabase
      .channel('leads-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'contacts' }, p => {
        setLeads(prev => [p.new as Lead, ...prev])
        toast(`New brief from ${(p.new as Lead).name}`)
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'contacts' }, p => {
        setLeads(prev => prev.map(l => l.id === (p.new as Lead).id ? { ...l, ...(p.new as Lead) } : l))
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'contacts' }, p => {
        setLeads(prev => prev.filter(l => l.id !== (p.old as Lead).id))
      })
      .subscribe()
    return () => { void supabase.removeChannel(channel) }
  }, [toast])

  const counts = useMemo(() => ({
    all: leads.length,
    new: leads.filter(l => l.status === 'new').length,
    in_review: leads.filter(l => l.status === 'in_review').length,
    closed: leads.filter(l => l.status === 'closed').length,
  }), [leads])

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return leads.filter(l =>
      (filter === 'all' || l.status === filter) &&
      (!q || l.name.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) || (l.phone ?? '').includes(q) ||
        (l.services ?? []).some(s => s.toLowerCase().includes(q)) || (l.message ?? '').toLowerCase().includes(q)),
    )
  }, [leads, filter, search])

  const selected = leads.find(l => l.id === selectedId) ?? null

  // On wide screens, open the first lead so the right side is never blank.
  useEffect(() => {
    if (!selectedId && shown.length && window.matchMedia('(min-width: 1100px)').matches) setSelectedId(shown[0]!.id)
  }, [shown, selectedId])

  // On phones the open lead sits below the list: bring it into view.
  useEffect(() => {
    if (selectedId && window.matchMedia('(max-width: 1099px)').matches) {
      document.querySelector('.lead')?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
  }, [selectedId])

  const setStatus = async (lead: Lead, status: Status) => {
    const prev = lead.status
    setLeads(ls => ls.map(l => l.id === lead.id ? { ...l, status } : l))
    const { error } = await supabase.from('contacts').update({ status }).eq('id', lead.id)
    if (error) {
      setLeads(ls => ls.map(l => l.id === lead.id ? { ...l, status: prev } : l))
      toast('Could not update the status. Try again.', 'error')
    } else toast(`Marked as ${STATUS_LABEL[status].toLowerCase()}`)
  }

  const remove = async (lead: Lead) => {
    const ok = await confirm({ title: `Delete ${lead.name}?`, text: 'The brief and its message will be removed for good. This cannot be undone.', confirm: 'Delete', danger: true })
    if (!ok) return
    const { error } = await supabase.from('contacts').delete().eq('id', lead.id)
    if (error) return toast('Could not delete this lead.', 'error')
    setLeads(ls => ls.filter(l => l.id !== lead.id))
    setSelectedId(null)
    toast('Lead deleted')
  }

  const convert = async (lead: Lead) => {
    const ok = await confirm({
      title: `Make ${lead.name} a client?`,
      text: 'This creates a client record with their contact details and a planned project named after the services they asked for. The lead is marked as in progress.',
      confirm: 'Create client',
    })
    if (!ok) return
    setBusy(true)
    const { data: cust, error } = await supabase.from('customers')
      .insert({ display_name: lead.name, email: lead.email, phone: lead.phone, source_contact_id: lead.id, notes: lead.message })
      .select('id').single()
    if (error || !cust) {
      setBusy(false)
      return toast('Could not create the client. Check you have permission to manage clients.', 'error')
    }
    await supabase.from('client_projects').insert({
      customer_id: cust.id,
      name: (lead.services ?? []).join(', ') || `Project for ${lead.name}`,
      description: lead.message,
      status: 'planned',
      record_origin: 'current',
      currency: 'QAR',
    })
    if (lead.status === 'new') await supabase.from('contacts').update({ status: 'in_review' }).eq('id', lead.id)
    setClientOf(m => ({ ...m, [lead.id]: cust.id }))
    setLeads(ls => ls.map(l => l.id === lead.id && l.status === 'new' ? { ...l, status: 'in_review' } : l))
    setBusy(false)
    toast(`${lead.name} is now a client`)
  }

  const exportCSV = () => {
    const rows = [['Name', 'Email', 'Phone', 'Services', 'Status', 'Date', 'Message'], ...shown.map(l => [
      l.name, l.email, l.phone ?? '', (l.services ?? []).join('; '), STATUS_LABEL[l.status], formatDate(l.created_at), (l.message ?? '').replace(/"/g, '""'),
    ])]
    const blob = new Blob([rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `leads_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const stale = leads.filter(l => l.status === 'new' && Date.now() - new Date(l.created_at).getTime() > 30 * 86_400_000)
  const closeStale = async () => {
    const ok = await confirm({ title: `Close ${stale.length} old brief${stale.length === 1 ? '' : 's'}?`, text: 'They have been marked new for more than a month. Closing keeps them in the list under Closed, nothing is deleted.', confirm: 'Close them' })
    if (!ok) return
    const ids = stale.map(l => l.id)
    const { error } = await supabase.from('contacts').update({ status: 'closed' }).in('id', ids)
    if (error) return toast('Could not close them. Try again.', 'error')
    setLeads(ls => ls.map(l => ids.includes(l.id) ? { ...l, status: 'closed' } : l))
    setSelectedId(null)
    toast(`${ids.length} old brief${ids.length === 1 ? '' : 's'} closed`)
  }

  const waitingLong = leads.filter(l => l.status === 'new' && Date.now() - new Date(l.created_at).getTime() > 2 * 86_400_000).length

  return (
    <Page
      title="Leads"
      subtitle={counts.new > 0
        ? `${counts.new} new brief${counts.new === 1 ? '' : 's'} waiting${waitingLong ? `, ${waitingLong} for more than 2 days` : ''}. Clients who hear back within a day are far more likely to go ahead.`
        : 'Briefs sent from the contact page on nous.qa land here.'}
      actions={<Button size="sm" onClick={exportCSV} disabled={!shown.length}><DownloadSimple size={16} /> Export</Button>}
    >
      {stale.length > 0 && (
        <div className="ui-card leads__tidy">
          <p><strong>{stale.length} brief{stale.length === 1 ? ' has' : 's have'} been marked new for more than a month.</strong> If you have already dealt with them, close them so new ones stand out.</p>
          <Button size="sm" variant="primary" onClick={closeStale}>Close old briefs</Button>
        </div>
      )}

      <div className="leads__tools">
        <Tabs<Filter> label="Filter leads" value={filter} onChange={v => { setFilter(v); setSelectedId(null) }} items={[
          { value: 'new', label: 'New', count: counts.new },
          { value: 'in_review', label: 'In progress', count: counts.in_review },
          { value: 'closed', label: 'Closed', count: counts.closed },
          { value: 'all', label: 'All', count: counts.all },
        ]} />
        <div className="leads__search"><SearchInput label="Search leads" value={search} onChange={setSearch} placeholder="Search name, email, service or message" /></div>
      </div>

      <div className={`leads${selected ? ' leads--open' : ''}`}>
        <div className="ui-card leads__list">
          {loading ? (
            <div className="leads__skel">{[0, 1, 2, 3].map(i => <Skeleton key={i} h={56} />)}</div>
          ) : shown.length === 0 ? (
            <EmptyState
              icon={<Tray size={24} />}
              title={search ? 'No leads match your search' : filter === 'new' ? 'No new briefs' : 'Nothing here yet'}
              text={search ? 'Try a different name or email.' : filter === 'new' ? 'You are all caught up. New briefs from nous.qa/contact will appear here instantly.' : undefined}
            />
          ) : (
            <ul>
              {shown.map(l => (
                <li key={l.id}>
                  <button type="button" className="lead-row" aria-current={l.id === selectedId} onClick={() => setSelectedId(l.id)}>
                    <span className="lead-row__avatar" aria-hidden="true">{initials(l.name)}</span>
                    <span className="lead-row__main">
                      <span className="lead-row__top">
                        <strong>{l.name}</strong>
                        <time dateTime={l.created_at}>{timeAgo(l.created_at)}</time>
                      </span>
                      <span className="lead-row__sub">{(l.services ?? []).join(', ') || l.email}</span>
                    </span>
                    {l.status === 'new' && <span className="lead-row__new" aria-label="New" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {selected ? (
          <article className="ui-card lead" aria-label={`Lead from ${selected.name}`}>
            <button type="button" className="lead__back" onClick={() => setSelectedId(null)}><ArrowLeft size={18} /> All leads</button>
            <header className="lead__head">
              <div>
                <h2 className="lead__name">{selected.name}</h2>
                <p className="lead__when">Sent {timeAgo(selected.created_at)}, {formatDate(selected.created_at)}</p>
              </div>
              <Badge tone={STATUS_TONE[selected.status]}>{STATUS_LABEL[selected.status]}</Badge>
            </header>

            <div className="lead__actions">
              <a className="ui-btn ui-btn--primary" href={`mailto:${selected.email}?subject=${encodeURIComponent('Your brief to Nous')}`}><EnvelopeSimple size={18} /> Email</a>
              {selected.phone && <a className="ui-btn ui-btn--secondary" href={`https://wa.me/${selected.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"><WhatsappLogo size={18} /> WhatsApp</a>}
              {selected.phone && <a className="ui-btn ui-btn--secondary" href={`tel:${selected.phone.replace(/[^\d+]/g, '')}`}><Phone size={18} /> Call</a>}
            </div>

            <dl className="lead__facts">
              <div><dt>Email</dt><dd><a href={`mailto:${selected.email}`}>{selected.email}</a></dd></div>
              <div><dt>Phone</dt><dd>{selected.phone ? <a href={`tel:${selected.phone.replace(/[^\d+]/g, '')}`} dir="ltr">{selected.phone}</a> : 'Not given'}</dd></div>
              <div className="lead__wide"><dt>Interested in</dt><dd className="lead__chips">{(selected.services ?? []).length ? selected.services!.map(s => <Badge key={s}>{s}</Badge>) : 'Not specified'}</dd></div>
            </dl>

            <section className="lead__msg">
              <h3>Their message</h3>
              {selected.message ? <p dir="auto">{selected.message}</p> : <p className="lead__none">No message was added.</p>}
            </section>

            <LeadJourney id={selected.id} />

            <section className="lead__next">
              <h3>Next step</h3>
              <div className="ui-row">
                {selected.status !== 'in_review' && <Button size="sm" onClick={() => setStatus(selected, 'in_review')}>Mark in progress</Button>}
                {selected.status !== 'closed' && <Button size="sm" onClick={() => setStatus(selected, 'closed')}><CheckCircle size={16} /> Close</Button>}
                {selected.status === 'closed' && <Button size="sm" onClick={() => setStatus(selected, 'new')}>Reopen</Button>}
                {clientOf[selected.id]
                  ? <a className="ui-btn ui-btn--secondary ui-btn--sm" href={`/dashboard/clients/${clientOf[selected.id]}`}><ArrowSquareOut size={16} /> Open client</a>
                  : <Button size="sm" variant="primary" disabled={busy} onClick={() => convert(selected)}><UserPlus size={16} /> Make client</Button>}
              </div>
            </section>

            <footer className="lead__foot">
              <Button size="sm" variant="ghost" onClick={() => remove(selected)}><Trash size={16} /> Delete lead</Button>
            </footer>
          </article>
        ) : (
          <div className="ui-card lead lead--empty">
            <EmptyState icon={<Tray size={24} />} title="Pick a lead" text="Choose a brief on the left to read it and reply." />
          </div>
        )}
      </div>
    </Page>
  )
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase() ?? '').join('')
}
