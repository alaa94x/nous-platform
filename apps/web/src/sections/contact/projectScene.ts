import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide,
  Group, InstancedBufferAttribute, InstancedMesh, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  NeutralToneMapping, NormalBlending, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Quaternion, Scene, ShaderMaterial, SphereGeometry,
  SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer, type Material,
} from 'three'
import type { SceneHandle } from '@/components/scene/mountScene'
import { brainVoxels, hash } from '@/lib/brain-shape'
import { add, BUILD, lightRoom, materials, paintMaterials, pop, soft, step, type Built, type Materials, type ObjectKind } from '@/sections/capabilities/serviceObjects'

export type ProjectKind = ObjectKind | 'compass'
export interface ProjectState {
  name: string
  kinds: ProjectKind[]
  reachable: boolean
  /** How much of the idea is written, 0 to 1, and how many words it has. */
  share: number
  words: number
  sent: boolean
}
export interface ProjectScene extends SceneHandle {
  tell(state: ProjectState): void
  point(x: number, y: number): void
  /** Brings a service round to the front and keeps it there; null lets the orbits run on. */
  focus(kind: ProjectKind | null): void
}

/** Late enough that every object has settled. */
const REST = 4.4
/** Seconds a service takes to fall back into cubes and return to the mind. */
const LEAVE = 0.8
const TURN = Math.PI * 2
/** The camera looks down on the orbits from this far and this high. */
const FAR = 11
const HIGH = 0.56
/** The mind's cubes: how wide each is, and how many leave it to make one service. */
const EDGE = 0.1
const CHIPS = 26
/** The compass is no service: it stands over the mind, which looks for the way. */
const OVER = { y: 1.3, size: 0.52, reach: 2.75 }
/** The ring under the mind, which carries the name. */
const HALO = { r: 1.6, y: -1.95 }

interface Orbit { r: number; /** Its lean, sideways and forward. */ roll: number; pitch: number; /** The angle its first service stands at; 0 is nearest the visitor. */ from: number; count: number }

/**
 * Which orbits a number of services takes, from the inside out, how large each
 * service is, how far the whole reaches and how far it moves up to clear the name. Three share one orbit, four and
 * five take two, six take three. The leans and angles come from a search over
 * a full turn for the ones that keep every service clear of the others.
 */
export function orbitsFor(count: number): { orbits: Orbit[]; size: number; reach: number; up?: number } {
  const orbit = (n: number, r: number, roll = 0, pitch = 0, from = 0): Orbit => ({ r, roll, pitch, from, count: n })
  if (count <= 0) return { orbits: [], size: 0.6, reach: 1.9 }
  if (count === 1) return { orbits: [orbit(1, 1.5, 0.14, 0.12)], size: 0.56, reach: 2.35 }
  if (count === 2) return { orbits: [orbit(2, 1.55, 0.12, 0.12)], size: 0.54, reach: 2.4 }
  if (count === 3) return { orbits: [orbit(3, 1.6, 0.06, 0.14)], size: 0.52, reach: 2.45 }
  if (count === 4) return { orbits: [orbit(2, 1.54, -0.3, 0.28), orbit(2, 1.92, 0.19, 0.22, 4.43)], size: 0.5, reach: 2.65 }
  if (count === 5) return { orbits: [orbit(2, 1.59, -0.13, 0.2), orbit(3, 2.44, -0.03, 0.29, 0.4)], size: 0.375, reach: 2.82, up: 0.34 }
  return { orbits: [orbit(2, 1.55, 0.2, 0.27), orbit(2, 2.04, -0.3, 0.12, 2.3), orbit(2, 2.47, -0.38, 0.26, 4.66)], size: 0.48, reach: 3.05 }
}

/** "Not sure yet": a compass whose needle searches, finds its way, and after a while looks again. */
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
    update(t) {
      dial.rotation.set(0.72, 0, 0)
      const turn = t % 9
      needle.rotation.y = -0.6 + 6 * Math.exp(-turn * 0.85) * Math.sin(turn * 2.6) + 0.05 * Math.sin(t * 1.2)
    },
  }
}

