'use client'

import { useEffect, useRef } from 'react'
import { useScroll } from 'motion/react'
import type { FieldMotionMode } from '@/sections/hero/NameMorph'
import { glyphRegistry } from '@/components/glyph-stage/registry'
import { wantsStill } from '@/components/scene/mountScene'
import type { BeatPlan, WorldMessage, WorldReport, WorldSetup } from './engine'
import { FOLLOW, SETTLE } from './pace'
import { swingOf } from './path'
import { beatAt, buildTrack, restOf, stepOf, type ShapeName, type Station, type Track } from './stations'

/** The scroll has stopped once it has been quiet for this long (ms). */
const QUIET = 160
/** Leaving the hero, a stop before this share of the way sends the symbols back to it. */
const RETURN = 0.35

interface Spot { section: HTMLElement; stage: HTMLElement; station: Station; first: number }
/** Copy with a place in the depth: the beats between which it stands before the visitor. */
interface Layer { el: HTMLElement; from: number; to: number; drawn: number; globe: boolean }

/**
 * The home page as one place. A single canvas stands behind every section, and
 * the sections marked [data-world] are its stations: each pins while its steps
 * go by and lets go right after the last (stations.ts). This component reads
 * the scroll, tells the scene where the visitor stands, and turns the matching
 * copy on: [data-beat] by its number within the station.
 *
 * The scene draws in a worker, so it never holds up scrolling or a press, and
 * loads only once the page is up. The copy, links and scroll do not depend on it.
 */
