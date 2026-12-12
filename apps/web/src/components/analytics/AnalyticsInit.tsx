'use client'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { contactChannel, track, trackPageView } from '@/lib/analytics'

/* Records every page view (including in-app navigation), how long each page
   was actually looked at and how far it was scrolled, and clicks on
   WhatsApp, email and phone links anywhere on the site. */

function where(el: Element): string {
  const host = el.closest('[data-track-location],footer,header,nav,section[id],main')
  if (!host) return 'page'
  return host.getAttribute('data-track-location') || host.id || host.tagName.toLowerCase()
}

export default function AnalyticsInit() {
  const pathname = usePathname()
  const page = useRef({ path: '', visibleMs: 0, since: 0, maxScroll: 0, reportedMs: 0 })

  // Flush the engagement of the page being left.
  const flush = useRef(() => {})
  flush.current = () => {
    const p = page.current
    if (!p.path) return
    const visible = p.visibleMs + (p.since ? Date.now() - p.since : 0)
    // Only the time not reported yet, so leaving and coming back never double-counts.
    const fresh = visible - p.reportedMs
    if (fresh < 1000) return
    p.reportedMs = visible
    track('page_engaged', { seconds: Math.round(fresh / 1000), scroll: p.maxScroll }, { beacon: true, path: p.path })
  }

  useEffect(() => {
    flush.current()
    page.current = { path: pathname, visibleMs: 0, since: document.visibilityState === 'visible' ? Date.now() : 0, maxScroll: 0, reportedMs: 0 }
    trackPageView()
  }, [pathname])

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement
      const room = doc.scrollHeight - window.innerHeight
      const pct = room > 0 ? Math.min(100, Math.round((window.scrollY / room) * 100)) : 100
      if (pct > page.current.maxScroll) page.current.maxScroll = pct
    }
    const onVisibility = () => {
      const p = page.current
      if (document.visibilityState === 'hidden') {
        if (p.since) { p.visibleMs += Date.now() - p.since; p.since = 0 }
        flush.current()
      } else {
        // Coming back to the tab: keep counting for the same page.
        p.since = Date.now()
      }
    }
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      const channel = contactChannel(a.getAttribute('href'))
      if (channel) track('contact_click', { channel, location: where(a) }, { beacon: true })
    }
    const onHide = () => flush.current()
    // Passive scroll position sampling only: no state updates, no re-renders.
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('click', onClick, { capture: true })
    window.addEventListener('pagehide', onHide)
    return () => {
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('click', onClick, { capture: true })
      window.removeEventListener('pagehide', onHide)
    }
  }, [])

  return null
}
