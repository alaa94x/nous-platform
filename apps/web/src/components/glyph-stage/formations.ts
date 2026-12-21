import { CODE_GLYPHS } from '@/lib/glyphs'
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