export default function World({ mode, rtl }: { mode: FieldMotionMode; rtl: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const { scrollY } = useScroll()

  useEffect(() => { document.documentElement.dataset['motion'] = mode }, [mode])

  useEffect(() => {
    const box = host.current
    const root = document.documentElement
    if (!box) return
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-world-station]'))
    if (mode !== 'standard' || wantsStill(box) || !sections.length) { root.dataset['world'] = 'still'; return () => { delete root.dataset['world'] } }
    root.dataset['world'] = 'on'

    // ── The page: where the stations are, and what each shows ──
    let spots: Spot[] = []
    let track: Track = []
    let plans: BeatPlan[] = []
    let layers: Layer[] = []
    const hero = document.getElementById('hero')
    const measure = () => {
      let first = 1
      plans = []
      layers = []
      const tall = window.innerHeight
      spots = sections.flatMap((section, index) => {
        const stage = section.querySelector<HTMLElement>('.w-stage')
        const figure = section.querySelector<HTMLElement>('.w-figure')
        if (!stage || !figure) return []
        // Copy taller than the window scrolls to its end first, and pins there.
        const over = Math.max(0, stage.offsetHeight - tall)
        stage.style.setProperty('--w-top', `${-over}px`)
        const top = section.getBoundingClientRect().top + window.scrollY
        const shapes = (section.dataset['worldStation'] ?? '').split(' ') as ShapeName[]
        const station: Station = {
          start: top + over,
          travel: section.offsetHeight - stage.offsetHeight,
          steps: shapes.length,
          hands: section.hasAttribute('data-hands'),
          step: stepOf(shapes[0]),
        }
        const f = figure.getBoundingClientRect()
        const s = stage.getBoundingClientRect()
        const place = {
          x: (f.left + f.width / 2) / window.innerWidth,
          y: (f.top - s.top - over + f.height / 2) / tall,
          size: Math.min(f.height * 0.92, f.width * 0.84) / tall,
        }
        // A second step on the same picture looks at it from closer by.
        shapes.forEach((shape, i) => plans.push({ shape, station: index, place: shapes[i - 1] === shape && shape !== 'globe' ? { ...place, size: place.size * 1.16 } : place }))
        const spot = { section, stage, station, first }
        const last = first + shapes.length - 1
        section.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => {
          // Everything moves towards and past the middle of the window, as seen from there.
          el.style.transform = ''
          const r = el.getBoundingClientRect()
          el.style.transformOrigin = `${window.innerWidth / 2 - r.left}px ${over + tall / 2 - (r.top - s.top)}px`
          const own = el.dataset['beat']
          const from = own === undefined ? first : first + Number(own)
          const to = own === undefined ? last : from
          layers.push({ el, from, to: to === last && !station.hands ? Infinity : to, drawn: NaN, globe: shapes[0] === 'globe' })
        })
        first += shapes.length
        return [spot]
      })
      track = buildTrack(spots.map(s => s.station))
    }

    // ── The scene, once it is there ──
    let send: ((m: WorldMessage, move?: Transferable[]) => void) | null = null
    let stop = () => {}
    let gone = false
    let lifted = false

    const pour = () => {
      const from = glyphRegistry.hero?.snapshot()
      if (!from || !send) return false
      const cells = new Float32Array(from.cells.length * 4)
      from.cells.forEach((c, i) => cells.set([c.x, c.y, c.g, c.a], i * 4))
      send({ type: 'hero', cells, y: window.scrollY, font: from.fontPx }, [cells.buffer])
      return true
    }

    let shown = -1
    let quiet: ReturnType<typeof setTimeout> | undefined
    /** Turns on the copy that belongs to a place on the way; between two stations, none. */
    const say = (at: number) => {
      const near = Math.round(at)
      if (near === shown) {
        const spot = spots.find(s => near >= s.first && near < s.first + s.station.steps)
        spot?.section.toggleAttribute('data-on', Math.abs(at - near) < 0.42 || inside(at, spot))
        return
      }
      shown = near
      for (const spot of spots) {
        const here = near >= spot.first && near < spot.first + spot.station.steps
        spot.section.toggleAttribute('data-on', here && (Math.abs(at - near) < 0.42 || inside(at, spot)))
        if (!here) continue
        spot.section.querySelectorAll<HTMLElement>('[data-beat]').forEach((el) => {
          const on = Number(el.dataset['beat']) === near - spot.first
          el.toggleAttribute('data-on', on)
          if (el.matches('button')) { if (on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current') }
        })
      }
    }
    const inside = (at: number, spot: Spot) => at >= spot.first && at <= spot.first + spot.station.steps - 1

    // ── The copy and the hero go by the same camera as the scene, on the page's own clock ──
    let here = 0
    let goal = 0
    let calm = false
    let pace = 0
    let step = 0
    /** Not the first of its station: it follows another of the same. */
    const own = (l: Layer) => (l.el.dataset['beat'] ?? '0') !== '0'
    const depth = () => {
      for (const l of layers) {
        const d = here < l.from ? here - l.from : here > l.to ? here - l.to : 0
        const near = Math.max(-1, Math.min(1, d))
        if (near === l.drawn) continue
        l.drawn = near
        l.el.style.opacity = String(near < 0 ? Math.max(0, 1 + near / 0.5) ** 1.5 : Math.max(0, 1 - near / 0.34))
        // Seen from the visitor's eye: far off it is small, and it grows ever faster on the way past.
        if (near === 0) { l.el.style.transform = ''; continue }
        // It also slides aside as the visitor turns: out to where they came from, in from where they are going.
        // Over the globe the copy holds its place: it is the ground that moves.
        const swing = l.globe && (near > 0 || own(l)) ? { x: 0, y: 0 } : swingOf(near < 0 ? l.from - 1 : l.to, window.innerWidth <= 900, rtl)
        const k = near < 0 ? -near : -near * 1.5
        l.el.style.transform = `translate(${(swing.x * k * window.innerWidth * 0.42).toFixed(1)}px, ${(-swing.y * k * window.innerHeight * 0.42).toFixed(1)}px) scale(${(near < 0 ? 1 / (1 - near * 1.7) : 1 / Math.max(0.28, 1 - near * 1.9)).toFixed(4)})`
      }
      if (hero && here !== step) {
        step = here
        const k = Math.min(1, here)
        hero.style.setProperty('--w-in', (1 / (1 - 0.8 * k ** 1.3)).toFixed(4))
        hero.style.setProperty('--w-out', String(Math.max(0, 1 - Math.max(0, k - 0.3) / 0.4)))
        hero.style.setProperty('--w-copy', String(Math.max(0, 1 - k / 0.3)))
        hero.toggleAttribute('data-gone', k > 0.72)
      }
    }
    let clock = 0
    const follow = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - clock) / 1000)
      clock = now
      here = Math.abs(goal - here) > 1.7 || Math.abs(goal - here) < 0.0006 ? goal : here + (goal - here) * (1 - Math.exp(-dt / (calm ? SETTLE : FOLLOW)))
      depth()
      pace = here === goal ? 0 : requestAnimationFrame(follow)
    }
    const walk = (beat: number, settle: boolean) => {
      goal = beat
      calm = settle
      if (!pace) { clock = performance.now() - 16; pace = requestAnimationFrame(follow) }
    }

    const tell = (settle: boolean) => {
      const y = window.scrollY
      let beat = beatAt(track, y)
      if (settle) { const part = beat % 1; beat = Math.floor(beat) + (part > (beat < 1 ? RETURN : 0.5) ? 1 : 0) }
      if (beat > 0 && !lifted) lifted = pour()
      else if (beat === 0 && y < 60) lifted = false
      const end = spots[spots.length - 1]
      const lift = end ? Math.max(0, y - end.station.start - end.station.travel) : 0
      say(beat)
      walk(beat, settle)
      send?.({ type: 'beat', beat, settle, y, lift })
    }
    const onScroll = () => {
      tell(false)
      clearTimeout(quiet)
      quiet = setTimeout(() => tell(true), QUIET)
    }

    const size = () => ({ width: window.innerWidth, height: window.innerHeight, dpr: Math.min(window.devicePixelRatio || 1, window.innerWidth <= 900 ? 1.6 : 1.75) })
    let frame = 0
    const remeasure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => { measure(); send?.({ type: 'size', ...size(), beats: plans }); shown = -1; tell(true) })
    }
    const goTo = (spot: Spot, step: number) => window.scrollTo({ top: restOf(track, spot.first + step), behavior: 'smooth' })
    const onPress = (event: MouseEvent) => {
      const button = (event.target as Element).closest<HTMLElement>('button[data-beat]')
      const spot = button && spots.find(s => s.section.contains(button))
      if (spot) goTo(spot, Number(button.dataset['beat']))
    }
    // Tabbing into copy that is not on show brings its step on.
    const onFocus = (event: FocusEvent) => {
      const el = event.target as Element
      const spot = spots.find(s => s.section.contains(el))
      const part = el.closest<HTMLElement>('[data-beat]')
      if (!spot || el.matches('button[data-beat]') || !el.matches(':focus-visible')) return
      const step = part ? Number(part.dataset['beat']) : 0
      if (Math.round(beatAt(track, window.scrollY)) !== spot.first + step) window.scrollTo({ top: restOf(track, spot.first + step), behavior: 'instant' })
    }

    const start = async () => {
      if (gone) return
      const [{ drawAtlas }] = await Promise.all([import('@/components/glyph-stage/atlas'), document.fonts?.ready])
      if (gone) return
      const atlas = drawAtlas()
      const light = () => root.dataset['theme'] === 'light'
      const setup = () => ({ ...size(), cols: atlas.cols, glyphs: atlas.count, phone: window.innerWidth <= 900, rtl, light: light(), beats: plans })
      const canvas = () => { box.querySelector('canvas')?.remove(); const c = document.createElement('canvas'); box.append(c); return c }

      const onReport = (r: WorldReport) => {
        if (gone) return
        if (r.type === 'at') {
          // The hero's own symbols give way to the ones that lift off, and take them back.
          glyphRegistry.hero?.setFade(1 - Math.min(1, r.beat / 0.05))
          // Coming off the hero they pass over it; from then on the scene stands behind the copy.
          box.toggleAttribute('data-over', r.beat > 0 && r.beat < 0.94)
        } else if (r.type === 'ready') { lifted = false; tell(true) }
      }
      /** Without a scene the stations keep their scroll and show pictures. */
      const giveUp = () => { if (gone) return; stop(); send = null; box.replaceChildren(); root.dataset['world'] = 'pictures'; glyphRegistry.hero?.setFade(1) }

      const here = async () => {
        const { createWorld } = await import('./engine')
        if (gone) return
        try {
          const queue: WorldReport[] = []
          let ready = false
          const world = createWorld({ canvas: canvas(), atlas: atlas.canvas, ...setup() } as WorldSetup, (r) => {
            if (r.type === 'failed') giveUp()
            else if (ready) onReport(r)
            else queue.push(r)
          })
          send = m => world.tell(m)
          stop = () => world.dispose()
          ready = true
          queue.forEach(onReport)
        } catch { giveUp() }
      }

      if (typeof Worker === 'undefined' || !('transferControlToOffscreen' in HTMLCanvasElement.prototype)) return here()
      const picture = await createImageBitmap(atlas.canvas)
      if (gone) return
      const worker = new Worker(new URL('./world.worker.ts', import.meta.url), { type: 'module' })
      let up = false
      stop = () => worker.terminate()
      worker.onmessage = ({ data }: MessageEvent<WorldReport>) => {
        if (data.type !== 'failed') { up = true; onReport(data); return }
        // No WebGL inside workers here: the same scene runs on the page.
        stop()
        send = null
        if (up) giveUp()
        else void here()
      }
      worker.onerror = () => { stop(); send = null; if (up) giveUp(); else void here() }
      const off = canvas().transferControlToOffscreen()
      worker.postMessage({ type: 'setup', canvas: off, atlas: picture, ...setup() }, [off, picture])
      send = (m, move) => worker.postMessage(m, move ?? [])
    }

    measure()
    tell(true)
    const unscroll = scrollY.on('change', onScroll)
    const grown = new ResizeObserver(remeasure)
    grown.observe(document.body)
    window.addEventListener('resize', remeasure)
    const themed = new MutationObserver(() => send?.({ type: 'theme', light: root.dataset['theme'] === 'light' }))
    themed.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      send?.({ type: 'pointer', x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1, on: true })
    }
    const onOut = () => send?.({ type: 'pointer', x: 0, y: 0, on: false })
    const onHide = () => send?.({ type: 'run', on: !document.hidden })
    window.addEventListener('pointermove', onMove, { passive: true })
    root.addEventListener('pointerleave', onOut)
    document.addEventListener('visibilitychange', onHide)
    document.addEventListener('click', onPress)
    document.addEventListener('focusin', onFocus)

    // Nothing of the scene loads before the page has: then when idle, or as soon as the visitor sets off.
    let begun = false
    const begin = () => { if (!begun && !gone) { begun = true; void start() } }
    const idle = () => ('requestIdleCallback' in window ? window.requestIdleCallback(begin, { timeout: 1500 }) : setTimeout(begin, 400))
    const early = ['wheel', 'touchmove', 'keydown'] as const
    early.forEach(name => window.addEventListener(name, begin, { once: true, passive: true }))
    if (document.readyState === 'complete') idle()
    else window.addEventListener('load', idle, { once: true })

    return () => {
      gone = true
      clearTimeout(quiet)
      cancelAnimationFrame(frame)
      cancelAnimationFrame(pace)
      for (const { el } of layers) { el.style.transform = ''; el.style.opacity = '' }
      hero?.removeAttribute('data-gone')
      hero?.style.removeProperty('--w-in')
      hero?.style.removeProperty('--w-out')
      hero?.style.removeProperty('--w-copy')
      unscroll()
      grown.disconnect()
      themed.disconnect()
      window.removeEventListener('resize', remeasure)
      window.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onOut)
      document.removeEventListener('visibilitychange', onHide)
      document.removeEventListener('click', onPress)
      document.removeEventListener('focusin', onFocus)
      window.removeEventListener('load', idle)
      early.forEach(name => window.removeEventListener(name, begin))
      stop()
      box.replaceChildren()
      glyphRegistry.hero?.setFade(1)
      delete root.dataset['world']
    }
  }, [mode, rtl, scrollY])

  return <div ref={host} className="w-world" aria-hidden="true" />
}
