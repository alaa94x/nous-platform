import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group,
  LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, NormalBlending, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry,
  PointLight, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3, WebGLRenderer, type Material,
} from 'three'
import type { SceneHandle } from '@/components/scene/mountScene'
import {
  add, BUILD, lightRoom, materials, outline, paintMaterials, pop, slab, soft, step, type Built, type Materials, type ObjectKind,
} from '@/sections/capabilities/serviceObjects'

export type ProjectKind = ObjectKind | 'compass'
export interface ProjectState {
  name: string
  kinds: ProjectKind[]
  reachable: boolean
  /** How much of the idea is written, 0 to 1. */
  share: number
  sent: boolean
}
export interface ProjectScene extends SceneHandle {
  tell(state: ProjectState): void
  point(x: number, y: number): void
}

/** The platform: its side, height and the height of its top face. */
const SIDE = 4
const DEEP = 0.46
const TOP = DEEP / 2
/** Late enough that every object has settled. */
const REST = 4.4
const LEAVE = 0.45

/** Where things stand for a given number of them: x, z, then their size. */
const LAYOUTS: [number, number, number][][] = [
  [],
  [[0, 0, 1.12]],
  [[-0.92, 0.1, 0.8], [0.92, 0.1, 0.8]],
  [[-1, 0.62, 0.7], [1, 0.62, 0.7], [0, -0.95, 0.76]],
  [[-0.98, -0.85, 0.62], [0.98, -0.85, 0.62], [-0.98, 0.98, 0.6], [0.98, 0.98, 0.6]],
  [[-1.2, -0.9, 0.52], [0, -0.9, 0.52], [1.2, -0.9, 0.52], [-0.8, 1, 0.56], [0.8, 1, 0.56]],
  [[-1.22, -0.85, 0.52], [0, -0.85, 0.52], [1.22, -0.85, 0.52], [-1.22, 1.05, 0.5], [0, 1.05, 0.5], [1.22, 1.05, 0.5]],
]

/** "Not sure yet": a compass whose needle swings, then finds its way. */
function compass(m: Materials): Built {
  const group = new Group()
  const dial = new Group()
  group.add(dial)
  add(dial, new CylinderGeometry(1, 1.04, 0.22, 64), m.body)
  add(dial, new CylinderGeometry(0.86, 0.86, 0.04, 64), m.deep, 0, 0.11, 0)
  add(dial, new TorusGeometry(0.93, 0.05, 16, 72), m.soft, 0, 0.12, 0).rotation.x = Math.PI / 2
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const tick = add(dial, new BoxGeometry(0.03, 0.02, i % 3 ? 0.07 : 0.15), m.soft, Math.sin(a) * 0.73, 0.14, Math.cos(a) * 0.73)
    tick.rotation.y = a
  }
  const needle = new Group()
  needle.position.y = 0.24
  dial.add(needle)
  const north = add(needle, new ConeGeometry(0.14, 0.62, 4), m.hi, 0, 0, -0.31)
  north.rotation.x = -Math.PI / 2
  north.scale.z = 0.4
  const south = add(needle, new ConeGeometry(0.14, 0.62, 4), m.soft, 0, 0, 0.31)
  south.rotation.x = Math.PI / 2
  south.scale.z = 0.4
  add(needle, new SphereGeometry(0.08, 20, 14), m.body, 0, 0.02, 0)
  return {
    group,
    floor: -0.72,
    update(t) {
      dial.rotation.set(0.72, 0, 0)
      needle.rotation.y = -0.6 + 7 * Math.exp(-t * 1.15) * Math.cos(t * 3.2) + 0.05 * Math.sin(t * 1.2)
    },
  }
}

/** The closed box the project waits in: its side, its walls' thickness, and how small the platform is under it. */
const BOX = 1.9
const WALL = 0.09
const PLINTH = 0.6
/** Seconds the box takes to open into the platform, and how far open it is when things start coming out. */
const OPEN = 1.05
const OUT = 0.42

interface Piece {
  kind: ProjectKind
  built: Built
  holder: Group
  /** Its own clock, from the moment it was picked. */
  t: number
  /** Seconds since it was unpicked, or -1 while it stays. */
  gone: number
  x: number; z: number; size: number
}

/** Drawn light: unlit, so it keeps its colour. */
const glow = () => new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })

