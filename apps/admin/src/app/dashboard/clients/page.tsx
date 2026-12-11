'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AddressBook, Kanban, Plus } from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import { loadDocuments, money, PROJECT_STATUS, type DocRow } from '@/lib/balances'
import { Badge, Button, EmptyState, Page, SearchInput, Skeleton, Tabs, formatDate, useUI, useDataRefresh } from '@/components/ui'
import { ClientDrawer } from '@/components/forms/ClientDrawer'
import { ProjectDrawer } from '@/components/forms/ProjectDrawer'
import OperationsView from '../operations/OperationsView'
import RemindersView from './RemindersView'
import './clients.css'

type View = 'clients' | 'projects' | 'partners' | 'reminders'
type Customer = { id: string; display_name: string; email: string | null; phone: string | null; payment_terms_days: number; created_at: string }
type Project = { id: string; customer_id: string; name: string; status: string; record_origin: string; target_end_date: string | null }

export default function ClientsPage() {
  const { toast } = useUI()
  const [view, setView] = useState<View>('clients')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [docs, setDocs] = useState<DocRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [drawer, setDrawer] = useState<'client' | 'project' | null>(null)
  const router = useRouter()

  const load = useCallback(async () => {
    const [c, p, d] = await Promise.all([
      supabase.from('customers').select('id,display_name,email,phone,payment_terms_days,created_at').eq('active', true).order('display_name'),
      supabase.from('client_projects').select('id,customer_id,name,status,record_origin,target_end_date').neq('status', 'cancelled').order('created_at', { ascending: false }),
      loadDocuments(supabase),
    ])
    setCustomers((c.data ?? []) as Customer[])
    setProjects((p.data ?? []) as Project[])
    setDocs(d)
    setLoading(false)
  }, [])

  useDataRefresh(load)

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab') as View | null
    if (t && ['clients', 'projects', 'partners', 'reminders'].includes(t)) setView(t)
    void load()
  }, [load])

  const byClient = useMemo(() => {
    const m = new Map<string, { owed: number; late: number; billed: number; projects: number; active: number }>()
    for (const c of customers) m.set(c.id, { owed: 0, late: 0, billed: 0, projects: 0, active: 0 })
    for (const d of docs) {
      const r = m.get(d.customer_id); if (!r) continue
      r.owed += d.balance; if (d.late) r.late += d.balance
      if (d.kind === 'invoice' && !['draft', 'void', 'internal_review'].includes(d.status)) r.billed += d.total
    }
    for (const p of projects) {
      const r = m.get(p.customer_id); if (!r) continue
      r.projects++; if (p.status === 'active') r.active++
    }
    return m
  }, [customers, docs, projects])

  const totals = useMemo(() => {
    let owed = 0, late = 0
    byClient.forEach(v => { owed += v.owed; late += v.late })
    return { owed, late, active: projects.filter(p => p.status === 'active').length }
  }, [byClient, projects])

  const shownClients = customers.filter(c => {
    const q = search.trim().toLowerCase()
    return !q || c.display_name.toLowerCase().includes(q) || (c.email ?? '').toLowerCase().includes(q)
  })
  const nameOf = (id: string) => customers.find(c => c.id === id)?.display_name ?? 'Client'

  const moveProject = async (p: Project, status: string) => {
    setProjects(ps => ps.map(x => x.id === p.id ? { ...x, status } : x))
    const { error } = await supabase.from('client_projects').update({ status, completed_at: status === 'completed' ? new Date().toISOString() : null }).eq('id', p.id)
    if (error) { toast('Could not move the project.', 'error'); void load() }
  }

  const primary = view === 'clients'
    ? <Button variant="primary" onClick={() => setDrawer('client')}><Plus size={16} /> Add client</Button>
    : view === 'projects'
      ? <Button variant="primary" onClick={() => setDrawer('project')} disabled={!customers.length}><Plus size={16} /> Add project</Button>
      : null

  return (
    <Page
      title="Clients"
      subtitle={loading ? 'Loading…' : `${customers.length} client${customers.length === 1 ? '' : 's'}, ${totals.active} active project${totals.active === 1 ? '' : 's'}${totals.owed ? `, ${money(totals.owed)} owed to you` : ''}${totals.late ? ` (${money(totals.late)} late)` : ''}.`}
      actions={primary}
    >
      <Tabs<View> label="Client sections" value={view} onChange={setView} items={[
        { value: 'clients', label: 'Clients', count: customers.length },
        { value: 'projects', label: 'Projects', count: projects.length },
        { value: 'partners', label: 'Partners' },
        { value: 'reminders', label: 'Reminders' },
      ]} />

      {view === 'clients' && (
        <>
          {customers.length > 6 && <div style={{ maxWidth: 420 }}><SearchInput label="Search clients" value={search} onChange={setSearch} placeholder="Search by name or email" /></div>}
          {loading ? <div className="cl-grid">{[0, 1, 2].map(i => <div key={i} className="ui-card cl-card"><Skeleton h={20} w="60%" /><Skeleton h={14} w="40%" /><Skeleton h={40} /></div>)}</div>
            : shownClients.length === 0 ? (
              <div className="ui-card"><EmptyState icon={<AddressBook size={24} />} title={search ? 'No client matches' : 'No clients yet'} text={search ? undefined : 'Add a client here, or open a lead and choose Make client.'} /></div>
            ) : (
              <div className="cl-grid">
                {shownClients.map(c => {
                  const s = byClient.get(c.id)!
                  return (
                    <Link key={c.id} href={`/dashboard/clients/${c.id}`} className="ui-card cl-card">
                      <div className="cl-card__top">
                        <span className="cl-avatar" aria-hidden="true">{c.display_name.slice(0, 2).toUpperCase()}</span>
                        <div className="cl-card__name">
                          <strong>{c.display_name}</strong>
                          <small>{c.email || c.phone || 'No contact details'}</small>
                        </div>
                      </div>
                      <div className="cl-card__nums">
                        <div><span>Owes you</span><strong className={s.late ? 'is-late' : ''}>{s.owed ? money(s.owed) : 'Nothing'}</strong></div>
                        <div><span>Billed so far</span><strong>{money(s.billed)}</strong></div>
                      </div>
                      <div className="ui-row">
                        {s.active > 0 && <Badge tone="ok">{s.active} active</Badge>}
                        <Badge>{s.projects} project{s.projects === 1 ? '' : 's'}</Badge>
                        {s.late > 0 && <Badge tone="danger">Late payment</Badge>}
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
        </>
      )}

      {view === 'projects' && (
        loading ? <Skeleton h={300} /> : projects.length === 0 ? (
          <div className="ui-card"><EmptyState icon={<Kanban size={24} />} title="No projects yet" text={customers.length ? 'Add a project to track it from planned to completed.' : 'Add a client first, then their projects.'} /></div>
        ) : (
          <div className="board">
            {PROJECT_STATUS.map(col => {
              const items = projects.filter(p => p.status === col.value)
              return (
                <section key={col.value} className="board__col" aria-label={col.label}>
                  <h2 className="board__head">{col.label}<span>{items.length}</span></h2>
                  {items.length === 0 && <p className="board__empty">None</p>}
                  {items.map(p => {
                    const daysLeft = p.target_end_date ? Math.ceil((new Date(p.target_end_date).getTime() - Date.now()) / 86_400_000) : null
                    const tone = p.status !== 'completed' && daysLeft !== null ? (daysLeft < 0 ? 'danger' : daysLeft <= 7 ? 'warn' : undefined) : undefined
                    return (
                      <article key={p.id} className="ui-card board__card">
                        <Link href={`/dashboard/clients/projects/${p.id}`} className="board__title">{p.name}</Link>
                        <span className="board__client">{nameOf(p.customer_id)}</span>
                        {p.target_end_date && <Badge tone={tone}>{p.status === 'completed' ? `Due ${formatDate(p.target_end_date)}` : daysLeft! < 0 ? `${-daysLeft!} days late` : daysLeft === 0 ? 'Due today' : `Due in ${daysLeft} days`}</Badge>}
                        <label className="board__move">
                          <span className="sr-only">Move {p.name} to</span>
                          <select value={p.status} onChange={e => moveProject(p, e.target.value)}>
                            {PROJECT_STATUS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                            {!PROJECT_STATUS.some(s => s.value === p.status) && <option value={p.status}>{p.status}</option>}
                          </select>
                        </label>
                      </article>
                    )
                  })}
                </section>
              )
            })}
          </div>
        )
      )}

      {view === 'partners' && <div className="cl-embed"><p className="ui-page__sub">Freelancers, agencies and suppliers you work with.</p><OperationsView initialTab="vendors" embedded /></div>}
      {view === 'reminders' && <RemindersView />}

      <ClientDrawer open={drawer === 'client'} onClose={() => setDrawer(null)} onSaved={id => id ? router.push(`/dashboard/clients/${id}`) : void load()} />
      <ProjectDrawer open={drawer === 'project'} onClose={() => setDrawer(null)} onSaved={id => id ? router.push(`/dashboard/clients/projects/${id}`) : void load()} />
    </Page>
  )
}
