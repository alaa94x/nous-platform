import Link from 'next/link'
import { getAdminClient } from '@/lib/supabase'
import { loadDocuments, money } from '@/lib/balances'
import './insights.css'

export const dynamic = 'force-dynamic'

type Ev = { event: string; path: string | null; session_id: string | null; country: string | null; device: string | null; referrer: string | null; created_at: string }
const RANGES = [7, 30, 90] as const
const DAY = 86_400_000

function countryName(code: string) {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code.toUpperCase()) ?? code } catch { return code }
}
function source(ref: string | null) {
  if (!ref) return 'Direct or app'
  try {
    const h = new URL(ref).hostname.replace(/^www\./, '')
    if (h.includes('nous.qa') || h === 'localhost') return null
    if (h.includes('google')) return 'Google'
    if (h.includes('linkedin') || h === 'lnkd.in') return 'LinkedIn'
    if (h.includes('instagram')) return 'Instagram'
    if (h.includes('facebook') || h === 'fb.com') return 'Facebook'
    if (h === 't.co' || h.includes('twitter') || h === 'x.com') return 'X'
    if (h.includes('whatsapp')) return 'WhatsApp'
    return h
  } catch { return 'Other' }
}
function rank(vals: (string | null)[], top = 6) {
  const m = new Map<string, number>()
  for (const v of vals) if (v) m.set(v, (m.get(v) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, top)
}
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

export default async function InsightsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { days: dq } = await searchParams
  const days = RANGES.includes(Number(dq) as 7) ? Number(dq) : 30
  const since = new Date(Date.now() - days * DAY)
  const prevSince = new Date(since.getTime() - days * DAY)

  const db = await getAdminClient()
  const [evRes, prevRes, leadsRes, docs, paysRes] = await Promise.all([
    db.from('analytics_events').select('event,path,session_id,country,device,referrer,created_at').gte('created_at', since.toISOString()).limit(50000),
    db.from('analytics_events').select('session_id').eq('event', 'page_view').gte('created_at', prevSince.toISOString()).lt('created_at', since.toISOString()).limit(50000),
    db.from('contacts').select('id,services,created_at').gte('created_at', since.toISOString()),
    loadDocuments(db).catch(() => []),
    db.from('customer_payments').select('amount_minor,payment_date').eq('status', 'confirmed'),
  ])
  const events = (evRes.data ?? []) as Ev[]
  const views = events.filter(e => e.event === 'page_view')
  const sessions = new Set(views.map(e => e.session_id ?? e.created_at))
  const prevVisitors = new Set((prevRes.data ?? []).map(e => e.session_id)).size
  const leads = leadsRes.data ?? []

  // Visitors per day
  const perDay: { day: string; label: string; n: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * DAY)
    const key = d.toISOString().slice(0, 10)
    perDay.push({ day: key, label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), n: 0 })
  }
  const daySessions = new Map<string, Set<string>>()
  for (const v of views) {
    const k = v.created_at.slice(0, 10)
    if (!daySessions.has(k)) daySessions.set(k, new Set())
    daySessions.get(k)!.add(v.session_id ?? v.created_at)
  }
  for (const p of perDay) p.n = daySessions.get(p.day)?.size ?? 0
  const maxDay = Math.max(1, ...perDay.map(p => p.n))
  const best = perDay.reduce((a, b) => (b.n > a.n ? b : a), perDay[0]!)
  const visitorChange = prevVisitors ? Math.round(((sessions.size - prevVisitors) / prevVisitors) * 100) : null

  // Brief funnel
  const contactSessions = new Set(views.filter(e => /\/contact/.test(e.path ?? '')).map(e => e.session_id))
  const started = new Set(events.filter(e => e.event === 'contact_form_started').map(e => e.session_id)).size
  const sent = Math.max(events.filter(e => e.event === 'contact_form_submitted').length, leads.length)
  const funnel = [
    { label: 'Visited the site', n: sessions.size },
    { label: 'Opened the contact page', n: contactSessions.size },
    { label: 'Started the form', n: started },
    { label: 'Sent a brief', n: sent },
  ]
  const biggestDrop = funnel.slice(1).map((f, i) => ({ from: funnel[i]!, to: f, lost: funnel[i]!.n - f.n })).sort((a, b) => b.lost - a.lost)[0]

  const sources = rank(views.map(e => source(e.referrer)))
  const countries = rank(views.map(e => e.country)).map(([k, v]) => [countryName(k), v] as [string, number])
  const devices = rank(views.map(e => e.device), 3)
  const pages = rank(views.map(e => e.path))
  const services = rank(leads.flatMap(l => (l.services ?? []) as string[]), 5)

  // Money per month, last 6 months
  const months: { key: string; label: string; invoiced: number; paid: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i)
    months.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleDateString('en-GB', { month: 'short' }), invoiced: 0, paid: 0 })
  }
  for (const d of docs) {
    if (d.kind !== 'invoice' || ['draft', 'void', 'internal_review'].includes(d.status) || !d.issue_date) continue
    const m = months.find(x => x.key === d.issue_date!.slice(0, 7)); if (m) m.invoiced += d.total
  }
  for (const p of paysRes.data ?? []) {
    const m = months.find(x => x.key === String(p.payment_date).slice(0, 7)); if (m) m.paid += Number(p.amount_minor) || 0
  }
  const maxMoney = Math.max(1, ...months.flatMap(m => [m.invoiced, m.paid]))
  const hasMoney = months.some(m => m.invoiced || m.paid)
  const sixInvoiced = months.reduce((s, m) => s + m.invoiced, 0)
  const sixPaid = months.reduce((s, m) => s + m.paid, 0)

  return (
    <div className="ui-page">
      <header className="ui-page__head">
        <div>
          <h1 className="ui-page__title">Insights</h1>
          <p className="ui-page__sub">How nous.qa is doing and where your money stands.</p>
        </div>
        <nav className="ui-tabs" aria-label="Date range">
          {RANGES.map(r => <a key={r} href={`?days=${r}`} className="ui-tab" aria-selected={r === days} role="tab">Last {r} days</a>)}
        </nav>
      </header>

      <section className="ui-card">
        <div className="ui-card__head"><h2 className="ui-card__title">Visitors per day</h2></div>
        <div className="ui-card__body">
          <p className="ins-take">
            <strong>{sessions.size} visitor{sessions.size === 1 ? '' : 's'}</strong> in the last {days} days
            {visitorChange !== null ? `, ${visitorChange >= 0 ? 'up' : 'down'} ${Math.abs(visitorChange)}% on the ${days} days before.` : '.'}
            {best.n > 0 ? ` Busiest day: ${best.label} with ${best.n}.` : ''}
          </p>
          {sessions.size === 0 ? <p className="ins-none">No visits recorded in this period yet.</p> : (
            <div className="ins-cols" style={{ ['--n' as string]: perDay.length }} role="img" aria-label={`Visitors per day, highest ${best.n} on ${best.label}`}>
              {perDay.map((p, i) => (
                <div key={p.day} className="ins-col" tabIndex={0} aria-label={`${p.label}: ${p.n} visitors`}>
                  <span className="ins-col__bar" style={{ height: `${(p.n / maxDay) * 100}%` }} />
                  <span className="ins-tip">{p.label}<b>{p.n} visitor{p.n === 1 ? '' : 's'}</b></span>
                  {(i === 0 || i === perDay.length - 1 || (days > 7 && i % Math.ceil(days / 6) === 0)) && <span className="ins-col__x">{p.label}</span>}
                </div>
              ))}
            </div>
          )}
          <details className="ins-table"><summary>Show as a table</summary>
            <table><thead><tr><th>Day</th><th>Visitors</th></tr></thead><tbody>{perDay.filter(p => p.n).map(p => <tr key={p.day}><td>{p.label}</td><td>{p.n}</td></tr>)}</tbody></table>
          </details>
        </div>
      </section>

      <div className="ui-grid2">
        <section className="ui-card">
          <div className="ui-card__head"><h2 className="ui-card__title">From visit to brief</h2></div>
          <div className="ui-card__body">
            <p className="ins-take">
              {sent > 0 ? <><strong>{pct(sent, sessions.size)}% of visitors</strong> sent a brief.</> : 'No briefs sent in this period.'}
              {biggestDrop && biggestDrop.lost > 0 ? ` Most people are lost between “${biggestDrop.from.label.toLowerCase()}” and “${biggestDrop.to.label.toLowerCase()}”.` : ''}
            </p>
            <Bars rows={funnel.map(f => [f.label, f.n])} max={Math.max(1, funnel[0]!.n)} note={(n, i) => i === 0 ? '' : `${pct(n, funnel[0]!.n)}%`} />
          </div>
        </section>

        <section className="ui-card">
          <div className="ui-card__head"><h2 className="ui-card__title">Where visitors come from</h2></div>
          <div className="ui-card__body">
            <p className="ins-take">{sources[0] ? <><strong>{sources[0][0]}</strong> brings the most visits ({pct(sources[0][1], views.length)}% of page views).</> : 'No traffic data yet.'}</p>
            <Bars rows={sources} />
          </div>
        </section>

        <section className="ui-card">
          <div className="ui-card__head"><h2 className="ui-card__title">Countries</h2></div>
          <div className="ui-card__body">
            <p className="ins-take">{countries[0] ? <>Most visitors are in <strong>{countries[0][0]}</strong>.</> : 'No country data yet.'}{devices.length ? ` ${pct(devices.find(d => d[0] === 'mobile')?.[1] ?? 0, views.length)}% browse on a phone.` : ''}</p>
            <Bars rows={countries} />
          </div>
        </section>

        <section className="ui-card">
          <div className="ui-card__head"><h2 className="ui-card__title">Most viewed pages</h2></div>
          <div className="ui-card__body">
            <p className="ins-take">{services[0] ? <>In briefs, the most requested service is <strong>{services[0][0]}</strong>.</> : 'Briefs will show which services people ask for.'}</p>
            <Bars rows={pages} />
          </div>
        </section>
      </div>

      <section className="ui-card">
        <div className="ui-card__head"><h2 className="ui-card__title">Money, last 6 months</h2><Link href="/dashboard/documents" className="today__link">Documents</Link></div>
        <div className="ui-card__body">
          {!hasMoney ? <p className="ins-none">Once you issue invoices and record payments, this shows what you billed and collected each month.</p> : (
            <>
              <p className="ins-take"><strong>{money(sixPaid)}</strong> collected from <strong>{money(sixInvoiced)}</strong> invoiced ({pct(sixPaid, sixInvoiced)}%).</p>
              <div className="ui-grid2">
                {(['invoiced', 'paid'] as const).map(k => (
                  <div key={k}>
                    <h3 className="ins-sub">{k === 'invoiced' ? 'Invoiced' : 'Collected'}</h3>
                    <div className="ins-cols ins-cols--short" style={{ ['--n' as string]: 6 }}>
                      {months.map(m => (
                        <div key={m.key} className="ins-col" tabIndex={0} aria-label={`${m.label}: ${money(m[k])}`}>
                          <span className="ins-col__bar" style={{ height: `${(m[k] / maxMoney) * 100}%` }} />
                          <span className="ins-tip">{m.label}<b>{money(m[k])}</b></span>
                          <span className="ins-col__x">{m.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  )
}

function Bars({ rows, max, note }: { rows: [string, number][]; max?: number; note?: (n: number, i: number) => string }) {
  if (!rows.length) return <p className="ins-none">Not enough data yet.</p>
  const top = max ?? Math.max(1, ...rows.map(r => r[1]))
  return (
    <ul className="ins-bars">
      {rows.map(([label, n], i) => (
        <li key={label}>
          <span className="ins-bars__label" title={label}>{label}</span>
          <span className="ins-bars__track"><span className="ins-bars__bar" style={{ width: `${Math.max((n / top) * 100, n ? 2 : 0)}%` }} /></span>
          <span className="ins-bars__val">{n}{note && note(n, i) ? <small> {note(n, i)}</small> : null}</span>
        </li>
      ))}
    </ul>
  )
}
