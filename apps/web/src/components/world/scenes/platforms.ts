import { CylinderGeometry, Group, Mesh, SphereGeometry, TorusGeometry } from 'three'
import { materials, smooth } from './kit'
import { parts, screen, slab, type BuildScene } from './stage'

/**
 * Digital platforms: the screen people work on, and what holds it up, each on
 * its own step below. Systems joined together, who may enter, and the data.
 * In the distance it is folded shut; it opens as the visitor arrives.
 */

const STEPS = 3
const DROP = 0.43
const REACH = 0.42
const WIDE = 2.3
const DEEP = 0.92
const THICK = 0.06

const platforms: BuildScene = ({ rtl, phone, screens }) => {
  const round = phone ? 24 : 48
  const side = rtl ? -1 : 1

  const { plate, dark, violet, steel, accent, glass, theme } = materials()
  const root = new Group()
  const body = new Group()
  // Seen from a little above, the reader's side nearer.
  root.rotation.set(0.36, -0.5 * side, 0, 'XYZ')
  root.position.y = 0.02
  // A narrow screen has its title right above.
  if (phone) { root.scale.setScalar(0.88); root.position.y = -0.1 }
  root.add(body)

  // ── The screen ──
  const top = parts()
  top.add(slab(2.02, 1.2, 0.055, 0.075), plate)
  top.add(slab(1.96, 1.14, 0.012, 0.055), dark, 0, 0, 0.026)
  top.add(slab(0.5, 0.34, 0.05, 0.03), plate, 0, -0.62, -0.09)
  const display = top.done()
  const face = screen(screens['dashboard'], 1.9, 1.08, 0.045)
  face.position.z = 0.034
  display.add(face)
  display.position.set(0, 0.67, -0.52)
  display.rotation.x = -0.07
  body.add(display)

  // A message that has just come in, on glass before the screen.
  const note = new Group()
  const pane = new Mesh(slab(0.86, 0.3, 0.03, 0.07), violet)
  const word = screen(screens['note'], 0.82, 0.26, 0.055)
  word.position.z = 0.017
  note.add(pane, word)
  body.add(note)

  // ── The steps ──
  const front = DEEP / 2 - 0.23
  const steps = Array.from({ length: STEPS }, (_, i) => {
    const base = parts()
    base.add(slab(WIDE, DEEP, THICK, 0.09), plate, 0, 0, 0, [-Math.PI / 2, 0, 0])
    // A line of light set into the edge.
    base.add(slab(WIDE - 0.3, 0.012, 0.012, 0.005), violet, 0, 0, DEEP / 2)
    // What the next one hangs by.
    if (i < STEPS - 1) for (const x of [-1, 1]) base.add(new CylinderGeometry(0.016, 0.016, DROP, 16), steel, x * 1.06, -DROP / 2, DEEP / 2 - 0.1)
    const g = base.done()
    body.add(g)
    const on = new Group()
    on.position.y = THICK / 2
    g.add(on)
    return { g, on }
  })

  // Systems: three of them, joined.
  const joined = parts()
  ;['erp', 'crm', 'pay'].forEach((name, i) => {
    const x = (i - 1) * 0.74 * side
    joined.add(slab(0.5, 0.26, 0.3, 0.05), i === 1 ? violet : dark, x, 0.14, front - 0.02)
    const label = screen(screens[name], 0.46, 0.22, 0.035)
    label.position.set(x, 0.14, front + 0.133)
    steps[0]!.on.add(label)
  })
  for (const y of [0.09, 0.19]) joined.add(new CylinderGeometry(0.018, 0.018, 1.3, 16), steel, 0, y, front - 0.02, [0, 0, Math.PI / 2])
  steps[0]!.on.add(joined.done())

  // Access: a pass for each role, and the lock they open.
  const passes = parts()
  ;['admin', 'team', 'client'].forEach((name, i) => {
    const x = (-0.8 + i * 0.52) * side
    passes.add(slab(0.44, 0.29, 0.022, 0.04), i === 0 ? violet : dark, x, 0.17, front, [-0.2, 0, 0])
    const card = screen(screens[name], 0.41, 0.26, 0.03)
    card.position.set(x, 0.1726, front + 0.0125)
    card.rotation.x = -0.2
    steps[1]!.on.add(card)
  })
  const lock = 0.82 * side
  passes.add(slab(0.3, 0.22, 0.13, 0.05), plate, lock, 0.12, front)
  passes.add(new TorusGeometry(0.085, 0.022, 12, round, Math.PI), steel, lock, 0.23, front)
  passes.add(new CylinderGeometry(0.03, 0.03, 0.02, round), accent, lock, 0.125, front + 0.068, [Math.PI / 2, 0, 0])
  steps[1]!.on.add(passes.done())

  // Data: what is kept, in order.
  const kept = parts()
  for (let i = 0; i < 4; i++) {
    const x = (-0.81 + i * 0.54) * side
    for (let j = 0; j < 3; j++) kept.add(new CylinderGeometry(0.19, 0.19, 0.072, round), j % 2 ? dark : violet, x, 0.045 + j * 0.086, front - 0.02)
    if (i === 2) kept.add(new CylinderGeometry(0.194, 0.194, 0.016, round), accent, x, 0.216, front - 0.02)
  }
  steps[2]!.on.add(kept.done())

  // A sheet of glass over the passes: seen through, not walked through.
  const gate = parts()
  gate.add(slab(1.66, 0.36, 0.016, 0.04), glass, -0.27 * side, 0.2, front + 0.14)
  for (const up of [0.026, 0.374]) gate.add(new CylinderGeometry(0.007, 0.007, 1.62, 8), steel, -0.27 * side, up, front + 0.14, [0, 0, Math.PI / 2])
  for (const x of [-0.825, 0.825]) gate.add(new CylinderGeometry(0.007, 0.007, 0.34, 8), steel, -0.27 * side + x, 0.2, front + 0.14)
  steps[1]!.on.add(gate.done(glass))

  // What goes between them: up from the data to the screen.
  const beads = Array.from({ length: 4 }, (_, i) => {
    const m = new Mesh(new SphereGeometry(0.03, 16, 12), accent)
    m.userData['bare'] = true
    body.add(m)
    return { m, x: i % 2 ? 1 : -1, step: i >> 1, late: i * 0.27 }
  })

  let was = -1
  return {
    root,
    pose(open, time) {
      note.position.set(0.86 * side, 0.36 + 0.42 * smooth(open * 1.6 - 0.6) + Math.sin(time * 0.8) * 0.018, -0.12)
      note.scale.setScalar(Math.max(0.001, smooth(open * 1.8 - 0.8)))
      for (const { m, x, step, late } of beads) {
        const t = (time * 0.22 + late) % 1
        m.position.set(x * 1.06, -0.02 - step * DROP - DROP * (1 - t), -0.18 + step * REACH + DEEP / 2 - 0.1)
        m.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * t) * smooth(open * 3 - 2)))
      }
      if (open === was) return false
      was = open
      steps.forEach(({ g, on }, i) => {
        const k = smooth(open * 1.5 - i * 0.2)
        g.position.set(0, -0.02 - i * (0.09 + (DROP - 0.09) * k), -0.18 + i * REACH * k)
        on.scale.set(1, Math.max(0.001, smooth(open * 2 - 0.5 - i * 0.25)), 1)
      })
      return true
    },
    theme,
  }
}

export default platforms
