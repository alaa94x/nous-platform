/**
 * Where the 2D glyph surfaces hand their symbols to the 3D glyph stage. A
 * surface registers itself while mounted; the stage reads a snapshot of the
 * symbols it is showing at that moment, so the 3D symbols can start at
 * exactly the same places, and fades the 2D layer out as they take over.
 */

/** One symbol as it stands on the page, in document coordinates (CSS px). */
export interface GlyphCell {
  x: number
  y: number
  /** Index into GLYPH_CHARS. */
  g: number
  /** Opacity it is drawn with, 0..1. */
  a: number
  /** 0 warm (lit face), 1 cool (shoulder), 2 the rest. */
  tone: number
}

export interface GlyphSource {
  snapshot(): { cells: GlyphCell[]; fontPx: number }
  /** 1 shows the 2D layer, 0 hides it. */
  setFade(value: number): void
}

/** One strip of the Works drum as it stands on screen now, in page coordinates. */
export interface DrumStrip {
  x: number
  y: number
  w: number
  h: number
  /** Degrees from the front, -180..180. */
  angle: number
}

export interface DrumTarget {
  strips(): DrumStrip[]
  /** Stop the drum turning by itself, so strips stay where the symbols are headed. */
  hold(on: boolean): void
  /** How much of each strip's picture shows (0..1), by strip index; null shows them all. */
  setReveal(reveal: ((index: number) => number) | null): void
}

export const glyphRegistry: { hero: GlyphSource | null; drum: DrumTarget | null } = { hero: null, drum: null }
