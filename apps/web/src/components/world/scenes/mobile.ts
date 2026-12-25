import { CylinderGeometry, Group } from 'three'
import { kit } from './kit'
import { parts, screen, slab, type BuildScene } from './stage'

/** Mobile: one app, at home on each of the four things people open it on. */
const mobile: BuildScene = (setup) => {
  const k = kit(setup, { pitch: 0.2, yaw: -0.38, y: -0.02 })
  const { ink } = k

  const device = (name: string, w: number, h: number, r: number, frame = ink.plate) => {
    const p = parts()
    p.add(slab(w, h, 0.07, r), frame)
    p.add(slab(w - 0.025, h - 0.025, 0.012, r - 0.01), ink.dark, 0, 0, 0.033)
    // The keys at its side.
    p.add(slab(0.014, 0.12, 0.025, 0.006), ink.steel, w / 2 + 0.002, h * 0.2, 0)
    p.add(slab(0.014, 0.07, 0.025, 0.006), ink.steel, w / 2 + 0.002, h * 0.2 - 0.14, 0)
    const g = p.done()
    const face = screen(setup.screens[name], w - 0.06, h - 0.06, Math.max(0.02, r - 0.03))
    face.position.z = 0.041
    g.add(face)
    return g
  }

  k.place(k.ground(2.36, 1.28), [0, -0.98, 0.05])

  // The browser stands behind, on its own foot.
  const web = k.place(new Group(), [0.1, 0.32, -0.42])
  web.add(k.panel('web', 1.86, 1.24, ink.plate, 0.07))
  const foot = parts()
  foot.add(slab(0.16, 0.72, 0.05, 0.02), ink.plate, 0, -0.92, -0.05)
  foot.add(slab(0.7, 0.4, 0.03, 0.06), ink.dark, 0, -1.25, 0, [-Math.PI / 2, 0, 0])
  web.add(foot.done())

  k.rise(k.place(device('tablet', 0.94, 1.22, 0.06), [-0.66, -0.33, 0.02], 0.2, -0.06), [0.5, 0.2, -0.3], 0.15, 0.3)
  k.rise(k.place(device('iphone', 0.54, 1.1, 0.1, ink.violet), [0.16, -0.37, 0.4], 0.02, -0.05), [0, 0.35, -0.6], 0.45, 0.3)
  k.rise(k.place(device('android', 0.54, 1.12, 0.06), [0.84, -0.36, 0.26], -0.2, -0.05), [-0.5, 0.2, -0.45], 0.75, 0.3)

  // The same tap, seen on all of them.
  const bell = parts()
  bell.add(slab(0.24, 0.24, 0.05, 0.075), ink.violet)
  bell.add(new CylinderGeometry(0.045, 0.045, 0.03, k.round), ink.accent, 0, 0, 0.03, [Math.PI / 2, 0, 0])
  const note = k.place(new Group(), [1.08, 0.74, 0.02], -0.1)
  note.add(bell.done())
  k.live((time, open) => { note.position.y = 0.74 + Math.sin(time * 0.9) * 0.02; note.scale.setScalar(Math.max(0.001, Math.min(1, open * 3 - 2))) })
  return k.built()
}

export default mobile
