import { dustVertex, solidFragment, solidVertex, symbolFragment, symbolVertex } from './shaders'
import { makeShape, VERTEX, type Shape } from './shapes'
import { FOLLOW, SETTLE } from './pace'
import type { ShapeName } from './stations'

/** What stands on the page at one beat, and where: centre and height as fractions of the window. */
export interface Place { x: number; y: number; size: number }
export interface BeatPlan { shape: ShapeName; station: number; place: Place }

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
  /** Where the scroll stands. `settle` when it has stopped and the change finishes by itself; `lift` once the last station scrolls away, px. */
  | { type: 'beat'; beat: number; settle: boolean; y: number; lift: number }
  | { type: 'pointer'; x: number; y: number; on: boolean }
  /** The symbols standing on the hero's figure: x, y (page px), glyph, opacity for each, and the scroll they were read at. */
  | { type: 'hero'; cells: Float32Array; y: number; font: number }
  | { type: 'run'; on: boolean }

/** What the scene tells the page: how far it has really come, and trouble. */
export type WorldReport = { type: 'ready' } | { type: 'at'; beat: number } | { type: 'failed' }

const FOV = (34 * Math.PI) / 180
const DISTANCE = 6
/** Height of the window at the picture's distance, in world units. */
const TALL = 2 * DISTANCE * Math.tan(FOV / 2)
/** Every object is about this tall in its own units. */
const UNIT = 2.4

const THEMES = {
  dark: { inks: ['#6B5DD6', '#17122F', '#CFC8FF', '#BEF668', '#FFC27A', '#7A6AE6'], edge: '#BEF668', fly: '#B9AEFF', hot: '#CFF98A' },
  light: { inks: ['#8576EA', '#2B2166', '#F3F0FF', '#6A2BE0', '#FFC27A', '#8B7BF0'], edge: '#7C3AED', fly: '#5A48C2', hot: '#7C3AED' },
}
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t: number) => t * t * (3 - 2 * t)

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

