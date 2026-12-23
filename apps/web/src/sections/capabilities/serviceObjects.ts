import {
  BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DirectionalLight,
  ExtrudeGeometry, Group, Material, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, PointLight, Scene, ShadowMaterial, Shape, SphereGeometry, TubeGeometry, Vector3, WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/** The thing each service is, as anyone would recognise it. */
export type ObjectKind = 'chat' | 'laptop' | 'phone' | 'shop' | 'cloud' | 'design'

/** Seconds from opening to rest; after it only the quiet motion goes on. */
export const SETTLED = 3.2

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
/** How far a step that starts at `from` and lasts `long` seconds has come. */
export const step = (t: number, from: number, long: number) => clamp01((t - from) / long)
export const soft = (t: number, from: number, long: number) => 1 - (1 - step(t, from, long)) ** 4
/** Arrives a little past its place and settles back. */
export const pop = (t: number, from: number, long = 0.6) => {
  const k = step(t, from, long) - 1
  return k <= -1 ? 0.0001 : 1 + 2.4 * k ** 3 + 1.4 * k ** 2
}
export const mix = (a: number, b: number, k: number) => a + (b - a) * k

const THEMES = {
  dark: { body: '#5145AE', deep: '#17122F', soft: '#CFC8FF', hi: '#BEF668', glow: 0.12, exposure: 0.92, shadow: 0.32 },
  light: { body: '#8576EA', deep: '#2B2166', soft: '#F3F0FF', hi: '#6A2BE0', glow: 0.12, exposure: 0.98, shadow: 0.14 },
}

export function materials() {
  return {
    body: new MeshPhysicalMaterial({ metalness: 0.25, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    deep: new MeshPhysicalMaterial({ metalness: 0.1, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }),
    soft: new MeshStandardMaterial({ metalness: 0.02, roughness: 0.5 }),
    hi: new MeshStandardMaterial({ metalness: 0, roughness: 0.4 }),
    /** The shop's windows: dark until it opens, then lit from inside. */
    window: new MeshStandardMaterial({ metalness: 0.1, roughness: 0.2 }),
    ground: new ShadowMaterial(),
  }
}
export type Materials = ReturnType<typeof materials>
export type Built = { group: Group; /** `t` runs on from the moment it opened. */ update: (t: number) => void; /** The floor it stands on, if it stands on one. */ floor?: number; scale?: number }

export const add = (to: Group, geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0) => {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  to.add(mesh)
  return mesh
}
const box = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))

export function outline(w: number, h: number, r: number) {
  const s = new Shape()
  const x = w / 2
  const y = h / 2
  s.moveTo(-x + r, -y)
  s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}
/** A flat plate with round corners and softened edges, centred on its thickness. */
function plate(shape: Shape, depth: number, bevel = 0.018) {
  const b = Math.min(bevel, depth / 2.2)
  const g = new ExtrudeGeometry(shape, { depth: depth - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 14 })
  g.translate(0, 0, -(depth - b * 2) / 2)
  return g
}
export const slab = (w: number, h: number, d: number, r: number, bevel?: number) => plate(outline(w, h, Math.min(r, w / 2, h / 2)), d, bevel)

/** A phone turns to face you, and what it holds comes out of the screen in layers. */
function phone(m: Materials): Built {
  const group = new Group()
  add(group, slab(1.12, 2.2, 0.15, 0.2, 0.04), m.body)
  add(group, slab(1.02, 2.1, 0.03, 0.15, 0.01), m.deep, 0, 0, 0.075)
  add(group, slab(0.26, 0.055, 0.02, 0.027, 0.006), m.body, 0, 0.95, 0.095)
  const layers = [new Group(), new Group(), new Group()]
  group.add(...layers)
  add(layers[0]!, slab(0.86, 0.62, 0.04, 0.09), m.body, 0, 0.3, 0)
  add(layers[0]!, new SphereGeometry(0.13, 24, 16), m.soft, -0.2, 0.34, 0.04).scale.z = 0.5
  add(layers[0]!, slab(0.3, 0.06, 0.03, 0.03), m.soft, 0.18, 0.39, 0.04)
  add(layers[0]!, slab(0.2, 0.05, 0.03, 0.025), m.soft, 0.13, 0.27, 0.04)
  for (const x of [-0.225, 0.225]) add(layers[1]!, slab(0.4, 0.36, 0.04, 0.08), m.soft, x, -0.26, 0)
  add(layers[1]!, slab(0.86, 0.17, 0.05, 0.085), m.hi, 0, -0.7, 0)
  // The notification.
  add(layers[2]!, slab(1.16, 0.32, 0.07, 0.11), m.soft)
  add(layers[2]!, slab(0.19, 0.19, 0.05, 0.06), m.hi, -0.42, 0, 0.045)
  add(layers[2]!, slab(0.5, 0.055, 0.03, 0.027), m.body, 0.02, 0.05, 0.045)
  add(layers[2]!, slab(0.34, 0.045, 0.03, 0.022), m.body, -0.06, -0.055, 0.045)
  return {
    group,
    update(t) {
      group.rotation.set(0.06, mix(-3.3, -0.5, soft(t, 0, 1.5)), 0.05)
      layers[0]!.position.z = mix(0.08, 0.24, soft(t, 0.9, 1))
      layers[1]!.position.z = mix(0.08, 0.36, soft(t, 1.1, 1))
      const bell = pop(t, 1.7)
      layers[2]!.scale.setScalar(bell)
      layers[2]!.position.set(0.16, 0.74 + 0.015 * Math.sin(t * 1.7), 0.5)
    },
  }
}

/** A laptop opens, and the business stands up out of its screen. */
function laptop(m: Materials): Built {
  const group = new Group()
  const base = add(group, slab(2.3, 1.5, 0.1, 0.12, 0.03), m.body, 0, -0.7, 0.1)
  base.rotation.x = -Math.PI / 2
  for (let row = 0; row < 4; row++) for (let i = 0; i < 11; i++) add(group, box(0.145, 0.03, 0.11, 0.012), m.deep, (i - 5) * 0.172, -0.645, -0.38 + row * 0.14)
  add(group, box(0.6, 0.012, 0.34, 0.006), m.deep, 0, -0.648, 0.58)
  const lid = new Group()
  lid.position.set(0, -0.63, -0.63)
  group.add(lid)
  add(lid, slab(2.3, 1.5, 0.08, 0.12, 0.03), m.body, 0, 0.75, 0)
  add(lid, slab(2.16, 1.36, 0.03, 0.07, 0.01), m.deep, 0, 0.75, 0.04)
  const side = add(lid, slab(0.34, 1.16, 0.06, 0.06), m.body, -0.84, 0.75, 0.1)
  const tiles = [-0.34, 0.2, 0.74].map((x, i) => add(lid, slab(0.46, 0.3, 0.07, 0.06), i === 1 ? m.hi : m.soft, x, 1.17, 0.1))
  const bars = [0.34, 0.52, 0.42, 0.66, 0.84].map((h, i) => ({ h: h * 0.82, mesh: add(lid, box(0.17, 1, 0.17, 0.03), i === 4 ? m.hi : m.soft, -0.42 + i * 0.3, 0, 0.16) }))
  return {
    group,
    floor: -0.76,
    update(t) {
      group.rotation.set(0.1, mix(-0.9, -0.5, soft(t, 0, 1.6)), 0)
      lid.rotation.x = mix(Math.PI / 2 - 0.05, -0.24, soft(t, 0, 1.2))
      const out = soft(t, 0.9, 0.7)
      side.position.z = mix(0.04, 0.12, out)
      side.scale.setScalar(Math.max(0.001, out))
      tiles.forEach((tile, i) => {
        const k = pop(t, 1.1 + i * 0.12)
        tile.scale.setScalar(k)
        tile.position.z = mix(0.05, 0.24, k) + 0.012 * Math.sin(t * 1.4 + i)
      })
      bars.forEach(({ h, mesh }, i) => {
        const k = pop(t, 1.35 + i * 0.12, 0.8) * (1 + 0.05 * Math.sin(t * 1.1 + i * 1.3) * step(t, 2.4, 0.8))
        mesh.scale.y = Math.max(0.001, h * k)
        mesh.visible = k > 0.02
        mesh.position.y = 0.16 + (h * k) / 2
      })
    },
  }
}

/** A shop lights up, its door opens, and an order leaves by itself. */
function shop(m: Materials): Built {
  const group = new Group()
  add(group, box(2.3, 0.1, 1.7, 0.05), m.body, 0, -0.95, 0.15)
  add(group, box(1.9, 1.35, 0.9, 0.05), m.body, 0, -0.24, -0.1)
  add(group, box(2.02, 0.12, 1.02, 0.05), m.soft, 0, 0.47, -0.1)
  // The sign: a shopping bag, no words.
  add(group, slab(0.62, 0.46, 0.09, 0.1), m.deep, 0, 0.8, 0.16)
  const bag = new Shape()
  bag.moveTo(-0.17, -0.12); bag.lineTo(0.17, -0.12); bag.lineTo(0.13, 0.1); bag.lineTo(-0.13, 0.1); bag.closePath()
  add(group, plate(bag, 0.06, 0.02), m.hi, 0, 0.75, 0.21)
  const handle = new TubeGeometry(new CatmullRomCurve3([[-0.075, 0], [-0.065, 0.07], [0, 0.105], [0.065, 0.07], [0.075, 0]].map(([x, y]) => new Vector3(x, y, 0))), 16, 0.014, 8)
  add(group, handle, m.hi, 0, 0.835, 0.21)
  add(group, slab(0.92, 0.72, 0.05, 0.05), m.soft, -0.36, -0.4, 0.35)
  add(group, slab(0.82, 0.62, 0.05, 0.03), m.window, -0.36, -0.4, 0.365)
  add(group, box(0.2, 0.26, 0.05, 0.03), m.body, -0.56, -0.56, 0.41)
  add(group, box(0.16, 0.38, 0.05, 0.03), m.soft, -0.3, -0.5, 0.41)
  add(group, slab(0.54, 1.02, 0.05, 0.04), m.window, 0.52, -0.39, 0.35)
  const door = new Group()
  door.position.set(0.79, -0.39, 0.39)
  group.add(door)
  add(door, slab(0.54, 1.02, 0.05, 0.04), m.soft, -0.27, 0, 0)
  add(door, slab(0.36, 0.6, 0.04, 0.04), m.deep, -0.27, 0.12, 0.012)
  add(door, new SphereGeometry(0.035, 16, 12), m.hi, -0.46, -0.24, 0.05)
  const stripe = new Shape()
  const wide = 0.2875
  stripe.moveTo(-wide / 2, 0.5); stripe.lineTo(-wide / 2, 0); stripe.absarc(0, 0, wide / 2, Math.PI, 0, false); stripe.lineTo(wide / 2, 0.5)
  const awning = new Group()
  awning.position.set(0, 0.42, 0.34)
  group.add(awning)
  for (let i = 0; i < 7; i++) add(awning, plate(stripe, 0.06, 0.012), i % 2 ? m.soft : m.hi, (i - 3) * wide, -0.5, 0)
  const parcel = new Group()
  group.add(parcel)
  add(parcel, box(0.4, 0.34, 0.4, 0.03), m.soft)
  add(parcel, box(0.09, 0.35, 0.41, 0.01), m.hi)
  return {
    group,
    floor: -1.01,
    scale: 0.98,
    update(t) {
      group.rotation.set(0.16, mix(0.25, -0.52, soft(t, 0, 1.6)), 0)
      awning.rotation.x = mix(-0.1, -0.86, soft(t, 0.3, 1))
      m.window.emissiveIntensity = mix(0.05, 1, soft(t, 0.9, 0.6))
      door.rotation.y = mix(0, 1.75, soft(t, 1.3, 0.8))
      const walk = soft(t, 1.8, 1.2)
      parcel.scale.setScalar(clamp01(step(t, 1.7, 0.25)) + 0.0001)
      parcel.position.set(mix(0.52, 0.3, walk), -0.73 + Math.abs(Math.sin(walk * Math.PI * 2)) * 0.12 * (1 - walk), mix(0.1, 0.8, walk))
      parcel.rotation.y = walk * 0.5
    },
  }
}

/** Work climbs from the machines below to the cloud above them, and keeps climbing. */
function cloud(m: Materials): Built {
  const group = new Group()
  const puff = new Group()
  group.add(puff)
  for (const [x, y, z, r] of [[-0.62, 0, 0, 0.36], [-0.2, 0.2, 0.04, 0.5], [0.34, 0.12, -0.02, 0.43], [0.72, -0.05, 0.02, 0.3], [0.05, -0.08, 0.2, 0.36], [-0.34, -0.08, 0.16, 0.3], [0.42, -0.1, 0.16, 0.29]] as const) {
    add(puff, new SphereGeometry(r, 40, 28), m.soft, x, y, z)
  }
  const racks = [0, 1, 2].map((i) => {
    const rack = new Group()
    group.add(rack)
    add(rack, box(1.5, 0.25, 0.95, 0.06), m.body)
    add(rack, box(1.32, 0.13, 0.03, 0.012), m.deep, 0, 0, 0.475)
    for (let n = 0; n < 5; n++) add(rack, box(0.09, 0.03, 0.02, 0.008), m.body, 0.08 + n * 0.12, 0, 0.495)
    const lamps = [0, 1].map(n => add(rack, new SphereGeometry(0.03, 14, 10), m.hi, -0.54 + n * 0.12, 0, 0.495))
    return { rack, lamps, y: -0.98 + i * 0.3 }
  })
  const bits = Array.from({ length: 7 }, (_, i) => add(group, box(0.12, 0.12, 0.12, 0.025), m.hi, ((i * 0.37) % 1 - 0.5) * 1.05, 0, ((i * 0.61) % 1 - 0.5) * 0.55))
  return {
    group,
    floor: -1.12,
    update(t) {
      group.rotation.set(0.12, mix(-1, -0.42, soft(t, 0, 1.7)), 0)
      puff.scale.setScalar(pop(t, 0.7, 0.9))
      puff.position.y = 0.56 + 0.03 * Math.sin(t * 1.1)
      racks.forEach(({ rack, lamps, y }, i) => {
        const k = soft(t, i * 0.14, 0.7)
        rack.position.y = y + (1 - k) * 0.9
        rack.scale.setScalar(Math.max(0.001, k))
        lamps.forEach((lamp, n) => lamp.scale.setScalar(0.75 + 0.35 * Math.max(0, Math.sin(t * (2 + i) + n * 2))))
      })
      bits.forEach((bit, i) => {
        const run = t * 0.34 + i / 7
        const k = run % 1
        bit.position.y = mix(-0.28, 0.42, k)
        bit.rotation.set(run * 3, run * 4, 0)
        bit.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * k) * step(t, 1.2, 0.6)))
      })
    },
  }
}

