/**
 * Turns the services' 3D objects (sections/capabilities/serviceObjects.ts) into
 * small meshes for the home page's world, so that page needs no three.js.
 * Run from apps/web after changing an object:  node scripts/bake-shapes.mjs
 *
 * public/world/v1/<name>.bin is gzip over a header (u32 vertices, u32 indices,
 * f32 scale) and then one stream after another, each value kept as its
 * difference from the last so it packs well: x, y, z (÷4095 × scale), nx, ny, nz
 * (÷127), material, index. Every stream but normals and material is 16 bit, low
 * bytes first and then high bytes.
 * Materials: 0 body, 1 deep, 2 soft, 3 highlight, 4 window.
 * A change of format or shape gets a new folder (VERSION here and in shapes.ts),
 * since browsers keep these files.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { ExtrudeGeometry, Matrix3, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BUILD, materials } from '../src/sections/capabilities/serviceObjects.ts'

const VERSION = 'v1'
const OUT = new URL(`../public/world/${VERSION}/`, import.meta.url)
/** Long after opening: how each object stands at rest. */
const REST = 6

/** The same form with fewer facets: it is seen at a few hundred pixels. */
function lighter(g) {
  const p = g.parameters ?? {}
  if (g.type === 'ExtrudeGeometry') {
    const { shapes, options } = p
    g.computeBoundingBox()
    const wide = g.boundingBox.max.x - g.boundingBox.min.x
    const out = new ExtrudeGeometry(shapes, { ...options, bevelSegments: wide > 0.8 ? 2 : 1, curveSegments: wide > 0.8 ? 7 : 4 })
    // The builders move some geometries after making them: keep that move.
    out.computeBoundingBox()
    const shift = g.boundingBox.min.clone().sub(out.boundingBox.min)
    return out.translate(shift.x, shift.y, shift.z)
  }
  if (g.type === 'RoundedBoxGeometry') {
    const size = new Vector3()
    g.computeBoundingBox()
    g.boundingBox.getSize(size)
    return new RoundedBoxGeometry(size.x, size.y, size.z, 1, g.parameters?.radius ?? Math.min(0.04, Math.min(size.x, size.y, size.z) / 2.01))
  }
  if (g.type === 'SphereGeometry') return p.radius > 0.2 ? new SphereGeometry(p.radius, 24, 16) : new SphereGeometry(p.radius, 10, 7)
  if (g.type === 'TubeGeometry') return new TubeGeometry(p.path, p.tubularSegments > 40 ? 48 : 10, p.radius, 7)
  return g
}

mkdirSync(OUT, { recursive: true })
const mats = materials()
const order = [mats.body, mats.deep, mats.soft, mats.hi, mats.window]

for (const [name, build] of Object.entries(BUILD)) {
  const built = build(mats)
  built.update(REST)
  built.group.scale.multiplyScalar(built.scale ?? 1)
  built.group.updateMatrixWorld(true)
  const pos = [], nor = [], mat = [], index = []
  built.group.traverse((o) => {
    if (!o.isMesh || !o.visible || Math.abs(o.matrixWorld.determinant()) < 1e-7) return
    let g = lighter(o.geometry)
    g.deleteAttribute('uv')
    g = mergeVertices(g, 1e-4)
    const n3 = new Matrix3().getNormalMatrix(o.matrixWorld)
    const base = pos.length / 3
    const v = new Vector3()
    const { position, normal } = g.attributes
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld)
      pos.push(v.x, v.y, v.z)
      v.fromBufferAttribute(normal, i).applyMatrix3(n3).normalize()
      nor.push(v.x, v.y, v.z)
      mat.push(order.indexOf(o.material))
    }
    for (let i = 0; i < g.index.count; i++) index.push(base + g.index.getX(i))
  })
  const count = mat.length
  if (count > 65535) throw new Error(`${name}: too many vertices`)
  const scale = pos.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  const head = Buffer.alloc(12)
  head.writeUInt32LE(count, 0); head.writeUInt32LE(index.length, 4); head.writeFloatLE(scale, 8)
  const deltas = values => values.map((v, i) => v - (i ? values[i - 1] : 0))
  const wide = values => {
    const d = deltas(values)
    return Buffer.from([...d.map(v => v & 255), ...d.map(v => (v >> 8) & 255)])
  }
  const narrow = values => Buffer.from(deltas(values).map(v => v & 255))
  const axis = (from, k, by) => Array.from({ length: count }, (_, i) => Math.round(from[i * 3 + k] * by))
  const buf = Buffer.concat([
    head,
    ...[0, 1, 2].map(k => wide(axis(pos, k, 4095 / scale))),
    ...[0, 1, 2].map(k => narrow(axis(nor, k, 127))),
    narrow(mat),
    wide(index),
  ])
  const zipped = gzipSync(buf, { level: 9 })
  writeFileSync(new URL(`${name}.bin`, OUT), zipped)
  console.log(name, 'triangles', index.length / 3, 'KB', (zipped.length / 1024).toFixed(1))
}
