import type { SupabaseClient } from '@supabase/supabase-js'

/* Website numbers for the admin, read from the insights_report() function
   (packages/db/migrations/021_analytics_v2.sql). Everything is counted in
   Postgres, in Qatar time. */

export const DAY = 86_400_000
const QATAR_OFFSET = 3 * 3_600_000 // Qatar has no daylight saving

type Num = number | string
type SourceRow = { ref: string | null; utm_source: string | null; utm_campaign: string | null; visitors: Num; sessions: Num; briefs: Num; clicks: Num }

export type Report = {
  totals: { visitors: Num; sessions: Num; page_views: Num; new_visitors: Num; known_new: Num; single_page: Num; click_sessions: Num; brief_sessions: Num; converted: Num; briefs: Num; engaged_seconds: Num }
  daily: { day: string; visitors: Num; converted: Num }[]
  daily_briefs: { day: string; n: Num }[]
  sources: SourceRow[]
  pages: { path: string; views: Num; sessions: Num; seconds: Num; scroll: Num | null; converted: Num; bounced: Num }[]
  form: {
    contact_sessions: Num
    contact_by_device: Record<string, Num>
    started: Num
    submitted: Num
    steps: { field: string; device: string; n: Num }[]
    by_device: { event: string; device: string; n: Num }[]
    errors: Record<string, Num>
  }
  clicks: { channel: string; location: string; n: Num; sessions: Num }[]
  audience: { countries: Record<string, Num>; devices: Record<string, Num>; langs: Record<string, Num>; lang_converted: Record<string, Num>; device_converted: Record<string, Num> }
  vitals: { name: 'LCP' | 'INP' | 'CLS'; path: string; p75: Num; n: Num; poor: Num }[]
  brief_sources: { ref: string | null; utm_source: string | null; utm_campaign: string | null; n: Num }[]
  brief_services: Record<string, Num>
}

export const n = (v: Num | null | undefined) => Number(v ?? 0) || 0
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

export async function getReport(db: SupabaseClient, since: Date, until: Date): Promise<{ report: Report | null; missing: boolean }> {
  const { data, error } = await db.rpc('insights_report', { p_since: since.toISOString(), p_until: until.toISOString() })
  if (error) return { report: null, missing: /insights_report|function|schema cache/i.test(error.message) }
  return { report: data as Report, missing: false }
}

/** Start of today in Qatar, as a real instant. */
export function qatarDayStart(at = Date.now()): Date {
  return new Date(Math.floor((at + QATAR_OFFSET) / DAY) * DAY - QATAR_OFFSET)
}
/** The Qatar calendar day (YYYY-MM-DD) of an instant. */
export function qatarDay(at: number): string {
  return new Date(at + QATAR_OFFSET).toISOString().slice(0, 10)
}

export function countryName(code: string) {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code.toUpperCase()) ?? code } catch { return code }
}

const UTM_NAMES: Record<string, string> = {
  google: 'Google', linkedin: 'LinkedIn', instagram: 'Instagram', ig: 'Instagram', facebook: 'Facebook', fb: 'Facebook',
  x: 'X', twitter: 'X', whatsapp: 'WhatsApp', email: 'Email', newsletter: 'Email', tiktok: 'TikTok', behance: 'Behance', clutch: 'Clutch',
}

/** A readable name for where a visit came from. */
export function sourceLabel(ref: string | null, utmSource?: string | null): string {
  if (utmSource) {
    const k = utmSource.toLowerCase().trim()
    return UTM_NAMES[k] ?? utmSource
  }
  if (!ref) return 'Direct or app'
  const h = ref.toLowerCase().replace(/^www\.|^m\.|^l\./, '')
  if (h.endsWith('nous.qa') || h === 'localhost') return 'Direct or app'
  if (h.includes('google')) return 'Google'
  if (h.includes('bing')) return 'Bing'
  if (h.includes('duckduckgo')) return 'DuckDuckGo'
  if (h.includes('chatgpt') || h.includes('openai')) return 'ChatGPT'
  if (h.includes('perplexity')) return 'Perplexity'
  if (h.includes('claude.ai')) return 'Claude'
  if (h.includes('linkedin') || h === 'lnkd.in') return 'LinkedIn'
  if (h.includes('instagram')) return 'Instagram'
  if (h.includes('facebook') || h === 'fb.com') return 'Facebook'
  if (h === 't.co' || h.includes('twitter') || h === 'x.com') return 'X'
  if (h.includes('whatsapp')) return 'WhatsApp'
  if (h.includes('behance')) return 'Behance'
  if (h.includes('clutch')) return 'Clutch'
  if (h.includes('github')) return 'GitHub'
  return h
}

export type SourceStat = { label: string; campaigns: string[]; visitors: number; sessions: number; briefs: number; clicks: number }

