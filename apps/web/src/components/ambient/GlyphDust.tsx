'use client'

import { useEffect, useRef } from 'react'
import type { FieldMotionMode } from '@/sections/hero/NameMorph'
import { GLYPH_CHARS, GLYPH_INDEX, ALGEBRA, CODE, isArabicDigit } from '@/lib/glyphs'

/** One mote in this many is a symbol; the rest are points of light. */
const SYMBOL_EVERY = 3
const COUNT = { wide: 130, narrow: 48 }
/** Three planes, far to near: how far they follow the scroll, their size, their opacity, and their share of the motes. */
const PLANES = [
  { follow: 0.03, dot: 0.9, font: 12, alpha: 0.24, share: 0.5 },
  { follow: 0.08, dot: 1.3, font: 18, alpha: 0.32, share: 0.35 },
  { follow: 0.17, dot: 1.8, font: 30, alpha: 0.38, share: 0.15 },
] as const
const FRAME = 1000 / 30
/** Motes light up in colour one after another; a symbol also turns from algebra into code as it glows. */
const GLINT = { every: 380, life: 2600, wide: 8, narrow: 4 }
/** A glint never lights up under these, so reading stays easy. */
const COPY = 'p, h1, h2, h3, li, dt, dd, a, button, label, input, textarea'
/** Over a section's own scene the dust drops to this share, so the two never compete. */
const QUIET = 0.2

interface Mote { x: number; y: number; plane: number; symbol: number; drift: number; phase: number }
interface Glint { mote: Mote; at: number; to: number; ink: number }

const rand = (n: number) => Math.abs(Math.sin(n * 127.1 + 11.7) * 43758.5) % 1
const wrap = (v: number, size: number) => ((v % size) + size) % size
const any = (set: string, r: number) => GLYPH_INDEX.get(set[Math.floor(r * set.length)]!) ?? 0

/**
 * The page's living background: one fixed canvas behind every home section,
 * with points and faint symbols drifting as if they had come loose from the
 * hero's light. The planes follow the scroll by different amounts, which is
 * all the depth it needs, and a few at a time light up in colour, the symbols
 * among them turning into code. It rests while the hero covers the screen, thins out over
 * anything marked data-dust="quiet", and is still under reduced motion or any
 * motion mode but the standard one.
 */
