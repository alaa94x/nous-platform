'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { money } from '@/lib/balances'
import { friendlyError } from '@/lib/db-errors'
import { Button, Drawer, Field, Select, useUI } from '@/components/ui'

export type PartnerPayTarget = { costId: string; description: string; owed: number; currency: string; partner?: string | undefined }

const METHODS = ['Bank transfer', 'Cash', 'Cheque', 'Card', 'Other'].map(v => ({ value: v, label: v }))
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Qatar' })

/** Record money paid out to a partner against one project cost. Pre-filled with what is still owed. */
export function PartnerPaymentDrawer({ target, onClose, onDone }: { target: PartnerPayTarget | null; onClose: () => void; onDone: () => void }) {
  const { toast } = useUI()
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today())
  const [method, setMethod] = useState('Bank transfer')
  const [reference, setReference] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!target) return
    setAmount(String(target.owed / 100)); setDate(today()); setReference(''); setError('')
  }, [target])

  const minor = Math.round(parseFloat(amount.replace(/,/g, '')) * 100)
  const save = async () => {
    if (!target) return
    if (!Number.isFinite(minor) || minor <= 0) return setError('Enter the amount you paid.')
    if (minor > target.owed) return setError(`That is more than the ${money(target.owed, target.currency)} still owed.`)
    setBusy(true); setError('')
    const { data, error: e } = await supabase.rpc('record_partner_payment', {
      p_cost_id: target.costId, p_amount_minor: minor, p_payment_date: date, p_method: method, p_reference: reference || null, p_notes: null,
    })
    setBusy(false)
    if (e) return setError(friendlyError(e))
    const left = Number((data as { still_owed?: number })?.still_owed ?? 0)
    toast(left > 0 ? `Payment saved. ${money(left, target.currency)} still to pay.` : 'Paid in full.')
    onDone(); onClose()
  }

  return (
    <Drawer open={!!target} title={`Pay ${target?.partner ?? 'partner'}`} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save payment'}</Button></>}>
      {target && <p className="ui-field__help" style={{ marginTop: 0 }}>For {target.description}. Still to pay: <strong>{money(target.owed, target.currency)}</strong>.</p>}
      <Field label={`Amount paid (${target?.currency ?? 'QAR'})`} type="number" value={amount} onChange={setAmount} error={error || undefined} />
      {target && (
        <div className="ui-row">
          <Button size="sm" onClick={() => setAmount(String(target.owed / 100))}>Full amount</Button>
          <Button size="sm" onClick={() => setAmount(String(Math.round(target.owed / 2) / 100))}>Half</Button>
        </div>
      )}
      <Field label="Date paid" type="date" value={date} onChange={setDate} />
      <Select label="How you paid" value={method} onChange={setMethod} options={METHODS} />
      <Field label="Reference" value={reference} onChange={setReference} placeholder="Transfer number or cheque number" help="Optional." />
    </Drawer>
  )
}
