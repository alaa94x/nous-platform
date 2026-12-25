import { CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, Group, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { kit } from './kit'
import { parts, slab, type BuildScene } from './stage'

/** The two strands of the NOUS mark, as in capabilities/serviceObjects.ts. */
const STRANDS = [
  [[9, 71], [20, 50], [38, 31], [57, 24], [77, 30], [92, 43], [105, 57], [124, 70], [143, 64], [160, 48], [184, 34], [211, 27]],
  [[9, 71], [32, 63], [54, 46], [74, 27], [95, 19], [117, 30], [130, 45], [144, 61], [161, 73], [183, 69], [199, 50], [211, 27]],
] as const

/** Design: the plan, the screen it becomes, the parts it is made of, and the mark over all of it. */
const design: BuildScene = (setup) => {
  const k = kit(setup, { pitch: 0.26, yaw: -0.4, y: -0.02 })
  const { ink } = k
  k.place(k.ground(2.4, 1.3), [0, -0.94, 0.08])

  // ── The plan, and what it becomes ──
  k.rise(k.place(k.panel('plan', 1.36, 1.0, ink.plate, 0.05, 0.03), [-0.42, 0.52, -0.5]), [0.2, -0.1, 0], 0, 0.8)
  k.rise(k.place(k.panel('made', 1.36, 1.0, ink.violet, 0.06), [0.34, 0.16, -0.1]), [-0.6, 0.3, -0.34], 0.3, 0.8)
  for (const [x, y] of [[-0.98, 0.94], [0.14, 0.94], [-0.98, 0.1]] as const) k.thread([[x, y, -0.48], [x + 0.38, y - 0.18, -0.3], [x + 0.76, y - 0.36, -0.08]], x + y)

  // ── The parts ──
  const set = parts()
  const s = k.side
  ;[ink.violet, ink.pale, ink.accent, ink.dark].forEach((m, i) => {
    set.add(new CylinderGeometry(0.115, 0.115, 0.045, k.round), ink.steel, (-0.98 + i * 0.28) * s, 0.025, 0.3)
    set.add(new CylinderGeometry(0.103, 0.103, 0.05, k.round), m, (-0.98 + i * 0.28) * s, 0.03, 0.3)
  })
  // A switch and a button, as things to press.
  const lie: [number, number, number] = [-Math.PI / 2, 0, 0]
  set.add(slab(0.34, 0.17, 0.05, 0.084), ink.dark, -0.92 * s, 0.03, 0.02, lie)
  set.add(new CylinderGeometry(0.066, 0.066, 0.05, k.round), ink.accent, -0.84 * s, 0.065, 0.02)
  set.add(slab(0.5, 0.17, 0.07, 0.05), ink.violet, -0.42 * s, 0.04, 0.02, lie)
  k.rise(k.place(set.done(), [0, -0.91, 0.12]), [0, 0.3, -0.2], 0.55, 0.4)
  const letters = k.place(k.panel('letters', 0.4, 0.4, ink.pale, 0.05, 0.05), [-0.92, -0.56, -0.04], 0.12, -0.12)
  k.rise(letters, [0.3, 0.3, -0.3], 0.65, 0.3)

  // ── The mark ──
  const mark = parts()
  const curves = STRANDS.map((points, n) => new CatmullRomCurve3(points.map(([x, y], i) => new Vector3((x - 110) / 205, (47 - y) / 205, 0.05 * Math.sin((i / 11) * Math.PI * 2) * (n ? -1 : 1)))))
  curves.forEach((curve, n) => {
    mark.add(new TubeGeometry(curve, setup.phone ? 64 : 120, 0.03, 12), n ? ink.steel : ink.accent)
    for (const t of [0, 1]) { const p = curve.getPoint(t); mark.add(new SphereGeometry(0.03, 12, 10), n ? ink.steel : ink.accent, p.x, p.y, p.z) }
  })
  k.rise(k.place(mark.done(), [0.62, -0.52, 0.56], -0.08), [-0.2, 0.3, -0.4], 0.85, 0.3)

  // The pencil that drew it.
  const pen = k.place(new Group(), [1.12, 0.42, 0.22], 0, 0)
  pen.rotation.z = -0.5 * s
  const wood = parts()
  wood.add(new CapsuleGeometry(0.034, 0.42, 6, 16), ink.violet, 0, 0.3, 0)
  wood.add(new CylinderGeometry(0.036, 0.036, 0.05, 20), ink.steel, 0, 0.12, 0)
  wood.add(new CylinderGeometry(0.034, 0.004, 0.1, 20), ink.pale, 0, 0.045, 0)
  pen.add(wood.done())
  k.live((time, open) => { pen.position.y = 0.36 + Math.sin(time * 0.8) * 0.02; pen.scale.setScalar(Math.max(0.001, Math.min(1, open * 3 - 2))) })
  return k.built()
}

export default design
