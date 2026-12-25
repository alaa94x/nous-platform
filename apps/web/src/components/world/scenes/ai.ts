import { CylinderGeometry, Group, Quaternion, SphereGeometry, TorusGeometry, Vector3, Euler } from 'three'
import { kit, type At } from './kit'
import { parts, slab, type BuildScene } from './stage'

/**
 * AI: a model in glass, fed from the visitor's own papers, and the three things
 * it does from there: it talks, it sees, and it works inside an app they have.
 */
const ai: BuildScene = (setup) => {
  const k = kit(setup, { pitch: 0.24, yaw: -0.34, size: 0.97 })
  const { ink } = k

  // ── The model ──
  const core = k.place(new Group(), [-0.02, 0.2, -0.1])
  const mind = parts()
  const layers = [3, 5, 5, 3]
  const at = layers.map((n, i) => Array.from({ length: n }, (_, j) => new Vector3((-0.3 + i * 0.2) * k.side, (j - (n - 1) / 2) * 0.155, Math.sin(j * 1.9 + i * 1.3) * 0.17)))
  const up = new Vector3(0, 1, 0)
  at.forEach((layer, i) => layer.forEach((p, j) => {
    mind.add(new SphereGeometry(0.042, setup.phone ? 12 : 20, setup.phone ? 8 : 14), (i + j) % 4 === 1 ? ink.accent : ink.violet, p.x, p.y, p.z)
    at[i + 1]?.forEach((q, n) => {
      if (Math.abs(j / layer.length - n / at[i + 1]!.length) > 0.34) return
      const d = q.clone().sub(p)
      const e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(up, d.clone().normalize()), 'ZYX')
      mind.add(new CylinderGeometry(0.0055, 0.0055, d.length(), 5), ink.steel, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, [e.x, e.y, e.z])
    })
  }))
  core.add(mind.done(), k.case(0.98, 0.98, 0.66))
  const foot = parts()
  foot.add(slab(1.2, 0.86, 0.09, 0.09), ink.plate, 0, 0, 0, [-Math.PI / 2, 0, 0])
  foot.add(slab(1.02, 0.7, 0.05, 0.07), ink.dark, 0, 0.06, 0, [-Math.PI / 2, 0, 0])
  k.place(foot.done(), [-0.02, -0.38, -0.1])

  // ── What it learns from ──
  for (let i = 0; i < 4; i++) {
    k.rise(k.place(k.panel(`paper${i % 2}`, 0.42, 0.54, i === 3 ? ink.violet : ink.pale, 0.035, 0.022), [-1.06 + i * 0.07, 0.62 - i * 0.055, -0.42 + i * 0.14], 0.42), [-0.3, 0.1, -0.3], i * 0.12)
  }

  // ── What it does ──
  k.rise(k.place(k.panel('chat', 1.02, 0.78, ink.plate, 0.07), [0.9, 0.72, 0.2], -0.1), [-0.7, -0.4, -0.5], 0.3, 0.2)

  const eye = k.place(new Group(), [0.82, -0.42, 0.46], -0.1)
  eye.add(k.panel('vision', 0.96, 0.62, ink.plate, 0.06))
  const lens = parts()
  const turn: [number, number, number] = [Math.PI / 2, 0, 0]
  lens.add(new CylinderGeometry(0.13, 0.15, 0.15, k.round), ink.dark, 0, 0, 0, turn)
  lens.add(new TorusGeometry(0.128, 0.014, 10, k.round), ink.steel, 0, 0, 0.076)
  lens.add(new CylinderGeometry(0.075, 0.075, 0.01, k.round), ink.violet, 0, 0, 0.076, turn)
  lens.add(new SphereGeometry(0.03, 16, 12), ink.accent, 0, 0, 0.08)
  const camera = lens.done()
  camera.position.set(0.44 * k.side, 0.3, 0.09)
  eye.add(camera)
  k.rise(eye, [-0.7, 0.3, -0.5], 0.55, 0.2)

  const app = k.place(new Group(), [-0.72, -0.62, 0.52], 0.12)
  app.add(k.panel('app', 1.02, 0.66, ink.plate, 0.06))
  const chip = parts()
  chip.add(slab(0.24, 0.24, 0.05, 0.04), ink.violet)
  chip.add(slab(0.11, 0.11, 0.02, 0.02), ink.accent, 0, 0, 0.03)
  for (const s of [-1, 1]) for (const n of [-0.06, 0, 0.06]) {
    chip.add(slab(0.04, 0.016, 0.012, 0.004), ink.steel, s * 0.135, n, 0)
    chip.add(slab(0.016, 0.04, 0.012, 0.004), ink.steel, n, s * 0.135, 0)
  }
  const inside = chip.done()
  inside.position.set(0.28 * k.side, 0.0, 0.07)
  app.add(inside)
  k.rise(app, [0.6, 0.4, -0.5], 0.8, 0.2)

  const from: At = [-0.02, -0.3, 0.32]
  k.thread([[-0.86, 0.4, 0.02], [-0.7, 0.24, 0.08], [-0.5, 0.2, 0]], 0)
  k.thread([[0.46, 0.3, 0], [0.62, 0.32, 0.06], [0.72, 0.42, 0.18]], 0.3)
  k.thread([from, [0.2, -0.44, 0.44], [0.4, -0.42, 0.42]], 0.55)
  k.thread([from, [-0.12, -0.5, 0.46], [-0.24, -0.56, 0.46]], 0.8)
  return k.built()
}

export default ai
