import type { gsap as GSAP } from 'gsap'
import type { ScrollTrigger as ST } from 'gsap/ScrollTrigger'
import type { GlyphEngine } from './engine'
import { glyphRegistry } from './registry'
import { settleable, type MomentState } from './settle'
import { heroToGrid } from './formations'

export interface MomentContext {
  engine: GlyphEngine
  gsap: typeof GSAP
  ScrollTrigger: typeof ST
  rtl: boolean
  mobile: boolean
  /** Show or hide the stage canvas. */
  show: (on: boolean) => void
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * Hero to Why Nous. Scrolling the hero away pours the lit symbols off
 * al-Khwarizmi's face in one turning stream, in depth, onto the grid in the
 * next section, where they build its cubes (sections/about/
 * NameToGrid). Follows the scroll, never pinned, and finishes by itself when
 * the visitor stops (settle.ts). Scrolling back runs it in reverse and hands
 * the symbols back to the hero's own canvas.
 */
export function heroToAbout({ engine, gsap, ScrollTrigger, rtl, mobile, show }: MomentContext) {
  const hero = document.getElementById('hero')
  const scene = glyphRegistry.grid?.element
  if (!hero || !scene) return { dispose: () => {}, setMix: (() => {}) as (v: number) => void }
  const span = 0.46
  const spread = 1 - span
  let loaded = false
  let visible = false

  const draw = ({ mix: m, veil }: MomentState) => {
    const fadeIn = smooth(0, 0.035, m)
    glyphRegistry.hero?.setFade(1 - fadeIn)
    // A symbol is on its spot a little before its flight ends; its cube takes over there.
    glyphRegistry.grid?.arrive(m, m >= 1 ? 1 : Math.max(0, (m - span * 0.86) / (1 - span * 0.86)))
    if (m <= 0 || m >= 1) {
      // At rest the hero (or the grid) holds the symbols; the next lift-off takes a fresh snapshot.
      if (m <= 0) loaded = false
      if (visible) { visible = false; engine.clear(); show(false) }
      return
    }
    if (!loaded) {
      const set = heroToGrid(engine.capacity, spread)
      if (!set) return
      engine.load(set.flights, { fontPx: set.fontPx, span, swing: mobile ? 46 : 110, bow: (rtl ? -1 : 1) * (mobile ? 0 : 70), land: mobile ? 0.5 : 0.62 })
      loaded = true
    }
    show(true)
    visible = true
    engine.render(m, fadeIn * veil)
  }

  const link = settleable({
    gsap,
    ScrollTrigger,
    trigger: {
      trigger: hero,
      start: 'top+=40 top',
      // On a tall screen the grid stands in view from the start; the move still gets a stretch of scroll of its own.
      end: () => {
        const box = scene.getBoundingClientRect()
        return Math.max(box.top + window.scrollY + box.height / 2 - window.innerHeight * 0.68, 40 + window.innerHeight * 0.3)
      },
    },
    draw,
    // On phones the stream crosses the copy, so there it steps back while it finishes.
    rest: mobile ? 0.3 : 0.85,
    onRefresh: () => { loaded = false },
    // Still on the hero, the grid not in view yet: the symbols go back to the face.
    // Loaded late, with the grid already on screen and still empty: the symbols come to it then.
    play: () => {
      const box = scene.getBoundingClientRect()
      return box.bottom > window.innerHeight * 0.2 && box.top < window.innerHeight * 0.8
    },
    goal: () => (scene.getBoundingClientRect().top > window.innerHeight * 0.8 ? 0 : 1),
  })
  draw(link.state)

  return {
    dispose: () => {
      link.dispose()
      glyphRegistry.hero?.setFade(1)
      engine.clear()
      show(false)
    },
    /** Debug only: hold the moment at a given progress. */
    setMix: link.hold,
  }
}
