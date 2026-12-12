import { getAdminClient } from './supabase'
import { countryName, getReport, groupSources, n, pageLabel } from './web-insights'

/* Everything the Today screen needs, gathered in one pass on the server.
   Each query fails soft: a missing table returns empty data, never a crash. */

const DAY = 86_400_000
const OPEN_INVOICE = ['issued', 'sent', 'partially_paid', 'overdue']
const OPEN_QUOTE = ['sent', 'viewed']

export type Attention = {
  key: string
  kind: 'lead' | 'invoice' | 'quote' | 'reminder' | 'milestone'
  title: string
  detail: string
  href: string
  urgency: number // higher is more urgent
  tone: 'danger' | 'warn' | 'ok'
}

export type TodayData = {
  attention: Attention[]
  money: { owed: number; overdue: number; overdueCount: number; paidThisMonth: number; paidLastMonth: number; quotesOpen: number; quotesOpenCount: number; currency: string; hasData: boolean }
  web: { ready: boolean; visitors: number; visitorsPrev: number; sessions: number; sent: number; talks: number; converted: number; topService: string | null; topSource: string | null; topSourceNote: string | null; topCountry: string | null; topPage: string | null }
  leads: { newCount: number; weekCount: number }
  activity: { id: string; text: string; at: string }[]
}

function settled<T>(r: PromiseSettledResult<{ data: T | null }>): T | [] {
  return r.status === 'fulfilled' && r.value.data ? r.value.data : []
}

