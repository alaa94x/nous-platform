import type { gsap as GSAP } from 'gsap'
import type { ScrollTrigger as ST } from 'gsap/ScrollTrigger'
import type { GlyphEngine } from './engine'
import { glyphRegistry } from './registry'
import { heroToWords } from './formations'

export interface MomentContext {
  engine: GlyphEngine
  gsap: typeof GSAP
  ScrollTrigger: typeof ST
  rtl: boolean
  mobile: boolean
  /** Show or hide the stage canvas. */
  show: (on: boolean) => void
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/**
 * T1, hero to Why Nous. Scrolling the hero away lifts the lit symbols off
 * al-Khwarizmi's face and carries them, in depth, onto the words of the
 * manifesto; each word lights up as its symbols land and dissolve into it.
 * Scrubbed by scroll, never pinned. Scrolling back runs it in reverse and
 * hands the symbols back to the hero's own canvas.
 */
export function heroToManifesto({ engine, gsap, rtl, mobile, show }: MomentContext) {
  const hero = document.getElementById('hero')
  const line = document.querySelector<HTMLElement>('.n-mf')
  if (!hero || !line) return { dispose: () => {}, setMix: (() => {}) as (v: number) => void }
  const words = Array.from(line.querySelectorAll<HTMLElement>('.n-mf__w'))
  const span = 0.42
  const spread = 0.52
  const wordStart = (i: number) => 0.02 + (i / Math.max(1, words.length - 1)) * spread
  const litAt = (i: number) => wordStart(i) + span * 0.8

  line.dataset['stage'] = 'on'
  const state = { mix: 0 }
  let loaded = false
  let visible = false
  let lastLit = -1

  const lightWords = (m: number) => {
    const key = Math.round(m * 400)
    if (key === lastLit) return
    lastLit = key
    words.forEach((w, i) => w.style.setProperty('--lit', clamp01((m - litAt(i)) / 0.08).toFixed(3)))
    if (m > 0.97) line.dataset['marked'] = ''
    else delete line.dataset['marked']
  }

  const draw = () => {
    const m = state.mix
    lightWords(m)
    const fadeIn = smooth(0, 0.035, m)
    glyphRegistry.hero?.setFade(1 - fadeIn)
    if (m <= 0 || m >= 1) {
      // At rest: the hero (or the words) hold the symbols, and the next lift-off takes a fresh snapshot.
      if (m <= 0) loaded = false
      if (visible) { engine.clear(); show(false); visible = false }
      return
    }
    if (!loaded) {
      const set = heroToWords(engine.capacity, rtl, words, wordStart, span)
      if (!set) return
      engine.load(set.flights, { fontPx: set.fontPx, span, depth: mobile ? 180 : 300, swing: mobile ? 36 : 60 })
      loaded = true
    }
    if (!visible) { show(true); visible = true }
    engine.render(m, fadeIn)
  }

  const tween = gsap.to(state, {
    mix: 1,
    ease: 'none',
    onUpdate: draw,
    scrollTrigger: {
      trigger: hero,
      start: 'top+=40 top',
      endTrigger: line,
      end: 'center 62%',
      scrub: 0.6,
      invalidateOnRefresh: true,
      onRefresh: () => { loaded = false },
    },
  })
  draw()

  return {
    dispose: () => {
      tween.scrollTrigger?.kill()
      tween.kill()
      glyphRegistry.hero?.setFade(1)
      delete line.dataset['stage']
      delete line.dataset['marked']
      words.forEach(w => w.style.removeProperty('--lit'))
      engine.clear()
      show(false)
    },
    /** Debug only: hold the moment at a given progress. */
    setMix: (v: number) => { tween.scrollTrigger?.disable(false); state.mix = v; draw() },
  }
}

export type Moment = ReturnType<typeof heroToManifesto>
