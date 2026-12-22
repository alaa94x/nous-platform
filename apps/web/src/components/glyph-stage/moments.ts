import type { gsap as GSAP } from 'gsap'
import type { ScrollTrigger as ST } from 'gsap/ScrollTrigger'
import type { GlyphEngine } from './engine'
import { glyphRegistry } from './registry'
import { settleable, type MomentState } from './settle'
import { heroToWords, barToFrame, frameToBar, frameToDrum, barToField } from './formations'

export interface MomentContext {
  engine: GlyphEngine
  gsap: typeof GSAP
  ScrollTrigger: typeof ST
  rtl: boolean
  mobile: boolean
  /** Show or hide the stage canvas. */
  show: (on: boolean) => void
}

/** The moment whose flights are in the engine now; another must load its own before drawing. */
let owner: object | null = null
/** While a moment finishes by itself it never takes the engine from one that is drawing. */
const yields = (me: object, settling: boolean) => settling && owner !== null && owner !== me

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/**
 * T1, hero to Why Nous. Scrolling the hero away lifts the lit symbols off
 * al-Khwarizmi's face and carries them, in depth, onto the words of the
 * manifesto; each word lights up as its symbols land and dissolve into it.
 * Follows the scroll, never pinned, and finishes
 * by itself when the visitor stops (settle.ts). Scrolling back runs it in reverse and
 * hands the symbols back to the hero's own canvas.
 */
export function heroToManifesto({ engine, gsap, ScrollTrigger, rtl, mobile, show }: MomentContext) {
  const hero = document.getElementById('hero')
  const line = document.querySelector<HTMLElement>('.n-mf')
  if (!hero || !line) return { dispose: () => {}, setMix: (() => {}) as (v: number) => void }
  const words = Array.from(line.querySelectorAll<HTMLElement>('.n-mf__w'))
  const span = 0.42
  const spread = 0.52
  const wordStart = (i: number) => 0.02 + (i / Math.max(1, words.length - 1)) * spread
  const litAt = (i: number) => wordStart(i) + span * 0.8

  line.dataset['stage'] = 'on'
  const me = {}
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

  const draw = ({ mix: m, veil, settling }: MomentState) => {
    lightWords(m)
    const fadeIn = smooth(0, 0.035, m)
    glyphRegistry.hero?.setFade(1 - fadeIn)
    if (m <= 0 || m >= 1) {
      // At rest: the hero (or the words) hold the symbols, and the next lift-off takes a fresh snapshot.
      if (m <= 0) loaded = false
      // Only the moment that owns the engine may hide it: another may already be drawing.
      if (visible) { visible = false; if (owner === me) { owner = null; engine.clear(); show(false) } }
      return
    }
    if (yields(me, settling)) return
    if (!loaded || owner !== me) {
      const set = heroToWords(engine.capacity, rtl, words, wordStart, span)
      if (!set) return
      engine.load(set.flights, { fontPx: set.fontPx, span, depth: mobile ? 180 : 300, swing: mobile ? 36 : 60 })
      loaded = true
      owner = me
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
      endTrigger: line,
      end: 'center 62%',
    },
    draw,
    onRefresh: () => { loaded = false },
    // Still on the hero, the line not in view yet: the symbols go back to the face.
    goal: () => (line.getBoundingClientRect().top > window.innerHeight * 0.85 ? 0 : 1),
  })
  draw(link.state)

  return {
    dispose: () => {
      link.dispose()
      glyphRegistry.hero?.setFade(1)
      delete line.dataset['stage']
      delete line.dataset['marked']
      words.forEach(w => w.style.removeProperty('--lit'))
      owner = null
      engine.clear()
      show(false)
    },
    /** Debug only: hold the moment at a given progress. */
    setMix: link.hold,
  }
}

/**
 * T4, Story to Works. The code T3 built the story frame from lifts off it
 * again and stacks into columns on the strips of the Works drum that face
 * the visitor; each strip's picture draws in from the top as its column
 * lands. Scrolling back returns it to the frame. The drum holds still while this runs. Desktop only: phones keep the
 * CSS rise (Works.tsx), and so does any page where this never starts.
 */
