'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { money } from '@/lib/balances'
import { Button, Drawer, Field, Select, useUI } from '@/components/ui'

export type PayTarget = { id: string; number: string | null; balance: number; currency: string; client?: string | undefined }

const METHODS = ['Bank transfer', 'Cash', 'Cheque', 'Card', 'Other'].map(v => ({ value: v, label: v }))
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Qatar' })

/** Record money received against one invoice. Pre-filled with what is still owed. */
export function PaymentDrawer({ target, onClose, onDone }: { target: PayTarget | null; onClose: () => void; onDone: () => void }) {
  const { toast } = useUI()
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today())
  const [method, setMethod] = useState('Bank transfer')
  const [reference, setReference] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!target) return
    setAmount(String(target.balance / 100)); setDate(today()); setReference(''); setError('')
  }, [target])

  const minor = Math.round(parseFloat(amount.replace(/,/g, '')) * 100)
  const save = async () => {
    if (!target) return
    if (!Number.isFinite(minor) || minor <= 0) return setError('Enter the amount you received.')
    if (minor > target.balance) return setError(`That is more than the ${money(target.balance, target.currency)} still owed.`)
    setBusy(true); setError('')
    const { data, error: e } = await supabase.rpc('record_payment', {
      p_document_id: target.id, p_amount_minor: minor, p_payment_date: date, p_method: method, p_reference: reference || null, p_notes: null,
    })
    setBusy(false)
    if (e) return setError(e.message)
    const left = Number((data as { balanceMinor?: number })?.balanceMinor ?? 0)
    toast(left > 0 ? `Payment saved. ${money(left, target.currency)} still to come.` : 'Paid in full. Follow-up reminders stopped.')
    onDone(); onClose()
  }

  return (
    <Drawer open={!!target} title={`Record payment${target?.number ? ` for ${target.number}` : ''}`} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save payment'}</Button></>}>
      {target && <p className="ui-field__help" style={{ marginTop: 0 }}>{target.client ? `${target.client} owes ` : 'Still owed: '}<strong>{money(target.balance, target.currency)}</strong>.</p>}
      <Field label={`Amount received (${target?.currency ?? 'QAR'})`} type="number" value={amount} onChange={setAmount} error={error || undefined} />
      {target && (
        <div className="ui-row">
          <Button size="sm" onClick={() => setAmount(String(target.balance / 100))}>Full amount</Button>
          <Button size="sm" onClick={() => setAmount(String(Math.round(target.balance / 2) / 100))}>Half</Button>
        </div>
      )}
      <Field label="Date received" type="date" value={date} onChange={setDate} />
      <Select label="How they paid" value={method} onChange={setMethod} options={METHODS} />
      <Field label="Reference" value={reference} onChange={setReference} placeholder="Transfer number or cheque number" help="Optional. Helps when you match it against the bank statement." />
    </Drawer>
  )
}
