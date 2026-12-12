'use client'

import { useReportWebVitals } from 'next/web-vitals'
import { track } from '@/lib/analytics'

// Only the three Core Web Vitals, tied to the page and session they came from.
const KEEP = new Set(['LCP', 'INP', 'CLS'])

export default function WebVitals() {
  useReportWebVitals(metric => {
    if (!KEEP.has(metric.name)) return
    track('web_vital', {
      name: metric.name,
      // CLS is a unitless score: keep 3 decimals by storing it x1000.
      value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
      rating: metric.rating,
    }, { beacon: true })
  })
  return null
}
