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
 * contact form. It waits for a short pause in typing so the word does not
 * reshape on every key.
 *
 * - `panel`: the Name row of the brief panel; spells Nous until a name is typed.
 * - `strip`: a slim strip under the name field on small screens; it only
 *   opens once there is a name, so the empty form stays compact.
 */
export default function NameSignature({ name, variant }: { name: string; variant: 'panel' | 'strip' }) {
  const [settled, setSettled] = useState(() => signatureOf(name))

  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(signatureOf(name)), 360)
    return () => window.clearTimeout(timer)
  }, [name])

  const words = useMemo(() => (settled ? [settled] : ['نوس', 'NOUS']), [settled])
  if (variant === 'strip' && !settled) return null

  return (
    <div className={`n-sign n-sign--${variant}`} aria-hidden="true">
      <NameMorph words={words} shared={false} hold={3.4} />
      <style>{`
        .n-sign {
          position: relative;
          overflow: hidden;
          border-radius: var(--n-r-sm);
          background:
            radial-gradient(ellipse 70% 70% at 50% 50%, rgba(21, 114, 87, .45), transparent 70%),
            var(--n-strong);
        }
        .n-sign .n-name-morph { display: block; width: 100%; height: 100%; touch-action: pan-y; }
        .n-sign--panel { height: 112px; margin-top: 4px; }
        .n-sign--strip { height: 76px; margin-top: 10px; }
        @media (prefers-reduced-motion: no-preference) {
          .n-sign--strip { animation: n-sign-open .45s var(--ease-out) both; transform-origin: top; }
        }
        @keyframes n-sign-open { from { opacity: 0; transform: scaleY(.6); } to { opacity: 1; transform: none; } }
      `}</style>
    </div>
  )
}
