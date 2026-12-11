'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { friendlyError } from '@/lib/db-errors'
import { Button, Drawer, Field, Select, useUI } from '@/components/ui'

export type ReminderRecord = { id: string; title: string; details: string | null; due_at: string; reminder_type: string; customer_id: string | null; client_project_id: string | null; auto_key?: string | null }

const TYPES = [
  { value: 'custom', label: 'To do' },
  { value: 'meeting', label: 'Meeting or call' },
  { value: 'client_payment_due', label: 'Client payment' },
  { value: 'vendor_payment_due', label: 'Pay a partner' },
  { value: 'document_follow_up', label: 'Follow up on a quote' },
]
const qaDate = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Qatar' })
const qaTime = (d: Date) => d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Qatar', hour: '2-digit', minute: '2-digit', hour12: false })
/** Doha has no daylight saving: always UTC+3. */
const toIso = (date: string, time: string) => new Date(`${date}T${time || '09:00'}:00+03:00`).toISOString()

/** Add a reminder, or edit one. It reaches Telegram on its own at the time you set. */
export function ReminderDrawer({ open, reminder, customerId, projectId, onClose, onSaved }: {
  open: boolean; reminder?: ReminderRecord | null | undefined; customerId?: string | undefined; projectId?: string | undefined
  onClose: () => void; onSaved: () => void
}) {
  const { toast, confirm } = useUI()
  const [clients, setClients] = useState<{ id: string; display_name: string }[]>([])
  const [projects, setProjects] = useState<{ id: string; name: string; customer_id: string }[]>([])
  const [f, setF] = useState({ title: '', details: '', date: '', time: '09:00', type: 'custom', customer_id: '', project_id: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setError('')
    void Promise.all([
      supabase.from('customers').select('id,display_name').eq('active', true).order('display_name'),
      supabase.from('client_projects').select('id,name,customer_id').in('status', ['planned', 'active', 'on_hold']).order('name'),
    ]).then(([c, p]) => { setClients(c.data ?? []); setProjects(p.data ?? []) })
    const tomorrow = new Date(Date.now() + 86400000)
    setF(reminder ? {
      title: reminder.title, details: reminder.details ?? '', date: qaDate(new Date(reminder.due_at)), time: qaTime(new Date(reminder.due_at)),
      type: reminder.reminder_type, customer_id: reminder.customer_id ?? '', project_id: reminder.client_project_id ?? '',
    } : { title: '', details: '', date: qaDate(tomorrow), time: '09:00', type: 'custom', customer_id: customerId ?? '', project_id: projectId ?? '' })
  }, [open, reminder, customerId, projectId])

  const set = (k: keyof typeof f) => (v: string) => setF(x => ({ ...x, [k]: v }))
  const save = async () => {
    if (!f.title.trim()) return setError('What should we remind you about?')
    if (!f.date) return setError('Pick a date.')
    setBusy(true); setError('')
    const project = projects.find(p => p.id === f.project_id)
    const row = {
      title: f.title.trim(), details: f.details.trim() || null, due_at: toIso(f.date, f.time), reminder_type: f.type,
      customer_id: f.customer_id || project?.customer_id || null, client_project_id: f.project_id || null, remind_before: '0 seconds',
    }
    const res = reminder
      ? await supabase.from('reminders').update({ ...row, status: 'scheduled', snoozed_until: null }).eq('id', reminder.id)
      : await supabase.from('reminders').insert(row)
    setBusy(false)
    if (res.error) return setError(friendlyError(res.error))
    toast(reminder ? 'Reminder updated' : 'Reminder set')
    onSaved(); onClose()
  }
  const remove = async () => {
    if (!reminder || !(await confirm({ title: 'Delete this reminder?', confirm: 'Delete', danger: true }))) return
    const { error: e } = await supabase.from('reminders').update({ status: 'cancelled', snoozed_until: null }).eq('id', reminder.id)
    if (e) return setError(friendlyError(e))
    toast('Reminder deleted'); onSaved(); onClose()
  }

  const shownProjects = f.customer_id ? projects.filter(p => p.customer_id === f.customer_id) : projects
  return (
    <Drawer open={open} title={reminder ? 'Edit reminder' : 'New reminder'} onClose={onClose}
      footer={<>
        {reminder && <Button variant="ghost" onClick={() => void remove()} style={{ marginRight: 'auto' }}>Delete</Button>}
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : reminder ? 'Save' : 'Set reminder'}</Button>
      </>}>
      {error && <p className="ui-field__error">{error}</p>}
      <Field label="Remind me to" value={f.title} onChange={set('title')} placeholder="e.g. Call Ahmed about the logo" />
      <div className="ui-grid2">
        <Field label="Date" type="date" value={f.date} onChange={set('date')} />
        <Field label="Time (Doha)" type="time" value={f.time} onChange={set('time')} />
      </div>
      <div className="ui-row">
        {[['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7]].map(([l, d]) => (
          <Button key={l as string} size="sm" onClick={() => setF(x => ({ ...x, date: qaDate(new Date(Date.now() + (d as number) * 86400000)) }))}>{l as string}</Button>
        ))}
      </div>
      <Select label="Type" value={f.type} onChange={set('type')} options={TYPES} />
      <Select label="Client" value={f.customer_id} onChange={v => setF(x => ({ ...x, customer_id: v, project_id: '' }))} placeholder="None" options={clients.map(c => ({ value: c.id, label: c.display_name }))} />
      <Select label="Project" value={f.project_id} onChange={set('project_id')} placeholder="None" options={shownProjects.map(p => ({ value: p.id, label: p.name }))} />
      <Field label="Details" multiline value={f.details} onChange={set('details')} help="Sent with the Telegram message." />
    </Drawer>
  )
}
