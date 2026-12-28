import { BoxGeometry, CylinderGeometry, Group } from 'three'
import { kit } from './kit'
import { parts, screen, slab, type BuildScene } from './stage'

/** Commerce: one store open like a book, a language to each page; paying before it, and the stock behind the sale. */
const commerce: BuildScene = (setup) => {
  const k = kit(setup, { pitch: 0.26, yaw: -0.3, y: 0.02 })
  const { ink } = k
  k.place(k.ground(2.4, 1.3), [0, -0.94, 0.1])

  // ── Two pages ──
  const spine = parts()
  spine.add(new CylinderGeometry(0.028, 0.028, 1.44, k.round), ink.steel)
  k.place(spine.done(), [0, 0.32, -0.5])
  const page = (name: string, s: number) => {
    const g = k.panel(name, 1.12, 1.36, s < 0 ? ink.plate : ink.violet, 0.06)
    // Its own language goes with its side: where reading starts on this page of the site.
    return k.rise(k.place(g, [s * 0.575, 0.32, -0.36], -s * 0.24), [-s * 0.3, 0, 0], 0, 0.7)
  }
  page('storeHere', -1)
  page('storeThere', 1)

  // ── Paying ──
  const till = k.place(new Group(), [-0.6, -0.66, 0.42], 0.14, -0.5)
  const body = parts()
  body.add(slab(0.44, 0.66, 0.1, 0.07), ink.dark)
  for (let i = 0; i < 9; i++) body.add(slab(0.075, 0.045, 0.02, 0.015), i === 8 ? ink.accent : ink.plate, ((i % 3) - 1) * 0.11 * k.side, -0.1 - Math.floor(i / 3) * 0.075, 0.055)
  till.add(body.done())
  const paid = screen(setup.screens['paid'], 0.36, 0.26, 0.03)
  paid.position.set(0, 0.14, 0.053)
  till.add(paid)
  k.rise(till, [0.2, 0.1, -0.5], 0.4, 0.3)

  const card = k.place(new Group(), [-0.16, -0.5, 0.62], -0.25, -0.55)
  const plastic = parts()
  plastic.add(slab(0.5, 0.32, 0.018, 0.035), ink.violet)
  plastic.add(slab(0.075, 0.06, 0.006, 0.012), ink.steel, -0.15 * k.side, 0.03, 0.011)
  plastic.add(slab(0.2, 0.016, 0.004, 0.004), ink.pale, -0.09 * k.side, -0.08, 0.01)
  card.add(plastic.done())
  k.live((time, open) => { card.position.y = -0.5 + Math.sin(time * 0.9) * 0.015; card.scale.setScalar(Math.max(0.001, Math.min(1, open * 2.5 - 1.5))) })

  // ── Stock ──
  const store = parts()
  const boxes: Array<[number, number, number, number]> = [[0, 0, 0, 0], [0.36, 0, 0.02, 1], [0.72, 0, 0, 0], [0.17, 0.27, 0.01, 1], [0.54, 0.27, 0.02, 2]]
  for (const [x, y, z, kind] of boxes) {
    store.add(slab(0.33, 0.25, 0.32, 0.018), kind === 1 ? ink.pale : ink.plate, (x - 0.36) * k.side, y, z)
    store.add(new BoxGeometry(0.055, 0.256, 0.326), kind === 2 ? ink.accent : ink.violet, (x - 0.36) * k.side, y, z)
  }
  k.rise(k.place(store.done(), [0.66, -0.78, 0.36], -0.06), [0, 0.4, -0.4], 0.75, 0.3)
  k.thread([[0.62, -0.38, 0.3], [0.7, -0.2, 0.2], [0.62, -0.1, -0.2]], 0.2)
  return k.built()
}

export default commerce
