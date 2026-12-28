import { dustVertex, solidFragment, solidVertex, symbolFragment, symbolVertex } from './shaders'
import { makeShape, spread, VERTEX, type Shape } from './shapes'
import { JUMP, chase, type Pace } from './pace'
import { aboutX, aboutY, buildPath, clamp, DISTANCE, ease, FOV, glance, globeSize, mul, seen, TALL, type BeatPlan, type Pose } from './path'
import { createGlobe } from './globe'
import { SCENES } from './scenes'
import type { Screens, Stage } from './scenes/stage'
import type { ShapeName } from './stations'

export type { BeatPlan }

export interface WorldSetup {
  canvas: HTMLCanvasElement | OffscreenCanvas
  atlas: ImageBitmap | HTMLCanvasElement
  cols: number
  glyphs: number
  phone: boolean
  rtl: boolean
  light: boolean
  width: number
  height: number
  dpr: number
  beats: BeatPlan[]
}

export type WorldMessage =
  | { type: 'size'; width: number; height: number; dpr: number; beats: BeatPlan[] }
  | { type: 'theme'; light: boolean }
  /** Where the scroll stands. `lift` once the last station scrolls away, px. */
  | { type: 'beat'; beat: number; y: number; lift: number }
  | { type: 'pointer'; x: number; y: number; on: boolean }
  /** The symbols standing on the hero's figure: x, y (page px), glyph, opacity for each, and the scroll they were read at. */
  | { type: 'hero'; cells: Float32Array; y: number; font: number }
  | { type: 'run'; on: boolean }
  /** What stands on the screens of a scene, drawn by the page (screens.ts). */
  | { type: 'screens'; shape: ShapeName; screens: Screens }

/** What the scene tells the page: how far it has really come, and trouble. */
export type WorldReport = { type: 'ready' } | { type: 'at'; beat: number } | { type: 'failed' } | { type: 'screens'; shape: ShapeName }

/** The way as the shaders get it: this many places on it, from a little behind the visitor to well ahead. */
const MARKS = 40
const BEHIND = 4
const REACH = 32
/** Metal and glass send less back from afar than a flat colour, so a scene waiting its turn is drawn stronger. */
const SEEN = 1.9
/** Every object is about this tall in its own units. */
const UNIT = 2.4

const THEMES = {
  dark: { inks: ['#6B5DD6', '#17122F', '#CFC8FF', '#BEF668', '#FFC27A', '#7A6AE6'], edge: '#BEF668', fly: '#B9AEFF', hot: '#CFF98A' },
  light: { inks: ['#8576EA', '#2B2166', '#F3F0FF', '#6A2BE0', '#FFC27A', '#8B7BF0'], edge: '#7C3AED', fly: '#5A48C2', hot: '#7C3AED' },
}
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const p = gl.createProgram()!
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(kind)!
    gl.shaderSource(s, source)
    gl.compileShader(s)
    gl.attachShader(p, s)
    if (process.env.NODE_ENV !== 'production' && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
  }
  gl.linkProgram(p)
  const spots = new Map<string, WebGLUniformLocation | null>()
  const at = (name: string) => {
    if (!spots.has(name)) spots.set(name, gl.getUniformLocation(p, name))
    return spots.get(name)!
  }
  return { p, at }
}

/** A thing as the camera sees it, for the shaders: there the visitor's eye is at DISTANCE on z. */
const matrix = ({ r, p }: Pose, scale: number) => new Float32Array([
  r[0] * scale, r[1] * scale, r[2] * scale, 0,
  r[3] * scale, r[4] * scale, r[5] * scale, 0,
  r[6] * scale, r[7] * scale, r[8] * scale, 0,
  p[0], p[1], p[2] + DISTANCE, 1,
])

/**
 * The home page's one scene. It knows nothing of the page: it is told how far
 * the visitor has come and draws that. The same code runs in a worker or, where
 * a canvas cannot leave the page, on the page itself.
 */
