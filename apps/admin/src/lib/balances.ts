import type { SupabaseClient } from '@supabase/supabase-js'

export const OPEN_INVOICE = ['issued', 'sent', 'partially_paid', 'overdue']

export type DocRow = {
  id: string
  kind: 'invoice' | 'quotation'
  status: string
  document_number: string | null
  customer_id: string
  client_project_id: string
  issue_date: string | null
  due_date: string | null
  valid_until: string | null
  currency: string
  current_revision_id: string | null
  created_at: string
  total: number
  paid: number
  balance: number
  late: boolean
}

/** Loads documents with their totals and what has been paid against them. */
export async function loadDocuments(db: SupabaseClient, filter?: { customerId?: string | undefined; projectId?: string | undefined }): Promise<DocRow[]> {
  let q = db.from('documents')
    .select('id,kind,status,document_number,customer_id,client_project_id,issue_date,due_date,valid_until,currency,current_revision_id,created_at')
    .order('created_at', { ascending: false })
  if (filter?.customerId) q = q.eq('customer_id', filter.customerId)
  if (filter?.projectId) q = q.eq('client_project_id', filter.projectId)
  const { data } = await q
  const docs = (data ?? []) as Omit<DocRow, 'total' | 'paid' | 'balance' | 'late'>[]
  const revIds = docs.map(d => d.current_revision_id).filter(Boolean) as string[]
  const ids = docs.map(d => d.id)
  const [revs, allocs] = await Promise.all([
    revIds.length ? db.from('document_revisions').select('id,total_minor').in('id', revIds) : Promise.resolve({ data: [] }),
    ids.length ? db.from('invoice_payment_allocations').select('document_id,amount_minor').in('document_id', ids) : Promise.resolve({ data: [] }),
  ])
  const totals = new Map<string, number>((revs.data ?? []).map((r: { id: string; total_minor: number }) => [r.id, Number(r.total_minor) || 0]))
  const paid = new Map<string, number>()
  for (const a of (allocs.data ?? []) as { document_id: string; amount_minor: number }[]) paid.set(a.document_id, (paid.get(a.document_id) ?? 0) + (Number(a.amount_minor) || 0))
  const today = new Date().toISOString().slice(0, 10)
  return docs.map(d => {
    const total = d.current_revision_id ? totals.get(d.current_revision_id) ?? 0 : 0
    const p = paid.get(d.id) ?? 0
    const open = d.kind === 'invoice' && OPEN_INVOICE.includes(d.status)
    const balance = open ? Math.max(total - p, 0) : 0
    return { ...d, total, paid: p, balance, late: open && balance > 0 && (d.status === 'overdue' || (!!d.due_date && d.due_date < today)) }
  })
}

export function money(minor: number, currency = 'QAR') {
  try {
    return new Intl.NumberFormat('en-QA', { style: 'currency', currency, maximumFractionDigits: minor % 100 === 0 ? 0 : 2 }).format(minor / 100)
  } catch {
    return `${(minor / 100).toLocaleString('en')} ${currency}`
  }
}

export const DOC_STATUS: Record<string, { label: string; tone?: 'ok' | 'warn' | 'danger' | 'accent' }> = {
  draft: { label: 'Draft' },
  internal_review: { label: 'In review' },
  approved: { label: 'Approved' },
  issued: { label: 'Issued', tone: 'warn' },
  sent: { label: 'Sent', tone: 'warn' },
  viewed: { label: 'Viewed', tone: 'warn' },
  accepted: { label: 'Accepted', tone: 'ok' },
  rejected: { label: 'Declined', tone: 'danger' },
  expired: { label: 'Expired' },
  cancelled: { label: 'Cancelled' },
  superseded: { label: 'Replaced' },
  partially_paid: { label: 'Part paid', tone: 'warn' },
  paid: { label: 'Paid', tone: 'ok' },
  overdue: { label: 'Overdue', tone: 'danger' },
  void: { label: 'Void' },
  written_off: { label: 'Written off' },
}

export const PROJECT_STATUS: { value: string; label: string }[] = [
  { value: 'planned', label: 'Planned' },
  { value: 'active', label: 'Active' },
  { value: 'on_hold', label: 'On hold' },
  { value: 'completed', label: 'Completed' },
]
