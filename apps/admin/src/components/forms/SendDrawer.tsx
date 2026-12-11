'use client'

import { useEffect, useState } from 'react'
import { EnvelopeSimple, WhatsappLogo } from '@phosphor-icons/react'
import { clientMessage, whatsappLink } from '@/lib/messages'
import { Button, Drawer, Field, Tabs, useUI } from '@/components/ui'

export type SendTarget = {
  id: string
  kind: 'invoice' | 'quotation'
  number: string | null
  client: string
  email: string | null
  phone: string | null
  project?: string | null | undefined
  total: number
  balance: number
  currency: string
  due?: string | null | undefined
  validUntil?: string | null | undefined
  late?: boolean | undefined
  mode: 'send' | 'follow_up'
  channel?: 'email' | 'whatsapp' | undefined
}

/** Send by email (PDF attached) or WhatsApp (PDF link). You see the message before it goes. */
export function SendDrawer({ target, onClose, onDone }: { target: SendTarget | null; onClose: () => void; onDone: () => void }) {
  const { toast } = useUI()
  const [tab, setTab] = useState<'email' | 'whatsapp'>('email')
  const [to, setTo] = useState('')
  const [phone, setPhone] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!target) return
    const m = clientMessage(target, target.mode)
    setTab(target.channel ?? (target.email ? 'email' : 'whatsapp'))
    setTo(target.email ?? ''); setPhone(target.phone ?? ''); setSubject(m.subject); setBody(m.body); setError('')
  }, [target])

  const post = async (payload: object) => {
    const res = await fetch(`/api/documents/${target!.id}/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    const json = await res.json().catch(() => ({})) as { error?: string; url?: string }
    if (!res.ok) throw new Error(json.error ?? 'Could not send.')
    return json
  }

  const sendEmail = async () => {
    if (!to.trim()) return setError('Add the client email address.')
    setBusy(true); setError('')
    try {
      await post({ channel: 'email', to, subject, message: body })
      toast(`Sent to ${to}. A copy went to we@nous.qa.`)
      onDone(); onClose()
    } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }

  const sendWhatsapp = async () => {
    const win = window.open('about:blank', '_blank')
    setBusy(true); setError('')
    try {
      const { url } = await post({ channel: 'whatsapp' })
      const text = `${body}\n\n${target!.kind === 'invoice' ? 'Invoice' : 'Quotation'} PDF: ${url}`
      const link = whatsappLink(phone, text)
      if (win) win.location.href = link; else window.location.href = link
      toast('WhatsApp opened with the message and PDF link.')
      onDone(); onClose()
    } catch (e) { win?.close(); setError((e as Error).message) } finally { setBusy(false) }
  }

  const title = target?.mode === 'follow_up' ? 'Send a reminder' : `Send ${target?.kind === 'invoice' ? 'invoice' : 'quote'}`
  return (
    <Drawer open={!!target} title={`${title}${target?.number ? ` ${target.number}` : ''}`} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button>
        {tab === 'email'
          ? <Button variant="primary" disabled={busy} onClick={() => void sendEmail()}><EnvelopeSimple size={18} />{busy ? 'Sending…' : 'Send email'}</Button>
          : <Button variant="primary" disabled={busy} onClick={() => void sendWhatsapp()}><WhatsappLogo size={18} />{busy ? 'Preparing…' : 'Open WhatsApp'}</Button>}</>}>
      <Tabs label="Send by" value={tab} onChange={setTab} items={[{ value: 'email', label: 'Email' }, { value: 'whatsapp', label: 'WhatsApp' }]} />
      {tab === 'email' ? (
        <>
          <Field label="To" type="email" value={to} onChange={setTo} help="Separate several addresses with a comma. A copy goes to we@nous.qa." />
          <Field label="Subject" value={subject} onChange={setSubject} />
        </>
      ) : (
        <Field label="Client WhatsApp number" type="tel" value={phone} onChange={setPhone} help="Leave empty to choose the chat in WhatsApp. A link to the PDF is added to the end, valid for 30 days." />
      )}
      <Field label="Message" multiline rows={10} value={body} onChange={setBody} error={error || undefined} help={tab === 'email' ? 'The PDF is attached.' : undefined} />
    </Drawer>
  )
}
