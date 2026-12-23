import { landDots } from '@/sections/story/land'
import { CITIES } from './path'

/**
 * The globe of the journey, drawn by the world's own engine: a dark ball in
 * its air, the land in dots, and the light that goes from city to city. All of
 * it follows from how far the visitor has come, so it runs back the same way.
 */
type Made = { p: WebGLProgram; at: (name: string) => WebGLUniformLocation | null }
export interface GlobeLook {
  view: Float32Array
  /** The globe as the camera sees it, its size included. */
  model: Float32Array
  /** Chapters in: below 0 on the way to it, 0 at the first. */
  at: number
  alpha: number
  /** Shows only on this side of the page, so the copy stays clear. 0 for everywhere. */
  side: number
  /** Where the copy sits under it instead (narrow screens): it clears below this height, -1 the window's foot. */
  floor: number
  /** Device px of a dot and of the light's line, at the picture's distance. */
  dot: number
  line: number
  screen: [number, number]
  time: number
  light: boolean
}

const COLORS = {
  dark: { dot: '#A79DFF', body: '#130F2A', rim: '#7C6BF2', hi: '#BEF668' },
  light: { dot: '#6552CF', body: '#EDE8FF', rim: '#A796F5', hi: '#5B21D6' },
}
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const soft = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
type P = [number, number, number]
const onGlobe = ([lat, lon]: readonly [number, number]): P => {
  const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)]
}
const SPOTS = CITIES.map(onGlobe)

const HEAD = /* glsl */ `#version 300 es
  precision highp float;
  uniform mat4 uView;
  uniform mat4 uModel;
  uniform float uAlpha;
  uniform float uSide;
  uniform float uFloor;
`
/** Melts away towards the copy. */
const CLEAR = /* glsl */ `
  float clearOf(vec4 clip) { return uSide == 0.0 ? smoothstep(uFloor - 0.05, uFloor + 0.32, clip.y / clip.w) * smoothstep(0.96, 0.7, clip.y / clip.w) : smoothstep(-0.16, 0.30, clip.x / clip.w * uSide); }
`
const ballVertex = HEAD + CLEAR + /* glsl */ `
  layout(location=0) in vec3 aPos;
  uniform float uGrow;
  out vec3 vN; out vec3 vV; out float vClear;
  void main() {
    vec3 at = (uModel * vec4(aPos * uGrow, 1.0)).xyz;
    vN = mat3(uModel) * aPos;
    vV = vec3(0.0, 0.0, 6.0) - at;
    gl_Position = uView * vec4(at, 1.0);
    vClear = clearOf(gl_Position);
  }
`
const ballFragment = HEAD + /* glsl */ `
  uniform vec3 uBody; uniform vec3 uRim; uniform float uAir;
  in vec3 vN; in vec3 vV; in float vClear;
  out vec4 color;
  void main() {
    float d = dot(normalize(vN), normalize(vV));
    if (uAir > 0.5) {
      if (d > 0.0) discard;
      float a = pow(smoothstep(0.0, 0.5, -d), 2.0) * 0.36 * uAlpha * vClear;
      color = vec4(uRim * a, a);
    } else {
      if (d < 0.0) discard;
      float a = 0.92 * uAlpha * vClear;
      color = vec4(mix(uBody, uRim, pow(1.0 - d, 2.6) * 0.75) * a, a);
    }
  }
`
const landVertex = HEAD + CLEAR + /* glsl */ `
  layout(location=0) in vec3 aPos;
  uniform vec3 uCity; uniform float uLit; uniform float uDot;
  out float vA; out float vNear;
  void main() {
    vec3 at = (uModel * vec4(aPos, 1.0)).xyz;
    float face = dot(normalize(mat3(uModel) * aPos), normalize(vec3(0.0, 0.0, 6.0) - at));
    // The country being visited lights up around its city.
    vNear = smoothstep(0.9935, 0.9985, dot(aPos, uCity)) * uLit;
    gl_Position = uView * vec4(at, 1.0);
    vA = smoothstep(0.02, 0.5, face) * mix(0.8, 1.0, vNear) * uAlpha * clearOf(gl_Position);
    gl_PointSize = clamp(uDot * 6.0 / gl_Position.w * (0.6 + 0.4 * max(0.0, face)) * (1.0 + vNear * 0.55), 1.2, 24.0);
  }
`
const landFragment = HEAD + /* glsl */ `
  uniform vec3 uInk; uniform vec3 uHi;
  in float vA; in float vNear;
  out vec4 color;
  void main() {
    float a = smoothstep(0.5, 0.32, length(gl_PointCoord - 0.5)) * vA;
    if (a < 0.01) discard;
    color = vec4(mix(uInk, uHi, vNear) * a, a);
  }
`
const roadVertex = HEAD + CLEAR + /* glsl */ `
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNext;
  layout(location=2) in vec2 aEdge;   // how far along, which edge
  uniform vec2 uScreen; uniform float uLine;
  out float vT; out float vEdge; out float vClear;
  void main() {
    vec4 a = uView * uModel * vec4(aPos, 1.0);
    vec4 b = uView * uModel * vec4(aNext, 1.0);
    vec2 d = normalize((b.xy / b.w - a.xy / a.w) * uScreen + 1e-5);
    a.xy += vec2(-d.y, d.x) * aEdge.y * uLine / uScreen * (6.0 / a.w) * a.w;
    gl_Position = a;
    vT = aEdge.x; vEdge = aEdge.y; vClear = clearOf(a);
  }
`
const roadFragment = HEAD + /* glsl */ `
  uniform vec3 uHi; uniform float uDraw; uniform float uLevel;
  in float vT; in float vEdge; in float vClear;
  out vec4 color;
  void main() {
    if (vT > uDraw) discard;
    float head = smoothstep(uDraw - 0.24, uDraw, vT) * step(uDraw, 0.999);
    float a = (uLevel + head * (1.0 - uLevel)) * (1.0 - smoothstep(0.45, 1.0, abs(vEdge))) * uAlpha * vClear;
    color = vec4(mix(uHi, vec3(1.0), head * 0.45) * a, a);
  }
`
const spotVertex = HEAD + CLEAR + /* glsl */ `
  layout(location=0) in vec2 aPos;
  uniform vec3 uCity; uniform float uGrow;
  out vec2 vAt; out float vClear;
  void main() {
    vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), uCity));
    vec3 north = cross(uCity, east);
    vAt = aPos;
    gl_Position = uView * uModel * vec4(uCity * 1.006 + (east * aPos.x + north * aPos.y) * uGrow, 1.0);
    vClear = clearOf(gl_Position);
  }
`
const spotFragment = HEAD + /* glsl */ `
  uniform vec3 uHi; uniform float uRing;
  in vec2 vAt; in float vClear;
  out vec4 color;
  void main() {
    float r = length(vAt);
    float a = 1.0 - smoothstep(0.88, 1.0, r);
    if (uRing > 0.5) a *= smoothstep(0.76, 0.86, r);
    a *= uAlpha * vClear;
    if (a < 0.01) discard;
    color = vec4(uHi * a, a);
  }
`

