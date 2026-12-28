import { brainVoxels, hash } from '@/lib/brain-shape'
import type { ShapeName } from './stations'

/** A solid: its triangles, and symbols' landing places spread evenly over it. */
export interface Shape {
  /** Per vertex: x, y, z, nx, ny, nz, material, tone. */
  vertices: Float32Array
  index: Uint16Array | Uint32Array
  /** Per landing place: x, y, z, material. */
  points: Float32Array
}

export const VERTEX = 8
const FILES = '/world/v1/'
/** Material number of the mind's cubes; the rest are the bake script's. */
const MIND = 5

/** Reads a file made by scripts/bake-shapes.mjs. */
async function read(name: string) {
  const res = await fetch(`${FILES}${name}.bin`)
  if (!res.ok || !res.body) throw new Error(`world shape ${name}: ${res.status}`)
  const data = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const head = new DataView(data)
  const count = head.getUint32(0, true)
  const indices = head.getUint32(4, true)
  const scale = head.getFloat32(8, true)
  const bytes = new Uint8Array(data)
  let at = 12
  const wide = (n: number) => {
    const out = new Int32Array(n)
    let v = 0
    for (let i = 0; i < n; i++) { v += ((bytes[at + i]! | (bytes[at + n + i]! << 8)) << 16) >> 16; out[i] = v }
    at += n * 2
    return out
  }
  const narrow = (n: number) => {
    const out = new Int32Array(n)
    let v = 0
    for (let i = 0; i < n; i++) { v += (bytes[at + i]! << 24) >> 24; out[i] = v }
    at += n
    return out
  }
  const pos = [wide(count), wide(count), wide(count)]
  const nor = [narrow(count), narrow(count), narrow(count)]
  const mat = narrow(count)
  // Differences wrap at 16 bits, so only the low 16 count.
  const index = Uint16Array.from(wide(indices), v => v & 0xffff)
  const vertices = new Float32Array(count * VERTEX)
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) {
      vertices[i * VERTEX + k] = (pos[k]![i]! / 4095) * scale
      vertices[i * VERTEX + 3 + k] = nor[k]![i]! / 127
    }
    vertices[i * VERTEX + 6] = mat[i]!
  }
  return { vertices, index }
}

const FACES = [
  [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
] as const

/** The mind of the current site (lib/brain-shape), its cubes' outer faces only. */
function mind(edge: number) {
  const voxels = brainVoxels(edge)
  const key = (x: number, y: number, z: number) => `${Math.round(x / edge)},${Math.round(y / edge)},${Math.round(z / edge)}`
  const taken = new Set(voxels.map(v => key(v.x, v.y, v.z)))
  const vertices: number[] = []
  const index: number[] = []
  const h = edge * 0.455
  voxels.forEach((v, n) => {
    // Whole part: this cube's own number, for the lights. Fraction: how much it stands out.
    const tone = Math.floor(hash(n + 3.3) * 200) + Math.min(0.99, v.ridge)
    for (const [nx, ny, nz] of FACES) {
      if (taken.has(key(v.x + nx * edge, v.y + ny * edge, v.z + nz * edge))) continue
      const base = vertices.length / VERTEX
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        const p = nx ? [nx, a * nx, b] : ny ? [b, ny, a * ny] : [a * nz, b, nz]
        vertices.push(v.x + p[0]! * h, v.y + p[1]! * h, v.z + p[2]! * h, nx, ny, nz, MIND, tone)
      }
      index.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
  })
  // The mind faces the reader a little from its front.
  const turn = -0.5
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const out = Float32Array.from(vertices)
  for (let i = 0; i < out.length; i += VERTEX) {
    for (const k of [0, 3]) {
      const x = out[i + k]!
      const z = out[i + k + 2]!
      out[i + k] = x * c + z * s
      out[i + k + 2] = -x * s + z * c
    }
  }
  return { vertices: out, index: out.length / VERTEX > 65535 ? Uint32Array.from(index) : Uint16Array.from(index) }
}

/** `count` places over the surface, each triangle getting its share by area. */
export function spread(vertices: Float32Array, index: ArrayLike<number>, count: number) {
  const faces = index.length / 3
  const sums = new Float32Array(faces)
  const at = (i: number, k: number) => vertices[index[i]! * VERTEX + k]!
  let total = 0
  for (let f = 0; f < faces; f++) {
    const i = f * 3
    const ax = at(i + 1, 0) - at(i, 0), ay = at(i + 1, 1) - at(i, 1), az = at(i + 1, 2) - at(i, 2)
    const bx = at(i + 2, 0) - at(i, 0), by = at(i + 2, 1) - at(i, 1), bz = at(i + 2, 2) - at(i, 2)
    total += Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx)
    sums[f] = total
  }
  const out = new Float32Array(count * 4)
  let f = 0
  for (let n = 0; n < count; n++) {
    const want = ((n + hash(n + 0.1)) / count) * total
    while (f < faces - 1 && sums[f]! < want) f++
    let u = hash(n + 0.4)
    let v = hash(n + 0.7)
    if (u + v > 1) { u = 1 - u; v = 1 - v }
    for (let k = 0; k < 3; k++) out[n * 4 + k] = at(f * 3, k) + u * (at(f * 3 + 1, k) - at(f * 3, k)) + v * (at(f * 3 + 2, k) - at(f * 3, k))
    out[n * 4 + 3] = at(f * 3, 6)
  }
  // Mixed, so the first few hundred already cover the whole shape and neighbours do not travel in rows.
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(hash(i + 0.9) * (i + 1))
    for (let k = 0; k < 4; k++) { const t = out[i * 4 + k]!; out[i * 4 + k] = out[j * 4 + k]!; out[j * 4 + k] = t }
  }
  return out
}

export async function makeShape(name: Exclude<ShapeName, 'globe'>, count: number, phone: boolean): Promise<Shape> {
  const solid = name === 'brain' ? mind(phone ? 0.105 : 0.088) : await read(name)
  return { ...solid, points: spread(solid.vertices, solid.index, count) }
}
