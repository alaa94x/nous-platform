'use client'

import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import type { FieldMotionMode } from './NameMorph'
import { ALGEBRA, BRIDGE, CODE, GLYPH_INDEX, isArabicDigit } from '@/lib/glyphs'
import { buildFolds, CLOTH, turnOffset } from './turbanFolds'
import { glyphRegistry, type GlyphCell } from '@/components/glyph-stage/registry'

interface HeroPortraitProps {
  mode: FieldMotionMode
  rtl: boolean
}

/** The 1983 Soviet stamp of al-Khwarizmi (public domain); only the portrait is used. */
const SOURCE = '/hero/al-khwarizmi-stamp.jpg'
/** Crop of the stamp that holds the turban, face, beard and shoulders. */
const CROP = { x: 105, y: 62, w: 195, h: 278 }
/**
 * The figure is drawn in a larger frame than the stamp: the head sits in its
 * upper part and a three-quarter body runs under it, its back sloping to the
 * bottom far corner, so he fills the hero and runs out of it at the bottom.
 */
const FW = 380
const FH = 440
const OX = 80
const OY = 14
/**
 * Where the light falls, as fractions of the frame (left to right; mirrored in
 * Arabic). Hero.tsx places its glows at the same points.
 */
const FACE = { u: 0.436, v: 0.3225, r: 0.08 }
const SHOULDER = { u: 0.27, v: 0.71, r: 0.09 }
/**
 * The symbols tell his story outward from the face: at the centre his own work
 * (the Hindu-Arabic numerals he carried west, and the algebra of al-jabr), then
 * the signs that algebra and code share, and at the edges the code it became.
 */

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
function hash(i: number, j: number) {
  return Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5) % 1
}
/** Box blur of a w x h field, horizontal then vertical. */
function boxBlur(src: Float32Array, w: number, h: number, r: number) {
  const tmp = new Float32Array(src.length)
  const out = new Float32Array(src.length)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0
      let n = 0
      for (let k = -r; k <= r; k++) {
        const xx = x + k
        if (xx < 0 || xx >= w) continue
        sum += src[y * w + xx]
        n++
      }
      tmp[y * w + x] = sum / n
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0
      let n = 0
      for (let k = -r; k <= r; k++) {
        const yy = y + k
        if (yy < 0 || yy >= h) continue
        sum += tmp[yy * w + x]
        n++
      }
      out[y * w + x] = sum / n
    }
  }
  return out
}
const clampTurn = (v: number) => Math.max(-1, Math.min(1, v))
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
/** Where the head is: features (detail layer, code) show only here. */
const HEAD = { u: 0.457, v: 0.284, r: 0.12 }
/** The warm light painted into the figure itself, a little wider than the glow. */
const FACE_LIGHT = { u: 0.442, v: 0.31, r: 0.085 }
/** A soft ellipse in frame fractions: 1 inside, falling to 0 over the edge. */
function blob(u: number, v: number, cu: number, cv: number, ru: number, rv: number, soft = 0.25) {
  return clamp01((1 - Math.hypot((u - cu) / ru, (v - cv) / rv)) / soft)
}
/** The body under the stamp's head: neck, near shoulder, chest and a back that slopes away. */
function body(u: number, v: number) {
  const neck = blob(u, v, 0.47, 0.6, 0.13, 0.12)
  const near = blob(u, v, 0.3, 0.8, 0.25, 0.2)
  const chest = blob(u, v, 0.56, 0.92, 0.34, 0.3)
  // The back: a band from behind his head to past the bottom far corner, widening as it goes.
  const ax = 0.6
  const ay = 0.48
  const bx = 1.08
  const by = 1.04
  const t = clamp01(((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))
  const d = Math.hypot(u - (ax + (bx - ax) * t), v - (ay + (by - ay) * t))
  const back = clamp01((0.1 + 0.14 * t - d) / 0.06)
  return Math.max(neck, near, chest, back)
}

/** Where the turban and its tail are, 0..1 over the frame, softened at the edge. */
function clothMask(rtl: boolean) {
  const mask = new Float32Array(FW * FH)
  const off = document.createElement('canvas')
  off.width = FW
  off.height = FH
  const ctx = off.getContext('2d', { willReadFrequently: true })
  if (!ctx) return mask
  if (rtl) ctx.setTransform(-1, 0, 0, 1, FW, 0)
  for (const outline of CLOTH) {
    ctx.beginPath()
    for (const [x, y] of outline) ctx.lineTo(x + OX, y + OY)
    ctx.fill()
  }
  const data = ctx.getImageData(0, 0, FW, FH).data
  for (let n = 0; n < mask.length; n++) {
    // The tail sinks into the robe instead of ending on its cut edge.
    const v = Math.floor(n / FW) / FH
    mask[n] = (data[n * 4 + 3] / 255) * clamp01((0.6 - v) / 0.2)
  }
  return boxBlur(mask, FW, FH, 2)
}

/** The furthest the head turns toward the pointer, in radians (about 4 and 2 degrees). */
const TURN = { yaw: 0.07, pitch: 0.035 }
/** Seconds the light takes to run over the turban, from the brow to the end of the tail. */
const SWEEP = 8

function spot(u: number, v: number, c: { u: number; v: number; r: number }) {
  const du = u - c.u
  const dv = v - c.v
  return Math.exp(-(du * du + dv * dv) / (2 * c.r * c.r))
}

/**
 * The hero's portrait: al-Khwarizmi out of focus, a dark figure in blue fog
 * with light on his face, and code symbols surfacing where the light is. A
 * slow scan and the pointer bring more of him out as code. Threads of light
 * trace the folds of his turban, on a surface that turns a little in 3D. The figure is
 * drawn from the stamp's colours: warm (skin, robe) reads as figure, the
 * blue sky as fog. Still under reduced motion.
 */
export default function HeroPortrait({ mode, rtl }: HeroPortraitProps) {
  const silRef = useRef<HTMLCanvasElement>(null)
  const detailRef = useRef<HTMLCanvasElement>(null)
  const foldRef = useRef<HTMLCanvasElement>(null)
  const glyphRef = useRef<HTMLCanvasElement>(null)
  const reduceMotion = useReducedMotion()
  const still = reduceMotion || mode !== 'standard'

  useEffect(() => {
    const sil = silRef.current
    const detail = detailRef.current
    const foldCanvas = foldRef.current
    const glyphs = glyphRef.current
    const host = glyphs?.closest('section') as HTMLElement | null
    const sctx = sil?.getContext('2d')
    const dctx = detail?.getContext('2d')
    const fctx = foldCanvas?.getContext('2d')
    const gctx = glyphs?.getContext('2d')
    if (!foldCanvas || !fctx || !sil || !detail || !glyphs || !host || !sctx || !dctx || !gctx) return

    let fig = new Float32Array(0)
    let lum = new Float32Array(0)
    let high = new Float32Array(0)
    let shadeL = new Float32Array(0)
    let rim = new Float32Array(0)
    let feat = new Float32Array(0)
    let cloth = new Float32Array(0)
    const folds = buildFolds()
    // Where the head is turned now; it eases toward the pointer, or sways when there is none.
    const turn = { yaw: 0, pitch: 0 }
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
    let arFont = '500 16px sans-serif'
    let copyLimit = Infinity
    let fontPx = 15
    const halo = host.querySelector<HTMLElement>('.n-hero__halo')
    const isDark = () => document.documentElement.dataset.theme !== 'light'
    // The symbols drawn in the last frame, so the glyph stage can lift them off exactly where they are.
    let cellCap = 0
    let cellCount = 0
    let cellX = new Float32Array(0)
    let cellY = new Float32Array(0)
    let cellA = new Float32Array(0)
    let cellG = new Uint8Array(0)
    let cellT = new Uint8Array(0)

    const paintSilhouette = () => {
      if (!ready) return
      const dark = isDark()
      // Body: the stamp's own light and shade, kept in the hero's indigo, heavily out of focus.
      const img = sctx.createImageData(FW, FH)
      const shade = dark ? [5, 3, 16] : [28, 20, 74]
      const lit = dark ? [64, 52, 140] : [126, 110, 214]
      const strength = dark ? 1 : 0.6
      // Detail: only what differs from its surroundings (eyes, beard, folds), in a lighter blur on top.
      const det = dctx.createImageData(FW, FH)
      const hi = dark ? [150, 136, 236] : [236, 232, 255]
      const lo = dark ? [2, 1, 8] : [22, 14, 60]
      // Warm light where the face is lit, and a cool rim where his outline turns toward the light.
      const warmLit = dark ? [168, 132, 120] : [214, 190, 200]
      // The turban sits just above the shadow: enough to round the head, never a lit object of its own.
      const clothShade = dark ? [18, 13, 52] : [92, 80, 170]
      const clothLit = dark ? [84, 74, 160] : [178, 168, 236]
      const rimCol = dark ? [176, 164, 255] : [250, 248, 255]
      for (let n = 0; n < fig.length; n++) {
        const x = n % FW
        const y = (n - x) / FW
        const fu = rtl ? 1 - x / FW : x / FW
        const fv = y / FH
        const tone = clamp01((lum[n] - 0.25) / 0.55)
        // Volume: the side turned to the light (top start) lifts, the far side falls into shadow.
        const body = clamp01(tone * tone * 0.4 + (shadeL[n] - 0.7) * 0.9)
        const faceLight = spot(fu, fv, FACE_LIGHT)
        let c = mix(shade, lit, body)
        // Cloth takes the light from its outline; toward the far side it falls away, which rounds the head.
        const side = clamp01((0.68 - fu) / 0.4)
        const clothTone = clamp01((shadeL[n] - 0.35) * 0.7 + tone * 0.25) * (0.3 + 0.9 * side)
        c = mix(c, mix(clothShade, clothLit, clothTone), cloth[n] * (dark ? 0.9 : 0.75))
        c = mix(c, warmLit, faceLight * faceLight * clamp01(0.2 + tone) * 0.7)
        const edge = rim[n] * (1 - 0.72 * Math.min(1, cloth[n] * 1.6))
        c = mix(c, rimCol, edge * 0.7)
        img.data[n * 4] = c[0]
        img.data[n * 4 + 1] = c[1]
        img.data[n * 4 + 2] = c[2]
        img.data[n * 4 + 3] = Math.round(fig[n] * strength * 255)
        const d = high[n]
        // Features only on the head; the body stays one soft dark mass.
        const onHead = clamp01(spot(fu, fv, HEAD) * 1.6) * (1 - cloth[n]) * (1 - blob(fu, fv, 0.425, 0.32, 0.16, 0.17, 0.3)) // not on the cloth (the postmark blots it) nor the face (the light hides it)
        const detA = clamp01(Math.abs(d) * 5) * fig[n] * onHead * (d > 0 ? 0.45 : 0.75)
        // The rim lives on this sharper layer, so the edge toward the light stays crisp enough to read.
        const rimA = edge * 0.9
        const [dr, dg, db] = rimA > detA ? rimCol : d > 0 ? hi : lo
        det.data[n * 4] = dr
        det.data[n * 4 + 1] = dg
        det.data[n * 4 + 2] = db
        det.data[n * 4 + 3] = Math.round(Math.max(detA, rimA) * 255)
      }
      sctx.putImageData(img, 0, 0)
      dctx.putImageData(det, 0, 0)

      dctx.save()
      if (rtl) dctx.setTransform(-1, 0, 0, 1, FW, 0)
      dctx.translate(OX, OY)
      dctx.lineCap = 'round'
      // The shadow each fold drops on the wrap below it, which gives the cloth its thickness.
      dctx.strokeStyle = dark ? 'rgba(10,6,40,.3)' : 'rgba(58,44,140,.18)'
      dctx.lineWidth = 5
      for (const fold of folds) {
        if (fold.weight > 0.84 && fold.delay > 0.2) continue // the outline has nothing below it
        dctx.beginPath()
        for (let i = 2; i < fold.x.length - 2; i++) dctx.lineTo(fold.x[i] + 2, fold.y[i] + 4)
        dctx.stroke()
      }
      dctx.restore()
    }

    const resize = () => {
      const box = glyphs.getBoundingClientRect()
      bw = Math.max(1, Math.floor(box.width))
      bh = Math.max(1, Math.floor(box.height))
      // Phone layout: the copy sits over the chest, so the code stays on the face.
      compact = window.matchMedia('(max-width: 960px)').matches
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      glyphs.width = Math.floor(bw * dpr)
      glyphs.height = Math.floor(bh * dpr)
      gctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const foldDpr = Math.min(dpr, 1.5)
      foldCanvas.width = Math.floor(bw * foldDpr)
      foldCanvas.height = Math.floor(bh * foldDpr)
      fctx.setTransform(foldDpr, 0, 0, foldDpr, 0, 0)
      const mono = getComputedStyle(document.documentElement).getPropertyValue('--font-space-mono').trim()
      fontPx = compact ? 14 : 15
      font = `400 ${fontPx}px ${mono || 'ui-monospace'}, ui-monospace, monospace`
      const cap = (Math.ceil(bw / 10) + 1) * (Math.ceil(bh / 18) + 1)
      if (cap > cellCap) {
        cellCap = cap
        cellX = new Float32Array(cap)
        cellY = new Float32Array(cap)
        cellA = new Float32Array(cap)
        cellG = new Uint8Array(cap)
        cellT = new Uint8Array(cap)
      }
      // The mono face has no Arabic digits: draw them in the site's Arabic face, a touch larger.
      // On phones the code fades out above the headline, so it never runs under the text.
      const copy = host.querySelector('.n-hero__copy')
      copyLimit = compact && copy ? copy.getBoundingClientRect().top - box.top - 8 : Infinity
      const ar = getComputedStyle(document.documentElement).getPropertyValue('--font-ibm-arabic').trim()
      arFont = `500 ${compact ? 16 : 17}px ${ar || 'sans-serif'}, sans-serif`
    }

    /** Turns the head: the planes slide by their depth, so he stands apart from the fog. */
    const turnHead = (now: number) => {
      if (still) return
      const box = host.getBoundingClientRect()
      const held = pointer.on && !pointer.touch
      const dir = rtl ? -1 : 1
      const yaw = held ? clampTurn((pointer.x / box.width - 0.5) * 2) * dir : Math.sin(now * 0.45) * 0.6
      const pitch = held ? clampTurn((pointer.y / box.height - 0.5) * 2) : Math.sin(now * 0.31 + 1) * 0.5
      turn.yaw += (yaw * TURN.yaw - turn.yaw) * 0.045
      turn.pitch += (pitch * TURN.pitch - turn.pitch) * 0.045
      const x = (turn.yaw / TURN.yaw) * dir
      const y = turn.pitch / TURN.pitch
      sil.style.translate = `${(x * 4).toFixed(2)}px ${(y * 2).toFixed(2)}px`
      detail.style.translate = `${(x * 8).toFixed(2)}px ${(y * 4).toFixed(2)}px`
      if (halo) halo.style.translate = `${(x * -6).toFixed(2)}px ${(y * -3).toFixed(2)}px`
    }

    /** The folds as soft light on the cloth, brighter where it faces the light. Kept faint: the turban should be felt, not outlined. */
    const drawFolds = (now: number) => {
      fctx.clearRect(0, 0, bw, bh)
      const dark = isDark()
      const scale = bw / FW
      const cycle = still ? -1 : (now % SWEEP) / SWEEP
      const wide = Math.max(4.5, scale * 4)
      const fine = Math.max(2, scale * 1.5)
      fctx.lineCap = 'butt'
      fctx.globalCompositeOperation = dark ? 'lighter' : 'source-over'
      for (const fold of folds) {
        if (!fold.weight) continue
        const last = fold.x.length - 1
        let ax = 0
        let ay = 0
        for (let i = 0; i <= last; i++) {
          const [ox, oy] = turnOffset(fold.x[i], fold.z[i], turn.yaw, turn.pitch)
          const fx = fold.x[i] + ox + OX
          const x = (rtl ? FW - fx : fx) * scale
          const y = (fold.y[i] + oy + OY) * scale
          if (i > 0) {
            const p = i / last
            const ends = clamp01(Math.min(p, 1 - p) * 5)
            const light = fold.light[i]
            // The travelling light: a short bright stretch that runs along each fold in turn.
            const head = (cycle - fold.delay) / 0.3
            const pulse = cycle < 0 ? 0 : Math.exp(-((p - head) ** 2) / 0.03)
            const a = ends * fold.weight * clamp01((copyLimit - y) / 60) * (0.04 + 0.12 * light * light + 0.06 * pulse)
            if (a > 0.01) {
              const warm = spot(fold.x[i] / FW + OX / FW, (fold.y[i] + OY) / FH, FACE_LIGHT)
              const color = dark
                ? mix(mix([176, 164, 255], [255, 206, 170], warm * 0.7), [244, 242, 255], clamp01(pulse) * 0.5)
                : mix([58, 44, 140], [214, 206, 255], clamp01(pulse) * 0.6)
              fctx.beginPath()
              fctx.moveTo(ax, ay)
              fctx.lineTo(x, y)
              fctx.strokeStyle = `rgba(${color},${clamp01(a * (dark ? 0.12 : 0.07))})`
              fctx.lineWidth = wide
              fctx.stroke()
              fctx.strokeStyle = `rgba(${color},${clamp01(a * (dark ? 0.2 : 0.16))})`
              fctx.lineWidth = fine * (0.7 + 0.6 * fold.z[i] + 0.5 * pulse)
              fctx.stroke()
            }
          }
          ax = x
          ay = y
        }
      }
    }

    const frame = () => {
      t += 1
      if (ready) {
        const now = performance.now() / 1000
        turnHead(now)
        drawFolds(now)
      }
      gctx.clearRect(0, 0, bw, bh)
      cellCount = 0
      if (!ready) return
      const dark = isDark()
      // Glyphs sit in tight rows like lines of type, as on a screen.
      const CW = compact ? 10 : 11
      const CH = compact ? 18 : 19
      if (pointer.on) pointer.strength = 1
      else pointer.strength *= pointer.touch ? 0.965 : 0.85
      const cycle = (t % 520) / 520
      const scanV = cycle * 1.3 - 0.15
      const box = glyphs.getBoundingClientRect()
      const hostBox = host.getBoundingClientRect()
      const px = pointer.x - (box.left - hostBox.left)
      const py = pointer.y - (box.top - hostBox.top)
      gctx.font = font
      gctx.textAlign = 'center'
      gctx.textBaseline = 'middle'

      for (let x = CW / 2; x < bw; x += CW) {
        for (let y = CH / 2; y < bh; y += CH) {
          const u = x / bw
          const v = y / bh
          const fu = rtl ? 1 - u : u
          const idx = Math.min(FH - 1, Math.floor(v * FH)) * FW + Math.min(FW - 1, Math.floor(u * FW))
          const f = fig[idx]
          if (f < 0.08) continue
          // Code only where light falls: the face, and on desktop the near shoulder.
          const face = spot(fu, v, FACE)
          // On phones only the top of the lit shoulder shows above the headline: the code sits there and fades before the text.
          const shoulder = spot(fu, v, SHOULDER) * (compact ? 1.15 : 1)
          const ft = feat[idx]
          // On phones the beard lines stay close to the face, so no block floats in the dark under his chin.
          const lines = ft * spot(fu, v, compact ? { ...HEAD, r: 0.075 } : HEAD) * 0.6
          // A slow band of light runs down the lit areas only (desktop).
          const band = compact ? 0 : Math.exp(-((v - scanV) ** 2) / (2 * 0.05 * 0.05)) * Math.max(spot(fu, v, { ...HEAD, r: 0.15 }), spot(fu, v, { ...SHOULDER, r: 0.13 }))
          const near = pointer.strength > 0.02 ? pointer.strength * Math.max(0, 1 - Math.hypot(x - px, y - py) / (compact ? 110 : 130)) : 0
          const clear = clamp01((copyLimit - y) / 36)
          const s = clear * f * Math.max(face * (0.6 + 0.5 * ft), shoulder * 0.9, lines, band * 0.6, near * 0.9)
          const i = Math.round(x / CW)
          const j = Math.round(y / CH)
          const h = hash(i, j)
          // Each symbol fades in and out on its own slow cycle.
          const breathe = 0.85 + 0.15 * Math.sin(t * 0.018 + h * 6.28)
          if (s * breathe < 0.3 + h * 0.3) continue
          const rate = near > 0.2 ? 0.35 : 0.015
          // Jittered thresholds, so the three sets blend instead of forming rings.
          const depth = face + (h - 0.5) * 0.24
          // About one cell in five borrows from the other end: code on his face, his numerals on the shoulder.
          // Phones show only the face, so it carries more of the code there.
          const swap = hash(i + 17, j + 5) < (compact ? 0.32 : 0.2)
          const set = depth > 0.55 ? (swap ? CODE : ALGEBRA) : depth > 0.28 ? BRIDGE : (swap ? ALGEBRA : CODE)
          const ch = set[Math.floor(h * set.length + t * rate * (0.5 + h)) % set.length]
          const warm = face > 0.4
          const cool = shoulder > face
          const color = dark
            ? warm ? '238,250,206' : cool ? '226,236,255' : '204,196,255'
            : warm ? '30,24,96' : cool ? '40,36,110' : '70,52,170'
          gctx.fillStyle = `rgba(${color},${clamp01(s * breathe * 1.35)})`
          if (cellCount < cellCap) {
            cellX[cellCount] = x
            cellY[cellCount] = y
            cellA[cellCount] = clamp01(s * breathe * 1.35)
            cellG[cellCount] = GLYPH_INDEX.get(ch) ?? 0
            cellT[cellCount] = warm ? 0 : cool ? 1 : 2
            cellCount++
          }
          const arabic = isArabicDigit(ch)
          if (arabic) gctx.font = arFont
          gctx.fillText(ch, x, y)
          if (arabic) gctx.font = font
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
      fig = new Float32Array(FW * FH)
      lum = new Float32Array(FW * FH)
      cloth = clothMask(rtl)
      for (let y = 0; y < FH; y++) {
        for (let x = 0; x < FW; x++) {
          // In Arabic the whole figure is mirrored, so he turns toward the copy.
          const sx = rtl ? FW - 1 - x : x
          const n = y * FW + x
          let head = 0
          let l = 0
          const cx = sx - OX
          const cy = y - OY
          if (cx >= 0 && cx < CROP.w && cy >= 0 && cy < CROP.h) {
            const m = cy * CROP.w + cx
            const r = data[m * 4]
            const g = data[m * 4 + 1]
            const b = data[m * 4 + 2]
            // Warm pixels are the man, blue ones are the sky behind him.
            const warmth = clamp01((r - b + 6) / 64)
            const du = (cx / CROP.w - 0.5) / 0.5
            const dv = (cy / CROP.h - 0.46) / 0.6
            const edge = clamp01((1.08 - Math.hypot(du, Math.min(dv, 0.35))) / 0.3)
            head = warmth * edge
            l = (0.3 * r + 0.59 * g + 0.11 * b) / 255
          }
          fig[n] = Math.max(head, cloth[n], body(sx / FW, y / FH))
          lum[n] = l * head
        }
      }
      // His features: luminance minus its local average. Feeds the detail layer and the code.
      // Smooth first so the stamp's engraving lines drop out and only the big forms stay.
      const soft = boxBlur(lum, FW, FH, 3)
      const local = boxBlur(soft, FW, FH, 10)
      high = new Float32Array(lum.length)
      const edge = new Float32Array(lum.length)
      for (let n = 0; n < lum.length; n++) {
        high[n] = soft[n] - local[n]
        edge[n] = Math.abs(high[n]) * fig[n]
      }
      // Spread a little so a glyph cell catches a feature even between pixels.
      const spread = boxBlur(edge, FW, FH, 2)
      feat = new Float32Array(lum.length)
      for (let n = 0; n < lum.length; n++) feat[n] = clamp01(spread[n] * 12)

      // A rough 3D surface from the outline: treat the softened figure as height,
      // light it from the top start and front, and mark the lit edge as a rim.
      const height = boxBlur(boxBlur(fig, FW, FH, 7), FW, FH, 7)
      const lx = rtl ? 0.45 : -0.45
      const ly = -0.55
      const lz = 0.7
      shadeL = new Float32Array(lum.length)
      rim = new Float32Array(lum.length)
      for (let y = 0; y < FH; y++) {
        for (let x = 0; x < FW; x++) {
          const n = y * FW + x
          const gx = height[y * FW + Math.min(FW - 1, x + 1)] - height[y * FW + Math.max(0, x - 1)]
          const gy = height[Math.min(FH - 1, y + 1) * FW + x] - height[Math.max(0, y - 1) * FW + x]
          const nx = -gx * 14
          const ny = -gy * 14
          const len = Math.hypot(nx, ny, 1)
          const lambert = (nx * lx + ny * ly + lz) / len
          shadeL[n] = clamp01(lambert)
          // Edge facing the light: steep slope, slope pointing toward the light, inside the figure.
          const slope = Math.hypot(gx, gy)
          const facing = clamp01(-(gx * lx + gy * ly) / (slope + 1e-4))
          const r = clamp01(slope * 12) * facing
          rim[n] = r * r * fig[n]
        }
      }
      ready = true
      paintSilhouette()
      resize()
      frame()
      if (!still && !raf) raf = requestAnimationFrame(loop)
    }
    image.src = SOURCE

    sil.width = FW
    sil.height = FH
    detail.width = FW
    detail.height = FH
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

    glyphRegistry.hero = {
      snapshot: () => {
        const box = glyphs.getBoundingClientRect()
        const ox = box.left + window.scrollX
        const oy = box.top + window.scrollY
        const cells: GlyphCell[] = []
        for (let n = 0; n < cellCount; n++) {
          cells.push({ x: ox + cellX[n], y: oy + cellY[n], g: cellG[n], a: cellA[n], tone: cellT[n] })
        }
        return { cells, fontPx }
      },
      setFade: (value) => { glyphs.style.opacity = value >= 1 ? '' : String(value) },
    }

    return () => {
      glyphRegistry.hero = null
      glyphs.style.opacity = ''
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
      <span className="n-hero__halo" />
      <canvas ref={silRef} className="n-hero__sil" />
      <span className="n-hero__glow n-hero__glow--chest" />
      <canvas ref={detailRef} className="n-hero__detail" />
      {/* The light covers his face; the folds stay over it, so the turban still reads. */}
      <span className="n-hero__glow n-hero__glow--face" />
      <canvas ref={foldRef} className="n-hero__folds" />
      <canvas ref={glyphRef} className="n-hero__glyphs" />
    </div>
  )
}