export function storyToWorks({ engine, gsap, ScrollTrigger, rtl, show }: MomentContext) {
  const from = document.getElementById('story-stage')
  const works = document.getElementById('works')
  const stage = works?.querySelector<HTMLElement>('.n-cyl__stage')
  if (!from || !works || !stage || !glyphRegistry.drum) return { dispose: () => {}, setMix: (() => {}) as (v: number) => void }

  const span = 0.4
  const spread = 0.4
  const stripStart = (k: number, n: number) => 0.06 + (n > 1 ? k / (n - 1) : 0) * spread
  works.dataset['stage'] = 'on'
  const me = {}
  let landAt: (number | null)[] | null = null
  let visible = false

  const reveal = (m: number) => {
    // Read each time: the drum re-registers when it re-measures its strips.
    if (m >= 1) { glyphRegistry.drum?.setReveal(null); return }
    const lands = landAt
    glyphRegistry.drum?.setReveal(i => {
      const at = lands?.[i]
      // Strips turned away show once the facing ones are done.
      return at == null ? smooth(0.86, 1, m) : smooth(at - 0.1, at + 0.04, m)
    })
  }

  const draw = ({ mix: m, veil, settling }: MomentState) => {
    glyphRegistry.drum?.hold(m < 1)
    if (m <= 0 || m >= 1) {
      if (m <= 0) landAt = null
      reveal(m)
      if (visible) { visible = false; if (owner === me) { owner = null; engine.clear(); show(false) } }
      return
    }
    if (landAt && yields(me, settling)) { reveal(m); return }
    if (!landAt || owner !== me) {
      const set = frameToDrum(engine.capacity, rtl, from, stripStart, span)
      if (!set) { glyphRegistry.drum?.setReveal(null); return }
      engine.load(set.flights, { fontPx: 14, span, depth: 240, swing: 36 })
      landAt = set.landAt
      owner = me
    }
    reveal(m)
    show(true)
    visible = true
    engine.render(m, smooth(0, 0.05, m) * veil)
  }

  const link = settleable({
    gsap,
    ScrollTrigger,
    trigger: {
      trigger: stage,
      start: 'top 92%',
      end: 'center 52%',
    },
    draw,
    onRefresh: () => { landAt = null },
  })
  draw(link.state)

  return {
    dispose: () => {
      link.dispose()
      glyphRegistry.drum?.hold(false)
      glyphRegistry.drum?.setReveal(null)
      delete works.dataset['stage']
      if (visible && owner === me) { owner = null; engine.clear(); show(false) }
    },
    setMix: link.hold,
  }
}

/**
 * T3, into Story. Build: the symbols pour out of the floating bar and
 * settle into a grid of code over the story frame, which draws in behind
 * them from the top. T4 then carries that code on from the frame to the
 * Works drum. Only when no drum follows (no projects) does a second leg lift
 * the code off the frame and gather it back into the bar. Desktop only.
 */