function bubble(w: number, h: number, tail: -1 | 1) {
  const r = 0.24
  const x = w / 2
  const y = h / 2
  const s = new Shape()
  if (tail < 0) { s.moveTo(-x + r + 0.2, -y); s.lineTo(-x + 0.02, -y - 0.2); s.lineTo(-x, -y + r) }
  else { s.moveTo(-x + r, -y); s.absarc(-x + r, -y + r, r, -Math.PI / 2, Math.PI, true) }
  s.lineTo(-x, y - r); s.absarc(-x + r, y - r, r, Math.PI, Math.PI / 2, true)
  s.lineTo(x - r, y); s.absarc(x - r, y - r, r, Math.PI / 2, 0, true)
  if (tail > 0) { s.lineTo(x, -y + r); s.lineTo(x - 0.02, -y - 0.2); s.lineTo(x - r - 0.2, -y) }
  else { s.lineTo(x, -y + r); s.absarc(x - r, -y + r, r, 0, -Math.PI / 2, true) }
  s.closePath()
  return s
}

/** A question arrives, the answer is thought about for a moment, and it is there. */
function chat(m: Materials): Built {
  const group = new Group()
  const ask = new Group()
  const reply = new Group()
  group.add(ask, reply)
  add(ask, plate(bubble(1.55, 0.8, -1), 0.24, 0.06), m.body)
  add(ask, slab(0.98, 0.1, 0.05, 0.05), m.soft, -0.1, 0.13, 0.125)
  add(ask, slab(0.66, 0.1, 0.05, 0.05), m.soft, -0.26, -0.11, 0.125)
  add(reply, plate(bubble(1.6, 0.86, 1), 0.26, 0.06), m.hi)
  const dots = [-0.3, 0, 0.3].map(x => add(reply, new SphereGeometry(0.095, 24, 18), m.deep, x, 0, 0.16))
  const lines = [[1.08, 0.16], [1.08, -0.02], [0.6, -0.2]].map(([w, y]) => {
    const line = add(reply, slab(w!, 0.095, 0.05, 0.047), m.deep, 0, y, 0.135)
    line.geometry.translate(w! / 2, 0, 0)
    line.position.x = -0.54
    return line
  })
  return {
    group,
    update(t) {
      group.rotation.set(0.05, mix(-0.9, -0.36, soft(t, 0, 1.4)), 0)
      ask.scale.setScalar(pop(t, 0.1, 0.7))
      ask.position.set(-0.28, 0.56 + 0.02 * Math.sin(t * 1.3), -0.12)
      reply.scale.setScalar(pop(t, 0.8, 0.7))
      reply.position.set(0.26, -0.48 + 0.025 * Math.sin(t * 1.3 + 1.6), 0.24)
      const done = step(t, 2, 0.25)
      dots.forEach((dot, i) => {
        dot.position.y = Math.max(0, Math.sin(t * 7 - i * 0.8)) * 0.1
        dot.scale.setScalar(Math.max(0.001, 1 - done))
      })
      lines.forEach((line, i) => { line.scale.x = Math.max(0.001, soft(t, 2.15 + i * 0.18, 0.5)); line.visible = line.scale.x > 0.02 })
    },
  }
}