export function createProject(canvas: HTMLCanvasElement, { rtl, still, font }: { rtl: boolean; still: boolean; font: string }): ProjectScene {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap

  const scene = new Scene()
  const room = lightRoom(renderer, scene)
  const camera = new PerspectiveCamera(30, 1, 0.1, 40)
  const side = rtl ? -1 : 1

  const key = new DirectionalLight('#ffffff', 2.4)
  key.position.set(-2.4 * side, 7, 4.5)
  key.castShadow = true
  key.shadow.mapSize.set(1536, 1536)
  key.shadow.radius = 5
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.02
  Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 16 })
  const lime = new PointLight('#BEF668', 22, 10)
  lime.position.set(3.6 * side, 1.4, 1)
  const warm = new PointLight('#FF8E40', 16, 10)
  warm.position.set(3 * side, -1.4, -1)
  /** The idea, lighting everything on the platform from below. */
  const within = new PointLight('#BEF668', 0, 6)
  within.position.y = 0.7
  scene.add(key, lime, warm)

  const m = materials()
  const world = new Group()
  scene.add(world)
  world.add(within)

  // The platform: a deep block, a paler lip, and a face that lights up from inside.
  const base = new Group()
  world.add(base)
  const flat = (mesh: Mesh) => { mesh.rotation.x = -Math.PI / 2; return mesh }
  flat(add(base, slab(SIDE, SIDE, DEEP, 0.42, 0.05), m.body))
  const face = new MeshStandardMaterial({ roughness: 0.82, metalness: 0 })
  flat(add(base, slab(SIDE - 0.26, SIDE - 0.26, 0.05, 0.32, 0.012), face, 0, TOP + 0.004, 0))
  const top = TOP + 0.03
  // Its light is brightest in the middle and gone before the edge, so the things on it stay clear.
  const pool = document.createElement('canvas')
  pool.width = pool.height = 128
  const wash = pool.getContext('2d')
  if (wash) {
    const run = wash.createRadialGradient(64, 64, 0, 64, 64, 64)
    run.addColorStop(0, '#ffffff')
    run.addColorStop(0.45, '#6a6a6a')
    run.addColorStop(1, '#000000')
    wash.fillStyle = run
    wash.fillRect(0, 0, 128, 128)
  }
  const poolMap = new CanvasTexture(pool)
  // The face's own coordinates run from its centre, in scene units.
  poolMap.repeat.set(1 / (SIDE - 0.26), 1 / (SIDE - 0.26))
  poolMap.offset.set(0.5, 0.5)
  face.emissiveMap = poolMap

  const line = glow()
  const rail = new CatmullRomCurve3(outline(SIDE - 0.13, SIDE - 0.13, 0.37).getSpacedPoints(160).slice(0, -1).map(p => new Vector3(p.x, TOP + 0.012, -p.y)), true)
  const railMat = glow()
  base.add(new Mesh(new TubeGeometry(rail, 220, 0.018, 8, true), railMat))
  /** The light that runs round the edge once there is somewhere to reply to. */
  const runner = glow()
  const beads = Array.from({ length: 40 }, (_, i) => {
    const bead = new Mesh(new SphereGeometry(0.045 * (1 - i / 44), 10, 8), runner)
    base.add(bead)
    return bead
  })

  let light = false
  // Before anything is picked the project is a closed box. Every answer lifts its lid a little and lets
  // more light out; the first service opens it, and its walls fold down into the platform.
  const box = new Group()
  box.position.y = top
  world.add(box)
  const seam = glow()
  const wallShape = slab(BOX - 0.04, BOX, WALL, 0.09, 0.02)
  const frameShape = new CatmullRomCurve3(outline(BOX - 0.34, BOX - 0.34, 0.16).getSpacedPoints(90).slice(0, -1).map(p => new Vector3(p.x, p.y, 0)), true)
  const frameGeometry = new TubeGeometry(frameShape, 140, 0.011, 6, true)
  // The two crossing waves of the company's mark.
  const wave = (up: number) => new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => {
    const x = (i / 39) * 2 - 1
    return new Vector3(x * 0.52, up * 0.17 * Math.sin(x * Math.PI * 1.25) * (1 - 0.25 * x * x), 0)
  })), 80, 0.022, 8)
  const waves = [wave(1), wave(-1)]
  const walls = [0, 1, 2, 3].map((i) => {
    const hinge = new Group()
    const turn = (i * Math.PI) / 2
    hinge.position.set((Math.sin(turn) * BOX) / 2, 0, (Math.cos(turn) * BOX) / 2)
    hinge.rotation.y = turn
    const leaf = new Group()
    hinge.add(leaf)
    box.add(hinge)
    add(leaf, wallShape, m.body, 0, BOX / 2, -WALL / 2)
    for (const geometry of [frameGeometry, ...waves]) {
      const drawing = new Mesh(geometry, seam)
      drawing.position.set(0, BOX / 2, 0.016)
      leaf.add(drawing)
    }
    return leaf
  })
  const lid = new Group()
  box.add(lid)
  flat(add(lid, slab(BOX + 0.1, BOX + 0.1, 0.13, 0.13, 0.03), m.body))
  const lidFrame = new Mesh(frameGeometry, seam)
  lidFrame.rotation.x = -Math.PI / 2
  lidFrame.position.y = 0.082
  lid.add(lidFrame)
  /** The light inside, seen through the gap under the lid. */
  const coreMat = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })
  const bowl = document.createElement('canvas')
  bowl.width = bowl.height = 128
  const pour = bowl.getContext('2d')
  if (pour) {
    const run = pour.createRadialGradient(64, 64, 0, 64, 64, 88)
    run.addColorStop(0, '#ffffff')
    run.addColorStop(0.5, '#c4c4c4')
    run.addColorStop(1, '#5c5c5c')
    pour.fillStyle = run
    pour.fillRect(0, 0, 128, 128)
  }
  const coreMap = new CanvasTexture(bowl)
  coreMap.colorSpace = SRGBColorSpace
  coreMat.map = coreMap
  const core = flat(new Mesh(new PlaneGeometry(BOX - 0.17, BOX - 0.17), coreMat))
  box.add(core)

  // Threads of light from each thing to the next.
  const threadGeometry = new BoxGeometry(1, 0.012, 0.03)
  const threads = Array.from({ length: 6 }, () => { const t = new Mesh(threadGeometry, line); world.add(t); return t })
  const sparkMat = glow()
  const sparks = threads.map(() => { const s = new Mesh(new SphereGeometry(0.05, 12, 8), sparkMat); world.add(s); return s })

  // The name, on the edge that faces the visitor. Drawn as text on a canvas, so Arabic joins as it should.
  const plaque = document.createElement('canvas')
  plaque.width = 1536
  plaque.height = 160
  const ink = plaque.getContext('2d')
  const nameMap = new CanvasTexture(plaque)
  nameMap.colorSpace = SRGBColorSpace
  // It is seen at a quarter of its size: without smaller copies the letters would break up.
  nameMap.minFilter = LinearMipmapLinearFilter
  nameMap.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const nameMat = new MeshBasicMaterial({ map: nameMap, transparent: true, depthWrite: false, toneMapped: false })
  const plate = new Mesh(new PlaneGeometry(3.36, 0.35), nameMat)
  plate.position.set(0, 0, SIDE / 2 + 0.012)
  base.add(plate)
  let shownName: string | null = null
  // The page's own font may still be on its way: the name is written again once it is in.
  let gone = false
  void document.fonts?.load(`500 104px ${font}`, rtl ? 'نوس' : 'Nous').then(() => {
    if (gone || !shownName) return
    const name = shownName
    shownName = null
    writeName(name)
    if (still) frame(0)
  }).catch(() => {})
  const writeName = (name: string) => {
    if (name === shownName || !ink) return
    shownName = name
    const room = plaque.width - 40
    let text = name
    let size = 104
    const set = () => { ink.font = `500 ${size}px ${font}` }
    set()
    while (size > 60 && ink.measureText(text).width > room) { size -= 4; set() }
    if (ink.measureText(text).width > room) {
      while (text.length > 1 && ink.measureText(`${text}…`).width > room) text = text.slice(0, -1)
      text = `${text.trimEnd()}…`
    }
    ink.clearRect(0, 0, plaque.width, plaque.height)
    ink.fillStyle = '#ffffff'
    ink.textAlign = 'center'
    ink.textBaseline = 'middle'
    ink.direction = /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr'
    ink.fillText(text, plaque.width / 2, plaque.height / 2 + 4)
    nameMap.needsUpdate = true
  }

  // Sent: a column of light, and rings that open out from the platform.
  const beamMat = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide })
  const fade = document.createElement('canvas')
  fade.width = 4
  fade.height = 128
  const shade = fade.getContext('2d')
  if (shade) {
    const run = shade.createLinearGradient(0, 0, 0, 128)
    run.addColorStop(0, 'rgba(255,255,255,0)')
    run.addColorStop(0.35, 'rgba(255,255,255,.04)')
    run.addColorStop(0.7, 'rgba(255,255,255,.2)')
    run.addColorStop(1, 'rgba(255,255,255,.75)')
    shade.fillStyle = run
    shade.fillRect(0, 0, 4, 128)
  }
  const beamMap = new CanvasTexture(fade)
  beamMat.map = beamMap
  const beam = new Mesh(new CylinderGeometry(1.98, 1.9, 2.1, 64, 1, true), beamMat)
  scene.add(beam)
  const ringGeometry = new TorusGeometry(1, 0.012, 8, 96)
  const rings = [0, 1, 2].map(() => {
    const ring = new Mesh(ringGeometry, glow())
    ring.rotation.x = Math.PI / 2
    scene.add(ring)
    return ring
  })

  const pieces = new Map<ProjectKind, Piece>()
  const order: ProjectKind[] = []
  let state: ProjectState = { name: '', kinds: [], reachable: false, share: 0, sent: false }
  let time = 0
  let sentFor = -1
  /** `open` runs evenly from the closed box to the platform; `charge` is how much light the answers have put in it. */
  const now = { share: 0, reach: 0, open: 0, charge: 0 }
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 }

  const dress = (material: MeshBasicMaterial, opacity: number) => { material.opacity = opacity; material.visible = opacity > 0.004 }

  const frame = (dt: number) => {
    time += dt
    if (state.sent && !still) sentFor += dt
    const ease = (rate: number) => (still ? 1 : 1 - Math.exp(-dt * rate))
    now.share += (state.share - now.share) * ease(3)
    now.reach += ((state.reachable ? 1 : 0) - now.reach) * ease(4)
    now.charge += ((state.name ? 0.34 : 0) + (state.reachable ? 0.33 : 0) + 0.33 * state.share - now.charge) * ease(3)
    // It closes again only once everything is back inside.
    const wanted = order.length > 0 || (!still && pieces.size > 0) || state.sent
    now.open = still ? Number(wanted) : Math.min(1, Math.max(0, now.open + (wanted ? dt / OPEN : -dt / (OPEN * 0.8))))
    const spread = soft(now.open, 0.3, 0.6)
    tilt.x += (tilt.tx - tilt.x) * ease(4)
    tilt.y += (tilt.ty - tilt.y) * ease(4)

    const lift = state.sent ? (still ? 1 : soft(sentFor, 0.25, 1.8)) : 0
    world.rotation.set(tilt.y * 0.06, side * (-0.62 + 0.26 * spread) + 0.07 * Math.sin(time * 0.4) + tilt.x * 0.22, 0)
    world.scale.setScalar(1.12 - 0.12 * spread)
    world.position.y = -1.2 + 0.3 * spread + 0.035 * Math.sin(time * 0.9) + lift * 0.42

    // The platform is only a foot for the box until the walls come down on it.
    const wide = PLINTH + (1 - PLINTH) * spread
    base.scale.set(wide, 1, wide)
    plate.scale.y = wide
    box.visible = now.open < 0.995
    if (box.visible) {
      const peek = still ? 0 : 0.05 * Math.max(0, Math.sin(time * 1.3)) ** 6
      const off = soft(now.open, 0, 0.5)
      lid.position.y = BOX + 0.07 + 0.03 + now.charge * 0.2 + peek + off * 1.5
      lid.rotation.y = off * 1.2 * side
      lid.scale.setScalar(Math.max(0.0001, 1 - soft(now.open, 0.2, 0.4)))
      walls.forEach((leaf, i) => {
        const fold = soft(now.open, 0.14 + i * 0.05, 0.5)
        leaf.rotation.x = (fold * Math.PI) / 2
        // Shorter as they lie down, so they end inside the platform's edge, then they sink into it.
        leaf.scale.y = 1 - 0.5 * fold
      })
      box.position.y = top - 0.16 * soft(now.open, 0.78, 0.2)
      // As the walls fall the light sinks with them and is gone.
      core.position.y = 0.06 + (BOX - 0.28) * (1 - soft(now.open, 0.05, 0.45))
      dress(coreMat, (0.55 + 0.45 * now.charge) * (1 - soft(now.open, 0.35, 0.4)))
      dress(seam, (0.42 + 0.48 * now.charge + (still ? 0 : 0.1 * Math.sin(time * 1.3))) * (1 - soft(now.open, 0.6, 0.35)))
    }

    const layout = LAYOUTS[Math.min(order.length, 6)]!
    for (const piece of pieces.values()) {
      const place = order.indexOf(piece.kind)
      if (place >= 0) {
        const [x, z, size] = layout[place] ?? [0, 0, 0.4]
        // Mirrored in Arabic, so the first choice stands on the side reading starts from.
        const k = still ? 1 : piece.t > 0 ? ease(5) : 0
        piece.x += (x * side - piece.x) * k
        piece.z += (z - piece.z) * k
        piece.size += (size - piece.size) * (piece.t > 0 ? k : 1)
        // Nothing comes out before the box is open enough.
        if (now.open >= OUT) piece.t += dt
      } else {
        piece.gone += dt
        if (piece.gone >= LEAVE || still) { piece.holder.visible = false; pieces.delete(piece.kind); spare.set(piece.kind, piece); continue }
      }
      const t = still ? REST : piece.t
      const away = place < 0 ? step(piece.gone, 0, LEAVE) : 0
      // It comes up out of the middle in an arc, and goes back the way it came.
      const rise = soft(t, 0, 0.75)
      const scale = piece.size * pop(t, 0, 0.7) * (1 - away * away) * (piece.built.scale ?? 1)
      const floor = (piece.built.floor ?? -1.2) * piece.size * (piece.built.scale ?? 1)
      piece.holder.visible = true
      piece.holder.scale.setScalar(Math.max(0.0001, scale))
      piece.holder.position.set(piece.x * (1 - away), top - floor * (1 - away) - (1 - rise) * 0.5 + Math.sin(Math.PI * rise) * 0.7, piece.z * (1 - away))
      piece.holder.rotation.y = (rtl ? 0.88 : 0) - world.rotation.y * 0.5
      piece.built.update(Math.max(0, t - 0.25))
    }

    // Threads go round, from each to the next; two things need only one.
    const links = order.length > 2 ? order.length : Math.max(0, order.length - 1)
    const lively = state.sent ? 1 : 0.55
    dress(line, 0.3 + 0.45 * lift + 0.2 * now.share)
    dress(sparkMat, still ? 0 : lively)
    // Round the outside of the layout, not across it.
    const ring = [...order].sort((a, b) => angle(pieces.get(a)) - angle(pieces.get(b)))
    threads.forEach((thread, i) => {
      const a = pieces.get(ring[i]!)
      const b = pieces.get(ring[(i + 1) % ring.length]!)
      const on = i < links && !!a && !!b
      thread.visible = sparks[i]!.visible = on
      if (!on) return
      const grown = still ? 1 : soft(Math.min(a.t, b.t), 0.5, 0.7)
      const dx = b.x - a.x
      const dz = b.z - a.z
      thread.position.set(a.x + dx / 2, top + 0.012, a.z + dz / 2)
      thread.rotation.y = -Math.atan2(dz, dx)
      thread.scale.x = Math.max(0.001, Math.hypot(dx, dz) * grown)
      const k = (time * (state.sent ? 0.9 : 0.35) + i / links) % 1
      sparks[i]!.position.set(a.x + dx * k, top + 0.03, a.z + dz * k)
      sparks[i]!.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * k) * grown))
    })

    dress(railMat, 0.22 + 0.3 * now.reach + 0.3 * lift + 0.1 * now.share)
    dress(runner, still ? 0 : now.reach)
    beads.forEach((bead, i) => {
      rail.getPointAt((time * (state.sent ? 0.3 : 0.11) - i * 0.0021 + 100) % 1, bead.position)
      bead.visible = now.reach > 0.01
    })
    face.emissiveIntensity = now.share * (light ? 0.45 : 0.5) + lift * 0.25
    within.intensity = now.share * (light ? 3 : 2.6) + lift * 4 + 9 * now.charge * (1 - now.open) + 12 * Math.sin(Math.PI * step(now.open, 0.1, 0.9))
    within.position.y = 1.5 - 0.8 * spread
    warm.intensity = 6 + 10 * spread
    lime.intensity = 22 + lift * 16

    const shine = state.sent ? (still ? 0.3 : soft(sentFor, 0.15, 0.7) * (0.36 + 0.64 * Math.exp(-Math.max(0, sentFor - 0.8) * 1.1))) : 0
    // The same light breaks out for a moment as the box opens.
    const burst = state.sent || still ? 0 : Math.sin(Math.PI * step(now.open, 0.04, 0.85)) * (wanted ? 1 : 0.4)
    dress(beamMat, Math.max(shine, burst) * (light ? 0.5 : 0.42))
    beam.visible = Math.max(shine, burst) > 0.01
    beam.scale.set(burst ? 0.46 : 1, burst ? 1.25 : 1, burst ? 0.46 : 1)
    beam.position.y = world.position.y + TOP + 1.05 * beam.scale.y
    rings.forEach((ring, i) => {
      const k = state.sent && !still ? step(sentFor, 0.2 + i * 0.3, 1.7) : 0
      ring.visible = k > 0 && k < 1
      ring.scale.setScalar(1.9 + 2.4 * soft(k, 0, 1))
      ring.position.y = -0.85
      dress(ring.material as MeshBasicMaterial, (1 - k) * 0.7)
    })
    renderer.render(scene, camera)
  }
  /** Pieces that left, kept for the next time they are picked. */
  const spare = new Map<ProjectKind, Piece>()
  const angle = (p?: Piece) => (p ? Math.atan2(p.z, p.x) : 0)

  return {
    resize(w, h, dpr) {
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      const far = 11
      camera.position.set(0, 4.9, 9.85)
      camera.lookAt(0, -0.12, 0)
      // The platform's corners and a full set of objects stay in view whichever side is the short one.
      camera.fov = 2 * Math.atan(Math.max(2.25, 2.85 / camera.aspect) / far) * (180 / Math.PI)
      camera.updateProjectionMatrix()
    },
    frame,
    theme(isLight) {
      light = isLight
      const c = paintMaterials(m, isLight)
      renderer.toneMappingExposure = c.exposure
      lime.color = new Color(isLight ? '#A78BFF' : '#BEF668')
      within.color = new Color(isLight ? '#B79CFF' : '#BEF668')
      face.color.set(isLight ? '#D9D2FF' : '#1D1740')
      face.emissive.set(isLight ? '#C9F27E' : '#A9E24E')
      for (const material of [line, railMat, runner, seam, sparkMat, beamMat, ...rings.map(r => r.material as MeshBasicMaterial)]) {
        material.color.set(isLight ? '#6A2BE0' : '#BEF668')
      }
      coreMat.color.set(isLight ? '#C9F27E' : '#D6FF8A')
      beamMat.blending = isLight ? NormalBlending : AdditiveBlending
      beamMat.needsUpdate = true
      beamMat.color.set(isLight ? '#B6EE5A' : '#BEF668')
    },
    tell(next) {
      const before = new Set(order)
      state = next
      writeName(next.name)
      order.length = 0
      order.push(...next.kinds.slice(0, 6))
      for (const kind of order) {
        if (before.has(kind)) continue
        let piece = pieces.get(kind) ?? spare.get(kind)
        if (!piece) {
          const built = kind === 'compass' ? compass(m) : BUILD[kind](m)
          const holder = new Group()
          holder.add(built.group)
          world.add(holder)
          piece = { kind, built, holder, t: 0, gone: -1, x: 0, z: 0, size: 0 }
        }
        // One that was put away comes out of the middle again.
        if (spare.delete(kind)) piece.x = piece.z = 0
        piece.t = 0
        pieces.set(kind, piece)
      }
      for (const piece of pieces.values()) piece.gone = order.includes(piece.kind) ? -1 : Math.max(0, piece.gone)
      if (next.sent && sentFor < 0) sentFor = 0
      if (still) frame(0)
    },
    point(x, y) { tilt.tx = x; tilt.ty = y },
    dispose() {
      gone = true
      const used = new Set<Material>(Object.values(m))
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return
        ;(o.geometry as BufferGeometry).dispose()
        used.add(o.material as Material)
      })
      used.forEach(material => material.dispose())
      nameMap.dispose()
      poolMap.dispose()
      coreMap.dispose()
      beamMap.dispose()
      room.dispose()
      key.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
