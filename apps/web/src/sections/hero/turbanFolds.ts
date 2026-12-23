/**
 * The folds of al-Khwarizmi's turban, traced by hand over the stamp (in the
 * coordinates of CROP in HeroPortrait). By hand because the stamp's postmark
 * and engraving lines cross the cloth, so edge detection finds the wrong lines.
 * Each fold runs from the brow outward, the way the light travels along it.
 */
type Point = readonly [number, number]

interface FoldSource {
  points: readonly Point[]
  /** How strongly the fold is drawn, 0..1. At 0 it is only felt, by the shadow it drops. */
  weight: number
  /** When the travelling light reaches it, as a fraction of the cycle. */
  delay: number
}

const OUTER_NEAR: readonly Point[] = [[28, 136], [17, 108], [12, 80], [16, 50], [28, 34], [48, 21], [75, 15], [98, 8], [115, 1]]
const OUTER_FAR: readonly Point[] = [[128, 2], [138, 18], [158, 36], [172, 54], [177, 80], [177, 112], [168, 130], [150, 139]]
const BROW_NEAR: readonly Point[] = [[33, 126], [37, 106], [45, 89], [62, 74]]
const BROW_FAR: readonly Point[] = [[62, 74], [80, 76], [98, 83], [114, 94], [126, 107], [134, 119]]

const FOLDS: readonly FoldSource[] = [
  { points: BROW_NEAR, weight: 0.85, delay: 0 },
  { points: BROW_FAR, weight: 0.95, delay: 0.04 },
  // The wide wrap that climbs from the near temple over the crown.
  { points: [[27, 118], [33, 100], [43, 84], [62, 72], [82, 62], [100, 50], [118, 42], [140, 37]], weight: 1, delay: 0.06 },
  { points: [[22, 112], [28, 92], [40, 75], [58, 61], [78, 49], [98, 38], [120, 31], [150, 31]], weight: 0, delay: 0.1 },
  { points: [[17, 98], [22, 76], [34, 58], [54, 44], [76, 33], [98, 25], [122, 21], [146, 25]], weight: 0.8, delay: 0.14 },
  { points: [[14, 80], [20, 58], [34, 42], [56, 29], [80, 20], [104, 16], [134, 17]], weight: 0, delay: 0.18 },
  { points: OUTER_NEAR, weight: 0.9, delay: 0.22 },
  // The second wrap, falling from the brow to the far ear.
  { points: [[76, 69], [96, 71], [114, 80], [130, 94], [142, 112]], weight: 0, delay: 0.1 },
  { points: [[86, 63], [106, 62], [126, 70], [140, 85], [147, 108]], weight: 0, delay: 0.14 },
  { points: [[94, 56], [116, 50], [136, 54], [148, 70], [152, 92], [149, 110]], weight: 0.8, delay: 0.18 },
  // The cloth gathered behind the ear.
  { points: [[156, 44], [160, 62], [158, 84], [152, 106], [146, 118]], weight: 0, delay: 0.26 },
  { points: [[164, 52], [169, 74], [167, 98], [158, 116], [142, 130]], weight: 0.65, delay: 0.3 },
  { points: OUTER_FAR, weight: 0.9, delay: 0.28 },
  // The tail, down over the shoulder.
  { points: [[126, 126], [126, 150], [122, 172], [125, 200], [127, 230], [126, 262]], weight: 0.8, delay: 0.38 },
  { points: [[138, 138], [136, 165], [138, 195], [148, 222], [160, 250]], weight: 0, delay: 0.42 },
  { points: [[146, 140], [146, 170], [150, 200], [164, 228], [178, 258]], weight: 0, delay: 0.46 },
  { points: [[154, 142], [156, 168], [158, 196], [172, 216], [190, 226]], weight: 0.7, delay: 0.5 },
]

/** Closed outlines of the cloth, for lighting it apart from the face. */
export const CLOTH: readonly (readonly Point[])[] = [
  [...OUTER_NEAR, ...OUTER_FAR, [138, 134], ...[...BROW_FAR].reverse(), ...[...BROW_NEAR].reverse()],
  [[126, 126], [122, 172], [126, 262], [178, 262], [190, 226], [172, 216], [158, 196], [154, 138]],
]

/** The head as an ellipsoid: every point of the cloth gets its depth from it. */
const HEAD = { x: 95, y: 88, rx: 92, ry: 100 }
/** Light from the top start and front, as in the figure's own shading. */
const LIGHT = { x: -0.45, y: -0.55, z: 0.7 }
const SAMPLES = 32

export interface Fold {
  /** x, y, depth (0..1) and light (0..1) for each sample. */
  x: Float32Array
  y: Float32Array
  z: Float32Array
  light: Float32Array
  weight: number
  delay: number
}

function catmull(a: number, b: number, c: number, d: number, t: number) {
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
}

export function buildFolds(): Fold[] {
  return FOLDS.map(({ points, weight, delay }) => {
    const x = new Float32Array(SAMPLES)
    const y = new Float32Array(SAMPLES)
    const z = new Float32Array(SAMPLES)
    const light = new Float32Array(SAMPLES)
    const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]
    for (let s = 0; s < SAMPLES; s++) {
      const p = (s / (SAMPLES - 1)) * (points.length - 1)
      const i = Math.min(points.length - 2, Math.floor(p))
      x[s] = catmull(at(i - 1)[0], at(i)[0], at(i + 1)[0], at(i + 2)[0], p - i)
      y[s] = catmull(at(i - 1)[1], at(i)[1], at(i + 1)[1], at(i + 2)[1], p - i)
      const dx = (x[s] - HEAD.x) / HEAD.rx
      // Below the ear the tail hangs straight, so it keeps the depth it has there.
      const dy = Math.min(0.45, (y[s] - HEAD.y) / HEAD.ry)
      z[s] = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy))
      light[s] = Math.max(0, Math.min(1, dx * LIGHT.x + dy * LIGHT.y + z[s] * LIGHT.z))
    }
    return { x, y, z, light, weight, delay }
  })
}

/** How far a point of the given depth moves when the head turns (radians), in crop units. Near folds move most. */
export function turnOffset(x: number, z: number, yaw: number, pitch: number): [number, number] {
  const near = 1 + z * 0.3
  return [
    (HEAD.rx * z * Math.sin(yaw) + (x - HEAD.x) * (Math.cos(yaw) - 1)) * near,
    HEAD.ry * z * Math.sin(pitch) * near,
  ]
}