/** The two strands of the NOUS mark, in the logo's own coordinates. */
const STRANDS = [
  [[9, 71], [20, 50], [38, 31], [57, 24], [77, 30], [92, 43], [105, 57], [124, 70], [143, 64], [160, 48], [184, 34], [211, 27]],
  [[9, 71], [32, 63], [54, 46], [74, 27], [95, 19], [117, 30], [130, 45], [144, 61], [161, 73], [183, 69], [199, 50], [211, 27]],
] as const

/** A pencil draws the mark, and the line it leaves is solid. */
function design(m: Materials): Built {
  const group = new Group()
  add(group, slab(2.3, 1.5, 0.09, 0.14, 0.03), m.body, 0, 0, -0.16)
  add(group, slab(2.14, 1.34, 0.03, 0.09, 0.01), m.deep, 0, 0, -0.11)
  const curves = STRANDS.map((points, s) => new CatmullRomCurve3(points.map(([x, y], i) =>
    // One strand passes over the other, as in the mark.
    new Vector3((x - 110) / 118, (47 - y) / 118 - 0.02, 0.02 + 0.07 * Math.sin((i / 11) * Math.PI * 2) * (s ? -1 : 1)))))
  const tubes = curves.map((curve, s) => add(group, new TubeGeometry(curve, 120, 0.05, 14), s ? m.soft : m.hi))
  const total = tubes[0]!.geometry.index!.count
  const caps = curves.map((curve, s) => add(group, new SphereGeometry(0.05, 16, 12), s ? m.soft : m.hi, ...curve.getPointAt(0).toArray()))
  const node = add(group, new SphereGeometry(0.1, 28, 20), m.hi, ...curves[1]!.getPointAt(0.55).toArray())
  const pencil = new Group()
  group.add(pencil)
  // Built along +y with its point at the origin.
  add(pencil, new ConeGeometry(0.035, 0.1, 24), m.deep, 0, 0.05, 0).rotation.x = Math.PI
  add(pencil, new CylinderGeometry(0.11, 0.035, 0.2, 6), m.soft, 0, 0.2, 0)
  add(pencil, new CylinderGeometry(0.11, 0.11, 0.7, 6), m.body, 0, 0.65, 0)
  add(pencil, new CylinderGeometry(0.115, 0.115, 0.09, 24), m.soft, 0, 1.04, 0)
  add(pencil, new CylinderGeometry(0.105, 0.11, 0.13, 24), m.hi, 0, 1.15, 0)
  const at = new Vector3()
  const rest = new Vector3(0.7, -0.6, 0.25)
  return {
    group,
    scale: 0.9,
    update(t) {
      group.rotation.set(-0.12, mix(-0.75, -0.38, soft(t, 0, 1.6)), 0.03)
      const drawn = [step(t, 0.35, 1.05), step(t, 1.4, 1.05)].map(k => k * k * (3 - 2 * k))
      tubes.forEach((tube, i) => tube.geometry.setDrawRange(0, Math.floor((total * drawn[i]!) / 6) * 6))
      caps.forEach((cap, i) => { cap.visible = drawn[i]! > 0; cap.position.copy(curves[i]!.getPointAt(drawn[i]!)) })
      node.scale.setScalar(pop(t, 2.45, 0.5))
      const now = drawn[1]! > 0 ? 1 : 0
      curves[now]!.getPointAt(drawn[now]!, at)
      const away = soft(t, 2.45, 0.7)
      pencil.position.copy(at).lerp(rest, away)
      pencil.position.y += 0.015 * Math.sin(t * 1.4) * away
      pencil.rotation.set(0.7, 0, mix(-0.55, -0.8, away))
    },
  }
}

