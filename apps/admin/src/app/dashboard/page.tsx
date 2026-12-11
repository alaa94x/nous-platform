import Link from 'next/link'
import {
  ArrowRight, BellRinging, CheckCircle, FileText, Flag, Receipt, Tray,
} from '@phosphor-icons/react/dist/ssr'
import { getToday, money, type Attention } from '@/lib/insights'
import './today.css'

export const dynamic = 'force-dynamic'

const ICONS = { lead: Tray, invoice: Receipt, quote: FileText, reminder: BellRinging, milestone: Flag }

function change(now: number, prev: number): { text: string; trend?: 'up' | 'down' } {
  if (prev === 0 && now === 0) return { text: 'No activity yet this week' }
  if (prev === 0) return { text: 'First activity in two weeks', trend: 'up' }
  const pct = Math.round(((now - prev) / prev) * 100)
  if (pct === 0) return { text: 'Same as last week' }
  return pct > 0 ? { text: `Up ${pct}% on last week`, trend: 'up' } : { text: `Down ${-pct}% on last week`, trend: 'down' }
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Qatar' }).format(new Date()))
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default async function TodayPage() {
  const d = await getToday()
  const visitors = change(d.web.visitors, d.web.visitorsPrev)
  const conversion = d.web.started > 0 ? Math.round((d.web.sent / d.web.started) * 100) : null
  const urgent = d.attention.filter(a => a.tone === 'danger').length
  const dateLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Qatar' }).format(new Date())

  const summary = d.attention.length === 0
    ? 'Nothing is waiting on you. A good day to update the website or follow up old clients.'
    : `${d.attention.length} thing${d.attention.length === 1 ? '' : 's'} need${d.attention.length === 1 ? 's' : ''} you${urgent ? `, ${urgent} of them urgent` : ''}.`

  return (
    <div className="ui-page today">
      <header className="ui-page__head">
        <div>
          <p className="today__date">{dateLabel}</p>
          <h1 className="ui-page__title">{greeting()}</h1>
          <p className="ui-page__sub">{summary}</p>
        </div>
      </header>

      <div className="today__grid">
        {/* Needs your attention */}
        <section className="ui-card today__attention" aria-labelledby="att-title">
          <div className="ui-card__head">
            <h2 id="att-title" className="ui-card__title">Needs your attention</h2>
            {d.attention.length > 0 && <span className="ui-badge">{d.attention.length}</span>}
          </div>
          {d.attention.length === 0 ? (
            <div className="ui-empty">
              <span className="ui-empty__icon"><CheckCircle size={24} weight="fill" /></span>
              <p className="ui-empty__title">All clear</p>
              <p className="ui-empty__text">New briefs, late invoices, quotes waiting for an answer and reminders will show up here.</p>
            </div>
          ) : (
            <ul className="att">
              {d.attention.slice(0, 8).map(a => <AttentionRow key={a.key} a={a} />)}
            </ul>
          )}
          {d.attention.length > 8 && <p className="att__more">And {d.attention.length - 8} more. Open Leads or Documents to see everything.</p>}
        </section>

        {/* Money */}
        <section className="ui-card today__money" aria-labelledby="money-title">
          <div className="ui-card__head">
            <h2 id="money-title" className="ui-card__title">Money</h2>
            <Link href="/dashboard/documents" className="today__link">Documents <ArrowRight size={14} /></Link>
          </div>
          {d.money.hasData ? (
            <div className="money">
              <div className="money__main">
                <span className="ui-stat__label">Owed to you</span>
                <span className="money__big">{money(d.money.owed, d.money.currency)}</span>
                <span className={`ui-stat__note${d.money.overdue > 0 ? ' ui-stat__note--down' : ''}`}>
                  {d.money.overdue > 0 ? `${money(d.money.overdue, d.money.currency)} of it is late (${d.money.overdueCount} invoice${d.money.overdueCount === 1 ? '' : 's'})` : 'Nothing is late'}
                </span>
              </div>
              <div className="money__row">
                <div>
                  <span className="ui-stat__label">Paid this month</span>
                  <strong>{money(d.money.paidThisMonth, d.money.currency)}</strong>
                  <small>Last month {money(d.money.paidLastMonth, d.money.currency)}</small>
                </div>
                <div>
                  <span className="ui-stat__label">Quotes waiting</span>
                  <strong>{money(d.money.quotesOpen, d.money.currency)}</strong>
                  <small>{d.money.quotesOpenCount} open quote{d.money.quotesOpenCount === 1 ? '' : 's'}</small>
                </div>
              </div>
            </div>
          ) : (
            <div className="ui-empty">
              <span className="ui-empty__icon"><Receipt size={24} /></span>
              <p className="ui-empty__title">No invoices yet</p>
              <p className="ui-empty__text">Send your first quote or invoice and this card will track what you are owed.</p>
              <Link href="/dashboard/documents" className="ui-btn ui-btn--secondary ui-btn--sm">New quote</Link>
            </div>
          )}
        </section>
      </div>

      {/* Website this week */}
      <section className="ui-card" aria-labelledby="web-title">
        <div className="ui-card__head">
          <h2 id="web-title" className="ui-card__title">Website this week</h2>
          <a href="/dashboard/analytics" className="today__link">Insights <ArrowRight size={14} /></a>
        </div>
        <div className="web">
          <div className="ui-stat">
            <span className="ui-stat__label">Visitors</span>
            <span className="ui-stat__value">{d.web.visitors}</span>
            <span className={`ui-stat__note${visitors.trend ? ` ui-stat__note--${visitors.trend}` : ''}`}>{visitors.text}</span>
          </div>
          <div className="ui-stat">
            <span className="ui-stat__label">Briefs sent</span>
            <span className="ui-stat__value">{d.web.sent}</span>
            <span className="ui-stat__note">
              {conversion !== null ? `${conversion}% of the ${d.web.started} who started the form` : d.web.sent > 0 ? 'From the contact page' : 'None this week yet'}
            </span>
          </div>
          <div className="ui-stat">
            <span className="ui-stat__label">Most asked for</span>
            <span className="ui-stat__value ui-stat__value--text">{d.web.topService ?? 'Not enough data'}</span>
            <span className="ui-stat__note">From recent briefs</span>
          </div>
          <div className="ui-stat">
            <span className="ui-stat__label">Top country</span>
            <span className="ui-stat__value ui-stat__value--text">{d.web.topCountry ? countryName(d.web.topCountry) : 'Not enough data'}</span>
            <span className="ui-stat__note">{d.web.topPage ? `Most viewed page: ${d.web.topPage}` : 'Where visitors come from'}</span>
          </div>
        </div>
      </section>

    </div>
  )
}

function AttentionRow({ a }: { a: Attention }) {
  const Icon = ICONS[a.kind]
  return (
    <li>
      <a href={a.href} className={`att__row att__row--${a.tone}`}>
        <span className="att__icon"><Icon size={18} aria-hidden="true" /></span>
        <span className="att__text">
          <strong>{a.title}</strong>
          <small>{a.detail}</small>
        </span>
        <ArrowRight size={16} className="att__go" aria-hidden="true" />
      </a>
    </li>
  )
}

function countryName(code: string) {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code.toUpperCase()) ?? code } catch { return code }
}
