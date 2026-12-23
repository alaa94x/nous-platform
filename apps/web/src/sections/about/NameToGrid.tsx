'use client'

import { useEffect, useRef } from 'react'
import { useScroll } from 'motion/react'
import { brainVoxels } from '@/lib/brain-shape'
import { glyphRegistry } from '@/components/glyph-stage/registry'

/** The grid is SIDE x SIDE cubes; USED is the one that stays lit. */
const SIDE = 10
const USED = 64
/** Building the grid: seconds it takes when the scene does it alone, and how long each cube takes, as a share of it. */
const BUILD = 1.1
const POP = 0.16
/** The build's end: the last cube starts at 1 and is in by here. */
const BUILT = 1 + POP
/** Then the story, in seconds: all lit, then dark but one, which rises and breaks up into the mind. */
const DARKEN = 0.4
const RISE = 1.5
const SPLIT = 2.3
const END = 3.9
/** It runs back to its start this much faster. */
const REWIND = 3.4
/** The mind: how wide its small cubes are and how many grid cells one unit of it spans (it is about two units long). */
const EDGE = 0.105
const SPAN = 2.25
/** How far the mind is turned to show its side, and tipped to show its top. */
const FACING = 0.38
const TIPPED = 0.3

type RGB = readonly [number, number, number]
const PALETTE = {
  dark: { lit: [142, 126, 250] as RGB, off: [44, 38, 86] as RGB, used: [190, 246, 104] as RGB },
  light: { lit: [160, 146, 240] as RGB, off: [218, 212, 242] as RGB, used: [96, 38, 214] as RGB },
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const inOut = (t: number) => t * t * (3 - 2 * t)
const out = (t: number) => 1 - (1 - t) ** 3
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const hash = (n: number) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1

/**
 * What the company's name means. The hero's own symbols pour down and build a
 * grid of cubes, all lit: most software works. The lights go out until one is
 * left, the one that gets used, and it rises, breaks into small cubes and
 * gathers again as a mind. The story runs by the clock once the grid stands;
 * scrolling back takes it down again. Without the symbols (no glyph stage, or
 * a jump straight here) the grid builds itself once it is seen and the page has moved. A click
 * tells the story again.
 * Under reduced motion or with motion off, only the last picture shows.
 */
export default function NameToGrid({ rtl, still, replayLabel }: { rtl: boolean; still: boolean; replayLabel: string }) {
  const ref = useRef<HTMLButtonElement>(null)
  const { scrollY } = useScroll()

  useEffect(() => {
    const root = ref.current
    const canvas = root?.querySelector('canvas')
    const ctx = canvas?.getContext('2d')
    if (!root || !canvas || !ctx) return
    const quiet = still || window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || (root.closest<HTMLElement>('.n-page')?.dataset['motion'] ?? 'standard') !== 'standard'

    let w = 0
    let h = 0
    let dpr = 1
    let cell = 0
    let palette = PALETTE.dark
    /** How much of the grid is built, 0 to BUILT. */
    let built = quiet ? BUILT : 0
    /** The scene is building it alone. */
    let alone = false
    /** Where the story is, and whether it is running: back to its start, then on. */
    let clock = quiet ? END : 0
    let story: 'back' | 'on' | null = null
    /** What it does once it is back at its start: tell it again, or stay there. */
    let again = false
    let visible = false
    let raf = 0
    let last = 0
    let cancelled = false
    /** The hero's symbols are on their way or may be; null when nobody brings any. */
    let carried: number | null = null
    /** The pointer, -1..1 from the centre, eased; and the cubes it lit lately. */
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 }
    const touched = new Map<number, number>()
    let hot = -1

    // The far side of the mind is never seen, so its cubes are left out.
    const facing = rtl ? Math.PI + FACING : -FACING
    const voxels = brainVoxels(EDGE).filter(q =>
      q.y * Math.sin(TIPPED) + (-q.x * Math.sin(facing) + q.z * Math.cos(facing)) * Math.cos(TIPPED) > -0.3)
    /** Small cubes along each side of the one that breaks up. */
    const cut = Math.ceil(Math.cbrt(voxels.length))

    // The grid grows from its middle outward, a little unevenly.
    const rank = Array.from({ length: SIDE * SIDE }, (_, i) =>
      0.82 * (Math.hypot((i % SIDE) - (SIDE - 1) / 2, Math.floor(i / SIDE) - (SIDE - 1) / 2) / 6.37) + 0.18 * hash(i + 57))

    const paint = () => { palette = document.documentElement.dataset['theme'] === 'light' ? PALETTE.light : PALETTE.dark }

    const setup = () => {
      w = root.clientWidth
      h = root.clientHeight
      if (!w || !h) return
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      cell = Math.min(w, h * 1.25) * 0.066
      paint()
    }

    const view = (t: number) => {
      const yaw = 0.72 + tilt.x * 0.1
      const pitch = 0.6 - tilt.y * 0.06
      const mind = inOut(clamp01((t - SPLIT) / (END - SPLIT)))
      return { yaw, pitch, cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch), lift: (0.3 + mind * 1.1) * cell }
    }
    const project = (v: ReturnType<typeof view>, x: number, y: number, z: number) => {
      const x1 = x * v.cy + z * v.sy
      const z1 = -x * v.sy + z * v.cy
      const near = y * v.sp + z1 * v.cp
      const s = 1100 / (1100 - near)
      return { x: w / 2 + x1 * s, y: h / 2 + v.lift - (y * v.cp - z1 * v.sp) * s, s, near }
    }
    const spot = (cube: number) => ({
      x: ((cube % SIDE) - (SIDE - 1) / 2) * cell,
      z: (Math.floor(cube / SIDE) - (SIDE - 1) / 2) * cell,
    })

    const drawCubes = (v: ReturnType<typeof view>, t: number, now: number) => {
      const full = cell * 0.37
      const rise = out(clamp01((t - RISE) / (SPLIT - RISE)))
      const mind = clamp01((t - SPLIT) / (END - SPLIT))
      const order = Array.from({ length: SIDE * SIDE }, (_, i) => {
        const at = spot(i)
        return { i, ...at, far: -at.x * v.sy + at.z * v.cy }
      }).sort((a, b) => a.far - b.far)
      const home = spot(USED)
      for (const { i, x, z } of order) {
        const come = clamp01((built - rank[i]!) / POP)
        if (come <= 0) continue
        const used = i === USED
        if (used && mind > 0) continue
        let lit = used ? 1 : 1 - clamp01((t - DARKEN - hash(i + 13) * (RISE - DARKEN - 0.15)) / 0.22)
        const at = touched.get(i)
        if (at !== undefined) {
          const glow = 1 - clamp01((now - at) / 900)
          if (glow <= 0) touched.delete(i)
          else lit = Math.max(lit, glow)
        }
        // The one that is used throws a little of its light on its neighbours.
        const spill = used ? 0 : rise * 0.5 * clamp01(1 - Math.hypot(x - home.x, z - home.z) / (cell * (2.6 + mind * 1.4)))
        const base = palette.off.map((c, k) => mix(mix(c, palette.lit[k]!, lit), palette.used[k]!, used ? rise : spill * (1 - lit)))
        // Each one springs up where its symbols land, bright at first.
        const half = full * out(come)
        if (come < 1) for (let k = 0; k < 3; k++) base[k] = mix(255, base[k]!, 0.45 + 0.55 * come)
        const ground = -half
        const top = half + (used ? rise * cell * 1.5 : 0)
        const bottom = used ? top - half * 2 : ground
        const face = (points: ReadonlyArray<readonly [number, number, number]>, shade: number) => {
          ctx.fillStyle = `rgb(${base.map(c => Math.round(c * shade)).join(',')})`
          ctx.beginPath()
          points.forEach((q, n) => {
            const s = project(v, x + q[0] * half, q[1], z + q[2] * half)
            if (n) ctx.lineTo(s.x, s.y)
            else ctx.moveTo(s.x, s.y)
          })
          ctx.closePath()
          ctx.fill()
        }
        const side = v.sy > 0 ? -1 : 1
        face([[-1, bottom, 1], [1, bottom, 1], [1, top, 1], [-1, top, 1]], 0.72)
        face([[side, bottom, -1], [side, bottom, 1], [side, top, 1], [side, top, -1]], 0.52)
        face([[-1, top, -1], [1, top, -1], [1, top, 1], [-1, top, 1]], 1)
      }
      if (mind > 0) drawMind(v, mind, cell * 1.5)
    }

    /** The cube breaks into small ones, and they gather again as a mind, floating over the grid. */
    const drawMind = (v: ReturnType<typeof view>, k: number, from: number) => {
      const home = spot(USED)
      const all = inOut(k)
      const at = project(v, home.x * (1 - all), mix(from, cell * 3, all), home.z * (1 - all))
      // Its own turn: from the cube's angle to one that shows the side of the mind.
      const yaw = mix(v.yaw, (facing) + tilt.x * 0.35, all)
      const pitch = mix(v.pitch, TIPPED - tilt.y * 0.15, all)
      const cy = Math.cos(yaw)
      const sy = Math.sin(yaw)
      const cp = Math.cos(pitch)
      const sp = Math.sin(pitch)
      const turn = (x: number, y: number, z: number) => {
        const z1 = -x * sy + z * cy
        return [x * cy + z * sy, y * cp - z1 * sp, y * sp + z1 * cp] as const
      }
      const small = (cell * 0.37) / cut
      const unit = SPAN * cell
      const placed = voxels.map((q, i) => {
        const go = inOut(clamp01((k - hash(i + 31) * 0.34) / 0.66))
        // They burst a little apart on the way.
        const loose = Math.sin(Math.PI * go) * cell * 1.1
        const slot = (n: number) => (2 * n + 1 - cut) * small
        const p = turn(
          mix(slot(i % cut), q.x * unit, go) + (hash(i + 3) - 0.5) * loose,
          mix(slot(Math.floor(i / cut) % cut), q.y * unit, go) + (hash(i + 7) - 0.5) * loose,
          mix(slot(Math.floor(i / cut / cut)), q.z * unit, go) + (hash(i + 11) - 0.5) * loose,
        )
        return { p, half: mix(small, EDGE * unit * 0.44, go), tone: mix(1, 0.24 + 0.76 * q.ridge, go) }
      }).sort((a, b) => a.p[2] - b.p[2])
      const axes = [turn(1, 0, 0), turn(0, 1, 0), turn(0, 0, 1)] as const
      const faces = [0, 1, 2].map((n) => {
        const axis = axes[n]!
        const sign = axis[2] < 0 ? -1 : 1
        const a = axes[(n + 1) % 3]!
        const b = axes[(n + 2) % 3]!
        return { sign, axis, a, b, shade: n === 1 ? 1 : n === 2 ? 0.74 : 0.54 }
      })
      // Deep violet has little room to darken, so in the light theme the shade is gentler.
      const least = palette === PALETTE.light ? 0.22 : 0
      const body = palette === PALETTE.light ? palette.used.map(u => mix(u, 255, 0.42 * all)) : palette.used
      for (const { p, half, tone } of placed) {
        // Those further back sit in shade, which gives the whole its roundness.
        const depth = mix(1, 0.62 + 0.38 * clamp01(p[2] / unit / 0.9 + 0.5), all)
        for (const f of faces) {
          const c = least + (1 - least) * f.shade * tone * depth
          ctx.fillStyle = `rgb(${body.map(u => Math.min(255, Math.round(u * c))).join(',')})`
          ctx.beginPath()
          for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
            const x = p[0] + (f.axis[0] * f.sign + f.a[0] * s + f.b[0] * t) * half
            const y = p[1] + (f.axis[1] * f.sign + f.a[1] * s + f.b[1] * t) * half
            ctx.lineTo(at.x + x * at.s, at.y - y * at.s)
          }
          ctx.closePath()
          ctx.fill()
        }
      }
    }

    const draw = (now: number) => {
      if (!w) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      drawCubes(view(clock), clock, now)
    }

    let shown: 'playing' | 'done' | null = null
    const state = (name: 'playing' | 'done' | null) => {
      if (name === shown) return
      shown = name
      delete root.dataset['playing']
      delete root.dataset['done']
      if (name) root.dataset[name] = ''
    }
    const easing = () => Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 0.004
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (alone) {
        built = Math.min(BUILT, built + (dt / BUILD) * BUILT)
        if (built >= BUILT) { alone = false; story = 'on' }
      }
      if (story === 'back') {
        clock = Math.max(0, clock - dt * REWIND)
        if (clock <= 0) story = again ? 'on' : null
      } else if (story === 'on') {
        clock = Math.min(END, clock + dt)
        if (clock >= RISE + 0.1) state('done')
        if (clock >= END) story = null
      }
      tilt.x += (tilt.tx - tilt.x) * (1 - Math.exp(-dt * 6))
      tilt.y += (tilt.ty - tilt.y) * (1 - Math.exp(-dt * 6))
      draw(now)
      raf = visible && (alone || story || touched.size > 0 || easing()) ? requestAnimationFrame(loop) : 0
    }
    const wake = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop) } }
    /** Builds the grid alone, unless the hero's symbols are bringing it. */
    const ready = () => {
      if (quiet || alone || built > 0 || !visible || !w || (carried === null ? glyphRegistry.coming : carried < 1)) return
      // On a tall screen it is in view from the start; it still waits for the visitor to set off.
      if (window.scrollY < 40) return
      alone = true
      // The statement's key phrase waits for the one that gets used (About.tsx).
      state('playing')
      wake()
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = !!entry && entry.intersectionRatio >= 0.4
      if (visible) { ready(); wake() }
    }, { threshold: [0, 0.4] })
    const refresh = () => { if (!cancelled) { setup(); draw(performance.now()); ready() } }
    const ro = new ResizeObserver(refresh)
    const theme = new MutationObserver(() => { if (w) { paint(); draw(performance.now()) } })
    ro.observe(root)
    io.observe(root)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    const target = {
      element: root,
      points: () => {
        const box = root.getBoundingClientRect()
        const v = view(0)
        // Several symbols to a cube, spread over its top.
        return rank.flatMap((when, i) => {
          const at = spot(i)
          return Array.from({ length: 9 }, (_, n) => {
            const q = project(v, at.x + ((n % 3) - 1) * cell * 0.24, cell * 0.37, at.z + (Math.floor(n / 3) - 1) * cell * 0.24)
            return { x: q.x + box.left + window.scrollX, y: q.y + box.top + window.scrollY, when }
          })
        })
      },
      arrive: (m: number, landed: number) => {
        const first = carried === null || carried >= 1
        carried = m
        if (alone || !w) return
        // Arrived with nothing built (a jump down the page): the scene builds it itself, in view.
        if (m >= 1 && first && built <= 0) { ready(); return }
        const next = Math.min(BUILT, Math.max(0, landed * BUILT))
        if (next === built) return
        built = next
        if (built >= BUILT) {
          // The grid stands: the lights start going out.
          again = true
          if (!story) story = 'on'
        } else if (clock > 0) {
          // The symbols are leaving again: the mind folds back into its cube first.
          again = false
          story = 'back'
        }
        // Out of sight, or taken down entirely: nothing left to fold back.
        if (built < BUILT && (!visible || built <= 0)) { clock = 0; story = null }
        state(built <= 0 ? null : 'playing')
        if (story) wake()
        draw(performance.now())
      },
    }
    if (!quiet) glyphRegistry.grid = target
    const offScroll = scrollY.on('change', ready)

    const onMove = (e: PointerEvent) => {
      if (quiet || e.pointerType === 'touch') return
      const box = root.getBoundingClientRect()
      const px = e.clientX - box.left
      const py = e.clientY - box.top
      tilt.tx = (px / w) * 2 - 1
      tilt.ty = (py / h) * 2 - 1
      if (!story) {
        const v = view(clock)
        let best = -1
        let reach = cell * 0.7
        for (let i = 0; i < SIDE * SIDE; i++) {
          const at = spot(i)
          const s = project(v, at.x, cell * 0.37, at.z)
          const far = Math.hypot(s.x - px, s.y - py)
          if (far < reach) { reach = far; best = i }
        }
        if (best !== hot && best >= 0 && best !== USED) touched.set(best, performance.now())
        hot = best
      }
      wake()
    }
    const onLeave = () => { tilt.tx = tilt.ty = 0; hot = -1; wake() }
    const onClick = () => {
      if (quiet || alone || story || built < BUILT) return
      touched.clear()
      again = true
      story = 'back'
      state('playing')
      wake()
    }
    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerleave', onLeave)
    root.addEventListener('click', onClick)

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      offScroll()
      io.disconnect()
      ro.disconnect()
      theme.disconnect()
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onLeave)
      root.removeEventListener('click', onClick)
      if (glyphRegistry.grid === target) glyphRegistry.grid = null
      state(null)
    }
  }, [rtl, still, scrollY])

  return (
    <button ref={ref} type="button" className="n-n2g" data-dust="quiet" aria-label={replayLabel}>
      <canvas aria-hidden="true" />
    </button>
  )
}
