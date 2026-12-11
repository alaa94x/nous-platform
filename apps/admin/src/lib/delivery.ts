import 'server-only'
import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getAdminClient } from './supabase'
import { fileName, type Bundle } from './document-bundle'

const sha = (v: string | Buffer) => createHash('sha256').update(v).digest('hex')

/** Stores the PDF privately and returns a link that works for 30 days. */
export async function storePdf(b: Bundle, pdf: Buffer) {
  const admin = await getAdminClient()
  const path = `${b.doc.id}/${fileName(b)}`
  const up = await admin.storage.from('documents').upload(path, pdf, { contentType: 'application/pdf', upsert: true })
  if (up.error) throw new Error(`Could not store the PDF: ${up.error.message}`)
  const signed = await admin.storage.from('documents').createSignedUrl(path, 60 * 60 * 24 * 30, { download: fileName(b) })
  if (signed.error || !signed.data) throw new Error('Could not create a share link.')
  return { path, url: signed.data.signedUrl }
}

/** Snapshot of exactly what was sent, then a delivery record pointing at it. */
export async function recordDelivery(b: Bundle, pdf: Buffer, opts: { channel: 'email' | 'download' | 'share_link'; recipient?: string | null; provider?: string; providerId?: string | null; userId: string; pdfPath?: string | null }) {
  if (!b.revision?.is_locked) return
  const admin = await getAdminClient()
  let { data: snap } = await admin.from('document_snapshots').select('id').eq('revision_id', b.revision.id).maybeSingle()
  if (!snap) {
    const payload = JSON.stringify({ doc: b.doc, revision: b.revision, lines: b.lines, sections: b.sections, customer: b.customer, issuer: b.issuer })
    const html = `<h1>${b.doc.document_number ?? ''}</h1><p>${b.revision.title}</p>`
    const res = await admin.from('document_snapshots').insert({
      document_id: b.doc.id, revision_id: b.revision.id, template_version_id: b.revision.template_version_id,
      render_payload: JSON.parse(payload), resolved_html: html,
      html_checksum_sha256: sha(html), payload_checksum_sha256: sha(payload),
      pdf_storage_path: opts.pdfPath ?? null, pdf_checksum_sha256: sha(pdf), renderer_version: 'react-pdf-1', locked_by: opts.userId,
    }).select('id').single()
    if (res.error) throw new Error(res.error.message)
    snap = res.data
  }
  await admin.from('document_deliveries').insert({
    document_id: b.doc.id, snapshot_id: snap.id, channel: opts.channel, recipient: opts.recipient ?? null,
    provider: opts.provider ?? null, provider_id: opts.providerId ?? null, status: 'sent', sent_by: opts.userId, completed_at: new Date().toISOString(),
  })
}

/** Issued invoice or approved quote becomes "sent" once it leaves the building. */
export async function markSent(db: SupabaseClient, b: Bundle) {
  const from = b.doc.status
  if ((b.doc.kind === 'invoice' && from === 'issued') || (b.doc.kind === 'quotation' && from === 'approved')) {
    await db.rpc('set_document_status', { p_document_id: b.doc.id, p_status: 'sent', p_note: 'Sent to client' })
  }
}
