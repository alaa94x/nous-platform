'use client'

import { useEffect } from 'react'

/**
 * Lands on the section a link from another page asked for (`/#works`). The
 * browser tries before the home page's sections have their height, and stays
 * at the top; this goes there once they do, unless the visitor moved first.
 */
export default function HashLanding() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) return
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
    const timers: number[] = []
    const stop = () => {
      timers.forEach(timer => window.clearTimeout(timer))
      events.forEach(name => window.removeEventListener(name, stop))
    }
    const land = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' })
    // Again once pictures and pinned sections above have settled.
    timers.push(...[60, 500, 1200].map(ms => window.setTimeout(land, ms)))
    timers.push(window.setTimeout(stop, 1300))
    events.forEach(name => window.addEventListener(name, stop, { passive: true }))
    return stop
  }, [])
  return null
}