export default function GlyphDust({ mode }: { mode: FieldMotionMode }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const hero = document.getElementById('hero')
    const still = mode !== 'standard' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let w = 0
    let h = 0
    let dpr = 1
    let motes: Mote[] = []
    let glints: Glint[] = []
    /** Pictures of every symbol: by ink (0 quiet, 1 and 2 the glints), plane and symbol. */
    let sprites: HTMLCanvasElement[][][] = []
    let inks: string[] = []
    let raf = 0
    let last = 0
    let lastGlint = 0
    let lastScroll = -1
    let cancelled = false
    const scenes = Array.from(document.querySelectorAll<HTMLElement>('[data-dust="quiet"]'))

    /** Every symbol drawn once per plane and ink, so a frame only copies pictures. */
    const paintSprites = () => {
      const light = document.documentElement.dataset['theme'] === 'light'
      inks = light ? ['#4B3FA8', '#5B21D6', '#C2410C'] : ['#CFC8FF', '#BEF668', '#FF9A55']
      const root = getComputedStyle(document.documentElement)
      const mono = root.getPropertyValue('--font-space-mono').trim() || 'ui-monospace'
      const arabic = root.getPropertyValue('--font-ibm-arabic').trim() || 'sans-serif'
      sprites = inks.map(ink => PLANES.map(({ font }) => GLYPH_CHARS.map((ch) => {
        const sprite = document.createElement('canvas')
        const size = Math.ceil(font * 1.8 * dpr)
        sprite.width = size
        sprite.height = size
        const s = sprite.getContext('2d')
        if (s) {
          s.fillStyle = ink
          s.textAlign = 'center'
          s.textBaseline = 'middle'
          s.font = `400 ${font * dpr}px ${isArabicDigit(ch) ? arabic : mono}, sans-serif`
          s.fillText(ch, size / 2, size / 2)
        }
        return sprite
      })))
    }

    const setup = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = w > 960 ? COUNT.wide : COUNT.narrow
      glints = []
      motes = Array.from({ length: count }, (_, n) => {
        const r = rand(n + 1501)
        return {
          x: rand(n + 1),
          y: rand(n + 301),
          plane: r < PLANES[0].share ? 0 : r < PLANES[0].share + PLANES[1].share ? 1 : 2,
          symbol: n % SYMBOL_EVERY === 0 ? any(ALGEBRA + CODE, rand(n + 601)) : -1,
          drift: 2 + rand(n + 901) * 4,
          phase: rand(n + 1201) * 6.28,
        }
      })
      paintSprites()
    }

    const place = (m: Mote, now: number): [number, number] => {
      const t = still ? 0 : now / 1000
      const scroll = still ? 0 : window.scrollY
      return [
        wrap(m.x * w + Math.sin(t * 0.12 + m.phase) * 14, w),
        wrap(m.y * (h + 60) - scroll * PLANES[m.plane]!.follow - t * m.drift, h + 60) - 30,
      ]
    }

    const draw = (now: number) => {
      const t = still ? 0 : now / 1000
      const quiet = scenes.map(el => el.getBoundingClientRect()).filter(r => r.bottom > 0 && r.top < h)
      const veil = (x: number, y: number) => (quiet.some(r => x > r.left && x < r.right && y > r.top && y < r.bottom) ? QUIET : 1)
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = inks[0]!
      const lit = new Set(glints.map(g => g.mote))
      for (const m of motes) {
        if (lit.has(m)) continue
        const plane = PLANES[m.plane]!
        const [x, y] = place(m, now)
        ctx.globalAlpha = plane.alpha * veil(x, y) * (0.72 + 0.28 * Math.sin(t * 0.5 + m.phase))
        if (m.symbol < 0) {
          ctx.beginPath()
          ctx.arc(x, y, plane.dot, 0, 6.2832)
          ctx.fill()
        } else {
          const size = plane.font * 1.8
          ctx.drawImage(sprites[0]![m.plane]![m.symbol]!, x - size / 2, y - size / 2, size, size)
        }
      }
      if (!still) {
        glints = glints.filter(g => now - g.at < GLINT.life)
        for (const g of glints) {
          const k = (now - g.at) / GLINT.life
          const plane = PLANES[g.mote.plane]!
          const [x, y] = place(g.mote, now)
          const glow = Math.sin(Math.PI * k)
          if (g.mote.symbol < 0) {
            ctx.globalAlpha = plane.alpha + (0.95 - plane.alpha) * glow * veil(x, y)
            ctx.fillStyle = inks[glow > 0.12 ? g.ink : 0]!
            ctx.beginPath()
            ctx.arc(x, y, plane.dot * (1 + 1.3 * glow), 0, 6.2832)
            ctx.fill()
            continue
          }
          if (k > 0.5) g.mote.symbol = g.to
          const size = plane.font * 1.8 * (1 + 0.18 * glow)
          const at = [x - size / 2, y - size / 2, size, size] as const
          ctx.globalAlpha = plane.alpha * veil(x, y) * (1 - glow)
          ctx.drawImage(sprites[0]![g.mote.plane]![g.mote.symbol]!, ...at)
          ctx.globalAlpha = 0.9 * veil(x, y) * glow
          ctx.drawImage(sprites[g.ink]![g.mote.plane]![g.mote.symbol]!, ...at)
        }
      }
      ctx.globalAlpha = 1
    }

    const spark = (now: number) => {
      if (now - lastGlint < GLINT.every || glints.length >= (w > 960 ? GLINT.wide : GLINT.narrow)) return
      // Symbols show their colour best, so they take most of the turns.
      const among = Math.random() < 0.6 ? motes.filter(m => m.symbol >= 0) : motes
      const mote = among[Math.floor(Math.random() * among.length)]
      if (!mote || glints.some(g => g.mote === mote)) return
      const [x, y] = place(mote, now)
      if (y < 0 || y > h || document.elementFromPoint(x, y)?.closest(COPY)) return
      lastGlint = now
      const wasCode = mote.symbol >= 0 && CODE.includes(GLYPH_CHARS[mote.symbol]!)
      glints.push({ mote, at: now, to: any(wasCode ? ALGEBRA : CODE, Math.random()), ink: Math.random() < 0.7 ? 1 : 2 })
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const scroll = window.scrollY
      // 30 frames a second at rest; every frame while scrolling, so the planes never stutter.
      if (scroll === lastScroll && now - last < FRAME - 2) return
      if (hero && scroll + h <= hero.offsetTop + hero.offsetHeight) return
      last = now
      lastScroll = scroll
      spark(now)
      draw(now)
    }

    const refresh = () => { if (!cancelled) { setup(); draw(performance.now()) } }
    const ro = new ResizeObserver(refresh)
    ro.observe(canvas)
    const themeWatch = new MutationObserver(() => { paintSprites(); draw(performance.now()) })
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    void document.fonts?.ready.then(refresh)
    // A hidden tab gets no animation frames, so the loop rests by itself there.
    if (!still) raf = requestAnimationFrame(loop)

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      themeWatch.disconnect()
    }
  }, [mode])

  return <canvas ref={ref} className="n-dust" aria-hidden="true" />
}
