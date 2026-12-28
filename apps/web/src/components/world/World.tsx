'use client'

import { useEffect, useRef } from 'react'
import { useScroll } from 'motion/react'
import type { FieldMotionMode } from '@/sections/hero/NameMorph'
import { glyphRegistry } from '@/components/glyph-stage/registry'
import { wantsStill } from '@/components/scene/mountScene'
import type { BeatPlan, WorldMessage, WorldReport, WorldSetup } from './engine'
import { JUMP, chase, spoken, type Pace } from './pace'
import { swingOf } from './path'
import { beatAt, buildTrack, restOf, spanOf, stepOf, type ShapeName, type Station, type Track } from './stations'

interface Spot { section: HTMLElement; stage: HTMLElement; station: Station; first: number }
/** Copy with a place in the depth: the beats between which it stands before the visitor. */
interface Layer { el: HTMLElement; from: number; to: number; ahead: string; past: string }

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
    /** The last beat of the mind, when another station follows it. */
    let mind = -1
    let layers: Layer[] = []
    /** The bars that fill as the beats go by. */
    let bars: Array<{ el: HTMLElement; from: number; to: number; drawn: number }> = []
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
        const slot = section.querySelector<HTMLElement>('[data-next-place]')?.getBoundingClientRect()
        const next = slot?.width ? { x: (slot.left + slot.width / 2) / window.innerWidth, y: (slot.top - s.top - over + slot.height / 2) / tall } : undefined
        shapes.forEach((shape, i) => plans.push({ shape, station: index, next, place: shapes[i - 1] === shape && shape !== 'globe' ? { ...place, size: place.size * 1.16 } : place }))
        const spot = { section, stage, station, first }
        const last = first + shapes.length - 1
        section.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => {
          const own = el.dataset['beat']
          const from = own === undefined ? first : first + Number(own)
          const to = own === undefined ? last : from
          // It comes in from where the visitor turns to, and goes out to where they came from.
          // Over the globe the copy holds its place: it is the ground that moves.
          const aside = (leg: number, way: number) => {
            const swing = swingOf(leg, window.innerWidth <= 900, rtl)
            return `${(swing.x * way * 44).toFixed(1)}px, ${(-swing.y * way * 44).toFixed(1)}px`
          }
          const globe = shapes[0] === 'globe'
          layers.push({
            el, from, to: to === last && !station.hands ? Infinity : to,
            ahead: globe && from > first ? 'none' : `translate(${aside(from - 1, 1)}) scale(.95)`,
            past: globe ? 'none' : `translate(${aside(to, -1)}) scale(1.05)`,
          })
        })
        first += shapes.length
        return [spot]
      })
      mind = spots.find(s => s.station.hands && s.section.dataset['worldStation']?.startsWith('brain'))?.station.steps ?? -1
      track = buildTrack(spots.map(s => s.station))
      bars = []
      for (const { section, first, station } of spots) {
        section.querySelectorAll<HTMLElement>('[data-bar]').forEach((el) => {
          const n = Number(el.dataset['bar'])
          bars.push({ el, from: spanOf(track, first + n).from, to: n + 1 < station.steps ? spanOf(track, first + n + 1).from : spanOf(track, first + n).to, drawn: -1 })
        })
      }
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
    let turn = 0
    /** Turns on the copy that belongs to a beat. It changes by itself, quickly, so that it is never left half there. */
    const say = (beat: number) => {
      if (beat === shown) return
      shown = beat
      for (const { el, from, to, ahead, past } of layers) {
        const on = beat >= from && beat <= to
        el.dataset['stand'] = on ? 'here' : 'off'
        el.style.opacity = on ? '1' : '0'
        el.style.transform = on ? 'none' : beat < from ? ahead : past
      }
      for (const spot of spots) {
        const here = beat >= spot.first && beat < spot.first + spot.station.steps
        spot.section.toggleAttribute('data-on', here)
        if (!here) continue
        spot.section.querySelectorAll<HTMLElement>('[data-beat]').forEach((el) => {
          const on = Number(el.dataset['beat']) === beat - spot.first
          el.toggleAttribute('data-on', on)
          // Only what shows can be tabbed to; the rest stays readable for screen readers.
          el.querySelectorAll<HTMLElement>('button').forEach((b) => { b.tabIndex = on ? 0 : -1 })
          if (el.matches('button')) { if (on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current') }
        })
      }
    }

    // ── The copy and the hero go by the same pace as the scene, on the page's own clock ──
    const here: Pace = { at: 0, speed: 0 }
    let goal = 0
    let pace = 0
    let entered = -1
    const show = () => {
      turn = spoken(turn, here.at)
      // The way out goes through the mind itself: nothing can be read in there, so its copy goes first.
      say(turn === mind && here.at > mind + 0.12 ? mind + 0.5 : turn)
      const k = Math.min(1, here.at)
      if (!hero || k === entered) return
      entered = k
      hero.style.setProperty('--w-in', (1 / (1 - 0.8 * k ** 1.3)).toFixed(4))
      hero.style.setProperty('--w-out', String(Math.max(0, 1 - Math.max(0, k - 0.3) / 0.4)))
      hero.style.setProperty('--w-copy', String(Math.max(0, 1 - k / 0.3)))
      hero.toggleAttribute('data-gone', k > 0.72)
    }
    let clock = 0
    const follow = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - clock) / 1000)
      clock = now
      chase(here, goal, dt)
      show()
      pace = here.at === goal ? 0 : requestAnimationFrame(follow)
    }
    const walk = (beat: number) => {
      if (Math.abs(beat - goal) > JUMP) { here.at = beat; here.speed = 0 }
      goal = beat
      if (!pace) { clock = performance.now() - 16; pace = requestAnimationFrame(follow) }
    }

    /** How full the bars are, straight from the scroll. */
    const fill = (y: number) => {
      for (const b of bars) {
        const full = Math.min(1, Math.max(0, (y - b.from) / Math.max(1, b.to - b.from)))
        if (full === b.drawn) continue
        b.drawn = full
        b.el.style.transform = `scaleX(${full.toFixed(4)})`
      }
    }

    const tell = () => {
      const y = window.scrollY
      fill(y)
      const beat = beatAt(track, y)
      if (beat > 0 && !lifted) lifted = pour()
      else if (beat === 0 && y < 60) lifted = false
      const end = spots[spots.length - 1]
      const lift = end ? Math.max(0, y - end.station.start - end.station.travel) : 0
      walk(beat)
      send?.({ type: 'beat', beat, y, lift })
    }
    const size = () => ({ width: window.innerWidth, height: window.innerHeight, dpr: Math.min(window.devicePixelRatio || 1, window.innerWidth <= 900 ? 1.6 : 1.75) })
    let frame = 0
    const remeasure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => { measure(); send?.({ type: 'size', ...size(), beats: plans }); shown = -1; tell() })
    }
    /** The next one along is a short way; anything further is a cut, not a race through all between. */
    const goTo = (beat: number) => {
      window.scrollTo({ top: restOf(track, beat), behavior: Math.abs(beat - goal) > JUMP ? 'instant' : 'smooth' })
    }
    const onPress = (event: MouseEvent) => {
      const button = (event.target as Element).closest<HTMLElement>('button')
      const spot = button && spots.find(s => s.section.contains(button))
      if (!spot) return
      const to = button.dataset['beat'] ?? button.dataset['go']
      if (to !== undefined) goTo(spot.first + Number(to))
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

      /** The screens of a scene, drawn here where the site's faces are. */
      const paint = async (shape: ShapeName) => {
        const { drawScreens } = await import('./screens')
        const drawn = await drawScreens(shape, rtl, window.innerWidth <= 900)
        const screens = Object.fromEntries(await Promise.all(Object.entries(drawn).map(async ([name, c]) => [name, await createImageBitmap(c as HTMLCanvasElement)] as const)))
        if (!gone) send?.({ type: 'screens', shape, screens }, Object.values(screens))
      }
      const onReport = (r: WorldReport) => {
        if (gone) return
        if (r.type === 'at') {
          // The hero's own symbols give way to the ones that lift off, and take them back.
          glyphRegistry.hero?.setFade(1 - Math.min(1, r.beat / 0.05))
          // Coming off the hero they pass over it; from then on the scene stands behind the copy.
          box.toggleAttribute('data-over', r.beat > 0 && r.beat < 0.94)
        } else if (r.type === 'ready') { lifted = false; tell() }
        else if (r.type === 'screens') void paint(r.shape)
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
    tell()
    const unscroll = scrollY.on('change', tell)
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
      cancelAnimationFrame(frame)
      cancelAnimationFrame(pace)
      for (const { el } of bars) el.style.transform = ''
      for (const { el } of layers) { el.style.transform = ''; el.style.opacity = ''; delete el.dataset['stand'] }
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
