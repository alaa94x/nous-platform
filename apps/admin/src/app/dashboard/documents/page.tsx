'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FilePlus, FileText, Receipt } from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import { DOC_STATUS, loadDocuments, money, type DocRow } from '@/lib/balances'
import { Badge, Button, EmptyState, Page, SearchInput, Skeleton, Tabs, formatDate, useDataRefresh } from '@/components/ui'
import DocumentStudio from './DocumentStudio'
import './list.css'

type Filter = 'all' | 'drafts' | 'waiting' | 'late' | 'paid'
type Studio = { kind: 'quotation' | 'invoice'; customerId?: string | undefined; projectId?: string | undefined; draftId?: string | undefined } | null

const WAITING = ['issued', 'sent', 'viewed', 'partially_paid', 'approved']

export default function DocumentsPage() {
  const [docs, setDocs] = useState<DocRow[]>([])
  const [names, setNames] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [studio, setStudio] = useState<Studio>(null)
  const router = useRouter()

  const load = useCallback(async () => {
    const [d, c] = await Promise.all([loadDocuments(supabase), supabase.from('customers').select('id,display_name')])
    setDocs(d)
    setNames(Object.fromEntries((c.data ?? []).map(x => [x.id, x.display_name])))
    setLoading(false)
    return d
  }, [])

  useDataRefresh(load)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const customer = params.get('customer') ?? undefined
    const project = params.get('project') ?? undefined
    const kind = params.get('kind') === 'invoice' ? 'invoice' : 'quotation'
    const id = params.get('id')
    void load().then(d => {
      if (customer || project || params.get('kind')) setStudio({ kind, customerId: customer, projectId: project })
      else if (id) {
        const doc = d.find(x => x.id === id)
        if (doc?.status === 'draft') setStudio({ kind: doc.kind, draftId: doc.id })
        else if (doc) router.replace(`/dashboard/documents/${id}`)
      }
    })
  }, [load, router])

  const groups = useMemo(() => ({
    all: docs,
    drafts: docs.filter(d => d.status === 'draft'),
    waiting: docs.filter(d => !d.late && WAITING.includes(d.status)),
    late: docs.filter(d => d.late),
    paid: docs.filter(d => d.status === 'paid' || d.status === 'accepted'),
  }), [docs])

  const sum = (list: DocRow[], field: 'total' | 'balance' = 'total') => list.reduce((s, d) => s + d[field], 0)
  const shown = groups[filter].filter(d => {
    const q = search.trim().toLowerCase()
    return !q || (d.document_number ?? '').toLowerCase().includes(q) || (names[d.customer_id] ?? '').toLowerCase().includes(q)
  })

  if (studio) {
    return <DocumentStudio initialKind={studio.kind} initialCustomerId={studio.customerId} initialProjectId={studio.projectId} initialDraftId={studio.draftId} onBack={() => { setStudio(null); history.replaceState(null, '', '/dashboard/documents'); void load() }} onSaved={id => router.push(`/dashboard/documents/${id}`)} />
  }

  return (
    <Page
      title="Documents"
      subtitle={loading ? 'Loading…' : groups.late.length
        ? `${groups.late.length} invoice${groups.late.length === 1 ? ' is' : 's are'} late, ${money(sum(groups.late, 'balance'))} in total. Open one to see who to chase.`
        : `${groups.waiting.length} waiting on clients, ${groups.drafts.length} draft${groups.drafts.length === 1 ? '' : 's'}.`}
      actions={<>
        <Button onClick={() => setStudio({ kind: 'invoice' })}><Receipt size={16} /> New invoice</Button>
        <Button variant="primary" onClick={() => setStudio({ kind: 'quotation' })}><FilePlus size={16} /> New quote</Button>
      </>}
    >
      <div className="dl-sum">
        {([
          ['waiting', 'Waiting on clients', sum(groups.waiting, 'balance') || sum(groups.waiting)],
          ['late', 'Late', sum(groups.late, 'balance')],
          ['drafts', 'Drafts', sum(groups.drafts)],
          ['paid', 'Paid or accepted', sum(groups.paid)],
        ] as [Filter, string, number][]).map(([key, label, value]) => (
          <button key={key} type="button" className={`ui-card dl-sum__item${key === 'late' && value ? ' is-late' : ''}`} aria-pressed={filter === key} onClick={() => setFilter(filter === key ? 'all' : key)}>
            <span>{label}</span>
            <strong>{money(value)}</strong>
            <small>{groups[key].length} document{groups[key].length === 1 ? '' : 's'}</small>
          </button>
        ))}
      </div>

      <div className="leads__tools" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
        <Tabs<Filter> label="Filter documents" value={filter} onChange={setFilter} items={[
          { value: 'all', label: 'All', count: groups.all.length },
          { value: 'drafts', label: 'Drafts', count: groups.drafts.length },
          { value: 'waiting', label: 'Waiting', count: groups.waiting.length },
          { value: 'late', label: 'Late', count: groups.late.length },
          { value: 'paid', label: 'Paid', count: groups.paid.length },
        ]} />
        <div style={{ flex: '1 1 240px', maxWidth: 380 }}><SearchInput label="Search documents" value={search} onChange={setSearch} placeholder="Search number or client" /></div>
      </div>

      <div className="ui-card">
        {loading ? <div style={{ display: 'grid', gap: 8, padding: 16 }}>{[0, 1, 2].map(i => <Skeleton key={i} h={52} />)}</div>
          : shown.length === 0 ? (
            <EmptyState icon={<FileText size={24} />} title={docs.length ? 'Nothing in this view' : 'No documents yet'} text={docs.length ? 'Try another filter.' : 'Create your first quote. Totals and payment status will be tracked here.'} action={!docs.length ? <Button variant="primary" onClick={() => setStudio({ kind: 'quotation' })}><FilePlus size={16} /> New quote</Button> : undefined} />
          ) : (
            <table className="dl-table">
              <thead><tr><th>Document</th><th>Client</th><th>Date</th><th className="num">Total</th><th className="num">Left to pay</th><th>Status</th></tr></thead>
              <tbody>
                {shown.map(d => {
                  const st = d.late ? { label: 'Late', tone: 'danger' as const } : DOC_STATUS[d.status] ?? { label: d.status }
                  return (
                    <tr key={d.id} id={`doc-${d.id}`} className="dl-row" onClick={e => { if (!(e.target as HTMLElement).closest('a')) router.push(`/dashboard/documents/${d.id}`) }}>
                      <td>
                        <Link href={`/dashboard/documents/${d.id}`} className="dl-link">{d.kind === 'invoice' ? 'Invoice' : 'Quote'} {d.document_number ?? 'draft'}</Link>
                      </td>
                      <td><Link href={`/dashboard/clients/${d.customer_id}`} className="dl-client">{names[d.customer_id] ?? 'Client'}</Link></td>
                      <td>{formatDate(d.issue_date ?? d.created_at)}{d.kind === 'invoice' && d.due_date && d.balance > 0 ? <small>Due {formatDate(d.due_date)}</small> : null}</td>
                      <td className="num">{money(d.total, d.currency)}</td>
                      <td className="num">{d.kind === 'invoice' && d.balance > 0 ? money(d.balance, d.currency) : ''}</td>
                      <td><Badge tone={st.tone}>{st.label}</Badge></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
      </div>
    </Page>
  )
}
