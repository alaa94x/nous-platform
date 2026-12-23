'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { mountScene, wantsStill } from '@/components/scene/mountScene'
import type { ProjectKind, ProjectScene, ProjectState } from './projectScene'

/** What each service looks like in orbit; the same objects as on the home page. */
const KINDS: Record<string, ProjectKind> = {
  ai: 'chat', 'full-stack': 'laptop', mobile: 'phone', ecommerce: 'shop', cloud: 'cloud', design: 'design', 'not-sure': 'compass',
}

/** The object a service is shown as; anything unknown is a website. */
export const kindOf = (slug: string): ProjectKind => KINDS[slug] ?? 'laptop'

/**
 * The visitor's project, beside the form: a mind that wakes as they answer,
 * their name on the ring under it, and every service they pick in orbit round
 * it. Once sent, the services go into the mind and come out again in order.
 * The words are all in the summary next to it, so the picture is hidden from
 * screen readers. Without WebGL it shows the still pictures of the services.
 */
export default function ProjectStage({ name, slugs, reachable, idea, rtl, calm, focus = null, sent = false, className = '' }: {
  name: string
  slugs: string[]
  /** A valid email is in: light runs round the ring. */
  reachable: boolean
  idea: string
  rtl: boolean
  /** The admin turned motion down: the scene only changes with the answers. */
  calm: boolean
  /** The service the visitor is pointing at, brought to the front. */
  focus?: string | null
  sent?: boolean
  className?: string
}) {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<ProjectScene | null>(null)
  const kinds = [...new Set(slugs.map(slug => kindOf(slug)))]
  const kindKey = kinds.join()
  // Full light at about two sentences.
  const share = Math.min(1, idea.trim().length / 120)
  const words = idea.trim() ? idea.trim().split(/\s+/).length : 0
  const held = focus ? kindOf(focus) : null
  const [initial] = useState<ProjectState>({ name, kinds, reachable, share, words, sent })
  const state = useRef<ProjectState>(initial)

  useEffect(() => {
    state.current = { name, kinds: kindKey ? kindKey.split(',') as ProjectKind[] : [], reachable, share, words, sent }
    scene.current?.tell(state.current)
  }, [name, kindKey, reachable, share, words, sent])

  // Only one that is in orbit can come forward.
  const front = held && kinds.includes(held) ? held : null
  useEffect(() => { scene.current?.focus(front) }, [front])

  useEffect(() => {
    const el = host.current
    if (!el) return
    const still = calm || wantsStill(el)
    const unmount = mountScene({
      host: el,
      still,
      create: async (canvas) => {
        const font = getComputedStyle(document.documentElement).getPropertyValue(rtl ? '--font-alexandria' : '--font-instrument-sans').trim()
        return (await import('./projectScene')).createProject(canvas, { rtl, still, font: `${font || 'system-ui'}, sans-serif` })
      },
      onScene: (made) => { scene.current = made; made?.tell(state.current) },
    })
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || still) return
      const box = el.getBoundingClientRect()
      scene.current?.point(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1)
    }
    const leave = () => scene.current?.point(0, 0)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      unmount()
    }
  }, [rtl, calm])

  const stills = kinds.filter(kind => kind !== 'compass')
  return (
    <div className={`n-proj ${className}`} aria-hidden="true" data-dust="quiet">
      <div ref={host} className="n-proj__scene" />
      <div className="n-proj__stills">
        {stills.map(kind => (
          <span
            key={kind}
            style={{ '--dark': `url(/services/${kind}-dark${rtl ? '-ar' : ''}.webp)`, '--light': `url(/services/${kind}-light${rtl ? '-ar' : ''}.webp)` } as CSSProperties}
          />
        ))}
      </div>
      <style>{`
        .n-proj { position: relative; overflow: hidden; }
        .n-proj__scene { position: absolute; inset: 0; }
        .n-proj__scene canvas { display: block; width: 100%; height: 100%; }
        @media (prefers-reduced-motion: no-preference) { .n-proj__scene canvas { animation: n-proj-in .7s var(--ease-out) both; } }
        @keyframes n-proj-in { from { opacity: 0; } to { opacity: 1; } }
        .n-proj__stills { display: none; }
        .n-proj__scene[data-empty] + .n-proj__stills {
          position: absolute; inset: 0; padding: 20px;
          display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); align-items: center; justify-items: center;
        }
        .n-proj__stills span { width: min(100%, 170px); aspect-ratio: 1; background: var(--light) center / contain no-repeat; }
        [data-theme="dark"] .n-proj__stills span { background-image: var(--dark); }
        .n-proj:has(> .n-proj__scene[data-empty]):has(> .n-proj__stills:empty) { display: none; }
      `}</style>
    </div>
  )
}