export const BUILD: Record<ObjectKind, (m: Materials) => Built> = { chat, laptop, phone, shop, cloud, design }

/** Gives the materials a theme's colours, and returns the rest of that theme. */
export function paintMaterials(m: Materials, light: boolean) {
  const c = light ? THEMES.light : THEMES.dark
  m.body.color.set(c.body)
  m.deep.color.set(c.deep)
  m.soft.color.set(c.soft)
  m.hi.color.set(c.hi)
  m.hi.emissive.set(c.hi)
  m.hi.emissiveIntensity = c.glow
  m.window.color.set(c.deep)
  m.window.emissive.set(light ? '#FFD9A8' : '#FFC27A')
  m.ground.opacity = c.shadow
  return c
}

/** Soft light from all round, which the glossy surfaces reflect. */
export function lightRoom(renderer: WebGLRenderer, scene: Scene) {
  const pmrem = new PMREMGenerator(renderer)
  const room = pmrem.fromScene(new RoomEnvironment(), 0.04)
  scene.environment = room.texture
  scene.environmentIntensity = 0.55
  pmrem.dispose()
  return room
}

/** The largest picture anyone asks for, in device pixels. */
const MAX = 760

export interface Studio {
  /** Draws one object at time `t` and copies it into a canvas; `lean` is where the pointer is, -1..1. */
  shoot(into: CanvasRenderingContext2D, kind: ObjectKind, t: number, size: number, lean: { x: number; y: number }): void
  theme(light: boolean): void
  dispose(): void
}

