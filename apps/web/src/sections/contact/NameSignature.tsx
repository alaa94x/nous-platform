'use client'

import { useEffect, useMemo, useState } from 'react'
import NameMorph from '@/sections/hero/NameMorph'

const MAX_CHARS = 18

/** Keep the signature short: the whole name if it fits, else the first name. */
function signatureOf(name: string) {
  const clean = name.trim().replace(/\s+/g, ' ')
  if (clean.length <= MAX_CHARS) return clean
  const first = clean.split(' ')[0]
  return first.length <= MAX_CHARS ? first : first.slice(0, MAX_CHARS)
}

/**
 * The visitor's name, written in Nous particles as they type it in the
 * contact form. Before they type, the panel spells Nous; it waits for a
 * short pause in typing so the word does not reshape on every key.
 */
export default function NameSignature({ name, label }: { name: string; label: string }) {
  const [settled, setSettled] = useState(() => signatureOf(name))

  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(signatureOf(name)), 360)
    return () => window.clearTimeout(timer)
  }, [name])

  const words = useMemo(() => (settled ? [settled] : ['نوس', 'NOUS']), [settled])

  return (
    <figure className="n-sign" aria-hidden="true">
      <div className="n-sign__stage">
        <NameMorph words={words} shared={false} hold={3.4} />
      </div>
      <figcaption className="n-sign__label">{label}</figcaption>
      <style>{`
        .n-sign { margin: 0; display: grid; gap: 8px; }
        .n-sign__stage {
          position: relative;
          height: 132px;
          overflow: hidden;
          border-radius: var(--n-r-sm);
          background:
            radial-gradient(ellipse 70% 70% at 50% 50%, rgba(21, 114, 87, .45), transparent 70%),
            var(--n-strong);
        }
        .n-sign__stage .n-name-morph { display: block; width: 100%; height: 100%; touch-action: pan-y; }
        .n-sign__label { font-size: 13px; line-height: 1.5; color: var(--n-muted); }
      `}</style>
    </figure>
  )
}
