'use client'

import { useEffect, useRef } from 'react'

/**
 * Closes a popover once the page scrolls a little while it is open.
 * Scrolling inside the popover itself (its own list) does not count, and the
 * first moments after opening are ignored, because phones scroll the page
 * when the keyboard comes up for a focused input.
 */
export function useCloseOnScroll(open: boolean, close: () => void, distance = 48) {
  const latest = useRef(close)
  useEffect(() => { latest.current = close })

  useEffect(() => {
    if (!open) return
    const opened = performance.now()
    let start = window.scrollY
    const onScroll = () => {
      if (performance.now() - opened < 450) { start = window.scrollY; return }
      if (Math.abs(window.scrollY - start) > distance) latest.current()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [open, distance])
}
