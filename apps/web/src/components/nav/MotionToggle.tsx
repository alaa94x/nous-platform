'use client'

import { useSyncExternalStore } from 'react'
import { Pause, Play } from '@phosphor-icons/react'
import type { Locale } from '@/i18n/config'

// Stops everything that moves on its own (WCAG 2.2.2). Paused, the page takes the same
// still path as the system's "reduce motion" setting: the script in RootDocument answers
// that query with "reduce" and globals.css stops the CSS animations. The reload is what
// lets every canvas and timer start again in the right state.
const paused = () => document.documentElement.hasAttribute('data-motion-paused')
const never = () => () => {}

function toggle() {
  try {
    if (paused()) localStorage.removeItem('nous-motion')
    else localStorage.setItem('nous-motion', 'paused')
  } catch { return }
  window.location.reload()
}

export default function MotionToggle({ locale, className = '' }: { locale: Locale; className?: string }) {
  const isPaused = useSyncExternalStore(never, paused, () => false)
  const label = locale === 'ar'
    ? (isPaused ? 'تشغيل الحركة' : 'إيقاف الحركة')
    : (isPaused ? 'Play motion' : 'Pause motion')
  const Icon = isPaused ? Play : Pause
  return (
    <button type="button" className={`n-motion ${className}`} aria-label={label} title={label} onClick={toggle}>
      <Icon size={16} weight="fill" aria-hidden="true" />
    </button>
  )
}
