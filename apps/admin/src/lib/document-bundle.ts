import type { SupabaseClient } from '@supabase/supabase-js'

export type Line = {
  id: string
  line_type: 'charge' | 'credit' | 'informational'
  title: string
  description: string | null
  quantity: number
  unit_price_minor: number
  total_minor: number
}
export type Section = { id: string; heading: string | null; content: { body?: string } | null; is_visible: boolean }
export type Party = { display_name?: string; legal_name?: string | null; email?: string | null; phone?: string | null; tax_number?: string | null; registration_number?: string | null; address?: Record<string, string> | null; billing_address?: Record<string, string> | null }
export type Account = { account_name: string; bank_name: string | null; iban?: string | null; account_number?: string | null; swift_code?: string | null } | null
export type Payment = { id: string; amount_minor: number; payment_date: string; method: string | null; reference: string | null; status: string }
export type StatusEvent = { id: string; from_status: string | null; to_status: string; note: string | null; created_at: string }
export type Delivery = { id: string; channel: string; recipient: string | null; status: string; created_at: string }

export type Bundle = {
  doc: {
    id: string; kind: 'invoice' | 'quotation'; status: string; document_number: string | null
    customer_id: string; client_project_id: string; issuer_profile_id: string; payment_account_id: string | null
    currency: string; issue_date: string | null; due_date: string | null; valid_until: string | null
    current_revision_id: string | null; source_document_id: string | null; created_at: string
  }
  revision: { id: string; title: string; subtitle: string | null; subtotal_minor: number; tax_minor: number; total_minor: number; is_locked: boolean; template_version_id: string } | null
  lines: Line[]
  sections: Section[]
  customer: Party & { id: string; display_name: string; payment_terms_days: number }
  project: { id: string; name: string } | null
  issuer: Party | null
  account: Account
  payments: Payment[]
  events: StatusEvent[]
  deliveries: Delivery[]
  paid: number
  balance: number
}

/** Everything needed to show, print or send one quote or invoice. */
export async function loadBundle(db: SupabaseClient, id: string): Promise<Bundle | null> {
  const { data: doc } = await db.from('documents')
    .select('id,kind,status,document_number,customer_id,client_project_id,issuer_profile_id,payment_account_id,currency,issue_date,due_date,valid_until,current_revision_id,source_document_id,created_at')
    .eq('id', id).maybeSingle()
  if (!doc) return null
  const rev = doc.current_revision_id
  const [revision, lines, sections, customer, project, issuer, account, allocs, events, deliveries] = await Promise.all([
    rev ? db.from('document_revisions').select('id,title,subtitle,subtotal_minor,tax_minor,total_minor,is_locked,template_version_id').eq('id', rev).maybeSingle() : Promise.resolve({ data: null }),
    rev ? db.from('document_line_items').select('id,line_type,title,description,quantity,unit_price_minor,total_minor').eq('revision_id', rev).order('sort_order') : Promise.resolve({ data: [] }),
    rev ? db.from('document_revision_sections').select('id,heading,content,is_visible').eq('revision_id', rev).order('sort_order') : Promise.resolve({ data: [] }),
    db.from('customers').select('id,display_name,legal_name,email,phone,tax_number,registration_number,billing_address,payment_terms_days').eq('id', doc.customer_id).maybeSingle(),
    db.from('client_projects').select('id,name').eq('id', doc.client_project_id).maybeSingle(),
    db.from('issuer_profiles').select('display_name,legal_name,email,phone,tax_number,registration_number,address').eq('id', doc.issuer_profile_id).maybeSingle(),
    doc.payment_account_id ? db.from('payment_accounts').select('*').eq('id', doc.payment_account_id).maybeSingle() : Promise.resolve({ data: null }),
    db.from('invoice_payment_allocations').select('amount_minor, customer_payments(id,amount_minor,payment_date,method,reference,status)').eq('document_id', id),
    db.from('document_status_events').select('id,from_status,to_status,note,created_at').eq('document_id', id).order('created_at'),
    db.from('document_deliveries').select('id,channel,recipient,status,created_at').eq('document_id', id).order('created_at'),
  ])
  const payments: Payment[] = ((allocs.data ?? []) as unknown as { amount_minor: number; customer_payments: Payment | null }[])
    .filter(a => a.customer_payments && a.customer_payments.status === 'confirmed')
    .map(a => ({ ...a.customer_payments!, amount_minor: Number(a.amount_minor) }))
    .sort((a, b) => a.payment_date.localeCompare(b.payment_date))
  const total = Number(revision.data?.total_minor ?? 0)
  const paid = payments.reduce((s, p) => s + p.amount_minor, 0)
  return {
    doc: doc as Bundle['doc'],
    revision: revision.data ? { ...revision.data, total_minor: total } as Bundle['revision'] : null,
    lines: ((lines.data ?? []) as Line[]).map(l => ({ ...l, quantity: Number(l.quantity), unit_price_minor: Number(l.unit_price_minor), total_minor: Number(l.total_minor) })),
    sections: (sections.data ?? []) as Section[],
    customer: customer.data as Bundle['customer'],
    project: project.data as Bundle['project'],
    issuer: issuer.data as Party | null,
    account: account.data as Account,
    payments,
    events: (events.data ?? []) as StatusEvent[],
    deliveries: (deliveries.data ?? []) as Delivery[],
    paid,
    balance: doc.kind === 'invoice' ? Math.max(total - paid, 0) : 0,
  }
}

export function docLabel(b: Pick<Bundle, 'doc'>) {
  const kind = b.doc.kind === 'invoice' ? 'Invoice' : 'Quote'
  return b.doc.document_number ? `${kind} ${b.doc.document_number}` : `${kind} (draft)`
}

export function fileName(b: Pick<Bundle, 'doc' | 'customer'>) {
  const base = b.doc.document_number ?? `${b.doc.kind}-draft`
  const who = (b.customer?.display_name ?? '').replace(/[^\w-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')
  return `${base}${who ? `-${who}` : ''}.pdf`
}

export function addressLines(a: Record<string, string> | null | undefined): string[] {
  if (!a) return []
  return ['line1', 'line2', 'street', 'building', 'city', 'area', 'country'].map(k => a[k]).filter(Boolean) as string[]
}
