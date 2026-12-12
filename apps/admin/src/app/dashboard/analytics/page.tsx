import Link from 'next/link'
import { getAdminClient } from '@/lib/supabase'
import { loadDocuments, money } from '@/lib/balances'
import {
  DAY, countryName, duration, findings, formFunnel, getReport, groupSources, n, pageLabel, pct,
  qatarDay, qatarDayStart, vitalText, vitalTone, type Report,
} from '@/lib/web-insights'
import './insights.css'

export const dynamic = 'force-dynamic'

const RANGES = [
  { key: 'today', label: 'Today' },
  { key: '7', label: '7 days' },
  { key: '30', label: '30 days' },
  { key: '90', label: '90 days' },
] as const

const CHANNEL = { whatsapp: 'WhatsApp', email: 'Email', phone: 'Phone' } as Record<string, string>
const LOCATION: Record<string, string> = {
  command_bar: 'Command bar', footer: 'Footer', header: 'Top bar', nav: 'Menu', main: 'Page body', 'main-content': 'Page body', page: 'Page body',
  hero: 'Hero', contact: 'Contact section',
}
const LANG: Record<string, string> = { en: 'English', ar: 'Arabic' }
const DEVICE: Record<string, string> = { mobile: 'Phone', desktop: 'Computer', tablet: 'Tablet' }

export default async function InsightsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { days: dq } = await searchParams
  const range = RANGES.find(r => r.key === dq) ?? RANGES[2]
  const now = Date.now()
  const until = new Date(now)
  const since = range.key === 'today' ? qatarDayStart(now) : new Date(qatarDayStart(now).getTime() - (Number(range.key) - 1) * DAY)
  const span = until.getTime() - since.getTime()
  const prevSince = new Date(since.getTime() - (range.key === 'today' ? DAY : span))
  const prevUntil = range.key === 'today' ? new Date(now - DAY) : since
  const periodLabel = range.key === 'today' ? 'today' : `in the last ${range.key} days`

  const db = await getAdminClient()
  const [cur, prev, docs, paysRes] = await Promise.all([
    getReport(db, since, until),
    getReport(db, prevSince, prevUntil),
    loadDocuments(db).catch(() => []),
    db.from('customer_payments').select('amount_minor,payment_date').eq('status', 'confirmed'),
  ])
  const r = cur.report
  const p = prev.report

  return (
    <div className="ui-page">
      <header className="ui-page__head">
        <div>
          <h1 className="ui-page__title">Insights</h1>
          <p className="ui-page__sub">Who visits nous.qa, what brings them, and what makes them get in touch.</p>
        </div>
        <nav className="ui-tabs" aria-label="Date range">
          {RANGES.map(x => <a key={x.key} href={`?days=${x.key}`} className="ui-tab" aria-selected={x.key === range.key} role="tab">{x.label}</a>)}
        </nav>
      </header>

      {!r ? (
        <section className="ui-card">
          <div className="ui-card__body">
            <p className="ins-take"><strong>Website numbers are not available.</strong></p>
            <p className="ins-none">
              {cur.missing
                ? 'Run packages/db/migrations/021_analytics_v2.sql in the Supabase SQL editor, then reload this page.'
                : 'The database did not answer. Reload the page in a minute.'}
            </p>
          </div>
        </section>
      ) : <WebSections r={r} p={p} range={range.key} since={since} periodLabel={periodLabel} />}

      <MoneySection docs={docs} pays={paysRes.data ?? []} />
    </div>
  )
}

function change(now: number, before: number | null): { text: string; trend?: 'up' | 'down' } {
  if (before === null) return { text: ' ' }
  if (before === 0) return now ? { text: 'None the period before', trend: 'up' } : { text: 'None the period before either' }
  const c = Math.round(((now - before) / before) * 100)
  if (c === 0) return { text: 'Same as the period before' }
  return { text: `${c > 0 ? 'Up' : 'Down'} ${Math.abs(c)}% on the period before`, trend: c > 0 ? 'up' : 'down' }
}