function daysBetween(from: string | Date, to = new Date()): number {
  return Math.floor((to.getTime() - new Date(from).getTime()) / DAY)
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

export async function getToday(): Promise<TodayData> {
  const db = await getAdminClient()
  const now = new Date()
  const week = new Date(now.getTime() - 7 * DAY).toISOString()
  const twoWeeks = new Date(now.getTime() - 14 * DAY).toISOString()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 10)
  const weekAhead = new Date(now.getTime() + 7 * DAY).toISOString()

  const results = await Promise.allSettled([
    db.from('contacts').select('id,name,services,created_at').eq('status', 'new').is('deleted_at', null).order('created_at', { ascending: true }).limit(50),
    db.from('contacts').select('id,services,created_at').gte('created_at', twoWeeks).is('deleted_at', null),
    db.from('documents').select('id,kind,status,document_number,due_date,valid_until,issue_date,currency,current_revision_id,customer:customers(display_name)').or(`and(kind.eq.invoice,status.in.(${OPEN_INVOICE.join(',')})),and(kind.eq.quotation,status.in.(${OPEN_QUOTE.join(',')}))`),
    db.from('customer_payments').select('amount_minor,payment_date,currency').eq('status', 'confirmed').gte('payment_date', lastMonthStart),
    db.from('reminders').select('id,title,due_at,status,snoozed_until,document_id,client_project_id,customer_id').in('status', ['scheduled', 'snoozed']).lte('due_at', weekAhead).order('due_at').limit(30),
    getReport(db, new Date(week), now),
    db.from('activity_log').select('id,action,entity_type,metadata,created_at').order('created_at', { ascending: false }).limit(8),
    db.from('project_milestones').select('id,title,amount_minor,due_date,status,client_project_id,client_projects(name,currency,status)').in('status', ['upcoming', 'ready']).is('invoice_document_id', null),
    getReport(db, new Date(twoWeeks), new Date(week)),
  ])

  type Lead = { id: string; name: string; services: string[] | null; created_at: string }
  type Doc = { id: string; kind: 'invoice' | 'quotation'; status: string; document_number: string | null; due_date: string | null; valid_until: string | null; issue_date: string | null; currency: string; current_revision_id: string | null; customer: { display_name: string } | { display_name: string }[] | null }
  type Pay = { amount_minor: number; payment_date: string; currency: string }
  type Rem = { id: string; title: string; due_at: string; status: string; snoozed_until?: string | null; document_id?: string | null; client_project_id?: string | null; customer_id?: string | null }
  type Ms = { id: string; title: string; amount_minor: number; due_date: string | null; status: string; client_project_id: string; client_projects: { name: string; currency: string; status: string } | null }
  type Act = { id: string; action: string; entity_type: string; metadata: Record<string, unknown> | null; created_at: string }

  // A null deleted_at column may not exist on older databases: retry without it.
  let newLeads = settled<Lead[]>(results[0] as PromiseSettledResult<{ data: Lead[] | null }>) as Lead[]
  let recent = settled<Lead[]>(results[1] as PromiseSettledResult<{ data: Lead[] | null }>) as Lead[]
  if (results[0].status === 'fulfilled' && (results[0].value as { error: unknown }).error) {
    const [a, b] = await Promise.all([
      db.from('contacts').select('id,name,services,created_at').eq('status', 'new').order('created_at', { ascending: true }).limit(50),
      db.from('contacts').select('id,services,created_at').gte('created_at', twoWeeks),
    ])
    newLeads = (a.data ?? []) as Lead[]
    recent = (b.data ?? []) as Lead[]
  }
  const docs = settled<Doc[]>(results[2] as PromiseSettledResult<{ data: Doc[] | null }>) as Doc[]
  const pays = settled<Pay[]>(results[3] as PromiseSettledResult<{ data: Pay[] | null }>) as Pay[]
  const rems = settled<Rem[]>(results[4] as PromiseSettledResult<{ data: Rem[] | null }>) as Rem[]
  const report = results[5].status === 'fulfilled' ? (results[5].value as Awaited<ReturnType<typeof getReport>>).report : null
  const prevReport = results[8].status === 'fulfilled' ? (results[8].value as Awaited<ReturnType<typeof getReport>>).report : null
  const acts = settled<Act[]>(results[6] as PromiseSettledResult<{ data: Act[] | null }>) as Act[]
  const milestones = settled<Ms[]>(results[7] as PromiseSettledResult<{ data: Ms[] | null }>) as Ms[]

  // Document totals live on the current revision.
  const revIds = docs.map(d => d.current_revision_id).filter(Boolean) as string[]
  const totals = new Map<string, number>()
  if (revIds.length) {
    const { data } = await db.from('document_revisions').select('id,total_minor').in('id', revIds)
    for (const r of data ?? []) totals.set(r.id, Number(r.total_minor) || 0)
  }
  const invoiceIds = docs.filter(d => d.kind === 'invoice').map(d => d.id)
  const paidOn = new Map<string, number>()
  if (invoiceIds.length) {
    const { data } = await db.from('invoice_payment_allocations').select('document_id,amount_minor').in('document_id', invoiceIds)
    for (const r of data ?? []) paidOn.set(r.document_id, (paidOn.get(r.document_id) ?? 0) + (Number(r.amount_minor) || 0))
  }
  const customerName = (d: Doc) => (Array.isArray(d.customer) ? d.customer[0]?.display_name : d.customer?.display_name) ?? 'Client'

  const attention: Attention[] = []
  // Briefs left as "new" for over a month are almost always stale or tests:
  // fold them into one tidy-up item so they don't bury real work.
  const stale = newLeads.filter(l => daysBetween(l.created_at) > 30)
  if (stale.length) attention.push({
    key: 'lead-stale', kind: 'lead', href: '/dashboard/contacts?tidy=1',
    title: `Tidy up ${plural(stale.length, 'old brief')}`,
    detail: 'Still marked new after more than a month. Close the ones you have handled.',
    urgency: 5, tone: 'ok',
  })
  for (const l of newLeads.filter(l => daysBetween(l.created_at) <= 30)) {
    const d = daysBetween(l.created_at)
    attention.push({
      key: `lead-${l.id}`, kind: 'lead', href: `/dashboard/contacts?id=${l.id}`,
      title: `Reply to ${l.name}`,
      detail: `Waiting ${d < 1 ? 'since today' : plural(d, 'day')}. \u2068${(l.services ?? []).slice(0, 2).join(', ') || 'New brief'}\u2069`,
      urgency: 50 + d * 10, tone: d >= 2 ? 'danger' : d >= 1 ? 'warn' : 'ok',
    })
  }

  let owed = 0, overdue = 0, overdueCount = 0, quotesOpen = 0, quotesOpenCount = 0
  const today = now.toISOString().slice(0, 10)
  for (const d of docs) {
    const total = d.current_revision_id ? totals.get(d.current_revision_id) ?? 0 : 0
    if (d.kind === 'invoice') {
      const balance = Math.max(total - (paidOn.get(d.id) ?? 0), 0)
      owed += balance
      const late = d.status === 'overdue' || (!!d.due_date && d.due_date < today)
      if (late && balance > 0) {
        overdue += balance; overdueCount++
        const days = d.due_date ? daysBetween(d.due_date) : 0
        attention.push({
          key: `inv-${d.id}`, kind: 'invoice', href: `/dashboard/documents/${d.id}`,
          title: `Chase invoice ${d.document_number ?? ''} from ${customerName(d)}`.replace('  ', ' '),
          detail: `${money(balance, d.currency)} unpaid · ${days > 0 ? `${plural(days, 'day')} late` : 'due today'}`,
          urgency: 80 + days, tone: 'danger',
        })
      }
    } else {
      quotesOpen += total; quotesOpenCount++
      const since = d.issue_date ? daysBetween(d.issue_date) : 0
      const expiring = d.valid_until ? daysBetween(now, new Date(d.valid_until)) : null
      if (since >= 5 || (expiring !== null && expiring <= 3)) {
        attention.push({
          key: `quo-${d.id}`, kind: 'quote', href: `/dashboard/documents/${d.id}`,
          title: `Follow up quote ${d.document_number ?? ''} with ${customerName(d)}`.replace('  ', ' '),
          detail: expiring !== null && expiring <= 3
            ? (expiring < 0 ? 'Quote has expired' : `Expires in ${plural(expiring, 'day')}`)
            : `Sent ${plural(since, 'day')} ago, no answer yet`,
          urgency: 40 + since, tone: 'warn',
        })
      }
    }
  }

  // Payment parts that are due and not invoiced yet.
  for (const m of milestones) {
    if (!m.client_projects || !['planned', 'active'].includes(m.client_projects.status)) continue
    const due = m.status === 'ready' || (!!m.due_date && m.due_date <= today)
    if (!due) continue
    attention.push({
      key: `ms-${m.id}`, kind: 'milestone', href: `/dashboard/clients/projects/${m.client_project_id}`,
      title: `Invoice "${m.title}" for ${m.client_projects.name}`,
      detail: `${money(Number(m.amount_minor), m.client_projects.currency)} ready to invoice`,
      urgency: 60, tone: 'warn',
    })
  }

  // Skip follow-ups for invoices and quotes already listed above.
  const listed = new Set(attention.map(a => a.key.replace(/^(inv|quo)-/, '')))
  for (const r of rems) {
    if (r.document_id && listed.has(r.document_id)) continue
    if (r.title.startsWith('Invoice milestone:')) continue
    if (r.status === 'snoozed' && r.snoozed_until && r.snoozed_until > weekAhead) continue
    const at = r.status === 'snoozed' && r.snoozed_until ? r.snoozed_until : r.due_at
    const inDays = Math.ceil((new Date(at).getTime() - now.getTime()) / DAY)
    attention.push({
      key: `rem-${r.id}`, kind: 'reminder',
      href: r.document_id ? `/dashboard/documents/${r.document_id}` : r.client_project_id ? `/dashboard/clients/projects/${r.client_project_id}` : r.customer_id ? `/dashboard/clients/${r.customer_id}` : '/dashboard/clients?tab=reminders',
      title: r.title,
      detail: inDays < 0 ? `Overdue by ${plural(-inDays, 'day')}` : inDays === 0 ? 'Due today' : `Due in ${plural(inDays, 'day')}`,
      urgency: inDays <= 0 ? 70 : 30 - inDays, tone: inDays <= 0 ? 'danger' : inDays <= 2 ? 'warn' : 'ok',
    })
  }
  attention.sort((a, b) => b.urgency - a.urgency)

  let paidThisMonth = 0, paidLastMonth = 0
  for (const p of pays) {
    if (p.payment_date >= monthStart) paidThisMonth += Number(p.amount_minor) || 0
    else paidLastMonth += Number(p.amount_minor) || 0
  }

  // Website: this week vs the week before.
  const top = (vals: (string | null | undefined)[]) => {
    const m = new Map<string, number>()
    for (const v of vals) if (v) m.set(v, (m.get(v) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  }
  const bestSource = report ? groupSources(report.sources)[0] ?? null : null
  const topCountryCode = report ? Object.entries(report.audience.countries).sort((a, b) => n(b[1]) - n(a[1]))[0]?.[0] ?? null : null
  const weekLeads = recent.filter(l => l.created_at >= week)

  const activity = acts.map(a => ({
    id: a.id,
    at: a.created_at,
    text: describeActivity(a.action, a.entity_type, a.metadata),
  }))

  return {
    attention,
    money: {
      owed, overdue, overdueCount, paidThisMonth, paidLastMonth, quotesOpen, quotesOpenCount,
      currency: docs[0]?.currency ?? pays[0]?.currency ?? 'QAR',
      hasData: docs.length > 0 || pays.length > 0,
    },
    web: {
      ready: !!report,
      visitors: n(report?.totals.visitors), visitorsPrev: n(prevReport?.totals.visitors),
      sessions: n(report?.totals.sessions),
      sent: report ? n(report.totals.briefs) : weekLeads.length,
      talks: n(report?.totals.click_sessions),
      converted: n(report?.totals.converted),
      topService: top(weekLeads.flatMap(l => l.services ?? [])) ?? top(recent.flatMap(l => l.services ?? [])),
      topSource: bestSource && bestSource.briefs + bestSource.clicks > 0 ? bestSource.label : null,
      topSourceNote: bestSource && bestSource.briefs + bestSource.clicks > 0 ? `${bestSource.briefs + bestSource.clicks} of ${bestSource.sessions} visits got in touch` : null,
      topCountry: topCountryCode ? countryName(topCountryCode) : null,
      topPage: report?.pages[0] ? pageLabel(report.pages[0].path).label : null,
    },
    leads: { newCount: newLeads.length, weekCount: weekLeads.length },
    activity,
  }
}

export function money(minor: number, currency = 'QAR') {
  try {
    return new Intl.NumberFormat('en-QA', { style: 'currency', currency, maximumFractionDigits: minor % 100 === 0 ? 0 : 2 }).format(minor / 100)
  } catch {
    return `${(minor / 100).toLocaleString('en')} ${currency}`
  }
}

function describeActivity(action: string, entity: string, meta: Record<string, unknown> | null): string {
  const name = typeof meta?.name === 'string' ? meta.name : typeof meta?.document_number === 'string' ? meta.document_number : ''
  const thing = entity.replace(/_/g, ' ')
  const verb = action.replace(/_/g, ' ')
  return `${verb.charAt(0).toUpperCase()}${verb.slice(1)} ${thing}${name ? `: ${name}` : ''}`
}
