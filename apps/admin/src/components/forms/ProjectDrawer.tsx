'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { money, PROJECT_STATUS } from '@/lib/balances'
import { friendlyError, fromMinor, toMinor } from '@/lib/db-errors'
import { Button, Drawer, Field, Select, Tabs, useUI } from '@/components/ui'

export type ProjectRecord = {
  id: string; customer_id: string; name: string; description?: string | null; status: string
  start_date?: string | null; target_end_date: string | null
  billing_type?: 'fixed' | 'milestones' | 'retainer' | null; contract_value_minor?: number | null
  retainer_amount_minor?: number | null; retainer_day?: number | null; notes?: string | null
}
type Billing = 'fixed' | 'milestones' | 'retainer'

export const SPLITS: Record<string, { label: string; parts: [string, number][] }> = {
  '50-50': { label: '50% upfront, 50% on delivery', parts: [['Deposit (50%)', 50], ['On delivery (50%)', 50]] },
  '30-40-30': { label: '30% upfront, 40% midway, 30% on delivery', parts: [['Deposit (30%)', 30], ['Midway (40%)', 40], ['On delivery (30%)', 30]] },
  '100': { label: 'All on delivery', parts: [['On delivery', 100]] },
  none: { label: 'I will add them myself', parts: [] },
}

/** Milestone rows for a split, with amounts that always add up to the contract value. */
export function splitRows(projectId: string, split: string, contract: number, end?: string | null) {
  const parts = SPLITS[split]?.parts ?? []
  let given = 0
  return parts.map(([title, pct], i) => {
    const amount = i === parts.length - 1 ? contract - given : Math.round(contract * pct / 100)
    given += amount
    return {
      client_project_id: projectId, title, sort_order: i, amount_minor: amount,
      due_date: i === 0 ? new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Qatar' }) : i === parts.length - 1 ? end || null : null,
      status: i === 0 ? 'ready' : 'upcoming',
    }
  })
}

const blank = { customer_id: '', name: '', description: '', status: 'active', start_date: '', target_end_date: '', billing: 'milestones' as Billing, contract: '', retainer: '', day: '1', split: '50-50', notes: '' }