function WebSections({ r, p, range, since, periodLabel }: { r: Report; p: Report | null; range: string; since: Date; periodLabel: string }) {
  const t = r.totals
  const visitors = n(t.visitors), sessions = n(t.sessions)
  const briefs = n(t.briefs), talks = n(t.click_sessions), converted = n(t.converted)
  const pt = p?.totals
  const notes = findings(r, p, periodLabel)

  // Visitors per day, Qatar days, gaps filled.
  const perDay: { day: string; label: string; v: number; c: number }[] = []
  if (range !== 'today') {
    const byDay = new Map(r.daily.map(d => [d.day, d]))
    for (let at = since.getTime() + 3_600_000 * 4; at <= Date.now(); at += DAY) {
      const key = qatarDay(at)
      const d = byDay.get(key)
      perDay.push({ day: key, label: new Date(`${key}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), v: n(d?.visitors), c: n(d?.converted) })
    }
  }
  const maxDay = Math.max(1, ...perDay.map(d => d.v))
  const best = perDay.reduce<(typeof perDay)[number] | null>((a, b) => (!a || b.v > a.v ? b : a), null)

  const sources = groupSources(r.sources)
  const funnelAll = formFunnel(r)
  const funnelPhone = formFunnel(r, 'mobile')
  const funnelDesk = formFunnel(r, 'desktop')
  const errors = Object.entries(r.form.errors).map(([k, v]) => [k, n(v)] as const).sort((a, b) => b[1] - a[1])

  const pages = r.pages.slice(0, 12)
  const countries = Object.entries(r.audience.countries).map(([k, v]) => [countryName(k), n(v)] as [string, number]).sort((a, b) => b[1] - a[1]).slice(0, 6)
  const devices = Object.entries(r.audience.devices).map(([k, v]) => [DEVICE[k] ?? k, n(v)] as [string, number]).sort((a, b) => b[1] - a[1])
  const langs = Object.entries(r.audience.langs).map(([k, v]) => [LANG[k] ?? k, n(v)] as [string, number]).sort((a, b) => b[1] - a[1])
  const knownNew = n(t.known_new)
  const newPeople = n(t.new_visitors)

  const clicks = new Map<string, { n: number; where: Map<string, number> }>()
  for (const c of r.clicks) {
    const ch = CHANNEL[c.channel] ?? c.channel
    const e = clicks.get(ch) ?? { n: 0, where: new Map() }
    e.n += n(c.sessions)
    const loc = LOCATION[c.location] ?? c.location
    e.where.set(loc, (e.where.get(loc) ?? 0) + n(c.n))
    clicks.set(ch, e)
  }

  // Speed, grouped by kind of page (worst p75 among pages with enough samples).
  const speed = new Map<string, Partial<Record<'LCP' | 'INP' | 'CLS', { v: number; n: number }>>>()
  for (const v of r.vitals) {
    const kind = pageLabel(v.path).kind
    const g = speed.get(kind) ?? {}
    const cur = g[v.name]
    const total = (cur?.n ?? 0) + n(v.n)
    // Weighted by samples so a single slow load doesn't dominate.
    g[v.name] = { v: cur ? (cur.v * cur.n + n(v.p75) * n(v.n)) / total : n(v.p75), n: total }
    speed.set(kind, g)
  }

  const services = Object.entries(r.brief_services).map(([k, v]) => [k, n(v)] as [string, number]).sort((a, b) => b[1] - a[1]).slice(0, 5)

  return (
    <>
      <section className="ui-card">
        <div className="ins-stats">
          <Stat label="People" value={visitors} note={change(visitors, pt ? n(pt.visitors) : null)} />
          <Stat label="Briefs sent" value={briefs} note={change(briefs, pt ? n(pt.briefs) : null)} />
          <Stat label="Opened WhatsApp, email or phone" value={talks} note={change(talks, pt ? n(pt.click_sessions) : null)} />
          <Stat label="Got in touch" value={`${pct(converted, sessions)}%`} note={{ text: `${converted} of ${sessions} visits sent a brief or a message` }} />
        </div>
      </section>

      <section className="ui-card">
        <div className="ui-card__head"><h2 className="ui-card__title">What stands out</h2></div>
        <div className="ui-card__body">
          {notes.length === 0 ? (
            <p className="ins-none">{sessions < 5 ? `Only ${sessions} visit${sessions === 1 ? '' : 's'} ${periodLabel}. Observations appear once there is more to compare.` : 'Nothing unusual in this period.'}</p>
          ) : (
            <ul className="ins-notes">
              {notes.map(f => <li key={f.text} className={`ins-note ins-note--${f.tone}`}>{f.text}</li>)}
            </ul>
          )}
        </div>
      </section>

      {range !== 'today' && (
        <section className="ui-card">
          <div className="ui-card__head"><h2 className="ui-card__title">People per day</h2></div>
          <div className="ui-card__body">
            <p className="ins-take">
              <strong>{visitors} {visitors === 1 ? 'person' : 'people'}</strong> made {sessions} visit{sessions === 1 ? '' : 's'} {periodLabel}.
              {best && best.v > 0 ? ` Busiest day: ${best.label} with ${best.v}.` : ''}
            </p>
            {visitors === 0 ? <p className="ins-none">No visits recorded in this period yet.</p> : (
              <div className="ins-cols" style={{ ['--n' as string]: perDay.length }} role="img" aria-label={`People per day, highest ${best?.v ?? 0} on ${best?.label ?? ''}`}>
                {perDay.map((d, i) => (
                  <div key={d.day} className="ins-col" tabIndex={0} aria-label={`${d.label}: ${d.v} people, ${d.c} got in touch`}>
                    <span className="ins-col__bar" style={{ height: `${(d.v / maxDay) * 100}%` }}>
                      {d.c > 0 && <span className="ins-col__mark" style={{ height: `${Math.min(100, (d.c / Math.max(1, d.v)) * 100)}%` }} />}
                    </span>
                    <span className="ins-tip">{d.label}<b>{d.v} {d.v === 1 ? 'person' : 'people'}</b>{d.c > 0 ? `${d.c} got in touch` : ''}</span>
                    {(i === 0 || i === perDay.length - 1 || (perDay.length > 7 && i % Math.ceil(perDay.length / 6) === 0)) && <span className="ins-col__x">{d.label}</span>}
                  </div>
                ))}
              </div>
            )}
            <p className="ins-legend"><span className="ins-key" /> People <span className="ins-key ins-key--mark" /> Got in touch</p>
          </div>
        </section>
      )}

      <section className="ui-card">
        <div className="ui-card__head"><h2 className="ui-card__title">Where people come from, and who gets in touch</h2></div>
        <div className="ui-card__body">
          {sources.length === 0 ? <p className="ins-none">No traffic data yet.</p> : (
            <div className="ins-scroll">
              <table className="ins-tbl">
                <thead><tr><th>Source</th><th>People</th><th>Briefs</th><th>Messages</th><th>Got in touch</th></tr></thead>
                <tbody>
                  {sources.slice(0, 10).map(s => (
                    <tr key={s.label}>
                      <td><span className="ins-tbl__main">{s.label}</span>{s.campaigns.length > 0 && <small>Campaign: {s.campaigns.slice(0, 3).join(', ')}</small>}</td>
                      <td>{s.visitors}</td>
                      <td>{s.briefs || <span className="ins-dim">0</span>}</td>
                      <td>{s.clicks || <span className="ins-dim">0</span>}</td>
                      <td>{pct(s.briefs + s.clicks, s.sessions)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="ins-hint">Add <code>?utm_source=instagram&amp;utm_campaign=bio</code> to links you share so each one shows up here by name.</p>
        </div>
      </section>

      <div className="ui-grid2">
        <section className="ui-card">
          <div className="ui-card__head"><h2 className="ui-card__title">The brief form, step by step</h2><Link href="/dashboard/contacts" className="today__link">Leads</Link></div>
          <div className="ui-card__body">
            {funnelAll[0]!.n === 0 ? <p className="ins-none">Nobody opened the contact page in this period.</p> : (
              <div className="ins-scroll">
                <table className="ins-tbl ins-tbl--funnel">
                  <thead><tr><th>Step</th><th>All</th><th>Phone</th><th>Computer</th></tr></thead>
                  <tbody>
                    {funnelAll.map((s, i) => (
                      <tr key={s.key}>
                        <td>{s.label}</td>
                        <td><span className="ins-tbl__main">{s.n}</span>{i > 0 && <small>{pct(s.n, funnelAll[0]!.n)}%</small>}</td>
                        <td>{funnelPhone[i]!.n}</td>
                        <td>{funnelDesk[i]!.n}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {errors.length > 0 && <p className="ins-hint">Stopped by a field that needed fixing: {errors.map(([k, v]) => `${k} (${v})`).join(', ')}.</p>}
            {services.length > 0 && <p className="ins-hint">Most asked for in briefs: {services.map(([k, v]) => `${k} (${v})`).join(', ')}.</p>}
          </div>
        </section>

        <section className="ui-card">
          <div className="ui-card__head"><h2 className="ui-card__title">Messages started</h2></div>
          <div className="ui-card__body">
            {clicks.size === 0 ? <p className="ins-none">When someone taps WhatsApp, email or phone on the site, it shows here with the button they used.</p> : (
              <ul className="ins-channels">
                {[...clicks.entries()].sort((a, b) => b[1].n - a[1].n).map(([ch, e]) => (
                  <li key={ch}>
                    <span className="ins-channels__name">{ch}</span>
                    <span className="ins-channels__n">{e.n} {e.n === 1 ? 'person' : 'people'}</span>
                    <small>From: {[...e.where.entries()].sort((a, b) => b[1] - a[1]).map(([w, c]) => `${w} (${c})`).join(', ')}</small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <section className="ui-card">
        <div className="ui-card__head"><h2 className="ui-card__title">Pages</h2></div>
        <div className="ui-card__body">
          {pages.length === 0 ? <p className="ins-none">No page views yet.</p> : (
            <div className="ins-scroll">
              <table className="ins-tbl">
                <thead><tr><th>Page</th><th>Views</th><th>Time on page</th><th>Read to</th><th>Then got in touch</th></tr></thead>
                <tbody>
                  {pages.map(pg => {
                    const views = n(pg.views)
                    return (
                      <tr key={pg.path}>
                        <td><span className="ins-tbl__main">{pageLabel(pg.path).label}</span><small>{pg.path}</small></td>
                        <td>{views}</td>
                        <td>{n(pg.seconds) ? duration(n(pg.seconds) / views) : <span className="ins-dim">not yet</span>}</td>
                        <td>{pg.scroll !== null ? `${n(pg.scroll)}%` : <span className="ins-dim">not yet</span>}</td>
                        <td>{n(pg.converted)} <small>{pct(n(pg.converted), n(pg.sessions))}%</small></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="ins-hint">Time on page counts only while the tab is on screen. “Read to” is how far down people scroll on average.</p>
        </div>
      </section>

      <div className="ui-grid2">
        <section className="ui-card">
          <div className="ui-card__head"><h2 className="ui-card__title">Countries</h2></div>
          <div className="ui-card__body">
            <p className="ins-take">{countries[0] ? <>Most people are in <strong>{countries[0][0]}</strong>.</> : 'No country data yet.'}</p>
            <Bars rows={countries} />
          </div>
        </section>

        <section className="ui-card">
          <div className="ui-card__head"><h2 className="ui-card__title">Audience</h2></div>
          <div className="ui-card__body ins-aud">
            <div><h3 className="ins-sub">Device</h3><Bars rows={devices} note={v => `${pct(v, sessions)}%`} /></div>
            <div><h3 className="ins-sub">Language</h3><Bars rows={langs} note={v => `${pct(v, sessions)}%`} /></div>
            <div>
              <h3 className="ins-sub">New or returning</h3>
              {knownNew === 0 ? <p className="ins-none">Counted from visits after the tracking update.</p>
                : <Bars rows={[['First visit', newPeople], ['Came back', Math.max(visitors - newPeople, 0)]]} />}
            </div>
          </div>
        </section>
      </div>

      <section className="ui-card">
        <div className="ui-card__head"><h2 className="ui-card__title">Speed for real visitors</h2></div>
        <div className="ui-card__body">
          {speed.size === 0 ? <p className="ins-none">Speed is measured on every visit and shows here once a few have come in.</p> : (
            <div className="ins-scroll">
              <table className="ins-tbl">
                <thead><tr><th>Pages</th><th>Main content shows</th><th>Reacts to taps</th><th>Layout stays still</th></tr></thead>
                <tbody>
                  {[...speed.entries()].map(([kind, g]) => (
                    <tr key={kind}>
                      <td>{kind}</td>
                      {(['LCP', 'INP', 'CLS'] as const).map(k => (
                        <td key={k}>{g[k] ? <span className={`ui-badge ui-badge--${vitalTone(k, g[k]!.v)}`}>{vitalText(k, g[k]!.v)}</span> : <span className="ins-dim">no data</span>}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="ins-hint">Three out of four visits are at least this fast. Green is good, amber needs work, red loses visitors.</p>
        </div>
      </section>
    </>
  )
}

function Stat({ label, value, note }: { label: string; value: number | string; note: { text: string; trend?: 'up' | 'down' } }) {
  return (
    <div className="ui-stat">
      <span className="ui-stat__label">{label}</span>
      <span className="ui-stat__value">{value}</span>
      <span className={`ui-stat__note${note.trend ? ` ui-stat__note--${note.trend}` : ''}`}>{note.text}</span>
    </div>
  )
}

type Doc = Awaited<ReturnType<typeof loadDocuments>>[number]

function MoneySection({ docs, pays }: { docs: Doc[]; pays: { amount_minor: number; payment_date: string }[] }) {
  const months: { key: string; label: string; invoiced: number; paid: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i)
    months.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleDateString('en-GB', { month: 'short' }), invoiced: 0, paid: 0 })
  }
  for (const d of docs) {
    if (d.kind !== 'invoice' || ['draft', 'void', 'internal_review'].includes(d.status) || !d.issue_date) continue
    const m = months.find(x => x.key === d.issue_date!.slice(0, 7)); if (m) m.invoiced += d.total
  }
  for (const p of pays) {
    const m = months.find(x => x.key === String(p.payment_date).slice(0, 7)); if (m) m.paid += Number(p.amount_minor) || 0
  }
  const maxMoney = Math.max(1, ...months.flatMap(m => [m.invoiced, m.paid]))
  const hasMoney = months.some(m => m.invoiced || m.paid)
  const sixInvoiced = months.reduce((s, m) => s + m.invoiced, 0)
  const sixPaid = months.reduce((s, m) => s + m.paid, 0)

  return (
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
  )
}

function Bars({ rows, max, note }: { rows: [string, number][]; max?: number; note?: (n: number, i: number) => string }) {
  if (!rows.length) return <p className="ins-none">Not enough data yet.</p>
  const top = max ?? Math.max(1, ...rows.map(r => r[1]))
  return (
    <ul className="ins-bars">
      {rows.map(([label, v], i) => (
        <li key={label}>
          <span className="ins-bars__label" title={label}>{label}</span>
          <span className="ins-bars__track"><span className="ins-bars__bar" style={{ width: `${Math.max((v / top) * 100, v ? 2 : 0)}%` }} /></span>
          <span className="ins-bars__val">{v}{note && note(v, i) ? <small> {note(v, i)}</small> : null}</span>
        </li>
      ))}
    </ul>
  )
}