export function groupSources(rows: SourceRow[]): SourceStat[] {
  const map = new Map<string, SourceStat>()
  for (const r of rows) {
    const label = sourceLabel(r.ref, r.utm_source)
    const s = map.get(label) ?? { label, campaigns: [], visitors: 0, sessions: 0, briefs: 0, clicks: 0 }
    s.visitors += n(r.visitors); s.sessions += n(r.sessions); s.briefs += n(r.briefs); s.clicks += n(r.clicks)
    if (r.utm_campaign && !s.campaigns.includes(r.utm_campaign)) s.campaigns.push(r.utm_campaign)
    map.set(label, s)
  }
  return [...map.values()].sort((a, b) => (b.briefs + b.clicks) - (a.briefs + a.clicks) || b.sessions - a.sessions)
}

const titleCase = (slug: string) => slug.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

/** A readable page name, and the kind of page for grouping. */
export function pageLabel(path: string): { label: string; kind: 'Home' | 'Services' | 'Case studies' | 'Contact' | 'Other' } {
  const ar = path === '/ar' || path.startsWith('/ar/')
  const p = ar ? path.slice(3) || '/' : path
  const suffix = ar ? ' (Arabic)' : ''
  if (p === '/') return { label: `Home${suffix}`, kind: 'Home' }
  if (p === '/contact') return { label: `Contact${suffix}`, kind: 'Contact' }
  const svc = p.match(/^\/services\/([^/]+)/)
  if (svc) return { label: `Service: ${titleCase(svc[1]!)}${suffix}`, kind: 'Services' }
  if (p === '/services') return { label: `Services${suffix}`, kind: 'Services' }
  const work = p.match(/^\/work\/([^/]+)/)
  if (work) return { label: `Case study: ${titleCase(work[1]!)}${suffix}`, kind: 'Case studies' }
  return { label: `${p}${suffix}`, kind: 'Other' }
}

export function duration(seconds: number): string {
  if (seconds < 1) return 'none'
  if (seconds < 60) return `${Math.round(seconds)}s`
  const m = Math.floor(seconds / 60), s = Math.round(seconds % 60)
  return s ? `${m}m ${s}s` : `${m}m`
}

export const FORM_STEPS = [
  { key: 'contact', label: 'Opened the contact page' },
  { key: 'started', label: 'Started typing' },
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'services', label: 'Picked services' },
  { key: 'message', label: 'Wrote the idea' },
  { key: 'sent', label: 'Sent the brief' },
] as const

/** Sessions reaching each step of the brief form, for one device or all. */
export function formFunnel(r: Report, device?: string): { key: string; label: string; n: number }[] {
  const f = r.form
  const pick = (rows: { device: string; n: Num }[]) => rows.filter(x => !device || x.device === device).reduce((s, x) => s + n(x.n), 0)
  const step = (field: string) => pick(f.steps.filter(s => s.field === field))
  const evt = (event: string) => pick(f.by_device.filter(s => s.event === event))
  return FORM_STEPS.map(s => ({
    key: s.key,
    label: s.label,
    n: s.key === 'contact' ? (device ? n(f.contact_by_device[device]) : n(f.contact_sessions))
      : s.key === 'started' ? (device ? evt('contact_form_started') : n(f.started))
      : s.key === 'sent' ? (device ? evt('contact_form_submitted') : n(f.submitted))
      : step(s.key),
  }))
}

const FIELD_NAMES: Record<string, string> = { name: 'name', email: 'email', phone: 'phone number', services: 'services', message: 'idea' }

// Google's thresholds for a poor experience (CLS is stored x1000).
export const VITAL_LIMITS = { LCP: { good: 2500, poor: 4000 }, INP: { good: 200, poor: 500 }, CLS: { good: 100, poor: 250 } } as const
export function vitalText(name: 'LCP' | 'INP' | 'CLS', v: number) {
  return name === 'CLS' ? (v / 1000).toFixed(2) : name === 'LCP' ? `${(v / 1000).toFixed(1)}s` : `${Math.round(v)}ms`
}
export function vitalTone(name: 'LCP' | 'INP' | 'CLS', v: number): 'ok' | 'warn' | 'danger' {
  const l = VITAL_LIMITS[name]
  return v <= l.good ? 'ok' : v <= l.poor ? 'warn' : 'danger'
}

export type Finding = { tone: 'ok' | 'warn' | 'danger'; text: string }

