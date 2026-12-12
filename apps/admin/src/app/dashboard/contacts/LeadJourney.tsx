'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { countryName, duration, pageLabel, sourceLabel } from '@/lib/web-insights'
import { formatDate } from '@/components/ui'

type Journey = {
  tracked: boolean
  referrer: string | null
  landing_path: string | null
  utm_source: string | null
  utm_campaign: string | null
  visits: number
  first_seen: string | null
  country: string | null
  device: string | null
  seconds: number
  pages: { path: string; n: number }[]
}

const DEVICE: Record<string, string> = { mobile: 'phone', desktop: 'computer', tablet: 'tablet' }

/** How a lead found the site and what they looked at before sending the brief. */
export default function LeadJourney({ id }: { id: string }) {
  const [j, setJ] = useState<Journey | null | 'none'>(null)

  useEffect(() => {
    let live = true
    setJ(null)
    supabase.rpc('lead_journey', { p_contact: id }).then(({ data, error }) => {
      if (!live) return
      setJ(error || !data || !(data as Journey).tracked ? 'none' : (data as Journey))
    })
    return () => { live = false }
  }, [id])

  if (j === null) return null
  if (j === 'none') {
    return (
      <section className="lead__msg">
        <h3>How they found you</h3>
        <p className="lead__none">Not recorded. This brief was sent before source tracking, or from a browser that blocks it.</p>
      </section>
    )
  }

  const source = sourceLabel(j.referrer ? j.referrer.replace(/^[a-z]+:\/\//, '').split('/')[0]! : null, j.utm_source)
  const bits = [
    j.visits > 1 ? `${j.visits} visits` : 'First visit',
    j.seconds > 0 ? `${duration(j.seconds)} on the site` : null,
    j.device ? `on a ${DEVICE[j.device] ?? j.device}` : null,
    j.country ? `in ${countryName(j.country)}` : null,
  ].filter(Boolean)

  return (
    <section className="lead__msg">
      <h3>How they found you</h3>
      <p>
        Came from <strong>{source}</strong>{j.utm_campaign ? ` (campaign: ${j.utm_campaign})` : ''}
        {j.landing_path ? <>, landed on <strong>{pageLabel(j.landing_path).label}</strong></> : ''}.
        {' '}{bits.join(', ')}{j.visits > 1 && j.first_seen ? `, first seen ${formatDate(j.first_seen)}` : ''}.
      </p>
      {j.pages.length > 0 && (
        <p className="lead__pages">Looked at: {j.pages.map(p => pageLabel(p.path).label + (p.n > 1 ? ` (${p.n}x)` : '')).join(', ')}</p>
      )}
    </section>
  )
}
