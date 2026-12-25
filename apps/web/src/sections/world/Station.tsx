import type { CSSProperties, ReactNode } from 'react'
import { ENTER, PACE, stepOf, travelOf, type ShapeName } from '@/components/world/stations'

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
      style={{ '--w-travel': travelOf(shapes.length, !!hands, stepOf(shapes[0])).toFixed(3) } as CSSProperties}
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

  /* You are here: the name is struck through with a marker, from its first letter on. */
  .w-here { position: relative; display: inline-block; isolation: isolate; }
  .w-here::before {
    content: ''; position: absolute; z-index: -1; inset: .04em -.34em; border-radius: var(--n-r-sm);
    background: var(--lime-300); transform: scaleX(0); transform-origin: left; transition: transform .5s cubic-bezier(.16, 1, .3, 1);
  }
  [dir="rtl"] .w-here::before { transform-origin: right; }
  [data-beat][data-on] > .w-sto__where .w-here { color: #0B0819; }
  [data-beat][data-on] > .w-sto__where .w-here::before { transform: none; }

  @media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
    /* The way in: the hero stays where it is, and scrolling goes into the light on his face. */
    ${PIN} .w-gate { height: ${(1 + ENTER) * 100}svh; }
    ${PIN} .w-gate .n-hero {
      position: sticky; top: 0; height: 100svh; min-height: 0; box-sizing: border-box;
      transform-origin: 44% 40%; transform: scale(var(--w-in, 1)); opacity: var(--w-out, 1); will-change: transform, opacity;
    }
    ${PIN} .w-gate [dir="ltr"].n-hero { transform-origin: 56% 40%; }
    ${PIN} .w-gate .n-hero[data-gone] { visibility: hidden; }
    ${PIN} .w-gate .n-hero__copy { opacity: var(--w-copy, 1); }
    ${PIN} .w-st { height: calc((1 + var(--w-travel)) * 100svh); padding-top: 0; }
    ${PIN} .w-st[data-joins] { margin-top: -100svh; }
    /* It has the screen from the middle of the hand-over on. */
    ${PIN} .w-span { inset: ${Math.round(50 - PACE.leave * 50)}svh 0 0; }
    /* A link to a station lands where its first step stands (over the ids' own margin in globals.css). */
    ${PIN} .w-st { scroll-margin-top: -${Math.round((PACE.arrive + PACE.step * 0.2) * 100)}svh !important; }
    ${PIN} .w-stage { position: sticky; top: var(--w-top, 0px); min-height: 100svh; display: grid; pointer-events: none; overflow: clip; }
    /* The copy changes by itself, out first and then in (World.tsx); until that runs, only the first step shows. */
    ${PIN} .w-part:not([data-on]) { opacity: 0; }
    ${PIN} .w-st [data-stand] { will-change: transform, opacity; transition: opacity .16s ease-out, transform .16s ease-out; }
    ${PIN} .w-st [data-stand="here"] { transition: opacity .24s ease-out .08s, transform .32s cubic-bezier(.16, 1, .3, 1) .08s; }
    ${PIN} .w-st[data-on] .w-copy :is(a, button), ${PIN} .w-st[data-on] .w-part[data-on] :is(a, p, h3, li) { pointer-events: auto; }
    ${PIN} .w-st[data-on] .w-part:not([data-on]) :is(a, button, p, h3, li) { pointer-events: none; }
  }
  html[data-world="pictures"] .w-st[data-on] .w-still[data-on] { display: block; }
`