/** Add a project, or edit one when `project` is given. Billing set up in the same step. */
export function ProjectDrawer({ open, project, customerId, onClose, onSaved }: {
  open: boolean; project?: ProjectRecord | null | undefined; customerId?: string | undefined
  onClose: () => void; onSaved: (id: string) => void
}) {
  const { toast, confirm } = useUI()
  const [clients, setClients] = useState<{ id: string; display_name: string }[]>([])
  const [f, setF] = useState(blank)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setError('')
    void supabase.from('customers').select('id,display_name').eq('active', true).order('display_name').then(r => setClients(r.data ?? []))
    setF(project ? {
      customer_id: project.customer_id, name: project.name, description: project.description ?? '', status: project.status,
      start_date: project.start_date ?? '', target_end_date: project.target_end_date ?? '', billing: (project.billing_type ?? 'fixed') as Billing,
      contract: fromMinor(project.contract_value_minor), retainer: fromMinor(project.retainer_amount_minor), day: String(project.retainer_day ?? 1),
      split: 'none', notes: project.notes ?? '',
    } : { ...blank, customer_id: customerId ?? '' })
  }, [open, project, customerId])

  const set = <K extends keyof typeof blank>(k: K) => (v: (typeof blank)[K]) => setF(x => ({ ...x, [k]: v }))

  const save = async () => {
    if (!f.customer_id) return setError('Choose the client.')
    if (!f.name.trim()) return setError('Name the project.')
    if (f.billing === 'retainer' && !toMinor(f.retainer)) return setError('Set the monthly amount.')
    setBusy(true); setError('')
    const row = {
      customer_id: f.customer_id, name: f.name.trim(), description: f.description.trim() || null, status: f.status,
      start_date: f.start_date || null, target_end_date: f.target_end_date || null,
      completed_at: f.status === 'completed' ? new Date().toISOString() : null,
      billing_type: f.billing, contract_value_minor: f.billing === 'retainer' ? 0 : toMinor(f.contract),
      retainer_amount_minor: f.billing === 'retainer' ? toMinor(f.retainer) : null,
      retainer_day: f.billing === 'retainer' ? Math.min(28, Math.max(1, Number(f.day) || 1)) : null,
      notes: f.notes.trim() || null,
    }
    const res = project
      ? await supabase.from('client_projects').update(row).eq('id', project.id).select('id').single()
      : await supabase.from('client_projects').insert({ ...row, record_origin: 'current', currency: 'QAR' }).select('id').single()
    if (res.error) { setBusy(false); return setError(friendlyError(res.error)) }

    if (!project && f.billing === 'milestones' && f.split !== 'none' && row.contract_value_minor > 0) {
      const ms = await supabase.from('project_milestones').insert(splitRows(res.data.id, f.split, row.contract_value_minor, row.target_end_date))
      if (ms.error) toast(friendlyError(ms.error), 'error')
    }
    setBusy(false)
    toast(project ? 'Project updated' : 'Project added')
    onSaved(res.data.id); onClose()
  }

  const remove = async () => {
    if (!project) return
    const { count } = await supabase.from('documents').select('id', { count: 'exact', head: true }).eq('client_project_id', project.id)
    if (count) {
      if (!(await confirm({ title: 'This project has quotes or invoices', text: 'It is kept for your records and marked Cancelled instead of deleted.', confirm: 'Mark cancelled' }))) return
      const { error: e } = await supabase.from('client_projects').update({ status: 'cancelled' }).eq('id', project.id)
      if (e) return setError(friendlyError(e))
      toast('Project cancelled')
    } else {
      if (!(await confirm({ title: `Delete ${project.name}?`, text: 'Its milestones and reminders are deleted too.', confirm: 'Delete', danger: true }))) return
      const { error: e } = await supabase.from('client_projects').delete().eq('id', project.id)
      if (e) return setError(friendlyError(e))
      toast('Project deleted')
    }
    onSaved(''); onClose()
  }

  const contract = toMinor(f.contract)
  return (
    <Drawer open={open} title={project ? 'Edit project' : 'New project'} onClose={onClose}
      footer={<>
        {project && <Button variant="ghost" onClick={() => void remove()} style={{ marginRight: 'auto' }}>Delete</Button>}
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : project ? 'Save changes' : 'Create project'}</Button>
      </>}>
      {error && <p className="ui-field__error">{error}</p>}
      <Select label="Client" value={f.customer_id} onChange={set('customer_id')} placeholder="Choose a client" options={clients.map(c => ({ value: c.id, label: c.display_name }))} />
      <Field label="Project name" value={f.name} onChange={set('name')} required placeholder="e.g. Website redesign" />
      <div className="ui-grid2">
        <Select label="Stage" value={f.status} onChange={set('status')} options={[...PROJECT_STATUS, { value: 'cancelled', label: 'Cancelled' }]} />
        <Field label="Delivery date" type="date" value={f.target_end_date} onChange={set('target_end_date')} />
      </div>

      <div className="ui-field">
        <span className="ui-field__label">How you charge</span>
        <Tabs<Billing> label="Billing type" value={f.billing} onChange={set('billing')} items={[
          { value: 'milestones', label: 'In parts' }, { value: 'fixed', label: 'One invoice' }, { value: 'retainer', label: 'Monthly' },
        ]} />
        <span className="ui-field__help">{f.billing === 'milestones' ? 'A deposit, then payments at agreed points. Each part becomes an invoice in one click.' : f.billing === 'fixed' ? 'One price, invoiced when you choose.' : 'The same amount every month. You get a reminder on billing day.'}</span>
      </div>

      {f.billing === 'retainer' ? (
        <div className="ui-grid2">
          <Field label="Monthly amount (QAR)" type="number" value={f.retainer} onChange={set('retainer')} />
          <Field label="Billing day of the month" type="number" value={f.day} onChange={set('day')} help="1 to 28" />
        </div>
      ) : (
        <Field label="Agreed price (QAR)" type="number" value={f.contract} onChange={set('contract')} help="The total the client agreed to. Used to track what is left to invoice." />
      )}

      {!project && f.billing === 'milestones' && (
        <Select label="Payment split" value={f.split} onChange={set('split')} options={Object.entries(SPLITS).map(([value, s]) => ({ value, label: s.label }))}
          help={contract && f.split !== 'none' ? splitRows('x', f.split, contract).map(r => `${r.title}: ${money(r.amount_minor)}`).join(', ') : 'You can change the parts after creating the project.'} />
      )}

      <Field label="What is it about" multiline value={f.description} onChange={set('description')} />
    </Drawer>
  )
}
