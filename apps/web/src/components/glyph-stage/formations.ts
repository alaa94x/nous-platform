import { CODE_GLYPHS, GLYPH_INDEX, GLYPH_SETS, isArabicDigit } from '@/lib/glyphs'
import { glyphRegistry } from './registry'
import type { Flight } from './engine'

const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

/** Page-coordinate box of an element. */
const pageBox = (el: Element) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height }
}

/**
 * Hero to manifesto (T1). Every lit symbol on al-Khwarizmi's face lifts off
 * from where it stands and flies to a word of the Why Nous line; the words
 * fill in reading order. When the face shows fewer symbols than the stage
 * carries, the rest join in mid-flight from beside a real one (starting
 * invisible), so the stream thickens on the way without a pop at the start.
 *
 * `wordStart(i)` is when word i's symbols set off; they land `span` later.
 */
export function heroToWords(capacity: number, rtl: boolean, words: HTMLElement[], wordStart: (i: number) => number, span: number) {
  const snap = glyphRegistry.hero?.snapshot()
  if (!snap || !snap.cells.length || !words.length) return null

  // Sources in reading order across the face, so the stream fans out in the language's direction.
  const cells = [...snap.cells].sort((a, b) => (rtl ? b.x - a.x : a.x - b.x) + (a.y - b.y) * 0.35)
  const boxes = words.map(pageBox)
  const total = boxes.reduce((sum, b) => sum + b.w, 0) || 1

  const count = Math.min(capacity, Math.max(cells.length, Math.round(cells.length * 2.4), 500))
  const flights: Flight[] = []
  // Each word gets symbols in proportion to its width.
  const share = boxes.map(b => Math.max(2, Math.round((b.w / total) * count)))
  let slot = 0
  let lastSource = -1
  boxes.forEach((box, w) => {
    const m = share[w]!
    for (let j = 0; j < m && slot < count; j++, slot++) {
      const s = Math.min(cells.length - 1, Math.floor((slot * cells.length) / count))
      const cell = cells[s]!
      const real = s !== lastSource
      lastSource = s
      const seed = hash(slot + 1)
      const jitter = real ? 0 : 1
      flights.push({
        fromX: cell.x + jitter * (hash(slot + 7) - 0.5) * 40,
        fromY: cell.y + jitter * (hash(slot + 13) - 0.5) * 40,
        toX: box.x + ((j + 0.5) / m) * box.w,
        toY: box.y + box.h * (0.5 + (hash(slot + 29) - 0.5) * 0.45),
        glyphFrom: cell.g,
        glyphTo: CODE_GLYPHS[Math.floor(seed * CODE_GLYPHS.length)]!,
        seed,
        delay: Math.max(0, wordStart(w) + (hash(slot + 41) - 0.5) * 0.06),
        alpha: real ? cell.a : 0,
        tone: cell.tone,
      })
    }
  })
  return { flights, fontPx: snap.fontPx, span }
}

/**
 * Story to Works (T4). The code that built the story frame lifts off it
 * again and stacks into vertical columns on every strip of the Works drum
 * that faces the visitor, at the drum's real angles. Strips fill from the
 * edges in toward the front one; `stripStart(k)` is when the k-th facing
 * strip's symbols set off. Returns, for each drum strip, the progress at
 * which its symbols have landed (null for strips turned away).
 */
