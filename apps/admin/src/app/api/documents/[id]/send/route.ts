import { NextResponse } from 'next/server'
import { fileName, loadBundle } from '@/lib/document-bundle'
import { markSent, recordDelivery, storePdf } from '@/lib/delivery'
import { renderPdf } from '@/lib/pdf'
import { errorResponse, HttpError, requireUser } from '@/lib/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Body =
  | { channel: 'email'; to: string; subject: string; message: string }
  | { channel: 'whatsapp' }

const esc = (v: string) => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { db, user } = await requireUser('documents.send')
    const body = await request.json() as Body
    const bundle = await loadBundle(db, id)
    if (!bundle) throw new HttpError(404, 'Document not found.')
    if (!bundle.doc.document_number) throw new HttpError(400, 'Issue the document first so it has a number.')

    const pdf = await renderPdf(bundle)

    if (body.channel === 'whatsapp') {
      const stored = await storePdf(bundle, pdf)
      await recordDelivery(bundle, pdf, { channel: 'share_link', recipient: bundle.customer.phone ?? null, provider: 'whatsapp', userId: user.id, pdfPath: stored.path })
      await markSent(db, bundle)
      return NextResponse.json({ url: stored.url })
    }

    const to = body.to.split(/[,;\s]+/).map(x => x.trim()).filter(Boolean)
    if (!to.length || to.some(x => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x))) throw new HttpError(400, 'Enter a valid email address.')
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) throw new HttpError(500, 'Email is not set up on the server yet (RESEND_API_KEY is missing).')

    const from = process.env.INVOICE_FROM ?? 'Nous <we@nous.qa>'
    const copy = process.env.NOTIFY_EMAIL ?? 'we@nous.qa'
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0B1F18;max-width:560px">${esc(body.message).replace(/\n/g, '<br>')}</div>`

    const { Resend } = await import('resend')
    const resend = new Resend(apiKey)
    const sent = await resend.emails.send({
      from, to, bcc: [copy], replyTo: copy,
      subject: body.subject || fileName(bundle),
      html, text: body.message,
      attachments: [{ filename: fileName(bundle), content: pdf }],
    })
    if (sent.error) throw new HttpError(502, `Email was not sent: ${sent.error.message}`)

    const stored = await storePdf(bundle, pdf).catch(() => null)
    await recordDelivery(bundle, pdf, { channel: 'email', recipient: to.join(', '), provider: 'resend', providerId: sent.data?.id ?? null, userId: user.id, pdfPath: stored?.path ?? null })
    await markSent(db, bundle)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}