interface Piece {
  kind: ProjectKind
  built: Built
  holder: Group
  chips: InstancedMesh
  /** Which cubes of the mind it is made from. */
  born: number[]
  /** Its own clock, from the moment it was picked. */
  t: number
  /** Seconds since it was unpicked, or -1 while it stays. */
  gone: number
  r: number; a: number; roll: number; pitch: number; size: number
  /** How high above the orbits it stands; only the compass does. */
  lift: number
  /** How far it has stepped forward for the visitor, 0 to 1. */
  near: number
  at: Vector3
}

/** Drawn light: unlit, so it keeps its colour. */
const glow = () => new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })
/** An angle brought to -half a turn .. half a turn. */
const wrap = (a: number) => a - TURN * Math.round(a / TURN)
/** Smooth at both ends. */
const both = (t: number, from: number, long: number) => { const k = step(t, from, long); return k * k * (3 - 2 * k) }

/**
 * The visitor's project as a mind with its services in orbit. The mind is
 * there from the start and wakes with every answer; a picked service leaves it
 * as cubes, which gather in orbit as the service itself, and an unpicked one
 * goes back the same way. All orbits turn at one speed, so what is spread out
 * stays spread out.
 */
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
  key.position.set(-3 * side, 7, 5)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 4
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.02
  Object.assign(key.shadow.camera, { left: -3.8, right: 3.8, top: 3.8, bottom: -3.8, near: 1, far: 17 })
  const rim = new PointLight('#BEF668', 20, 12)
  rim.position.set(3.8 * side, 1.6, -1)
  const warm = new PointLight('#FF8E40', 14, 12)
  warm.position.set(3 * side, -2.4, 1.5)
  /** The mind's own light, on whatever goes round it. */
  const within = new PointLight('#BEF668', 0, 6)
  scene.add(key, rim, warm, within)

  const m = materials()
  const world = new Group()
  scene.add(world)

  // The mind, one draw call of small cubes that light up in the shader.
  const voxels = brainVoxels(EDGE)
  const u = {
    uTime: { value: 0 },
    /** How much of it is awake, and the light a new thought, a birth and the send give it. */
    uAwake: { value: 0 },
    uThought: { value: 9 },
    uSpot: { value: new Vector3() },
    uSpark: { value: 0 },
    uFlash: { value: 0 },
    uHi: { value: new Color() },
  }
  const mindMat = new MeshPhysicalMaterial({ metalness: 0, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.6 })
  mindMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 aCell; uniform float uFlash; varying vec3 vCell; varying vec2 vSeed;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position * (1. + .1 * uFlash);
        vCell = instanceMatrix[3].xyz; vSeed = aCell;
        transformed += normalize(vCell) * uFlash * (.04 + .2 * aCell.y);`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform float uAwake; uniform float uThought; uniform vec3 uSpot; uniform float uSpark; uniform float uFlash; uniform vec3 uHi;
        varying vec3 vCell; varying vec2 vSeed;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= .42 + .68 * vSeed.x;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float idle = smoothstep(.86, 1., sin(vCell.x * 3.4 + 1.6 * sin(vCell.y * 4.) + vCell.z * 2. - uTime * 1.1));
        float awake = smoothstep(1. - uAwake * .72, 1.04 - uAwake * .72, vSeed.y) * (.62 + .38 * sin(uTime * 1.6 + vSeed.y * 40.));
        float wave = exp(-18. * pow(length(vCell - vec3(.75, -.1, 0.)) - uThought * 2.1, 2.)) * step(uThought, 1.3);
        float near = exp(-7. * dot(vCell - uSpot, vCell - uSpot)) * uSpark;
        float heat = clamp(max(max(idle * .5, awake * .8), max(wave * .85, near)) * (.3 + .7 * vSeed.x) + uFlash, 0., 1.);
        heat = smoothstep(.12, .72, heat);
        diffuseColor.rgb = mix(diffuseColor.rgb, uHi * .55, heat);
        totalEmissiveRadiance += uHi * heat * heat * .5;`)
  }
  const brain = new InstancedMesh(new BoxGeometry(EDGE * 0.9, EDGE * 0.9, EDGE * 0.9), mindMat, voxels.length)
  const cells = new Float32Array(voxels.length * 2)
  const place = new Matrix4()
  voxels.forEach((q, i) => {
    brain.setMatrixAt(i, place.makeTranslation(q.x, q.y, q.z))
    cells[i * 2] = q.ridge
    cells[i * 2 + 1] = hash(i + 0.31)
  })
  brain.geometry.setAttribute('aCell', new InstancedBufferAttribute(cells, 2))
  brain.castShadow = brain.receiveShadow = true
  brain.frustumCulled = false
  world.add(brain)

  // The orbits: thin circles of light, each brighter just behind the services that ride it.
  const circle = new CatmullRomCurve3(Array.from({ length: 64 }, (_, i) => new Vector3(Math.sin((i / 64) * TURN), 0, Math.cos((i / 64) * TURN))), true)
  const circleGeometry = new TubeGeometry(circle, 200, 0.0085, 6, true)
  const rings = [0, 1, 2].map(() => {
    const material = new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide,
      uniforms: { uInk: { value: new Color() }, uHi: { value: new Color() }, uOn: { value: 0 }, uDraw: { value: 0 }, uRiders: { value: new Vector3() }, uCount: { value: 1 } },
      vertexShader: 'varying float vA; void main() { vA = uv.x * 6.2831853; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uInk; uniform vec3 uHi; uniform float uOn; uniform float uDraw; uniform vec3 uRiders; uniform float uCount; varying float vA;
        float behind(float a) { return mod(a - vA, 6.2831853); }
        void main() {
          if (behind(uRiders.x) > uDraw * 6.3) discard;
          float trail = exp(-behind(uRiders.x) * 1.7);
          if (uCount > 1.5) trail = max(trail, exp(-behind(uRiders.y) * 1.7));
          if (uCount > 2.5) trail = max(trail, exp(-behind(uRiders.z) * 1.7));
          gl_FragColor = vec4(mix(uInk, uHi, trail), uOn * (.34 + .66 * trail));
          #include <colorspace_fragment>
        }`,
    })
    const mesh = new Mesh(circleGeometry, material)
    // Mirrored in Arabic, so everything goes round the way reading does.
    const holder = new Group()
    holder.scale.x = side
    holder.add(mesh)
    world.add(holder)
    return { mesh, material, r: 1, roll: 0, pitch: 0, on: 0, draw: 0 }
  })

  // The ring under the mind: the name stands on it, and a light runs round it once there is somewhere to reply to.
  const base = new Group()
  base.position.y = HALO.y
  scene.add(base)
  const railMat = glow()
  const rail = new Mesh(circleGeometry, railMat)
  rail.scale.set(HALO.r, 1.3, HALO.r)
  base.add(rail)
  const runner = glow()
  const beads = Array.from({ length: 34 }, (_, i) => {
    const bead = new Mesh(new SphereGeometry(0.04 * (1 - i / 38), 10, 8), runner)
    base.add(bead)
    return bead
  })
  const pool = document.createElement('canvas')
  pool.width = pool.height = 128
  const wash = pool.getContext('2d')
  if (wash) {
    const run = wash.createRadialGradient(64, 64, 0, 64, 64, 64)
    run.addColorStop(0, 'rgba(255,255,255,.9)')
    run.addColorStop(0.4, 'rgba(255,255,255,.32)')
    run.addColorStop(1, 'rgba(255,255,255,0)')
    wash.fillStyle = run
    wash.fillRect(0, 0, 128, 128)
  }
  const poolMap = new CanvasTexture(pool)
  const poolMat = new MeshBasicMaterial({ map: poolMap, transparent: true, depthWrite: false, toneMapped: false })
  const floor = new Mesh(new PlaneGeometry(HALO.r * 2, HALO.r * 2), poolMat)
  floor.rotation.x = -Math.PI / 2
  base.add(floor)

  // The name, curved along the front of that ring. Drawn as text on a canvas, so Arabic joins as it should.
  const plaque = document.createElement('canvas')
  plaque.width = 1120
  plaque.height = 176
  const ink = plaque.getContext('2d')
  const nameMap = new CanvasTexture(plaque)
  nameMap.colorSpace = SRGBColorSpace
  // It is seen at a quarter of its size: without smaller copies the letters would break up.
  nameMap.minFilter = LinearMipmapLinearFilter
  nameMap.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const nameMat = new MeshBasicMaterial({ map: nameMap, transparent: true, depthWrite: false, toneMapped: false })
  const arc = 1.9
  const tall = (arc * HALO.r * plaque.height) / plaque.width
  const plate = new Mesh(new CylinderGeometry(HALO.r + 0.02, HALO.r + 0.02, tall, 48, 1, true, -arc / 2, arc), nameMat)
  plate.position.y = -tall / 2 - 0.05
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

  // Small lights that carry a thought from the mind to each service.
  const sparkMat = glow()
  const sparkGeometry = new SphereGeometry(0.045, 12, 8)

  // Sent: rings of light that open out from the mind.
  const shellGeometry = new TorusGeometry(1, 0.01, 8, 96)
  const shells = [0, 1, 2].map(() => {
    const shell = new Mesh(shellGeometry, glow())
    scene.add(shell)
    return shell
  })

  const chipGeometry = new BoxGeometry(EDGE, EDGE, EDGE)
  const chipMat = new MeshStandardMaterial({ roughness: 0.4 })
  const pieces = new Map<ProjectKind, Piece>()
  /** Pieces that left, kept for the next time they are picked. */
  const spare = new Map<ProjectKind, Piece>()
  const sparks = new Map<ProjectKind, Mesh>()
  const order: ProjectKind[] = []
  let state: ProjectState = { name: '', kinds: [], reachable: false, share: 0, words: 0, sent: false }
  let told = false
  /** The next frame puts everything straight where it belongs. */
  let settle = still
  let light = false
  let time = 0
  let sentFor = -1
  /** How far round the orbits are. */
  let phase = 0
  let held: ProjectKind | null = null
  /** The one just picked, shown at the front until this time. */
  let fresh: { kind: ProjectKind; until: number } | null = null
  const now = { lost: 0, up: 0, awake: 0, reach: 0, zoom: 1.45, spin: 0 }
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 }
  const dress = (material: MeshBasicMaterial, opacity: number) => { material.opacity = opacity; material.visible = opacity > 0.004 }

  const from = new Vector3()
  const to = new Vector3()
  const spot = new Vector3()
  const spin = new Quaternion()
  const grain = new Vector3()
  const axis = new Vector3(0.4, 1, 0.2).normalize()

  const ride = (piece: Piece, squeeze: number) => {
    const a = piece.a + phase
    const r = piece.r * squeeze
    const x = r * Math.sin(a)
    const z = r * Math.cos(a)
    const y = -z * Math.sin(piece.pitch)
    piece.at.set((x * Math.cos(piece.roll) - y * Math.sin(piece.roll)) * side, x * Math.sin(piece.roll) + y * Math.cos(piece.roll) + piece.lift * squeeze, z * Math.cos(piece.pitch))
  }

  const frame = (dt: number) => {
    time += dt
    if (state.sent && !still) sentFor += dt
    const ease = (rate: number) => (settle ? 1 : 1 - Math.exp(-dt * rate))
    const guide = pieces.get('compass')
    const lost = !!guide && guide.gone < 0
    const riding = order.filter(kind => kind !== 'compass')
    const { orbits, size, reach, up = 0 } = orbitsFor(riding.length)

    // Once sent: round faster, into the mind, a flash, and out again in order.
    const gather = still ? 0 : both(sentFor, 0.35, 0.85) * (1 - both(sentFor, 1.45, 1.1))
    const squeeze = 1 - gather * 0.97
    u.uFlash.value = sentFor > 1.1 && !still ? soft(sentFor, 1.1, 0.16) * Math.exp(-Math.max(0, sentFor - 1.26) * 2.6) : 0

    const answered = (state.name ? 0.2 : 0) + (state.reachable ? 0.2 : 0) + (order.length ? 0.25 : 0) + 0.35 * state.share
    now.awake += ((state.sent ? 1 : answered) - now.awake) * ease(2)
    now.lost += ((lost ? 1 : 0) - now.lost) * ease(2.6)
    now.up += (up - now.up) * ease(2.6)
    now.reach += ((state.reachable ? 1 : 0) - now.reach) * ease(4)
    now.zoom += (Math.min(1.45, 2.95 / (lost ? OVER.reach : reach)) - now.zoom) * ease(2.6)
    tilt.x += (tilt.tx - tilt.x) * ease(4)
    tilt.y += (tilt.ty - tilt.y) * ease(4)

    world.scale.setScalar(now.zoom)
    world.rotation.set(tilt.y * 0.08, tilt.x * 0.14, 0)
    world.position.y = 0.3 + now.up - 0.3 * now.lost + 0.03 * Math.sin(time * 0.9)

    u.uTime.value = time
    u.uAwake.value = now.awake
    u.uThought.value += dt
    u.uSpark.value *= Math.exp(-dt * 1.5)
    brain.scale.setScalar(0.94 + 0.012 * Math.sin(time * 1.3) - 0.05 * gather)
    // It sways rather than spins, so its side, the shape people know, stays in view.
    brain.rotation.set(-0.34 + tilt.y * 0.12, (rtl ? Math.PI : 0) + side * (-0.3 + 0.22 * Math.sin(time * 0.32)) + tilt.x * 0.3, 0)
    brain.updateMatrix()

    // Whichever is held or just picked comes round to the front; otherwise they all drift on.
    if (fresh && time > fresh.until) fresh = null
    const wanted = held ?? fresh?.kind
    const lead = wanted && wanted !== 'compass' ? pieces.get(wanted) : undefined
    const front = lead && lead.gone < 0 ? lead : null
    now.spin += ((front ? 0 : 0.17) - now.spin) * ease(2)
    if (front && !gather) phase += Math.max(-3.4 * dt, Math.min(3.4 * dt, wrap(-(front.a + phase)) * ease(3.2)))
    if (still) { if (front) phase = -front.a } else phase += dt * (now.spin + 7 * gather)

    let slot = 0
    orbits.forEach((orbit) => {
      for (let i = 0; i < orbit.count; i++) {
        const piece = pieces.get(riding[slot++]!)
        if (!piece) continue
        const a = orbit.from + (i / orbit.count) * TURN
        // A new one starts on its orbit; the others glide to where they belong now.
        const k = piece.t === 0 ? 1 : ease(2.8)
        piece.r += (orbit.r - piece.r) * k
        piece.a += wrap(a - piece.a) * k
        piece.roll += (orbit.roll - piece.roll) * k
        piece.pitch += (orbit.pitch - piece.pitch) * k
        piece.size += (size - piece.size) * k
        piece.t += dt
      }
    })
    if (guide && lost) {
      guide.r = 0
      guide.lift = OVER.y
      guide.size = OVER.size
      guide.t += dt
    }
    for (const piece of pieces.values()) {
      const leaving = piece.gone >= 0
      if (leaving) {
        piece.gone += dt
        if (piece.gone >= LEAVE || still) {
          piece.holder.visible = piece.chips.visible = false
          pieces.delete(piece.kind)
          spare.set(piece.kind, piece)
          continue
        }
      }
      const t = still ? REST : piece.t
      ride(piece, squeeze)
      piece.near += ((piece === front ? 1 : 0) - piece.near) * ease(4)
      const whole = pop(t, 0.62, 0.7) * (leaving ? 1 - both(piece.gone, 0, 0.3) : 1)
      piece.holder.visible = whole > 0.001 && squeeze > 0.08
      piece.holder.scale.setScalar(Math.max(0.0001, whole * piece.size * (piece.built.scale ?? 1) * (1 + 0.14 * piece.near) * (1 - 0.85 * gather)))
      piece.holder.position.copy(piece.at)
      piece.holder.position.y += 0.035 * Math.sin(time * 1.1 + piece.a * 2)
      piece.holder.rotation.set(-0.26, (rtl && piece !== guide ? 0.88 : 0) - world.rotation.y * 0.5, 0)
      piece.built.update(Math.max(0, t - 0.6))

      // The cubes on their way between the mind and the service.
      const flying = !still && (leaving ? true : t < 1.25)
      piece.chips.visible = flying
      if (!flying) continue
      piece.born.forEach((cell, i) => {
        const late = (i / CHIPS) * 0.4
        const k = leaving ? 1 - both(piece.gone, late * 0.6, 0.52) : both(t, late, 0.72)
        const q = voxels[cell]!
        from.set(q.x, q.y, q.z).applyMatrix4(brain.matrix)
        // They end spread through the service's own volume, where it then appears.
        to.set(hash(i + 0.2) - 0.5, hash(i + 0.4) - 0.5, hash(i + 0.6) - 0.5).multiplyScalar(piece.size * 1.5).add(piece.at)
        spot.lerpVectors(from, to, k)
        const bow = Math.sin(Math.PI * k)
        spot.y += bow * (0.35 + 0.45 * hash(i + 0.8))
        spot.x += bow * (hash(i + 0.9) - 0.5) * 0.7
        const shown = leaving ? both(piece.gone, 0, 0.14) * step(k, 0, 0.08) : step(t, late, 0.05) * (1 - both(t, 0.85, 0.35))
        place.compose(spot, spin.setFromAxisAngle(axis, k * 5 + i), grain.setScalar(Math.max(0.0001, shown * (1 + 0.5 * bow))))
        piece.chips.setMatrixAt(i, place)
      })
      piece.chips.instanceMatrix.needsUpdate = true
    }

    // An orbit that is added splits off from the one inside it, and folds back into it when it goes.
    slot = 0
    rings.forEach((ring, i) => {
      const orbit = orbits[i]
      const goal = orbit ?? orbits[orbits.length - 1]
      if (orbit && ring.on < 0.01) {
        const inner = rings[i - 1]
        Object.assign(ring, inner && inner.on > 0.3 ? { r: inner.r, roll: inner.roll, pitch: inner.pitch, draw: 1 } : { r: orbit.r, roll: orbit.roll, pitch: orbit.pitch, draw: 0 })
      }
      if (goal) {
        ring.r += (goal.r - ring.r) * ease(2.8)
        ring.roll += (goal.roll - ring.roll) * ease(2.8)
        ring.pitch += (goal.pitch - ring.pitch) * ease(2.8)
      }
      ring.on += ((orbit ? 1 : 0) - ring.on) * ease(orbit ? 5 : 4)
      ring.draw = still ? 1 : Math.min(1, ring.draw + dt / 1.1)
      ring.mesh.visible = ring.on > 0.01
      ring.mesh.scale.set(ring.r * squeeze, 1, ring.r * squeeze)
      ring.mesh.rotation.set(ring.pitch, 0, ring.roll, 'ZXY')
      const riders = ring.material.uniforms['uRiders']!.value as Vector3
      if (orbit) {
        for (let n = 0; n < Math.min(3, orbit.count); n++) riders.setComponent(n, (pieces.get(riding[slot + n]!)?.a ?? 0) + phase)
        ring.material.uniforms['uCount']!.value = orbit.count
        slot += orbit.count
      }
      ring.material.uniforms['uOn']!.value = ring.on * (1 - 0.6 * gather)
      ring.material.uniforms['uDraw']!.value = both(ring.draw, 0, 1)
    })

    // Every word sends a light from the mind to each service.
    dress(sparkMat, still ? 0 : 1)
    for (const [kind, spark] of sparks) {
      const piece = pieces.get(kind)
      const k = step(u.uThought.value, 0.15, 0.75)
      spark.visible = !!piece && piece.gone < 0 && piece.t > 1.2 && k > 0 && k < 1 && !gather
      if (!spark.visible || !piece) continue
      spark.position.copy(piece.at).multiplyScalar(0.35 + 0.65 * both(k, 0, 1))
      spark.scale.setScalar(Math.sin(Math.PI * k) + 0.001)
    }

    dress(railMat, 0.34 + 0.3 * now.reach)
    dress(runner, still ? 0 : now.reach)
    beads.forEach((bead, i) => {
      const a = (time * 0.75 - i * 0.017) * side
      bead.position.set(Math.sin(a) * HALO.r, 0, Math.cos(a) * HALO.r)
      bead.visible = now.reach > 0.01
    })
    dress(poolMat, (light ? 0.3 : 0.1) + (light ? 0.35 : 0.3) * now.awake + 0.4 * u.uFlash.value)
    within.intensity = 1 + now.awake * (light ? 5 : 7) + u.uFlash.value * 30

    shells.forEach((shell, i) => {
      const k = still ? 0 : step(sentFor, 1.12 + i * 0.16, 1.5)
      shell.visible = k > 0 && k < 1
      shell.position.y = world.position.y
      shell.quaternion.copy(camera.quaternion)
      shell.scale.setScalar(0.8 + 4 * soft(k, 0, 1))
      dress(shell.material as MeshBasicMaterial, (1 - k) ** 2 * 0.8)
    })
    settle = still
    renderer.render(scene, camera)
  }

  return {
    resize(w, h, dpr) {
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.position.set(0, FAR * Math.sin(HIGH) - 0.32, FAR * Math.cos(HIGH))
      camera.lookAt(0, -0.32, 0)
      // The widest orbit and the name under it stay in view, whichever side is the short one.
      camera.fov = 2 * Math.atan(Math.max(2.72, 3.1 / camera.aspect) / FAR) * (180 / Math.PI)
      camera.updateProjectionMatrix()
    },
    frame,
    theme(isLight) {
      light = isLight
      const c = paintMaterials(m, isLight)
      renderer.toneMappingExposure = c.exposure
      mindMat.color.set(isLight ? '#8A72EE' : '#5C42BE')
      u.uHi.value.set(isLight ? '#A4E635' : '#B4F050')
      chipMat.color.set(isLight ? '#7FB82A' : '#6E9A2C')
      chipMat.emissive.set(isLight ? '#8FD322' : '#A6E83C')
      chipMat.emissiveIntensity = 0.45
      rim.color.set(isLight ? '#A78BFF' : '#BEF668')
      within.color.set(isLight ? '#D6F59A' : '#BEF668')
      nameMat.color.set(isLight ? '#2B2166' : '#FFFFFF')
      for (const { material } of rings) {
        material.uniforms['uInk']!.value.set(isLight ? '#8E7DE8' : '#8D80E8')
        material.uniforms['uHi']!.value.set(isLight ? '#6A2BE0' : '#BEF668')
      }
      for (const material of [railMat, runner, sparkMat, ...shells.map(s => s.material as MeshBasicMaterial)]) material.color.set(isLight ? '#6A2BE0' : '#BEF668')
      railMat.color.set(isLight ? '#8E7DE8' : '#8D80E8')
      poolMat.color.set(isLight ? '#B9A9FF' : '#BEF668')
      poolMat.blending = isLight ? NormalBlending : AdditiveBlending
      poolMat.needsUpdate = true
    },
    tell(next) {
      const before = new Set(order)
      if (told && next.words > state.words && u.uThought.value > 0.45) u.uThought.value = 0
      state = next
      writeName(next.name)
      order.length = 0
      order.push(...next.kinds)
      for (const kind of order) {
        if (before.has(kind)) continue
        let piece = pieces.get(kind) ?? spare.get(kind)
        if (!piece) {
          const built = kind === 'compass' ? compass(m) : BUILD[kind](m)
          const holder = new Group()
          holder.add(built.group)
          const chips = new InstancedMesh(chipGeometry, chipMat, CHIPS)
          chips.frustumCulled = false
          const spark = new Mesh(sparkGeometry, sparkMat)
          world.add(holder, chips, spark)
          sparks.set(kind, spark)
          piece = { kind, built, holder, chips, born: [], t: 0, gone: -1, r: 1, a: 0, roll: 0, pitch: 0, size: 0, lift: 0, near: 0, at: new Vector3() }
        }
        spare.delete(kind)
        // It is taken from one place on the mind, a different one each time.
        const seat = voxels[Math.floor(Math.random() * voxels.length)]!
        const away = (i: number) => (voxels[i]!.x - seat.x) ** 2 + (voxels[i]!.y - seat.y) ** 2 + (voxels[i]!.z - seat.z) ** 2
        piece.born = voxels.map((_, i) => i).sort((a, b) => away(a) - away(b)).slice(0, CHIPS)
        // Sent already: this is the thank-you screen, where they are all out.
        piece.t = next.sent && !told ? REST : 0
        if (piece.t) settle = true
        pieces.set(kind, piece)
        if (told && !next.sent) {
          fresh = { kind, until: time + 2.6 }
          u.uSpot.value.set(seat.x, seat.y, seat.z)
          u.uSpark.value = 1
        }
      }
      for (const piece of pieces.values()) piece.gone = order.includes(piece.kind) ? -1 : Math.max(0, piece.gone)
      if (next.sent && sentFor < 0) sentFor = 0
      told = true
      if (still) { frame(0); frame(0) }
    },
    point(x, y) { tilt.tx = x; tilt.ty = y },
    focus(kind) {
      held = kind
      if (kind) fresh = null
      if (still) frame(0)
    },
    dispose() {
      gone = true
      const used = new Set<Material>(Object.values(m))
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return
        ;(o.geometry as BufferGeometry).dispose()
        used.add(o.material as Material)
        if (o instanceof InstancedMesh) o.dispose()
      })
      used.forEach(material => material.dispose())
      nameMap.dispose()
      poolMap.dispose()
      room.dispose()
      key.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