export function createWorld(setup: WorldSetup, report: (r: WorldReport) => void) {
  const gl = setup.canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }) as WebGL2RenderingContext | null
  if (!gl) throw new Error('world: no WebGL2')
  const { phone, rtl } = setup
  const full = phone ? 2400 : 5600
  const motes = phone ? 260 : 640
  const ringed = phone ? 56 : 96
  let count = full
  let { width, height, dpr, beats, light } = setup
  let path = buildPath(beats, width, height, phone, rtl)
  const threads = phone ? 24 : 44
  /** Lowered when the device cannot keep up. */
  let quality = 1

  const solid = program(gl, solidVertex, solidFragment)
  const symbol = program(gl, symbolVertex, symbolFragment)
  const dust = program(gl, dustVertex, symbolFragment)

  // Randoms and a glyph for every symbol, shared by all the pictures.
  const seeds = new Float32Array(full * 4)
  for (let i = 0; i < full; i++) {
    for (let k = 0; k < 3; k++) seeds[i * 4 + k] = Math.random()
    seeds[i * 4 + 3] = Math.floor(Math.random() * setup.glyphs)
  }
  const buffer = (data: AllowSharedBufferSource, target: number = gl.ARRAY_BUFFER) => {
    const b = gl.createBuffer()!
    gl.bindBuffer(target, b)
    gl.bufferData(target, data, gl.STATIC_DRAW)
    return b
  }
  const seedBuffer = buffer(seeds)
  const heroFrom = buffer(new Float32Array(full * 4))
  const heroLook = buffer(new Float32Array(full * 3))
  let hero: { y: number } | null = null

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, setup.atlas)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)

  // ── Pictures, each fetched a little before it is due ──────────────────
  let globe: ReturnType<typeof createGlobe> | null = null
  interface Model { vao: WebGLVertexArrayObject | null; indices: number; type: number; points: WebGLBuffer; scene?: Awaited<ReturnType<Stage['add']>> }
  const models = new Map<ShapeName, Model>()
  const asked = new Set<ShapeName>()
  const upload = (s: Shape): Model => {
    const vao = gl.createVertexArray()!
    gl.bindVertexArray(vao)
    buffer(s.vertices)
    const stride = VERTEX * 4
    ;[[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([slot, size, from]) => {
      gl.enableVertexAttribArray(slot!)
      gl.vertexAttribPointer(slot!, size!, gl.FLOAT, false, stride, from!)
    })
    buffer(s.index, gl.ELEMENT_ARRAY_BUFFER)
    gl.bindVertexArray(null)
    return { vao, indices: s.index.length, type: s.index instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, points: buffer(s.points) }
  }
  // A service drawn by three.js: its code, its screens, then its place among the others.
  let stage: Stage | null = null
  /** Scenes ready to be prepared, one at a time, the nearest to the visitor first. */
  const line: Array<{ name: ShapeName; go: () => Promise<void> }> = []
  let preparing = false
  const prepare = async () => {
    if (preparing) return
    preparing = true
    const away = (name: ShapeName) => Math.abs(beats.findIndex(b => b.shape === name) + 1 - target)
    while (line.length && !gone) {
      line.sort((a, b) => away(a.name) - away(b.name))
      await line.shift()!.go()
      // A few frames in between, so that what moves keeps moving.
      await new Promise(r => setTimeout(r, 50))
    }
    preparing = false
  }
  const awaited = new Map<ShapeName, (s: Screens) => void>()
  const raise = async (name: ShapeName, load: NonNullable<(typeof SCENES)[ShapeName]>) => {
    const screens = new Promise<Screens>((done) => { awaited.set(name, done) })
    report({ type: 'screens', shape: name })
    const [build, { createStage }, pictures] = await Promise.all([load(), import('./scenes/stage'), screens])
    if (gone) return
    stage ??= createStage(gl, phone, rtl, texture)
    const own = stage
    const scene = await new Promise<Awaited<ReturnType<Stage['add']>>>((done, fail) => {
      line.push({ name, go: () => own.add(build, pictures).then(done, fail) })
      void prepare()
    })
    if (gone) return
    models.set(name, { vao: null, indices: 0, type: 0, points: buffer(spread(scene.surface.vertices, scene.surface.index, full)), scene })
    wake()
  }
  const need = (name: ShapeName | undefined, tries = 2, plain = false) => {
    if (!name || asked.has(name)) return
    asked.add(name)
    if (name === 'globe') {
      globe = createGlobe(gl, (v, f) => program(gl, v, f), full)
      models.set(name, { vao: null, indices: 0, type: 0, points: buffer(globe.points) })
      return
    }
    const scene = SCENES[name]
    if (scene && !plain) {
      // Without it the service still has its single solid.
      raise(name, scene).catch((e: unknown) => {
        if (process.env.NODE_ENV !== 'production') console.error(e)
        if (!gone) { asked.delete(name); need(name, 2, true) }
      })
      return
    }
    makeShape(name, full, phone).then((s) => { if (!gone) { models.set(name, upload(s)); wake() } }, () => {
      if (tries > 0) setTimeout(() => { asked.delete(name); need(name, tries - 1, plain) }, 1500)
      else if (!gone) report({ type: 'failed' })
    })
  }
  const needScenes = () => { if (models.has(beats[0]!.shape)) for (const plan of beats) if (SCENES[plan.shape]) need(plan.shape) }
  const symbols = gl.createVertexArray()!
  const motesVao = gl.createVertexArray()!
  gl.bindVertexArray(motesVao)
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuffer)
  gl.enableVertexAttribArray(2)
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0)

  // ── Where things are ──────────────────────────────────────────────────
  let beat = 0
  let target = 0
  const pace: Pace = { at: 0, speed: 0 }
  let jumped = false
  let y = 0
  let lift = 0
  let drift = 0
  let time = 0
  let fade = 1
  let told = -1
  const pointer = { x: 0, y: 0, on: 0, tx: 0, ty: 0, to: 0 }

  const model = (index: number, camera: Pose) => {
    const px = TALL / height
    const at = seen(camera, path.thing(index))
    // The page scrolls it away at its own distance, so it goes with the copy.
    at.p[1] += lift * px * (index >= path.globe ? -at.p[2] / DISTANCE : 1)
    if (!index) return matrix(at, 1)
    const plan = beats[index - 1]!
    if (plan.shape === 'globe') {
      // Small while it is far, so that it is a light in the distance before it is a world.
      const grown = 0.36 + 0.64 * ease(clamp(beat - path.globe + 1))
      return matrix({ r: mul(mul(aboutX(-pointer.y * 0.03), aboutY(pointer.x * 0.04)), at.r), p: at.p }, globeSize(phone) * grown)
    }
    const brain = plan.shape === 'brain'
    // Seen a second time it is the same thing, no larger.
    const own = index > 1 && beats[index - 2]!.shape === plan.shape ? beats[index - 2]! : plan
    at.p[1] += Math.sin(time * 0.7 + index) * 0.025
    // A scene is built for its own side of the page; a single solid is turned to it.
    const yaw = (rtl && !models.get(plan.shape)?.scene ? (brain ? 1 : 0.88) : 0) + Math.sin(time * 0.42) * (brain ? 0.16 : 0.09) + pointer.x * 0.2
    return matrix({ r: mul(at.r, mul(aboutX(-pointer.y * 0.12 + 0.03), aboutY(yaw))), p: at.p }, (own.place.size * TALL) / UNIT)
  }

  const frame = (dt: number) => {
    time += dt
    if (jumped) {
      // A jump across the page: a cut, not a race through everything between.
      jumped = false
      // From just before it, so that it is waited for like any other when it is not here yet.
      beat = Math.max(0, target - 0.0001)
      pace.speed = 0
      fade = 0
    }
    // Pictures still loading: wait at the last one that is here.
    pace.at = beat
    chase(pace, target, dt)
    let next = pace.at
    const due = Math.ceil(next)
    const missing = due > 0 && !models.has(beats[due - 1]!.shape)
    if (missing && next > beat) { next = Math.min(next, Math.max(beat, due - 1)); pace.speed = 0 }
    drift += (clamp((next - beat) / Math.max(dt, 0.004) / 4, -1, 1) - drift) * 0.12
    beat = next
    if (!missing || fade) fade = Math.min(1, fade + dt / 0.35)
    pointer.x += (pointer.tx - pointer.x) * 0.07
    pointer.y += (pointer.ty - pointer.y) * 0.07
    pointer.on += (pointer.to - pointer.on) * 0.08
    if (Math.abs(beat - told) > 0.002 || (beat === target && told !== beat)) { told = beat; report({ type: 'at', beat }) }
    need(beats[0]?.shape)
    need(beats[Math.floor(beat)]?.shape)
    need(beats[Math.floor(beat + 1.4)]?.shape)
    // Scenes weigh more than single solids, so they set off as soon as the visitor does.
    if (beat > 0.02) needScenes()

    const w = Math.round(width * dpr * quality)
    const h = Math.round(height * dpr * quality)
    if (setup.canvas.width !== w || setup.canvas.height !== h) { setup.canvas.width = w; setup.canvas.height = h }
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    const aspect = w / h
    const f = 1 / Math.tan(FOV / 2)
    const near = 0.2, distant = 40
    const zz = (distant + near) / (near - distant)
    const view = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, zz, -1, 0, 0, -DISTANCE * zz + (2 * distant * near) / (near - distant), DISTANCE])
    // The same, with the eye at the origin.
    const lens = view.slice()
    lens[14] = (2 * distant * near) / (near - distant)
    lens[15] = 0
    const theme = THEMES[light ? 'light' : 'dark']
    const inks = new Float32Array(theme.inks.flatMap(rgb))
    const px = h / TALL
    const font = (phone ? 11 : 13) * dpr * quality
    const mouse = [pointer.x, -pointer.y, pointer.on, aspect] as const

    const a = Math.floor(beat)
    const mix = beat - a
    const A = a > 0 ? models.get(beats[a - 1]!.shape) : undefined
    const B = mix > 0 ? models.get(beats[a]!.shape) : undefined
    const camera = path.camera(beat)
    const atA = model(a, camera)
    // The same picture seen from another place: the visitor moves, and nothing is rewritten.
    const same = !!A && A === B
    const atB = mix > 0 ? model(a + 1, camera) : atA
    const here = path.along(beat)
    const marks = new Float32Array(MARKS * 3)
    for (let i = 0; i < MARKS; i++) {
      const p = glance(camera, path.way(here - BEHIND + (i * REACH) / (MARKS - 1)))
      marks.set([p[0], p[1] + lift * TALL / height * 0.12, p[2] + DISTANCE], i * 3)
    }

    // ── Solids ──
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.useProgram(solid.p)
    gl.uniformMatrix4fv(solid.at('uView'), false, view)
    gl.uniform3fv(solid.at('uInk'), inks)
    gl.uniform3f(solid.at('uEye'), 0, 0, DISTANCE)
    gl.uniform3fv(solid.at('uEdge'), rgb(theme.edge))
    gl.uniform1f(solid.at('uDir'), rtl ? -1 : 1)
    gl.uniform1f(solid.at('uSide'), rtl ? -1 : 1)
    gl.uniform1f(solid.at('uLight'), light ? 1 : 0)
    gl.uniform1f(solid.at('uTime'), time)
    gl.uniform1f(solid.at('uAlpha'), fade)
    // The mind wakes as the visitor comes up to it.
    gl.uniform1f(solid.at('uAwake'), ease(clamp(beat * 2 - 1)))
    let quietly = false
    const draw = (m: Model, at: Float32Array, written: number, read: number, strength = 1, rest = 0, open = 1) => {
      if (m.scene) {
        const eye = at.slice()
        eye[14]! -= DISTANCE
        m.scene.draw({ lens, at: eye, written, read, rest, open, time, light, alpha: fade * strength, depth: clamp((-at[14]! - 5) / 20) * 0.75, edge: rgb(theme.edge) })
        gl.useProgram(solid.p)
        return
      }
      if (!m.vao) return
      gl.uniform1f(solid.at('uAlpha'), fade * strength)
      gl.uniformMatrix4fv(solid.at('uModel'), false, at)
      gl.uniform2f(solid.at('uShow'), written, read)
      gl.uniform1f(solid.at('uDepth'), clamp((-at[14]! - 5) / 20) * 0.75)
      gl.bindVertexArray(m.vao)
      gl.drawElements(gl.TRIANGLES, m.indices, m.type, 0)
    }
    if (A) draw(A, atA, 9, same || mix === 0 ? -9 : ((mix - (beats[a - 1]!.shape === 'brain' ? 0.24 : 0.1)) / 0.42) * 1.2 - 0.1)
    // What comes after shows already, small and faint, off in its own direction.
    const waits = (first: boolean) => (phone || a === 0 ? 0 : first ? 0.42 * (1 - ease(clamp((mix - 0.3) / 0.25))) : 0.42 * ease(clamp((mix - 0.62) / 0.34)))
    // The next is under way before the last is out of sight, so that a stop anywhere finds something standing.
    // A scene opens on the way, and shows what is not written of it yet in the same go.
    if (B && !same) draw(B, atB, (a ? (mix - 0.2) / 0.46 : (mix - 0.4) / 0.52) * 1.2 - 0.1, -9, 1, B.scene ? waits(true) * SEEN : 0, ease(clamp((mix - 0.2) / 0.55)))

    const hint = (index: number, strength: number) => {
      const m = strength > 0.01 && index <= beats.length ? models.get(beats[index - 1]!.shape) : undefined
      if (m && !(m === B && m.scene) && index > 1 && beats[index - 2]!.shape !== beats[index - 1]!.shape && index !== path.globe) draw(m, model(index, camera), 9, -9, m.scene ? strength * SEEN : strength, 0, 0)
    }
    if (a > 0) {
      hint(a + 1, waits(true))
      hint(a + 2, waits(false))
    }
    if (globe && beat > path.globe - (phone ? 1 : 1.4)) {
      const at = beat - path.globe
      globe.draw({
        view, model: model(path.globe, camera), at, time, light,
        alpha: fade * (at < 0 ? Math.max(0.6 * ease(clamp((at + 1.4) / 0.4)) * (phone ? 0 : 1), ease(clamp((at + 0.72) / 0.5))) : 1),
        side: phone ? 0 : rtl ? -1 : 1,
        floor: 1 - 2 * beats[path.globe - 1]!.place.y - beats[path.globe - 1]!.place.size - 0.1 + (2 * lift) / height,
        dot: px * 0.03, line: Math.max(1.6, px * 0.011), screen: [w, h],
      })
      if (at >= 0) quietly = true
    }

    // ── Symbols ──
    gl.depthMask(false)
    const flight = !same && B ? B : A
    const inFlight = !same && !!B
    if (flight) {
      gl.useProgram(symbol.p)
      gl.bindVertexArray(symbols)
      const slot = (n: number, from: WebGLBuffer, size: number) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, from)
        gl.enableVertexAttribArray(n)
        gl.vertexAttribPointer(n, size, gl.FLOAT, false, 0, 0)
      }
      const offHero = inFlight && a === 0
      slot(0, offHero ? heroFrom : (A ?? flight).points, 4)
      slot(1, flight.points, 4)
      slot(2, seedBuffer, 4)
      slot(3, heroLook, 3)
      gl.uniformMatrix4fv(symbol.at('uView'), false, view)
      gl.uniformMatrix4fv(symbol.at('uFrom'), false, atA)
      gl.uniformMatrix4fv(symbol.at('uTo'), false, inFlight ? atB : atA)
      gl.uniform3fv(symbol.at('uInk'), inks)
      gl.uniform1f(symbol.at('uMix'), inFlight ? mix : 0)
      gl.uniform3fv(symbol.at('uWay'), marks)
      gl.uniform2f(symbol.at('uRiver'), path.along(a) + 5 - here, path.along(Math.min(a + 1, beats.length)) + 5 - here)
      gl.uniform1f(symbol.at('uDir'), rtl ? -1 : 1)
      gl.uniform1f(symbol.at('uHero'), offHero ? 1 : 0)
      gl.uniform1f(symbol.at('uPx'), px)
      gl.uniform1f(symbol.at('uFont'), font * 1.6)
      gl.uniform1f(symbol.at('uTime'), time)
      gl.uniform4f(symbol.at('uPointer'), ...mouse)
      gl.uniform1f(symbol.at('uFade'), fade)
      gl.uniform3fv(symbol.at('uFly'), rgb(theme.fly))
      gl.uniform3fv(symbol.at('uHot'), rgb(theme.hot))
      gl.uniform1f(symbol.at('uCols'), setup.cols)
      if (!offHero || hero) gl.drawArrays(gl.POINTS, 0, count)
    }

    // ── Depth ──
    gl.useProgram(dust.p)
    gl.bindVertexArray(motesVao)
    gl.uniformMatrix4fv(dust.at('uView'), false, view)
    gl.uniform3fv(dust.at('uWay'), marks)
    // They stand along the way itself; a little moves with every scroll, and slowly when nothing else does.
    gl.uniform1f(dust.at('uTravel'), here / 26 + (y / height) * 0.03 + time * 0.0045)
    gl.uniform1f(dust.at('uThread'), quietly || a >= beats.length ? 0 : threads)
    gl.uniform1f(dust.at('uSpeed'), Math.min(1, Math.abs(drift) * 1.6))
    gl.uniform1f(dust.at('uRing'), ringed)
    gl.uniform1f(dust.at('uTime'), time)
    gl.uniform1f(dust.at('uAspect'), aspect)
    gl.uniform1f(dust.at('uPx'), px)
    gl.uniform1f(dust.at('uFont'), font * 1.6)
    gl.uniform1f(dust.at('uFade'), clamp(beat * 4))
    gl.uniform4f(dust.at('uPointer'), ...mouse)
    gl.uniform3fv(dust.at('uFly'), rgb(theme.fly))
    gl.uniform3fv(dust.at('uHot'), rgb(theme.hot))
    gl.uniform1f(dust.at('uCols'), setup.cols)
    for (let echo = Math.abs(drift) > 0.03 ? 5 : 0; echo >= 0; echo--) {
      gl.uniform1f(dust.at('uTrail'), echo)
      gl.drawArrays(gl.POINTS, 0, motes)
    }
    gl.bindVertexArray(null)
  }

  // ── Running: full speed while something changes, half while it only breathes, nothing at rest under the hero ──
  let raf = 0
  let last = 0
  let running = true
  let gone = false
  let slow = 0
  let hushed = 0
  const later = typeof requestAnimationFrame === 'function' ? requestAnimationFrame.bind(globalThis) : (f: FrameRequestCallback) => setTimeout(() => f(performance.now()), 16) as unknown as number
  const loop = (now: number) => {
    raf = 0
    if (!running || gone) return
    // A frame can be stamped earlier than the moment that asked for it.
    const since = Math.max(0, now - last)
    const busy = Math.abs(target - beat) > 0.0005 || fade < 1 || (pointer.on > 0.05 && Math.hypot(pointer.tx - pointer.x, pointer.ty - pointer.y) > 0.01)
    if (busy || since > 30) {
      last = now
      frame(Math.min(since / 1000, 0.05))
      // Many long frames: draw fewer pixels first, then fewer symbols, once nothing moves so that it does not show.
      if (busy) slow = since > 26 && since < 200 ? slow + 1 : Math.max(0, slow - 0.5)
      if (!busy && slow > 14) {
        slow = 0
        if (quality > 0.6) quality -= 0.15
        else count = Math.max(full * 0.4, count * 0.75) | 0
      }
    }
    hushed = beat === 0 && target === 0 ? hushed + 1 : 0
    if (hushed < 3) raf = later(loop)
  }
  const wake = () => { hushed = 0; if (!raf && running && !gone) { last = performance.now() - 16; raf = later(loop) } }

  setup.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!gone) { running = false; report({ type: 'failed' }) } })
  need(beats[0]?.shape)
  report({ type: 'ready' })
  // Or while the first screen is read, off the page's own thread.
  const early = typeof document === 'undefined' ? setTimeout(needScenes, 2500) : undefined
  wake()

  return {
    tell(m: WorldMessage) {
      if (m.type === 'size') { ({ width, height, dpr, beats } = m); path = buildPath(beats, width, height, phone, rtl) }
      else if (m.type === 'theme') light = m.light
      else if (m.type === 'beat') { jumped ||= Math.abs(m.beat - target) > JUMP; target = m.beat; y = m.y; lift = m.lift }
      else if (m.type === 'pointer') { pointer.tx = m.x; pointer.ty = m.y; pointer.to = m.on ? 1 : 0 }
      else if (m.type === 'run') running = m.on
      else if (m.type === 'screens') { awaited.get(m.shape)?.(m.screens); awaited.delete(m.shape) }
      else if (m.type === 'hero') {
        const n = m.cells.length / 4
        const from = new Float32Array(full * 4)
        const look = new Float32Array(full * 3)
        const px = TALL / height
        for (let i = 0; i < full && n; i++) {
          const c = (i % n) * 4
          from[i * 4] = (m.cells[c]! - width / 2) * px
          from[i * 4 + 1] = (height / 2 - (m.cells[c + 1]! - m.y)) * px
          look[i * 3] = m.cells[c + 2]!
          // Each is on the figure once; the rest join on the way.
          look[i * 3 + 1] = i < n ? m.cells[c + 3]! : 0
          look[i * 3 + 2] = m.font / ((phone ? 11 : 13))
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, heroFrom)
        gl.bufferData(gl.ARRAY_BUFFER, from, gl.STATIC_DRAW)
        gl.bindBuffer(gl.ARRAY_BUFFER, heroLook)
        gl.bufferData(gl.ARRAY_BUFFER, look, gl.STATIC_DRAW)
        hero = { y: m.y }
      }
      wake()
    },
    dispose() {
      gone = true
      clearTimeout(early)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
