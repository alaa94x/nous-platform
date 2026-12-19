'use client'

import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import type { FieldMotionMode } from './NameMorph'

interface HeroPortraitProps {
  mode: FieldMotionMode
  rtl: boolean
}

/** The 1983 Soviet stamp of al-Khwarizmi (public domain); only the portrait is used. */
const SOURCE = '/hero/al-khwarizmi-stamp.jpg'
/** Crop of the stamp that holds the turban, face, beard and shoulders. */
const CROP = { x: 105, y: 62, w: 195, h: 278 }
/** Where the light falls, as fractions of the crop. Hero.tsx places its glows at the same points. */
const FACE = { u: 0.44, v: 0.46, r: 0.14 }
const CHEST = { u: 0.26, v: 0.93, r: 0.15 }
const GLYPHS = '01=+*/<>t2'

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
function hash(i: number, j: number) {
  return Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5) % 1
}
function spot(u: number, v: number, c: { u: number; v: number; r: number }) {
  const du = u - c.u
  const dv = v - c.v
  return Math.exp(-(du * du + dv * dv) / (2 * c.r * c.r))
}

/**
 * The hero's portrait: al-Khwarizmi out of focus, a dark figure in blue fog
 * with light on his face, and code symbols surfacing where the light is. A
 * slow scan and the pointer bring more of him out as code. The figure is
 * drawn from the stamp's colours: warm (skin, robe) reads as figure, the
 * blue sky as fog. Still under reduced motion.
 */
