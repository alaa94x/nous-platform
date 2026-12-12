/* First-party, anonymous analytics. No cookies, no personal data:
   a random visitor id (localStorage), a session id that ends after 30 idle
   minutes, and where the session first came from. */

const VISITOR_KEY = '__nous_vid'
const SESSION_KEY = '__nous_sess'
const LANDING_KEY = '__nous_landing'
const OPT_OUT_KEY = 'nous_notrack'
const SESSION_IDLE_MS = 30 * 60 * 1000

export type Landing = {
  referrer: string | null
  landing_path: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
}

export type Attribution = Landing & { session_id: string; visitor_id: string; is_new_visitor: boolean }

let disabled: boolean | null = null

function isDisabled(): boolean {
  if (disabled !== null) return disabled
  try {
    const params = new URLSearchParams(window.location.search)
    // `?notrack=1` once on your own devices keeps your visits out of the numbers.
    if (params.get('notrack') === '1') localStorage.setItem(OPT_OUT_KEY, '1')
    if (params.get('notrack') === '0') localStorage.removeItem(OPT_OUT_KEY)
    disabled =
      localStorage.getItem(OPT_OUT_KEY) === '1' ||
      navigator.webdriver === true ||
      (/^(localhost|127\.|192\.168\.|10\.)/.test(window.location.hostname) && process.env.NEXT_PUBLIC_TRACK_LOCAL !== '1')
  } catch {
    disabled = false
  }
  return disabled
}

function uuid(): string {
  try { return crypto.randomUUID() } catch { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}` }
}

function getVisitor(): { id: string; isNew: boolean } {
  try {
    let id = localStorage.getItem(VISITOR_KEY)
    const isNew = !id
    if (!id) { id = uuid(); localStorage.setItem(VISITOR_KEY, id) }
    return { id, isNew }
  } catch {
    return { id: '', isNew: true }
  }
}

/* A session lives in localStorage (shared across tabs) and ends after 30 idle
   minutes. Starting a new one records where it came from. */
function getSession(): { id: string; landing: Landing; isNewVisitor: boolean } {
  const now = Date.now()
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null') as { id: string; at: number; newVisitor?: boolean } | null
    const landing = JSON.parse(localStorage.getItem(LANDING_KEY) || 'null') as Landing | null
    if (saved && landing && now - saved.at < SESSION_IDLE_MS) {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ ...saved, at: now }))
      return { id: saved.id, landing, isNewVisitor: !!saved.newVisitor }
    }
    const visitor = getVisitor()
    const fresh = { id: uuid(), at: now, newVisitor: visitor.isNew }
    const next = readLanding()
    localStorage.setItem(SESSION_KEY, JSON.stringify(fresh))
    localStorage.setItem(LANDING_KEY, JSON.stringify(next))
    return { id: fresh.id, landing: next, isNewVisitor: visitor.isNew }
  } catch {
    return { id: '', landing: readLanding(), isNewVisitor: true }
  }
}

function readLanding(): Landing {
  const params = new URLSearchParams(window.location.search)
  let referrer: string | null = document.referrer || null
  try { if (referrer && new URL(referrer).host === window.location.host) referrer = null } catch { /* keep */ }
  const landing: Landing = { referrer, landing_path: window.location.pathname }
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign'] as const) {
    const v = params.get(k)
    if (v) landing[k] = v.slice(0, 100)
  }
  return landing
}

function getDevice(): 'mobile' | 'tablet' | 'desktop' {
  const ua = navigator.userAgent
  if (/iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'tablet'
  if (/Mobi|Android/i.test(ua)) return 'mobile'
  return 'desktop'
}

const lang = (path: string) => (path === '/ar' || path.startsWith('/ar/') ? 'ar' : 'en')

/** Session details to attach to a brief, so the admin can see where it came from. */
export function getAttribution(): Attribution | null {
  if (typeof window === 'undefined') return null
  const s = getSession()
  return { ...s.landing, session_id: s.id, visitor_id: getVisitor().id, is_new_visitor: s.isNewVisitor }
}

export const track = (event: string, props?: Record<string, unknown>, opts?: { beacon?: boolean; path?: string }) => {
  if (typeof window === 'undefined' || isDisabled()) return
  const session = getSession()
  const body = JSON.stringify({
    event,
    path: opts?.path ?? window.location.pathname,
    session_id: session.id,
    visitor_id: getVisitor().id,
    device: getDevice(),
    lang: lang(opts?.path ?? window.location.pathname),
    // Where the session came from rides on every event, so any event can be attributed.
    referrer: session.landing.referrer,
    metadata: {
      ...props,
      ...(session.landing.utm_source ? { utm_source: session.landing.utm_source } : {}),
      ...(session.landing.utm_medium ? { utm_medium: session.landing.utm_medium } : {}),
      ...(session.landing.utm_campaign ? { utm_campaign: session.landing.utm_campaign } : {}),
    },
  })
  if (opts?.beacon && navigator.sendBeacon) {
    navigator.sendBeacon('/api/track', body)
    return
  }
  fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {})
}

export const trackPageView = () => track('page_view', { new_visitor: getSession().isNewVisitor })

/** Which contact channel a link opens, or null if it isn't one. */
export function contactChannel(href: string | null | undefined): 'whatsapp' | 'email' | 'phone' | null {
  if (!href) return null
  if (/wa\.me|whatsapp\.com/i.test(href)) return 'whatsapp'
  if (href.startsWith('mailto:')) return 'email'
  if (href.startsWith('tel:')) return 'phone'
  return null
}
