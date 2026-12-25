import { CylinderGeometry, ExtrudeGeometry, Group, Shape, TubeGeometry, CatmullRomCurve3, Vector3 } from 'three'
import { kit } from './kit'
import { parts, slab, type BuildScene } from './stage'

/** Cloud: servers that grow with the visitors, a shield before them, a screen that watches, and a copy kept apart. */
const cloud: BuildScene = (setup) => {
  const k = kit(setup, { pitch: 0.28, yaw: -0.42, y: -0.02 })
  const { ink } = k
  k.place(k.ground(2.4, 1.36), [0, -0.98, 0.05])

  // ── Servers, each stack taller than the last ──
  const stack = (units: number, live: number) => {
    const p = parts()
    const tall = units * 0.158 + 0.05
    for (const s of [-1, 1]) p.add(slab(0.022, tall, 0.52, 0.006), ink.plate, s * 0.215, tall / 2, 0)
    p.add(slab(0.45, 0.52, 0.022, 0.01), ink.plate, 0, tall, 0, [-Math.PI / 2, 0, 0])
    for (let i = 0; i < units; i++) {
      const y = 0.1 + i * 0.158
      p.add(slab(0.4, 0.128, 0.48, 0.014), i >= live ? ink.violet : ink.dark, 0, y, 0)
      p.add(slab(0.17, 0.016, 0.008, 0.004), ink.plate, -0.07 * k.side, y + 0.02, 0.243)
      p.add(slab(0.17, 0.016, 0.008, 0.004), ink.plate, -0.07 * k.side, y - 0.02, 0.243)
      p.add(new CylinderGeometry(0.013, 0.013, 0.01, 12), i === units - 1 ? ink.accent : ink.steel, 0.15 * k.side, y, 0.243, [Math.PI / 2, 0, 0])
    }
    return p.done()
  }
  ;[[0.02, 5, 5], [0.5, 7, 6], [0.98, 10, 7]].forEach(([x, units, live], i) => k.rise(k.place(stack(units!, live!), [x!, -0.95, -0.2]), [0, -0.02, 0], i * 0.35, 0.35))

  // ── Watching ──
  const watch = k.place(new Group(), [-0.66, 0.42, -0.42], 0.16)
  watch.add(k.panel('watch', 1.12, 0.78, ink.plate, 0.06))
  const leg = parts()
  leg.add(new CylinderGeometry(0.022, 0.022, 1.0, k.round), ink.steel, 0, -0.88, -0.04)
  watch.add(leg.done())
  k.rise(watch, [0.2, -0.3, 0], 0.2, 0.5)

  // ── The shield ──
  const w = 0.31, h = 0.37
  const edge = (s: number) => {
    const sh = new Shape()
    sh.moveTo(0, h * s)
    sh.bezierCurveTo(0.1 * s, 0.31 * s, 0.2 * s, 0.28 * s, w * s, 0.27 * s)
    sh.bezierCurveTo(w * s, -0.06 * s, 0.22 * s, -0.27 * s, 0, -0.39 * s)
    sh.bezierCurveTo(-0.22 * s, -0.27 * s, -w * s, -0.06 * s, -w * s, 0.27 * s)
    sh.bezierCurveTo(-0.2 * s, 0.28 * s, -0.1 * s, 0.31 * s, 0, h * s)
    return sh
  }
  const guard = parts()
  const solid = (s: number, d: number, z: number, m = ink.violet) => guard.add(new ExtrudeGeometry(edge(s), { depth: d, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 16 }), m, 0, 0, z)
  solid(1.05, 0.04, -0.02, ink.steel)
  solid(0.96, 0.03, 0.006)
  const tick = new CatmullRomCurve3([new Vector3(-0.12, 0.0, 0), new Vector3(-0.035, -0.09, 0), new Vector3(0.14, 0.12, 0)], false, 'catmullrom', 0.01)
  guard.add(new TubeGeometry(tick, 40, 0.024, 10), ink.accent, 0, 0.01, 0.056)
  k.rise(k.place(guard.done(), [0.3, -0.5, 0.52], 0.04), [0, 0.2, -0.5], 0.7, 0.2)

  // ── The copy ──
  const copy = k.place(new Group(), [-0.76, -0.68, 0.36])
  const drum = parts()
  for (let j = 0; j < 4; j++) drum.add(new CylinderGeometry(0.17, 0.17, 0.075, k.round), j % 2 ? ink.dark : ink.violet, 0, -0.14 + j * 0.088, 0)
  drum.add(new CylinderGeometry(0.173, 0.173, 0.014, k.round), ink.accent, 0, 0.076, 0)
  copy.add(drum.done(), k.case(0.5, 0.52, 0.5))
  k.rise(copy, [0.6, 0, -0.3], 0.5, 0.3)
  k.thread([[-0.22, -0.84, 0], [-0.36, -0.86, 0.2], [-0.5, -0.78, 0.34]], 0)
  k.thread([[-0.2, -0.3, -0.2], [-0.3, -0.1, -0.3], [-0.34, 0.06, -0.36]], 0.5)
  return k.built()
}

export default cloud
