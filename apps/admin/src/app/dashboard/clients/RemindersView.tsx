'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { BellSimple, CheckCircle, Clock, PaperPlaneTilt, PencilSimple, Plus } from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import { useCloseOnScroll } from '@/hooks/useCloseOnScroll'
import { friendlyError } from '@/lib/db-errors'
import { Button, Card, EmptyState, Field, Skeleton, useDataRefresh, useUI } from '@/components/ui'
import { ReminderDrawer, type ReminderRecord } from '@/components/forms/ReminderDrawer'

type Row = ReminderRecord & { status: string; snoozed_until: string | null; document_id: string | null }
type Dest = { id: string; name: string; destination_id: string; enabled: boolean }

const when = (r: Row) => r.status === 'snoozed' && r.snoozed_until ? r.snoozed_until : r.due_at
const qaDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Qatar' })
const time = (iso: string) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Qatar', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function RemindersView() {
  const { toast } = useUI()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [dests, setDests] = useState<Dest[]>([])
  const [edit, setEdit] = useState<Row | null | 'new'>(null)
  const [chat, setChat] = useState('')
  const [snoozeFor, setSnoozeFor] = useState<string | null>(null)
  useCloseOnScroll(snoozeFor !== null, () => setSnoozeFor(null))
  // Tap or click anywhere else, or Escape, closes the snooze menu.
  useEffect(() => {
    if (!snoozeFor) return
    const off = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest('.rm-snooze')) setSnoozeFor(null) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setSnoozeFor(null) }
    document.addEventListener('pointerdown', off)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc) }
  }, [snoozeFor])

  const load = useCallback(async () => {
    const [r, d] = await Promise.all([
      supabase.from('reminders').select('id,title,details,due_at,reminder_type,customer_id,client_project_id,document_id,status,snoozed_until,auto_key').in('status', ['scheduled', 'snoozed']).order('due_at').limit(200),
      supabase.from('notification_destinations').select('id,name,destination_id,enabled').order('created_at'),
    ])
    if (r.error && /auto_key/.test(r.error.message)) {
      const old = await supabase.from('reminders').select('id,title,details,due_at,reminder_type,customer_id,client_project_id,document_id,status,snoozed_until').in('status', ['scheduled', 'snoozed']).order('due_at').limit(200)
      setRows((old.data ?? []) as Row[])
    } else setRows(((r.data ?? []) as Row[]).sort((a, b) => when(a).localeCompare(when(b))))
    setDests((d.data ?? []) as Dest[])
  }, [])
  useEffect(() => { void load() }, [load])
  useDataRefresh(load)

  const done = async (r: Row) => {
    setRows(x => x?.filter(y => y.id !== r.id) ?? null)
    const { error } = await supabase.from('reminders').update({ status: 'completed', completed_at: new Date().toISOString(), snoozed_until: null }).eq('id', r.id)
    if (error) { toast(friendlyError(error), 'error'); void load() } else toast('Done')
  }
  const snooze = async (r: Row, days: number) => {
    setSnoozeFor(null)
    const until = new Date(`${qaDay(new Date(Date.now() + days * 86400000))}T09:00:00+03:00`).toISOString()
    const { error } = await supabase.from('reminders').update({ status: 'snoozed', snoozed_until: until }).eq('id', r.id)
    if (error) return toast(friendlyError(error), 'error')
    toast(`Snoozed until ${time(until)}`); void load()
  }
  const connect = async () => {
    if (!/^-?\d{5,}$/.test(chat.trim())) return toast('The chat ID is a number, like 123456789.', 'error')
    const { error } = await supabase.from('notification_destinations').upsert({ channel: 'telegram', name: 'Nous reminders', destination_id: chat.trim(), enabled: true }, { onConflict: 'channel,destination_id' })
    if (error) return toast(friendlyError(error), 'error')
    toast('Telegram connected'); setChat(''); void load(); void test()
  }
  const test = async () => {
    const res = await fetch('/api/reminders/test', { method: 'POST' })
    const json = await res.json().catch(() => ({})) as { error?: string }
    if (!res.ok) toast(json.error ?? 'Test failed', 'error'); else toast('Test message sent. Check Telegram.')
  }

  const today = qaDay(new Date())
  const week = qaDay(new Date(Date.now() + 7 * 86400000))
  const groups: [string, Row[]][] = rows ? [
    ['Late', rows.filter(r => qaDay(new Date(when(r))) < today)],
    ['Today', rows.filter(r => qaDay(new Date(when(r))) === today)],
    ['Next 7 days', rows.filter(r => { const d = qaDay(new Date(when(r))); return d > today && d <= week })],
    ['Later', rows.filter(r => qaDay(new Date(when(r))) > week)],
  ] : []
  const link = (r: Row) => r.document_id ? `/dashboard/documents/${r.document_id}` : r.client_project_id ? `/dashboard/clients/projects/${r.client_project_id}` : r.customer_id ? `/dashboard/clients/${r.customer_id}` : null
  const connected = dests.some(d => d.enabled)

  return (
    <div className="rm">
      <div className="rm-top">
        <p className="ui-page__sub">Follow-ups for invoices, quotes, milestones and delivery dates are added for you. Add your own for anything else.</p>
        <Button variant="primary" onClick={() => setEdit('new')}><Plus size={16} />Reminder</Button>
      </div>

      {rows === null ? <Skeleton h={220} /> : rows.length === 0 ? (
        <div className="ui-card"><EmptyState icon={<BellSimple size={24} />} title="Nothing to remember" text="When you issue an invoice or set a milestone date, follow-ups appear here." /></div>
      ) : groups.filter(([, list]) => list.length).map(([label, list]) => (
        <Card key={label} title={<>{label} <span className="rm-count">{list.length}</span></>} className={label === 'Late' ? 'rm-late' : ''}>
          <ul className="rm-list">
            {list.map(r => {
              const href = link(r)
              return (
                <li key={r.id}>
                  <div className="rm-main">
                    {href ? <Link href={href}><strong>{r.title}</strong></Link> : <strong>{r.title}</strong>}
                    <small>{time(when(r))}{r.status === 'snoozed' ? ' (snoozed)' : ''}{r.details ? ` · ${r.details}` : ''}</small>
                  </div>
                  <div className="rm-actions">
                    <Button size="sm" onClick={() => void done(r)}><CheckCircle size={16} />Done</Button>
                    <div className="rm-snooze">
                      <Button size="sm" variant="ghost" aria-expanded={snoozeFor === r.id} onClick={() => setSnoozeFor(snoozeFor === r.id ? null : r.id)}><Clock size={16} />Later</Button>
                      {snoozeFor === r.id && (
                        <div className="rm-pop" role="menu">
                          {[['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7]].map(([l, d]) => <button key={l as string} type="button" role="menuitem" onClick={() => void snooze(r, d as number)}>{l as string}</button>)}
                        </div>
                      )}
                    </div>
                    {!r.auto_key && <Button size="sm" variant="ghost" icon aria-label="Edit reminder" onClick={() => setEdit(r)}><PencilSimple size={16} /></Button>}
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
      ))}

      <Card title="Telegram" action={connected ? <Button size="sm" onClick={() => void test()}><PaperPlaneTilt size={16} />Send test</Button> : undefined}>
        {connected ? (
          <p className="pf-none">Connected. Each reminder is sent to Telegram at its time, with a link to open it here.</p>
        ) : (
          <div className="rm-tg">
            <ol>
              <li>In Telegram, open your Nous bot and press Start.</li>
              <li>Message <strong>@userinfobot</strong> to get your chat ID.</li>
              <li>Paste it here.</li>
            </ol>
            <div className="rm-tg__row">
              <Field label="Your Telegram chat ID" value={chat} onChange={setChat} placeholder="123456789" />
              <Button variant="primary" onClick={() => void connect()}>Connect</Button>
            </div>
          </div>
        )}
      </Card>

      <ReminderDrawer open={edit !== null} reminder={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onSaved={() => void load()} />
    </div>
  )
}