/** Plain-language observations worth acting on, most useful first. */
export function findings(r: Report, prev: Report | null, periodLabel: string): Finding[] {
  const out: (Finding & { weight: number })[] = []
  const t = r.totals
  const sessions = n(t.sessions)
  if (sessions < 5) return []

  // Traffic trend
  if (prev) {
    const now = n(t.visitors), before = n(prev.totals.visitors)
    if (before >= 10) {
      const ch = Math.round(((now - before) / before) * 100)
      if (Math.abs(ch) >= 20) out.push({ weight: 40, tone: ch > 0 ? 'ok' : 'warn', text: `Visitors are ${ch > 0 ? 'up' : 'down'} ${Math.abs(ch)}% on the period before (${now} vs ${before}).` })
    }
  }

  // Which sources bring results, and which bring only visits
  const sources = groupSources(r.sources)
  const best = sources.filter(s => s.briefs + s.clicks > 0).sort((a, b) => (b.briefs + b.clicks) - (a.briefs + a.clicks))[0]
  if (best) out.push({ weight: 60, tone: 'ok', text: `${best.label} brings the most people who get in touch: ${best.briefs} brief${best.briefs === 1 ? '' : 's'} and ${best.clicks} message${best.clicks === 1 ? '' : 's'} from ${best.sessions} visits.` })
  const empty = sources.filter(s => s.sessions >= 15 && s.briefs + s.clicks === 0).sort((a, b) => b.sessions - a.sessions)[0]
  if (empty) out.push({ weight: 45, tone: 'warn', text: `${empty.label} sent ${empty.sessions} visits ${periodLabel} but nobody from there got in touch.` })

  // The form step where most people stop
  const funnel = formFunnel(r)
  if (funnel[0]!.n >= 5) {
    const drops = funnel.slice(1).map((s, i) => ({ from: funnel[i]!, to: s, lost: funnel[i]!.n - s.n, rate: pct(funnel[i]!.n - s.n, funnel[i]!.n) }))
      .filter(d => d.from.n >= 3)
      .sort((a, b) => b.lost - a.lost)
    const worst = drops[0]
    if (worst && worst.rate >= 30) out.push({ weight: 55, tone: 'warn', text: `${worst.rate}% of people who reach “${worst.from.label.toLowerCase()}” don’t get to “${worst.to.label.toLowerCase()}”. That is the step to simplify.` })
  }

  // Field that trips people up
  const errs = Object.entries(r.form.errors).map(([k, v]) => [k, n(v)] as const).sort((a, b) => b[1] - a[1])[0]
  if (errs && errs[1] >= 3) out.push({ weight: 35, tone: 'warn', text: `The ${FIELD_NAMES[errs[0]] ?? errs[0]} field stopped ${errs[1]} people from sending the form. Check its wording and validation.` })

  // Phone vs desktop
  const dv = r.audience.devices, dc = r.audience.device_converted
  const mob = n(dv.mobile), desk = n(dv.desktop)
  if (mob >= 10 && desk >= 10) {
    const mr = pct(n(dc.mobile), mob), dr = pct(n(dc.desktop), desk)
    if (Math.abs(mr - dr) >= 3 && (mr === 0 || dr === 0 || Math.max(mr, dr) / Math.max(1, Math.min(mr, dr)) >= 2)) {
      out.push({ weight: 50, tone: 'warn', text: `${mr < dr ? 'Phone' : 'Desktop'} visitors get in touch far less (${Math.min(mr, dr)}% vs ${Math.max(mr, dr)}%). Test the site on ${mr < dr ? 'a phone' : 'a laptop'}.` })
    }
  }

  // Arabic side
  const arS = n(r.audience.langs.ar)
  if (arS >= 8 && n(r.audience.lang_converted.ar) === 0) out.push({ weight: 42, tone: 'warn', text: `${arS} visits to the Arabic pages ${periodLabel} and none got in touch.` })

  // A page that convinces
  const persuasive = r.pages
    .filter(p => n(p.sessions) >= 4 && ['Case studies', 'Services'].includes(pageLabel(p.path).kind))
    .map(p => ({ p, rate: pct(n(p.converted), n(p.sessions)) }))
    .sort((a, b) => b.rate - a.rate)[0]
  if (persuasive && persuasive.rate >= 15) out.push({ weight: 38, tone: 'ok', text: `${persuasive.rate}% of people who open “${pageLabel(persuasive.p.path).label}” end up getting in touch. Link to it more.` })

  // Leaving after one page
  const bounce = pct(n(t.single_page), sessions)
  if (sessions >= 20 && bounce >= 70) out.push({ weight: 30, tone: 'warn', text: `${bounce}% of visits end after one page. The first screen may not make the next step clear.` })

  // Slow pages
  const slow = r.vitals.filter(v => n(v.n) >= 3 && vitalTone(v.name, n(v.p75)) === 'danger').sort((a, b) => n(b.n) - n(a.n))[0]
  if (slow) out.push({ weight: 48, tone: 'danger', text: `${pageLabel(slow.path).label} is slow for real visitors (${slow.name} ${vitalText(slow.name, n(slow.p75))}). Slow pages lose people before they read anything.` })

  // Messages but no briefs
  if (n(t.briefs) === 0 && n(t.click_sessions) > 0) out.push({ weight: 25, tone: 'ok', text: `No briefs ${periodLabel}, but ${n(t.click_sessions)} people opened WhatsApp, email or phone. Check those chats.` })

  return out.sort((a, b) => b.weight - a.weight).slice(0, 5).map(({ tone, text }) => ({ tone, text }))
}
