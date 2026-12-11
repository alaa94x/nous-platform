'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { friendlyError } from '@/lib/db-errors'
import { Button, Drawer, Field, useUI } from '@/components/ui'

export type ClientRecord = { id: string; display_name: string; legal_name?: string | null; email: string | null; phone: string | null; payment_terms_days: number; tax_number?: string | null; notes?: string | null }

const blank = { display_name: '', legal_name: '', email: '', phone: '', payment_terms_days: '14', tax_number: '', notes: '' }

/** Add a client, or edit one when `client` is given. */
export function ClientDrawer({ open, client, onClose, onSaved }: { open: boolean; client?: ClientRecord | null | undefined; onClose: () => void; onSaved: (id: string) => void }) {
  const { toast, confirm } = useUI()
  const [f, setF] = useState(blank)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setError('')
    setF(client ? {
      display_name: client.display_name, legal_name: client.legal_name ?? '', email: client.email ?? '', phone: client.phone ?? '',
      payment_terms_days: String(client.payment_terms_days ?? 0), tax_number: client.tax_number ?? '', notes: client.notes ?? '',
    } : blank)
  }, [open, client])

  const set = (k: keyof typeof blank) => (v: string) => setF(x => ({ ...x, [k]: v }))
  const save = async () => {
    if (!f.display_name.trim()) return setError('Add the client name.')
    setBusy(true); setError('')
    const row = {
      display_name: f.display_name.trim(), legal_name: f.legal_name.trim() || null, email: f.email.trim() || null,
      phone: f.phone.trim() || null, payment_terms_days: Math.max(0, Number(f.payment_terms_days) || 0),
      tax_number: f.tax_number.trim() || null, notes: f.notes.trim() || null,
    }
    const res = client
      ? await supabase.from('customers').update(row).eq('id', client.id).select('id').single()
      : await supabase.from('customers').insert(row).select('id').single()
    setBusy(false)
    if (res.error) return setError(friendlyError(res.error))
    toast(client ? 'Client updated' : 'Client added')
    onSaved(res.data.id); onClose()
  }

  const remove = async () => {
    if (!client) return
    const { count } = await supabase.from('client_projects').select('id', { count: 'exact', head: true }).eq('customer_id', client.id)
    if (count) {
      if (!(await confirm({ title: `Archive ${client.display_name}?`, text: 'They have projects and documents, so they are kept for your records but hidden from lists.', confirm: 'Archive' }))) return
      const { error: e } = await supabase.from('customers').update({ active: false }).eq('id', client.id)
      if (e) return setError(friendlyError(e))
      toast('Client archived')
    } else {
      if (!(await confirm({ title: `Delete ${client.display_name}?`, text: 'They have no projects, so nothing else is affected.', confirm: 'Delete', danger: true }))) return
      const { error: e } = await supabase.from('customers').delete().eq('id', client.id)
      if (e) return setError(friendlyError(e))
      toast('Client deleted')
    }
    onSaved(''); onClose()
  }

  return (
    <Drawer open={open} title={client ? 'Edit client' : 'Add client'} onClose={onClose}
      footer={<>
        {client && <Button variant="ghost" onClick={() => void remove()} style={{ marginRight: 'auto' }}>Delete or archive</Button>}
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : client ? 'Save changes' : 'Add client'}</Button>
      </>}>
      {error && <p className="ui-field__error">{error}</p>}
      <Field label="Client or company name" value={f.display_name} onChange={set('display_name')} required />
      <Field label="Legal name on invoices" value={f.legal_name} onChange={set('legal_name')} help="Optional. Shown on invoices if different from the name above." />
      <Field label="Email" type="email" value={f.email} onChange={set('email')} help="Invoices and quotes are emailed here." />
      <Field label="Phone or WhatsApp" type="tel" value={f.phone} onChange={set('phone')} />
      <Field label="Days they have to pay" type="number" value={f.payment_terms_days} onChange={set('payment_terms_days')} help="Sets the due date on their invoices. 0 means due on receipt." />
      <Field label="Tax or CR number" value={f.tax_number} onChange={set('tax_number')} />
      <Field label="Notes" multiline value={f.notes} onChange={set('notes')} />
    </Drawer>
  )
}