/**
 * One renderer for every service. Six objects as big pictures and six as small
 * ones would mean twelve WebGL contexts; here a single studio draws whichever
 * is asked for and hands the picture to that object's own 2D canvas.
 */
export function createStudio(rtl: boolean): Studio {
  const canvas = document.createElement('canvas')
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  renderer.setSize(MAX, MAX, false)
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap

  const scene = new Scene()
  const room = lightRoom(renderer, scene)

  const camera = new PerspectiveCamera(26, 1, 0.1, 30)
  camera.position.set(0, 0.55, 6.6)
  camera.lookAt(0, -0.02, 0)

  const side = rtl ? -1 : 1
  const key = new DirectionalLight('#ffffff', 2.4)
  key.position.set(-1.6 * side, 5, 3)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 5
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.02
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 10 })
  // The strip of light on the panel's far edge, falling on the object from that side.
  const lime = new PointLight('#BEF668', 14, 8)
  lime.position.set(2.6 * side, 0.2, 0.9)
  const warm = new PointLight('#FF8E40', 10, 8)
  warm.position.set(2.3 * side, -1.5, -0.6)
  scene.add(key, lime, warm)

  const m = materials()
  const ground = new Mesh(new PlaneGeometry(6, 6), m.ground)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const objects = new Map<ObjectKind, Built & { holder: Group }>()
  const get = (kind: ObjectKind) => {
    let object = objects.get(kind)
    if (!object) {
      const built = BUILD[kind](m)
      const holder = new Group()
      holder.add(built.group)
      holder.scale.setScalar(built.scale ?? 1)
      scene.add(holder)
      object = { ...built, holder }
      objects.set(kind, object)
    }
    return object
  }

  return {
    shoot(into, kind, t, size, lean) {
      const px = Math.min(MAX, Math.round(size))
      if (px < 2) return
      const object = get(kind)
      for (const [name, other] of objects) other.holder.visible = name === kind
      object.update(t)
      // Mirrored in Arabic, so it always opens toward the copy.
      object.holder.rotation.set(lean.y * 0.12, lean.x * 0.3 + (rtl ? 0.88 : 0), 0)
      // The pencil lies outside the drawing, on the side that turns away in Arabic.
      object.holder.position.x = rtl && kind === 'design' ? -0.2 : 0
      ground.visible = object.floor !== undefined
      ground.position.y = object.floor ?? 0
      renderer.setViewport(0, 0, px, px)
      renderer.setScissor(0, 0, px, px)
      renderer.setScissorTest(true)
      renderer.clear()
      renderer.render(scene, camera)
      into.clearRect(0, 0, into.canvas.width, into.canvas.height)
      into.drawImage(canvas, 0, MAX - px, px, px, 0, 0, into.canvas.width, into.canvas.height)
    },
    theme(light) {
      const c = paintMaterials(m, light)
      renderer.toneMappingExposure = c.exposure
      lime.color = new Color(light ? '#A78BFF' : '#BEF668')
    },
    dispose() {
      scene.traverse((o) => { if (o instanceof Mesh) (o.geometry as BufferGeometry).dispose() })
      Object.values(m).forEach(material => material.dispose())
      room.dispose()
      key.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
