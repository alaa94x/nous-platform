import { GLYPH_CHARS, isArabicDigit } from '@/lib/glyphs'

/** Atlas cell size in px, and the font size each symbol is drawn at inside it. */
export const CELL = 64
export const ATLAS_FONT = 40
/** Quad side for a symbol drawn at `fontPx`: the atlas cell scaled to that font size. */
export const quadFor = (fontPx: number) => (fontPx * CELL) / ATLAS_FONT

/**
 * Every symbol in white on a transparent square grid, in GLYPH_CHARS order.
 * Code in the site's mono face, the Arabic digits in its Arabic face a touch
 * larger (as the hero draws them).
 */
export function drawAtlas() {
  const cols = Math.ceil(Math.sqrt(GLYPH_CHARS.length))
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = cols * CELL
  const ctx = canvas.getContext('2d')!
  const css = getComputedStyle(document.documentElement)
  const mono = css.getPropertyValue('--font-space-mono').trim() || 'ui-monospace'
  const ar = css.getPropertyValue('--font-ibm-arabic').trim() || 'sans-serif'
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  GLYPH_CHARS.forEach((ch, i) => {
    const arabic = isArabicDigit(ch)
    ctx.font = arabic
      ? `500 ${Math.round(ATLAS_FONT * 17 / 15)}px ${ar}, sans-serif`
      : `400 ${ATLAS_FONT}px ${mono}, ui-monospace, monospace`
    ctx.fillText(ch, (i % cols) * CELL + CELL / 2, Math.floor(i / cols) * CELL + CELL / 2)
  })
  return { canvas, cols, count: GLYPH_CHARS.length }
}