export default function HeroPortrait({ mode, rtl }: HeroPortraitProps) {
  const silRef = useRef<HTMLCanvasElement>(null)
  const glyphRef = useRef<HTMLCanvasElement>(null)
  const reduceMotion = useReducedMotion()
  const still = reduceMotion || mode !== 'standard'

  useEffect(() => {
    const sil = silRef.current
    const glyphs = glyphRef.current
    const host = glyphs?.closest('section') as HTMLElement | null
    const sctx = sil?.getContext('2d')
    const gctx = glyphs?.getContext('2d')
    if (!sil || !glyphs || !host || !sctx || !gctx) return

    let fig = new Float32Array(0)
    let lum = new Float32Array(0)
    let ready = false
    let cancelled = false
    let raf = 0
    let visible = true
    let t = 0
    let bw = 0
    let bh = 0
    // strength: 1 while a mouse hovers or a finger is down, then fades out after a touch.
    const pointer = { x: -9999, y: -9999, on: false, strength: 0, touch: false }
    let compact = false
    let font = '600 13px ui-monospace, monospace'
    const isDark = () => document.documentElement.dataset.theme !== 'light'

    const paintSilhouette = () => {
      if (!ready) return
      const dark = isDark()
      const img = sctx.createImageData(CROP.w, CROP.h)
      const [r, g, b] = dark ? [5, 3, 16] : [28, 20, 74]
      const strength = dark ? 1 : 0.6
      for (let n = 0; n < fig.length; n++) {
        img.data[n * 4] = r
        img.data[n * 4 + 1] = g
        img.data[n * 4 + 2] = b
        img.data[n * 4 + 3] = Math.round(fig[n] * strength * 255)
      }
      sctx.putImageData(img, 0, 0)
    }

    const resize = () => {
      const box = glyphs.getBoundingClientRect()
      bw = Math.max(1, Math.floor(box.width))
      bh = Math.max(1, Math.floor(box.height))
      // Phone layout: the copy sits over the chest, so the code stays on the face.
      compact = bw < 520
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      glyphs.width = Math.floor(bw * dpr)
      glyphs.height = Math.floor(bh * dpr)
      gctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const mono = getComputedStyle(document.documentElement).getPropertyValue('--font-space-mono').trim()
      font = `400 ${compact ? 14 : 15}px ${mono || 'ui-monospace'}, ui-monospace, monospace`
    }

    const frame = () => {
      t += 1
      gctx.clearRect(0, 0, bw, bh)
      if (!ready) return
      const dark = isDark()
      const G = compact ? 16 : 17
      if (pointer.on) pointer.strength = 1
      else pointer.strength *= pointer.touch ? 0.965 : 0.85
      const cycle = (t % 520) / 520
      const scanU = rtl ? 1.15 - cycle * 1.3 : cycle * 1.3 - 0.15
      const box = glyphs.getBoundingClientRect()
      const hostBox = host.getBoundingClientRect()
      const px = pointer.x - (box.left - hostBox.left)
      const py = pointer.y - (box.top - hostBox.top)
      gctx.font = font
      gctx.textAlign = 'center'
      gctx.textBaseline = 'middle'

      for (let x = G / 2; x < bw; x += G) {
        for (let y = G / 2; y < bh; y += G) {
          const u = x / bw
          const v = y / bh
          const idx = Math.min(CROP.h - 1, Math.floor(v * CROP.h)) * CROP.w + Math.min(CROP.w - 1, Math.floor(u * CROP.w))
          const f = fig[idx]
          if (f < 0.08) continue
          const face = spot(u, v, FACE)
          const chest = compact ? 0 : spot(u, v, CHEST) * 0.85
          // No scan on phones: there the code breathes in place and answers the finger.
          const lead = compact ? 0 : Math.exp(-((u - scanU) ** 2) / (2 * 0.1 * 0.1))
          const near = pointer.strength > 0.02 ? pointer.strength * Math.max(0, 1 - Math.hypot(x - px, y - py) / (compact ? 110 : 130)) : 0
          const s = f * Math.max(face, chest, near, lead * 0.5)
          const i = Math.round(x / G)
          const j = Math.round(y / G)
          const h = hash(i, j)
          // Each symbol fades in and out on its own slow cycle.
          const breathe = 0.82 + 0.18 * Math.sin(t * 0.018 + h * 6.28)
          if (s * breathe < 0.28 + h * 0.4) continue
          const rate = near > 0.2 ? 0.35 : 0.02
          const ch = GLYPHS[Math.floor(h * GLYPHS.length + t * rate * (0.5 + h)) % GLYPHS.length]
          const warm = face > 0.45 && lum[idx] > 0.35
          const color = dark ? (warm ? '238,250,206' : '204,196,255') : warm ? '30,24,96' : '70,52,170'
          gctx.fillStyle = `rgba(${color},${clamp01(s * breathe * 1.4)})`
          gctx.fillText(ch, x, y)
        }
      }
    }

    const loop = () => {
      if (visible && !document.hidden) frame()
      raf = requestAnimationFrame(loop)
    }

    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      if (cancelled) return
      const off = document.createElement('canvas')
      off.width = CROP.w
      off.height = CROP.h
      const octx = off.getContext('2d', { willReadFrequently: true })
      if (!octx) return
      octx.drawImage(image, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, CROP.w, CROP.h)
      const data = octx.getImageData(0, 0, CROP.w, CROP.h).data
      fig = new Float32Array(CROP.w * CROP.h)
      lum = new Float32Array(CROP.w * CROP.h)
      for (let y = 0; y < CROP.h; y++) {
        for (let x = 0; x < CROP.w; x++) {
          const n = y * CROP.w + x
          const r = data[n * 4]
          const g = data[n * 4 + 1]
          const b = data[n * 4 + 2]
          // Warm pixels are the man, blue ones are the sky behind him.
          const warmth = clamp01((r - b + 6) / 64)
          const du = (x / CROP.w - 0.5) / 0.5
          const dv = (y / CROP.h - 0.46) / 0.6
          const edge = clamp01((1.08 - Math.hypot(du, Math.min(dv, 0.35))) / 0.3)
          // The stamp cuts him off at the chest; give him shoulders that run out of frame.
          const su = (x / CROP.w - 0.5) / 0.62
          const sv = (y / CROP.h - 1.12) / 0.36
          const shoulders = clamp01((1 - Math.hypot(su, sv)) / 0.25)
          fig[n] = Math.max(warmth * edge, shoulders)
          lum[n] = (0.3 * r + 0.59 * g + 0.11 * b) / 255
        }
      }
      ready = true
      paintSilhouette()
      resize()
      frame()
      if (!still && !raf) raf = requestAnimationFrame(loop)
    }
    image.src = SOURCE

    sil.width = CROP.w
    sil.height = CROP.h
    resize()

    const place = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      pointer.x = e.clientX - r.left
      pointer.y = e.clientY - r.top
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        place(e)
        pointer.on = true
        pointer.touch = false
      } else if (pointer.on) place(e)
    }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return
      place(e)
      pointer.on = true
      pointer.touch = true
    }
    const onLeave = () => { pointer.on = false }
    const ro = new ResizeObserver(() => {
      resize()
      if (still) frame()
    })
    ro.observe(glyphs)
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    io.observe(host)
    const themeWatch = new MutationObserver(() => {
      paintSilhouette()
      if (still) frame()
    })
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    if (!still) {
      host.addEventListener('pointermove', onMove)
      host.addEventListener('pointerleave', onLeave)
      host.addEventListener('pointerdown', onDown)
      host.addEventListener('pointerup', onLeave)
      host.addEventListener('pointercancel', onLeave)
    }

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      themeWatch.disconnect()
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      host.removeEventListener('pointerdown', onDown)
      host.removeEventListener('pointerup', onLeave)
      host.removeEventListener('pointercancel', onLeave)
    }
  }, [rtl, still])

  return (
    <div className="n-hero__portrait" aria-hidden="true">
      <canvas ref={silRef} className="n-hero__sil" />
      <span className="n-hero__glow n-hero__glow--face" />
      <span className="n-hero__glow n-hero__glow--chest" />
      <canvas ref={glyphRef} className="n-hero__glyphs" />
    </div>
  )
}
