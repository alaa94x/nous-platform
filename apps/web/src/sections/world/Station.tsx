import type { CSSProperties, ReactNode } from 'react'
import { PACE, travelOf, type ShapeName } from '@/components/world/stations'

/**
 * One station of the home page's world. Its height is the scroll its steps
 * need, no more (components/world/stations.ts). `joins` follows another
 * station directly, taking its place on screen instead of scrolling in;
 * `hands` is the other side of that. Without motion it is a plain section.
 */
export default function Station({ id, title, shapes, joins, hands, lang, dir, children }: {
  id: string
  /** The id of its heading. */
  title: string
  /** What stands in the scene at each step. */
  shapes: ShapeName[]
  joins?: boolean
  hands?: boolean
  lang: string
  dir: 'ltr' | 'rtl'
  children: ReactNode
}) {
  return (
    <section
      id={id}
      className="n-section w-st"
      lang={lang}
      dir={dir}
      aria-labelledby={title}
      data-world-station={shapes.join(' ')}
      data-joins={joins || undefined}
      data-hands={hands || undefined}
      data-on=""
      style={{ '--w-travel': travelOf(shapes.length, !!hands).toFixed(3) } as CSSProperties}
    >
      {joins && <span className="w-span" data-section-span="" aria-hidden="true" />}
      <div className="w-stage">{children}</div>
    </section>
  )
}

const PIN = 'html:not([data-world="still"]) .n-page[data-motion="standard"]'

/** Shared by every station; each section adds its own layout. */
export const STATION_CSS = `
  .w-world { position: fixed; inset: 0 0 auto; height: 100lvh; z-index: -1; pointer-events: none; }
  .w-world[data-over] { z-index: var(--z-stage); }
  .w-world canvas { display: block; width: 100vw; height: 100vh; height: 100dvh; }
  .n-page:has(> .w-world) { isolation: isolate; }

  /* The picture's place. The scene draws there; without one, a still does. */
  .w-st { position: relative; }
  .w-span { position: absolute; inset: 0; pointer-events: none; }
  .w-figure { position: relative; }
  .w-still { display: none; }
  .w-st [data-beat][hidden] { display: none; }

  @media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
    ${PIN} .w-st { height: calc((1 + var(--w-travel)) * 100svh); padding-top: 0; }
    ${PIN} .w-st[data-joins] { margin-top: -100svh; }
    /* It has the screen from the middle of the hand-over on. */
    ${PIN} .w-span { inset: ${Math.round(50 - PACE.leave * 50)}svh 0 0; }
    /* A link to a station lands where its first step stands (over the ids' own margin in globals.css). */
    ${PIN} .w-st { scroll-margin-top: -${Math.round((PACE.arrive + PACE.step * 0.2) * 100)}svh !important; }
    ${PIN} .w-stage { position: sticky; top: var(--w-top, 0px); min-height: 100svh; display: grid; pointer-events: none; }
    /* Copy belongs to its step: it comes and goes as a whole, never half way. */
    ${PIN} .w-copy, ${PIN} .w-part { transition: opacity .28s ease, transform .5s var(--ease-out), visibility 0s linear .28s; }
    ${PIN} .w-st:not([data-on]) .w-copy, ${PIN} .w-part:not([data-on]) { opacity: 0; transform: translateY(14px); }
    ${PIN} .w-st[data-on] .w-copy, ${PIN} .w-part[data-on] { transition-delay: .06s, .06s, 0s; }
    ${PIN} .w-st[data-on] .w-copy :is(a, button), ${PIN} .w-st[data-on] .w-part[data-on] :is(a, p, h3, li) { pointer-events: auto; }
    ${PIN} .w-st[data-on] .w-part:not([data-on]) :is(a, p, h3, li) { pointer-events: none; }
  }
  html[data-world="pictures"] .w-still[data-on] { display: block; }
`
