import { money } from './balances'

type Ctx = {
  kind: 'invoice' | 'quotation'
  number: string | null
  client: string
  project?: string | null | undefined
  total: number
  balance: number
  currency: string
  due?: string | null | undefined
  validUntil?: string | null | undefined
  late?: boolean | undefined
}

const day = (d?: string | null) => d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : ''

/** Ready-to-send text for the client. You always see and edit it before it goes. */
export function clientMessage(c: Ctx, mode: 'send' | 'follow_up' = 'send') {
  const what = c.project ? ` for ${c.project}` : ''
  if (c.kind === 'quotation') {
    return {
      subject: `Quotation ${c.number ?? ''}${what}`.trim(),
      body: `Hello ${c.client},\n\nPlease find attached our quotation ${c.number ?? ''}${what}, totalling ${money(c.total, c.currency)}.${c.validUntil ? ` It is valid until ${day(c.validUntil)}.` : ''}\n\nWe are happy to walk you through it or adjust anything.\n\nBest regards,\nNous`,
    }
  }
  if (mode === 'follow_up') {
    return {
      subject: `Reminder: invoice ${c.number ?? ''}`.trim(),
      body: c.late
        ? `Hello ${c.client},\n\nA friendly reminder that invoice ${c.number ?? ''} for ${money(c.balance, c.currency)} was due on ${day(c.due)}. If it is already on its way, thank you, and please ignore this message.\n\nCould you let us know when we can expect it?\n\nBest regards,\nNous`
        : `Hello ${c.client},\n\nA quick reminder that invoice ${c.number ?? ''} for ${money(c.balance, c.currency)} is due on ${day(c.due)}. The payment details are on the invoice.\n\nThank you,\nNous`,
    }
  }
  return {
    subject: `Invoice ${c.number ?? ''}${what}`.trim(),
    body: `Hello ${c.client},\n\nPlease find attached invoice ${c.number ?? ''}${what} for ${money(c.balance || c.total, c.currency)}${c.due ? `, due on ${day(c.due)}` : ''}.\n\nThe payment details are on the invoice. Let us know if you need anything.\n\nThank you,\nNous`,
  }
}

/** wa.me link. Without a number WhatsApp lets you pick the chat. */
export function whatsappLink(phone: string | null | undefined, text: string) {
  const digits = (phone ?? '').replace(/\D/g, '').replace(/^00/, '')
  const num = digits.length === 8 ? `974${digits}` : digits
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`
}