export function frameToDrum(
  capacity: number,
  rtl: boolean,
  frame: HTMLElement,
  stripStart: (k: number, n: number) => number,
  span: number,
) {
  const strips = glyphRegistry.drum?.strips()
  if (!strips?.length) return null
  const facing = strips
    .map((s, i) => ({ ...s, i }))
    .filter(s => Math.abs(s.angle) < 80 && s.w > 4)
    // Edges first, the front strip last: its picture is the one the visitor lands on.
    .sort((a, b) => Math.abs(b.angle) - Math.abs(a.angle) || (rtl ? b.x - a.x : a.x - b.x))
  if (!facing.length) return null

  const src = pageBox(frame)
  const area = facing.reduce((sum, s) => sum + s.w * s.h, 0) || 1
  const count = Math.min(capacity, 900)
  const flights: Flight[] = []
  const landAt: (number | null)[] = strips.map(() => null)
  let slot = 0

  facing.forEach((s, k) => {
    const m = Math.max(6, Math.round((s.w * s.h / area) * count))
    const cols = Math.max(1, Math.round(Math.sqrt(m * (s.w / s.h))))
    const rows = Math.ceil(m / cols)
    const start = stripStart(k, facing.length)
    landAt[s.i] = start + span
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols && slot < capacity; c++, slot++) {
        const seed = hash(slot + 3)
        // Leave from the frame in the same left-to-right order the strips fill.
        const u = (c + k * cols + hash(slot + 11) * 0.8) / (cols * facing.length)
        const v = (r + hash(slot + 17)) / rows
        flights.push({
          fromX: src.x + (rtl ? 1 - u : u) * src.w,
          fromY: src.y + v * src.h,
          toX: s.x + ((c + 0.5) / cols) * s.w,
          toY: s.y + ((r + 0.5) / rows) * s.h,
          glyphFrom: CODE_GLYPHS[Math.floor(hash(slot + 23) * CODE_GLYPHS.length)]!,
          glyphTo: CODE_GLYPHS[Math.floor(seed * CODE_GLYPHS.length)]!,
          seed,
          // Top of each column first, so the picture draws in the same way.
          delay: Math.max(0, start + (r / rows) * 0.08 + (hash(slot + 31) - 0.5) * 0.04),
          // Inside the frame's picture until they lift off it.
          alpha: 0,
          tone: 1,
        })
      }
    }
  })
  return { flights, landAt, span }
}

/** Rows and columns of a grid of about `count` cells over a w×h box. */
const gridFor = (count: number, w: number, h: number) => {
  const cols = Math.max(1, Math.round(Math.sqrt(count * (w / h))))
  return { cols, rows: Math.max(1, Math.round(count / cols)) }
}

/**
 * Floating bar to Story (T3a). The symbols pour out from under the floating
 * bar (fixed, so the start points are viewport coordinates) and settle into
 * a grid of code over the story frame, top rows first, so the frame's picture
 * can draw in behind them in the same order. Each column leaves from the part
 * of the bar above it. `rowStart(v)` is when a row at height v (0 top, 1
 * bottom) sets off.
 */
export function barToFrame(capacity: number, bar: HTMLElement, frame: HTMLElement, rowStart: (v: number) => number) {
  const src = bar.getBoundingClientRect()
  const dst = pageBox(frame)
  const { cols, rows } = gridFor(Math.min(capacity, 900), dst.w, dst.h)
  const flights: Flight[] = []
  let slot = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols && slot < capacity; c++, slot++) {
      const seed = hash(slot + 5)
      const u = (c + 0.5) / cols
      flights.push({
        fromX: src.left + 24 + u * (src.width - 48) + (hash(slot + 7) - 0.5) * 16,
        fromY: src.top + src.height * (0.35 + hash(slot + 13) * 0.3),
        toX: dst.x + u * dst.w,
        toY: dst.y + ((r + 0.5) / rows) * dst.h,
        glyphFrom: CODE_GLYPHS[Math.floor(hash(slot + 23) * CODE_GLYPHS.length)]!,
        glyphTo: CODE_GLYPHS[Math.floor(seed * CODE_GLYPHS.length)]!,
        seed,
        delay: Math.max(0, rowStart(r / rows) + (hash(slot + 31) - 0.5) * 0.05),
        // Hidden while waiting under the bar; they show as they leave it.
        alpha: 0,
        tone: 1,
      })
    }
  }
  return flights
}

/**
 * Story to the floating bar (T3b). The code lifts off the story frame and
 * gathers back into the floating bar (fixed, so the end points are viewport
 * coordinates), top rows first. Used only when no Works drum follows to take
 * the code on.
 */
