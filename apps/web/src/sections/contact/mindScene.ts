import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, LinearFilter, LinearSRGBColorSpace,
  Matrix4, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3, WebGLRenderer,
} from 'three'
import type { SceneHandle } from '@/components/scene/mountScene'
import { drawAtlas } from '@/components/glyph-stage/atlas'
import { ALGEBRA, CODE, GLYPH_INDEX } from '@/lib/glyphs'
import { brainPoints, hash } from '@/lib/brain-shape'

/** The entrance, in seconds: the tunnel rushes in, then folds into a mind. */
const ENTER = 2.6
const CAMERA_Z = 4.6

const COLORS = {
  dark: { ink: '#BDB3FF', deep: '#5F52B8', hi: '#BEF668' },
  light: { ink: '#4B3FA8', deep: '#A79BE6', hi: '#5B21D6' },
}

export function createMind(canvas: HTMLCanvasElement, { rtl, still, phone }: { rtl: boolean; still: boolean; phone: boolean }) {
  const count = phone ? 2000 : 4200
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)
  const atlas = drawAtlas()
  const texture = new CanvasTexture(atlas.canvas)
  texture.minFilter = LinearFilter
  texture.generateMipmaps = false

  const scene = new Scene()
  const camera = new PerspectiveCamera(32, 1, 0.05, 40)
  camera.position.z = CAMERA_Z

  const brain = brainPoints(count)
  const data = new Float32Array(count * 4)
  const pool = Array.from(new Set(ALGEBRA + CODE)).map(ch => GLYPH_INDEX.get(ch)!)
  for (let i = 0; i < count; i++) {
    data[i * 4] = pool[Math.floor(hash(i + 0.11) * pool.length)]!
    data[i * 4 + 1] = hash(i + 0.23)
    data[i * 4 + 2] = hash(i + 0.57)
    // One in fourteen never joins: they stay behind as the portal's ring.
    data[i * 4 + 3] = i % 14 === 0 ? 1 : 0
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(brain, 3))
  geometry.setAttribute('aData', new BufferAttribute(data, 4))

  const u = {
    uAtlas: { value: texture },
    uCols: { value: atlas.cols },
    uTurn: { value: new Matrix4() },
    uEnter: { value: still ? ENTER : 0 },
    uTime: { value: 0 },
    uSize: { value: 12 },
    uOpen: { value: 0 },
    uFill: { value: 0 },
    uThought: { value: new Vector3(0, 9, 0) },
    uSpark: { value: 0 },
    uInk: { value: new Color() },
    uDeep: { value: new Color() },
    uHi: { value: new Color() },
  }
  const material = new ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 aData; // symbol, seed, seed, ring
      uniform mat4 uTurn; uniform float uEnter; uniform float uTime; uniform float uSize; uniform float uOpen;
      uniform float uFill; uniform vec3 uThought; uniform float uSpark;
      varying float vAlpha; varying float vHeat; varying float vGlyph; varying float vNear;
      const float TAU = 6.2831853;
      void main(){
        float s1 = aData.y; float s2 = aData.z;
        // The tunnel: symbols on its wall, rushing toward the viewer and slowing.
        float a = s1 * TAU + uEnter * .55;
        float rush = 9. * (1. - exp(-uEnter * 1.1));
        float z = -13. + mod(s2 * 16. + rush, 16.);
        vec3 tunnel = vec3(cos(a) * (1.25 + .35 * s2), sin(a) * (1.25 + .35 * s2), z);
        // The mind: the same symbols folded onto the surface of a brain.
        vec3 b = position * (1. + .012 * sin(uTime * 1.3 + s1 * TAU));
        vec3 turned = (uTurn * vec4(b, 0.)).xyz;
        float ra = s1 * TAU + uTime * .08;
        vec3 ring = vec3(cos(ra) * 1.36, sin(ra) * 1.36, -.1 + (s2 - .5) * .3) * (1. + (s2 - .5) * .05);
        vec3 rest = mix(turned, ring, aData.w);
        float k = clamp((uEnter - .95 - s2 * .55) / 1.05, 0., 1.);
        k = k * k * (3. - 2. * k);
        vec3 p = mix(tunnel, rest, k);
        // Folding in, they swing around the axis instead of cutting straight across.
        float w = sin(3.14159 * k) * 1.1;
        p.xy = mat2(cos(w), sin(w), -sin(w), cos(w)) * p.xy;
        // Opening: the mind parts around the middle and rushes past the viewer.
        float o = uOpen * uOpen;
        vec2 dir = normalize(p.xy + vec2(.0001));
        p.xy += dir * o * (1.1 + s1);
        p.z += o * (3.4 * s2 + .8);

        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        float depth = max(.2, -mv.z);
        gl_PointSize = min(uSize * (.75 + .5 * s1) * (${CAMERA_Z.toFixed(1)} / depth), uSize * 7.);

        vNear = mix(1., smoothstep(-.75, .6, turned.z), k * (1. - aData.w));
        float signal = smoothstep(.93, 1., sin(b.x * 4.2 + 1.7 * sin(b.y * 5.) + b.z * 2. - uTime * 1.25));
        float thought = exp(-22. * dot(position - uThought, position - uThought)) * uSpark;
        float held = step(1. - uFill * .5, s1) * .8;
        vHeat = clamp(max(max(signal * .9 * k, thought * 1.4), held) * (1. - aData.w) + o, 0., 1.);
        float wall = smoothstep(-13., -7., p.z) * (1. - smoothstep(2.2, 4.2, p.z));
        vAlpha = wall * smoothstep(0., .35, uEnter) * mix(1., mix(.16, 1., vNear), k) * mix(1., .45, aData.w * k) * (1. - smoothstep(.75, 1., uOpen));
        vGlyph = aData.x;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas; uniform float uCols; uniform vec3 uInk; uniform vec3 uDeep; uniform vec3 uHi;
      varying float vAlpha; varying float vHeat; varying float vGlyph; varying float vNear;
      void main(){
        vec2 cell = vec2(mod(vGlyph, uCols), floor(vGlyph / uCols));
        vec2 uv = (cell + gl_PointCoord) / uCols;
        float m = texture2D(uAtlas, vec2(uv.x, 1. - uv.y)).a * vAlpha;
        if (m < .02) discard;
        gl_FragColor = vec4(mix(mix(uDeep, uInk, vNear), uHi, vHeat), m);
      }`,
  })
  const points = new Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)

  let width = 1
  let height = 1
  let entering = false
  let opening = false
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 }
  const turn = new Matrix4()
  const lean = new Matrix4()

  const frame = (dt: number) => {
    u.uTime.value += dt
    if (entering) u.uEnter.value = Math.min(ENTER, u.uEnter.value + dt)
    if (opening) u.uOpen.value = Math.min(1, u.uOpen.value + dt / 0.42)
    u.uSpark.value *= Math.exp(-dt * 1.6)
    tilt.x += (tilt.tx - tilt.x) * (1 - Math.exp(-dt * 4))
    tilt.y += (tilt.ty - tilt.y) * (1 - Math.exp(-dt * 4))
    // It sways rather than spins, so its side, the shape people know, stays in view.
    const facing = rtl ? Math.PI : 0
    turn.makeRotationY(facing + 0.42 * Math.sin(u.uTime.value * 0.32) + (rtl ? -0.35 : 0.35) + tilt.x * 0.4)
    lean.makeRotationX(0.12 + tilt.y * 0.22)
    u.uTurn.value.copy(lean).multiply(turn)
    renderer.render(scene, camera)
  }

  const handle: SceneHandle & {
    enter(): void
    open(): void
    /** Folds the mind back together, for a visitor still here after a slow page change. */
    close(): void
    point(x: number, y: number): void
    fill(share: number): void
    /** A place on the mind facing the visitor, in canvas pixels, for a letter to fly to. */
    aim(): { x: number; y: number; land: () => void }
  } = {
    resize(w, h, dpr) {
      width = w
      height = h
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      // Room for the whole ring and a margin round it, whichever side is the short one.
      camera.fov = 2 * Math.atan((1.54 / Math.min(1, w / h)) / CAMERA_Z) * (180 / Math.PI)
      camera.updateProjectionMatrix()
      u.uSize.value = Math.max(11, Math.min(w, h) / 38) * dpr
    },
    frame,
    theme(light) {
      const c = light ? COLORS.light : COLORS.dark
      u.uInk.value.setStyle(c.ink, LinearSRGBColorSpace)
      u.uDeep.value.setStyle(c.deep, LinearSRGBColorSpace)
      u.uHi.value.setStyle(c.hi, LinearSRGBColorSpace)
    },
    enter() { entering = true },
    open() { opening = true },
    close() { opening = false; u.uOpen.value = 0; u.uEnter.value = 0.9 },
    point(x, y) { tilt.tx = x; tilt.ty = y },
    fill(share) { u.uFill.value = share },
    aim() {
      const at = new Vector3()
      const seen = new Vector3()
      for (let tries = 0; tries < 12; tries++) {
        at.fromArray(brain, Math.floor(Math.random() * count) * 3)
        seen.copy(at).applyMatrix4(u.uTurn.value)
        if (seen.z > 0.15) break
      }
      const screen = seen.clone().project(camera)
      return {
        x: (screen.x * 0.5 + 0.5) * width,
        y: (0.5 - screen.y * 0.5) * height,
        land: () => { u.uThought.value.copy(at); u.uSpark.value = 1 },
      }
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      texture.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
  return handle
}
