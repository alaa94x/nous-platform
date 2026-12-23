export const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

/**
 * Points over the surface of a brain seen from its side: two hemispheres
 * whose folds are left as gaps, a finely striped cerebellum and a stem.
 */
export function brainPoints(count: number) {
  const out: number[] = []
  let n = 0
  while (out.length < count * 3) {
    n++
    const u = hash(n) * 2 - 1
    const a = hash(n + 0.37) * Math.PI * 2
    const flat = Math.sqrt(1 - u * u)
    let x = flat * Math.cos(a)
    let y = u
    let z = flat * Math.sin(a)
    const part = hash(n + 0.71)
    if (part < 0.84) {
      // The folds: winding lines over the surface, kept empty so the shape reads.
      const fold = Math.sin(x * 7.5 + 2.4 * Math.sin(y * 5.2 + z * 2) + 1.4 * Math.sin(z * 6.1)) * Math.cos(y * 5.4 + 1.9 * Math.sin(x * 4.6))
      if (Math.abs(fold) < 0.24) continue
      // Flattened sides would come out thin: keep more of what faces the viewer.
      if (hash(n + 0.53) > 0.28 + 0.72 * Math.abs(z)) continue
      const bump = 1 + 0.05 * Math.abs(fold)
      const side = z < 0 ? -1 : 1
      // Longer than tall, narrower to the front, its underside pressed flat.
      y = y < 0 ? y * 0.5 : y * 0.76
      y += 0.1 * (1 - x * x)
      z = side * (0.07 + Math.abs(z) * 0.56 * (x > 0 ? 1 - 0.2 * x : 1))
      x *= 1.04
      x *= bump; y *= bump; z *= bump
    } else if (part < 0.95) {
      if (Math.abs(Math.sin(y * 13)) < 0.42) continue
      x = -0.66 + x * 0.36
      y = -0.45 + y * 0.23
      z *= 0.42
    } else {
      const k = hash(n + 0.93)
      const r = 0.13 - k * 0.03
      x = -0.3 - k * 0.14 + r * Math.cos(a)
      y = -0.45 - k * 0.52
      z = r * Math.sin(a)
    }
    out.push(x, y + 0.08, z)
  }
  return new Float32Array(out)
}

export interface Voxel { x: number; y: number; z: number; /** 0 in the folds, 1 on the ridges between them. */ ridge: number }

/** The same brain built of small cubes, `edge` wide. */
export function brainVoxels(edge: number): Voxel[] {
  const cells = new Map<string, number>()
  const points = brainPoints(14000)
  for (let i = 0; i < points.length; i += 3) {
    const key = [points[i]!, points[i + 1]!, points[i + 2]!].map(v => Math.round(v / edge)).join(',')
    cells.set(key, (cells.get(key) ?? 0) + 1)
  }
  const usual = [...cells.values()].sort((a, b) => a - b)[Math.floor(cells.size * 0.6)]!
  // A second layer just inside, so a deep fold shows shade and not a hole.
  for (const key of [...cells.keys()]) {
    const inner = key.split(',').map(v => Math.round(Number(v) * 0.84)).join(',')
    if ((cells.get(inner) ?? 0) <= usual * 0.12) cells.set(inner, usual * 0.13)
  }
  return [...cells].filter(([, n]) => n > usual * 0.12).map(([key, n]) => {
    const [x, y, z] = key.split(',').map(v => Number(v) * edge) as [number, number, number]
    return { x, y, z, ridge: Math.min(1, n / usual) ** 1.5 }
  })
}