export function frameToBar(capacity: number, frame: HTMLElement, bar: HTMLElement) {
  const src = pageBox(frame)
  const dst = bar.getBoundingClientRect()
  const { cols, rows } = gridFor(Math.min(capacity, 700), src.w, src.h)
  const flights: Flight[] = []
  let slot = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols && slot < capacity; c++, slot++) {
      const seed = hash(slot + 9)
      const u = (c + 0.5) / cols
      flights.push({
        fromX: src.x + u * src.w,
        fromY: src.y + ((r + 0.5) / rows) * src.h,
        // Into the part of the bar above each column, squeezed to the bar's width.
        toX: dst.left + 24 + u * (dst.width - 48) + (hash(slot + 11) - 0.5) * 16,
        toY: dst.top + dst.height * (0.35 + hash(slot + 17) * 0.3),
        glyphFrom: CODE_GLYPHS[Math.floor(hash(slot + 23) * CODE_GLYPHS.length)]!,
        glyphTo: CODE_GLYPHS[Math.floor(seed * CODE_GLYPHS.length)]!,
        seed,
        delay: Math.max(0, (r / rows) * 0.4 + (hash(slot + 31) - 0.5) * 0.06),
        alpha: 0,
        tone: 1,
      })
    }
  }
  return flights
}

/**
 * Into Contact (T8). The symbols pour out of the floating bar one last time
 * and gather into a field around the contact panel, tracing its top edge
 * from the centre outward and down both sides; al-Khwarizmi's numerals and algebra
 * come back mixed with the code, as in the contact page's own field. They
 * dissolve as they land, so the field settles once the panel is in view.
 */
export function barToField(capacity: number, bar: HTMLElement, panel: HTMLElement) {
  const src = bar.getBoundingClientRect()
  const box = pageBox(panel)
  if (!box.w || !box.h) return null
  const pool = GLYPH_SETS.join('')
  const count = Math.min(capacity, 700)
  // Each half of the field runs from the top centre along the top edge and
  // down a side; it stops short of the bottom so no symbol crosses the copy.
  const half = box.w / 2 + box.h * 0.7
  const flights: Flight[] = []
  for (let i = 0; i < count; i++) {
    const seed = hash(i + 61)
    const side = i % 2 ? -1 : 1
    const along = ((Math.floor(i / 2) + hash(i + 3)) / Math.ceil(count / 2)) * half
    const round = along / half
    const onTop = along < box.w / 2
    const x = onTop ? box.x + box.w / 2 + side * along : side > 0 ? box.x + box.w : box.x
    const y = onTop ? box.y : box.y + (along - box.w / 2)
    const nx = onTop ? 0 : side
    const ny = onTop ? -1 : 0
    const out = 10 + hash(i + 7) * hash(i + 9) * 90
    const ch = pool[Math.floor(hash(i + 13) * pool.length)]!
    flights.push({
      // Each half leaves from its own side of the bar, so the two streams never cross.
      fromX: src.left + src.width / 2 + side * hash(i + 17) * (src.width / 2 - 24),
      fromY: src.top + src.height * (0.35 + hash(i + 19) * 0.3),
      toX: x + nx * out + (hash(i + 21) - 0.5) * 8,
      toY: y + ny * out + (hash(i + 23) - 0.5) * 8,
      glyphFrom: CODE_GLYPHS[Math.floor(hash(i + 29) * CODE_GLYPHS.length)]!,
      glyphTo: GLYPH_INDEX.get(ch) ?? 0,
      seed,
      delay: Math.max(0, 0.04 + round * 0.42 + (hash(i + 31) - 0.5) * 0.05),
      alpha: 0,
      tone: isArabicDigit(ch) ? 0 : CODE_GLYPHS.includes(GLYPH_INDEX.get(ch) ?? -1) ? 1 : 2,
    })
  }
  return flights
}
