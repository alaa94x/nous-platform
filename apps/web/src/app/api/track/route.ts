import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Only events the site actually sends. Anything else is rejected.
const EVENTS = new Set([
  'page_view',
  'page_engaged',
  'contact_click',
  'contact_form_started',
  'contact_form_step',
  'contact_form_error',
  'contact_form_submitted',
  'web_vital',
])

// Crawlers, previews and headless browsers that run JavaScript.
const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|quora link|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|curl|wget|python|node-fetch|axios|go-http/i

const str = (v: unknown, max: number) => (typeof v === 'string' && v.length ? v.slice(0, max) : null)

function country(req: NextRequest): string | null {
  // Cloudflare sits in front of the site and adds the visitor's country.
  const cf = req.headers.get('CF-IPCountry')
  if (cf && /^[A-Z]{2}$/i.test(cf) && cf !== 'XX' && cf !== 'T1') return cf.toUpperCase()
  return null
}

export async function POST(req: NextRequest) {
  try {
    if (BOT_UA.test(req.headers.get('user-agent') ?? '')) return NextResponse.json({ ok: true })

    // sendBeacon posts text/plain, fetch posts JSON: read the text either way.
    const text = await req.text()
    if (text.length > 4000) return NextResponse.json({ ok: false }, { status: 413 })
    const body = JSON.parse(text) as Record<string, unknown>

    const event = body.event
    if (typeof event !== 'string' || !EVENTS.has(event)) {
      return NextResponse.json({ ok: false }, { status: 400 })
    }
    const metadata = body.metadata && typeof body.metadata === 'object' ? body.metadata : null
    if (metadata && JSON.stringify(metadata).length > 2000) {
      return NextResponse.json({ ok: false }, { status: 400 })
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    // Public event ingestion: the anon key is enough (public_insert_analytics policy).
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !key || url.includes('your-project')) return NextResponse.json({ ok: true })

    const device = ['mobile', 'tablet', 'desktop'].includes(body.device as string) ? (body.device as string) : null
    const row = {
      event,
      path: str(body.path, 300),
      metadata,
      session_id: str(body.session_id, 64),
      country: country(req),
      referrer: str(body.referrer, 500),
      device,
    }
    const extra = {
      visitor_id: str(body.visitor_id, 64),
      lang: body.lang === 'ar' ? 'ar' : body.lang === 'en' ? 'en' : null,
    }

    const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
    const { error } = await db.from('analytics_events').insert({ ...row, ...extra })
    // Before migration 021 runs, the new columns don't exist yet: save without them.
    if (error) await db.from('analytics_events').insert(row)
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }
}