/** Turned about y then x, scaled, and moved: column by column. */
function placed(x: number, y: number, z: number, scale: number, yaw: number, pitch: number) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch)
  return new Float32Array([
    cy * scale, sx * sy * scale, -cx * sy * scale, 0,
    0, cx * scale, sx * scale, 0,
    sy * scale, -sx * cy * scale, cx * cy * scale, 0,
    x, y, z, 1,
  ])
}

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
  interface Model { vao: WebGLVertexArrayObject; indices: number; type: number; points: WebGLBuffer }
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
  const need = (name: ShapeName | undefined, tries = 2) => {
    if (!name || asked.has(name)) return
    asked.add(name)
    makeShape(name, full, phone).then((s) => { if (!gone) { models.set(name, upload(s)); wake() } }, () => {
      if (tries > 0) setTimeout(() => { asked.delete(name); need(name, tries - 1) }, 1500)
      else if (!gone) report({ type: 'failed' })
    })
  }
  const symbols = gl.createVertexArray()!
  const motesVao = gl.createVertexArray()!
  gl.bindVertexArray(motesVao)
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuffer)
  gl.enableVertexAttribArray(2)
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0)

  // ── Where things are ──────────────────────────────────────────────────
  let beat = 0
  let target = 0
  let settle = false
  let y = 0
  let lift = 0
  let drift = 0
  let time = 0
  let fade = 1
  let told = -1
  const pointer = { x: 0, y: 0, on: 0, tx: 0, ty: 0, to: 0 }

  const model = (index: number, towards: number) => {
    const plan = beats[index - 1]!
    const px = TALL / height
    const wide = (TALL * width) / height
    const brain = plan.shape === 'brain'
    const scale = (plan.place.size * TALL) / UNIT
    let x = (plan.place.x - 0.5) * wide
    let y = (0.5 - plan.place.y) * TALL + lift * px + Math.sin(time * 0.7) * 0.025
    let z = 0
    if (towards > 0) {
      // Going on: it comes up to the visitor and past. The mind is gone into, straight through the middle.
      const k = clamp(towards / 0.6) ** 2
      z = 8.5 * k
      if (brain) { const c = 1 - ease(clamp(towards / 0.5)) * 0.92; x *= c; y *= c }
    } else if (towards < 0) {
      // Coming up: out of the far end of the passage.
      z = -19 * (1 - Math.sin((clamp((towards + 1 - 0.2) / 0.76) * Math.PI) / 2))
    }
    const yaw = (rtl ? (brain ? 1 : 0.88) : 0) + Math.sin(time * 0.42) * (brain ? 0.16 : 0.09) + pointer.x * 0.2
    return placed(x, y, z, scale, yaw, -pointer.y * 0.12 + 0.03)
  }

  const frame = (dt: number) => {
    time += dt
    const gap = target - beat
    if (Math.abs(gap) > 1.7) {
      // A jump across the page: a cut, not a race through everything between.
      beat = target - Math.sign(gap) * 0.0001
      fade = 0
    }
    // Pictures still loading: wait at the last one that is here.
    const step = (target - beat) * (1 - Math.exp(-dt / (settle ? SETTLE : FOLLOW)))
    let next = Math.abs(target - beat) < 0.0006 ? target : beat + step
    const due = Math.ceil(next)
    if (due > 0 && next > beat && !models.has(beats[due - 1]!.shape)) next = Math.min(next, Math.max(beat, due - 1))
    drift += (clamp((next - beat) / Math.max(dt, 0.004) / 4, -1, 1) - drift) * 0.12
    beat = next
    fade = Math.min(1, fade + dt / 0.35)
    pointer.x += (pointer.tx - pointer.x) * 0.07
    pointer.y += (pointer.ty - pointer.y) * 0.07
    pointer.on += (pointer.to - pointer.on) * 0.08
    if (Math.abs(beat - told) > 0.002 || (beat === target && told !== beat)) { told = beat; report({ type: 'at', beat }) }
    need(beats[0]?.shape)
    need(beats[Math.floor(beat)]?.shape)
    need(beats[Math.floor(beat + 1.4)]?.shape)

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
    const theme = THEMES[light ? 'light' : 'dark']
    const inks = new Float32Array(theme.inks.flatMap(rgb))
    const px = h / TALL
    const font = (phone ? 11 : 13) * dpr * quality
    const mouse = [pointer.x, -pointer.y, pointer.on, aspect] as const

    const a = Math.floor(beat)
    const mix = beat - a
    const A = a > 0 ? models.get(beats[a - 1]!.shape) : undefined
    const B = mix > 0 ? models.get(beats[a]!.shape) : undefined
    const twin = mix > 0 && a > 0 && beats[a - 1]!.shape === beats[a]!.shape
    const atA = a > 0 ? model(a, twin ? 0 : mix) : placed(0, 0, 0, 1, 0, 0)
    const same = !!A && A === B
    const atB = mix > 0 ? model(a + 1, same ? 0 : mix - 1) : atA
    // The same picture seen from another place: it moves, and nothing is rewritten.
    if (same) for (let i = 0; i < 16; i++) atA[i] = atA[i]! + (atB[i]! - atA[i]!) * ease(mix)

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
    // The mind wakes from its first beat to its second.
    gl.uniform1f(solid.at('uAwake'), clamp(beat - 1))
    const draw = (m: Model, at: Float32Array, written: number, read: number) => {
      gl.uniformMatrix4fv(solid.at('uModel'), false, at)
      gl.uniform2f(solid.at('uShow'), written, read)
      gl.uniform1f(solid.at('uDepth'), clamp((-at[14]! - 6) / 11))
      gl.bindVertexArray(m.vao)
      gl.drawElements(gl.TRIANGLES, m.indices, m.type, 0)
    }
    if (A) draw(A, atA, 9, same || mix === 0 ? -9 : ((mix - (beats[a - 1]!.shape === 'brain' ? 0.24 : 0.1)) / 0.42) * 1.2 - 0.1)
    if (B && !same) draw(B, atB, ((mix - 0.4) / 0.52) * 1.2 - 0.1, -9)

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
    // Half the passage from one thing to the next, a little with every scroll, and a slow walk when nothing moves.
    gl.uniform1f(dust.at('uTravel'), a * 0.5 + ease(mix) * 0.5 + (y / height) * 0.05 + time * 0.0045)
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
      // Several long frames in a row: draw fewer pixels first, then fewer symbols.
      slow = busy && since > 26 && since < 200 ? slow + 1 : Math.max(0, slow - 0.5)
      if (slow > 14) {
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
  wake()

  return {
    tell(m: WorldMessage) {
      if (m.type === 'size') ({ width, height, dpr, beats } = m)
      else if (m.type === 'theme') light = m.light
      else if (m.type === 'beat') { target = m.beat; settle = m.settle; y = m.y; lift = m.lift }
      else if (m.type === 'pointer') { pointer.tx = m.x; pointer.ty = m.y; pointer.to = m.on ? 1 : 0 }
      else if (m.type === 'run') running = m.on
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
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