export function createGlobe(gl: WebGL2RenderingContext, make: (vertex: string, fragment: string) => Made, count: number) {
  const ball = make(ballVertex, ballFragment)
  const land = make(landVertex, landFragment)
  const road = make(roadVertex, roadFragment)
  const spot = make(spotVertex, spotFragment)

  const mesh = (data: Float32Array, sizes: number[], index?: Uint16Array) => {
    const vao = gl.createVertexArray()!
    gl.bindVertexArray(vao)
    const b = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, data as Float32Array<ArrayBuffer>, gl.STATIC_DRAW)
    const stride = sizes.reduce((x, y) => x + y, 0) * 4
    let from = 0
    sizes.forEach((size, slot) => { gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, size, gl.FLOAT, false, stride, from); from += size * 4 })
    if (index) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index as Uint16Array<ArrayBuffer>, gl.STATIC_DRAW)
    }
    gl.bindVertexArray(null)
    return vao
  }

  const ROWS = 48, COLS = 72
  const round: number[] = [], faces: number[] = []
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
    round.push(...onGlobe([90 - (r / ROWS) * 180, (c / COLS) * 360]).map(v => v * 0.992))
    if (r < ROWS && c < COLS) { const i = r * (COLS + 1) + c; faces.push(i, i + COLS + 1, i + 1, i + 1, i + COLS + 1, i + COLS + 2) }
  }
  const ballMesh = mesh(new Float32Array(round), [3], new Uint16Array(faces))
  const dots = landDots()
  const landMesh = mesh(dots, [3])
  const spotMesh = mesh(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [2])

  const PARTS = 40
  const roads = SPOTS.slice(1).map((b, i) => {
    const a = SPOTS[i]!
    const angle = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2])
    const at = (t: number) => {
      const u = Math.sin((1 - t) * angle) / Math.sin(angle), v = Math.sin(t * angle) / Math.sin(angle)
      const lift = 1.004 + Math.sin(Math.PI * clamp(t)) * (0.02 + angle * 0.2)
      return a.map((x, k) => (x * u + b[k]! * v) * lift)
    }
    const out: number[] = []
    for (let n = 0; n <= PARTS; n++) for (const edge of [-1, 1]) out.push(...at(n / PARTS), ...at((n + 0.5) / PARTS), n / PARTS, edge)
    return mesh(new Float32Array(out), [3, 3, 2])
  })

  // The symbols that make it land on the land.
  const points = new Float32Array(count * 4)
  const all = dots.length / 3
  for (let i = 0; i < count; i++) {
    const from = Math.floor(((i * 0.61803398875) % 1) * all) * 3
    points.set([dots[from]!, dots[from + 1]!, dots[from + 2]!, 2], i * 4)
  }

  return {
    points,
    draw(o: GlobeLook) {
      const c = COLORS[o.light ? 'light' : 'dark']
      const begin = (m: Made) => {
        gl.useProgram(m.p)
        gl.uniformMatrix4fv(m.at('uView'), false, o.view)
        gl.uniformMatrix4fv(m.at('uModel'), false, o.model)
        gl.uniform1f(m.at('uAlpha'), o.alpha)
        gl.uniform1f(m.at('uSide'), o.side)
        gl.uniform1f(m.at('uFloor'), o.floor)
      }
      gl.depthMask(false)
      begin(ball)
      gl.uniform3fv(ball.at('uBody'), rgb(c.body))
      gl.uniform3fv(ball.at('uRim'), rgb(c.rim))
      gl.bindVertexArray(ballMesh)
      gl.uniform1f(ball.at('uAir'), 1)
      gl.uniform1f(ball.at('uGrow'), 1.13)
      gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0)
      gl.depthMask(true)
      gl.uniform1f(ball.at('uAir'), 0)
      gl.uniform1f(ball.at('uGrow'), 1)
      gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0)
      gl.depthMask(false)

      // City 0 is where they started; the visitor stands at city `at + 1`.
      const on = Math.max(0, Math.min(SPOTS.length - 1, Math.round(o.at + 1)))
      const lit = 1 - soft(0.18, 0.5, Math.abs(o.at + 1 - on))
      const whole = soft(SPOTS.length - 2.6, SPOTS.length - 2, o.at)
      begin(land)
      gl.uniform3fv(land.at('uInk'), rgb(c.dot))
      gl.uniform3fv(land.at('uHi'), rgb(c.hi))
      gl.uniform3fv(land.at('uCity'), SPOTS[on]!)
      gl.uniform1f(land.at('uLit'), lit)
      gl.uniform1f(land.at('uDot'), o.dot)
      gl.bindVertexArray(landMesh)
      gl.drawArrays(gl.POINTS, 0, all)

      begin(road)
      gl.uniform3fv(road.at('uHi'), rgb(c.hi))
      gl.uniform2f(road.at('uScreen'), ...o.screen)
      gl.uniform1f(road.at('uLine'), o.line)
      roads.forEach((vao, i) => {
        const drawn = soft(i === 0 ? 0.55 : 0.08, i === 0 ? 0.98 : 0.86, o.at + 1 - i)
        if (drawn <= 0) return
        gl.uniform1f(road.at('uDraw'), drawn)
        gl.uniform1f(road.at('uLevel'), Math.max(0.34, 1 - soft(0, 0.8, o.at - i), whole))
        gl.bindVertexArray(vao)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (PARTS + 1) * 2)
      })

      begin(spot)
      gl.uniform3fv(spot.at('uHi'), rgb(c.hi))
      gl.bindVertexArray(spotMesh)
      const mark = (city: number, size: number, alpha: number, ring: number) => {
        gl.uniform3fv(spot.at('uCity'), SPOTS[city]!)
        gl.uniform1f(spot.at('uGrow'), size)
        gl.uniform1f(spot.at('uAlpha'), alpha * o.alpha)
        gl.uniform1f(spot.at('uRing'), ring)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      SPOTS.forEach((_, i) => { if (i < o.at + 1.5) mark(i, i === on ? 0.011 + 0.007 * lit : 0.011, 1, 0) })
      for (const half of [0, 0.5]) { const t = (o.time * 0.4 + half) % 1; mark(on, 0.02 + t * 0.075, (1 - t) * 0.8 * lit, 1) }
      gl.bindVertexArray(null)
    },
  }
}
