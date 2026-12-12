'use client'

import { useEffect, useRef } from 'react'

interface ManifestoProps {
  text: string
  /** A phrase inside the text to colour with the logo-mark tint once the words are in. */
  highlight?: string
}

/**
 * The Why Nous line. It is fully readable as soon as it shows: the words
 * rise in quickly in reading order, then the key phrase takes the
 * logo-mark colour to hold the eye. Words are animated whole, never letter by letter,
 * so Arabic keeps its joining. Without JS or with reduced motion the line
 * is simply there, colour included.
 */
export default function Manifesto({ text, highlight }: ManifestoProps) {
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') {
      el.dataset['in'] = 'true'
      return
    }
    // Only hold the words back if the line is still below the fold.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.85) {
      el.dataset['in'] = 'true'
      return
    }
    el.dataset['armed'] = 'true'
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      el.dataset['in'] = 'true'
      observer.disconnect()
    }, { threshold: 0.35 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const words = text.trim().split(/\s+/)
  const target = highlight?.trim().split(/\s+/) ?? []
  const norm = (w: string) => w.toLowerCase().replace(/[.,،؛:!?]/g, '')
  let start = -1
  if (target.length) {
    for (let i = 0; i + target.length <= words.length; i++) {
      if (target.every((w, j) => norm(words[i + j] ?? '') === norm(w))) { start = i; break }
    }
  }
  const end = start + target.length
  const markDelay = `${words.length * 45 + 250}ms`

  const word = (w: string, i: number) => (
    <span key={i} className="n-mf__w" style={{ '--i': i } as React.CSSProperties}>{w}</span>
  )
  const gap = (i: number) => (i < words.length - 1 ? ' ' : '')

  return (
    <p ref={ref} className="n-mf" style={{ '--n': words.length } as React.CSSProperties}>
      {words.map((w, i) => {
        if (i === start) {
          return (
            <span key={`m${i}`}>
              <mark className="n-mf__mark" style={{ '--mark-delay': markDelay } as React.CSSProperties}>
                {words.slice(start, end).map((mw, j) => (
                  <span key={j}>{word(mw, start + j)}{j < end - start - 1 ? ' ' : ''}</span>
                ))}
              </mark>
              {gap(end - 1)}
            </span>
          )
        }
        if (start >= 0 && i > start && i < end) return null
        return <span key={i}>{word(w, i)}{gap(i)}</span>
      })}
    </p>
  )
}