export function capabilitiesToStory({ engine, gsap, ScrollTrigger, show }: MomentContext) {
  const frame = document.getElementById('story-stage')
  const bar = document.querySelector<HTMLElement>('.n-cmd')
  // Where the drum follows, T4 takes the code on from the frame; otherwise it goes back to the bar.
  const handOn = !!document.querySelector('#works .n-cyl__stage') && !!glyphRegistry.drum
  if (!frame || !bar) return { dispose: () => {}, setMix: (() => {}) as (v: number) => void }

  const span = 0.42
  const rowStart = (v: number) => 0.04 + v * 0.42
  frame.dataset['stage'] = 'on'

  const meBuild = {}
  const meBack = {}
  let buildLoaded = false
  let backLoaded = false
  let visible = false

  const hide = (me: object) => {
    if (visible) { visible = false; if (owner === me) { owner = null; engine.clear(); show(false) } }
  }

  const drawBuild = ({ mix: m, veil, settling }: MomentState) => {
    // The frame draws in behind the rows as they land: top first, like the grid.
    if (m >= 1) frame.style.removeProperty('--reveal')
    else frame.style.setProperty('--reveal', smooth(rowStart(0) + span * 0.85, rowStart(1) + span, m).toFixed(3))
    if (m <= 0 || m >= 1) {
      if (m <= 0) buildLoaded = false
      hide(meBuild)
      return
    }
    if (yields(meBuild, settling)) return
    if (!buildLoaded || owner !== meBuild) {
      const flights = barToFrame(engine.capacity, bar, frame, rowStart)
      engine.load(flights, { fontPx: 14, span, depth: 240, swing: 40, fromFixed: true })
      buildLoaded = true
      owner = meBuild
    }
    show(true)
    visible = true
    engine.render(m, smooth(0, 0.04, m) * veil)
  }

  const drawBack = ({ mix: m, veil, settling }: MomentState) => {
    if (m <= 0 || m >= 1) {
      if (m <= 0) backLoaded = false
      hide(meBack)
      return
    }
    if (yields(meBack, settling)) return
    if (!backLoaded || owner !== meBack) {
      engine.load(frameToBar(engine.capacity, frame, bar), { fontPx: 14, span, depth: 200, swing: 30, toFixed: true })
      backLoaded = true
      owner = meBack
    }
    show(true)
    visible = true
    engine.render(m, veil)
  }

  const build = settleable({
    gsap,
    ScrollTrigger,
    trigger: {
      trigger: frame,
      start: 'top 95%',
      end: 'center 72%',
    },
    draw: drawBuild,
    onRefresh: () => { buildLoaded = false },
  })
  const back = handOn ? null : settleable({
    gsap,
    ScrollTrigger,
    trigger: {
      trigger: frame,
      start: 'bottom 85%',
      end: 'bottom 30%',
    },
    draw: drawBack,
    onRefresh: () => { backLoaded = false },
  })
  drawBuild(build.state)

  return {
    dispose: () => {
      build.dispose()
      back?.dispose()
      frame.style.removeProperty('--reveal')
      delete frame.dataset['stage']
      if (visible && (owner === meBuild || owner === meBack)) { owner = null; engine.clear(); show(false) }
    },
    /** Debug: 0..1 builds the frame, 1..2 carries the code back to the bar. */
    setMix: (v: number) => {
      if (v <= 1) { back?.hold(0); build.hold(v) }
      else { build.hold(1); back?.hold(v - 1) }
    },
  }
}

/**
 * T8, FAQ to Contact. The symbols pour out of the floating bar a last time
 * and trace a field around the contact panel, then dissolve into it as the
 * panel reaches the middle of the screen. The panel's edge takes the accent
 * as the field settles. Runs on phones too, with their smaller budget.
 */
export function intoContact({ engine, gsap, ScrollTrigger, mobile, show }: MomentContext) {
  const panel = document.querySelector<HTMLElement>('#contact .n-cta__panel')
  const bar = document.querySelector<HTMLElement>('.n-cmd')
  if (!panel || !bar) return { dispose: () => {}, setMix: (() => {}) as (v: number) => void }

  const span = 0.42
  const me = {}
  let loaded = false
  let visible = false

  const draw = ({ mix: m, veil, settling }: MomentState) => {
    if (m > 0.9) panel.dataset['settled'] = ''
    else delete panel.dataset['settled']
    if (m <= 0 || m >= 1) {
      if (m <= 0) loaded = false
      if (visible) { visible = false; if (owner === me) { owner = null; engine.clear(); show(false) } }
      return
    }
    if (yields(me, settling)) return
    if (!loaded || owner !== me) {
      const flights = barToField(engine.capacity, bar, panel)
      if (!flights) return
      engine.load(flights, { fontPx: mobile ? 13 : 14, span, depth: mobile ? 160 : 220, swing: mobile ? 28 : 40, fromFixed: true })
      loaded = true
      owner = me
    }
    show(true)
    visible = true
    engine.render(m, veil)
  }

  const link = settleable({
    gsap,
    ScrollTrigger,
    trigger: {
      trigger: panel,
      start: 'top 95%',
      end: 'center 55%',
    },
    draw,
    onRefresh: () => { loaded = false },
  })
  draw(link.state)

  return {
    dispose: () => {
      link.dispose()
      delete panel.dataset['settled']
      if (visible && owner === me) { owner = null; engine.clear(); show(false) }
    },
    setMix: link.hold,
  }
}

export type Moment = ReturnType<typeof heroToManifesto>
