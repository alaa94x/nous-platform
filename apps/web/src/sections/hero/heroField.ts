/**
 * A live handle on the hero's particle stage, so the command bar can lift
 * the same particles out of the stage when the visitor scrolls. NameMorph
 * fills it in; the command bar only reads it.
 */
export interface HeroFieldParticle {
  x: number
  y: number
  bright: boolean
}

export const heroField: {
  canvas: HTMLCanvasElement | null
  particles: HeroFieldParticle[]
} = { canvas: null, particles: [] }
