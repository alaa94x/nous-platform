import { CODE_GLYPHS } from '@/lib/glyphs'
import { glyphRegistry } from './registry'
import type { Flight } from './engine'

const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

/**
 * Hero to the grid. The lit symbols drain off al-Khwarizmi's face from the
 * chin up and land on the grid in Why Nous from its middle outward, each where
 * one of its cubes is about to appear. When the face shows fewer symbols than the
 * grid needs, the rest join in mid-flight from beside a real one (starting
 * invisible), so the stream thickens on the way without a pop at the start.
 */
export function heroToGrid(capacity: number, spread: number) {
  const snap = glyphRegistry.hero?.snapshot()
  const points = glyphRegistry.grid?.points()
  if (!snap?.cells.length || !points?.length) return null

  const cells = [...snap.cells].sort((a, b) => b.y - a.y)
  const count = Math.min(capacity, points.length)
  const targets = [...points].sort((a, b) => a.when - b.when).filter((_, i, all) => Math.floor((i * count) / all.length) !== Math.floor(((i - 1) * count) / all.length))
  let lastSource = -1
  const flights = targets.slice(0, count).map((to, slot): Flight => {
    const s = Math.min(cells.length - 1, Math.floor((slot * cells.length) / targets.length))
    const cell = cells[s]!
    const real = s !== lastSource
    lastSource = s
    const seed = hash(slot + 1)
    const jitter = real ? 0 : 40
    return {
      fromX: cell.x + jitter * (hash(slot + 7) - 0.5),
      fromY: cell.y + jitter * (hash(slot + 13) - 0.5),
      toX: to.x,
      toY: to.y,
      glyphFrom: cell.g,
      glyphTo: CODE_GLYPHS[Math.floor(seed * CODE_GLYPHS.length)]!,
      seed,
      delay: to.when * spread,
      alpha: real ? cell.a : 0,
      tone: cell.tone,
    }
  })
  return { flights, fontPx: snap.fontPx }
}
