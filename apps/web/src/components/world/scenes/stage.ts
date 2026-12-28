import {
  BufferGeometry, Color, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Group, LessDepth, Matrix4, Mesh, MeshBasicMaterial,
  NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, Shape, SRGBColorSpace, Texture, WebGLRenderer,
  type Material, type Object3D,
} from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { VERTEX } from '../shapes'

/**
 * The bridge between the world's own engine and three.js. Both draw into the
 * same picture with the same depth: the engine flies the symbols, the way and
 * the globe, and three.js draws the services, for its metal, glass and shadow.
 *
 * A scene stands still at the middle of its own space and the eye moves round
 * it. So its shadows are worked out once, and again only when its parts move.
 */

export type Screens = Record<string, ImageBitmap | HTMLCanvasElement>
export interface SceneSetup { rtl: boolean; phone: boolean; screens: Screens }
export interface Built {
  /** What stands, already turned the way it is looked at. */
  root: Group
  /** `open`: 0 folded, as it waits in the distance, to 1 as it stands. `time` in seconds. Says whether anything that throws a shadow moved. */
  pose(open: number, time: number): boolean
  theme(light: boolean): void
}
export type BuildScene = (setup: SceneSetup) => Built

/** How the engine wants it this frame. The front is the same one the other solids are written by (shaders.ts). */
export interface Look {
  /** Projection, and the thing as the eye sees it (column-major). */
  lens: Float32Array
  at: Float32Array
  written: number
  read: number
  /** How much shows of what is not written yet, 0 none. */
  rest: number
  alpha: number
  depth: number
  edge: number[]
  open: number
  time: number
  light: boolean
}

const WRITE = /* glsl */ `
  uniform vec4 uShow;    // written up to, read away up to, how much the rest shows, opacity
  uniform vec3 uEdge;
  uniform float uDir;
  varying vec3 vStand;
  varying float vNear;
  float grainAt(vec3 p) { p = floor(p * 64.0); return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5453); }
`

export type Stage = ReturnType<typeof createStage>

export function createStage(gl: WebGL2RenderingContext, phone: boolean, rtl: boolean, atlas: WebGLTexture) {
  const renderer = new WebGLRenderer({ canvas: gl.canvas as HTMLCanvasElement, context: gl, alpha: true, premultipliedAlpha: true })
  renderer.autoClear = false
  renderer.toneMapping = NeutralToneMapping
  renderer.shadowMap.enabled = !phone
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  // The nearest first, so that what is half clear does not show its own insides. Glass comes last, by its order.
  renderer.setTransparentSort((a, b) => a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id)

  // A studio: one large lamp up at the reader's side, a low long one, and violet from behind.
  const studio = new Scene()
  studio.background = new Color('#2a2740')
  const lamp = (color: string, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: 2 }))
    m.position.set(x * (rtl ? -1 : 1), y, z)
    m.lookAt(0, 0, 0)
    studio.add(m)
  }
  lamp('#ffffff', 9, 8, 4, -4, 6, 5)
  lamp('#cfc8ff', 2.4, 14, 5, 0, 1, 11)
  lamp('#a99cff', 6, 2, 7, 7, 1, 1)
  lamp('#d8d2ff', 3, 7, 1, 0, 2, 8)
  lamp('#a99cff', 2.5, 8, 2, 0, 3, -8)

  /** three.js leaves its own settings behind; the engine finds its own again. */
  const hand = (width = gl.canvas.width, height = gl.canvas.height) => {
    renderer.resetState()
    gl.bindVertexArray(null)
    gl.bindTexture(gl.TEXTURE_2D, atlas)
    gl.viewport(0, 0, width, height)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
  }

  renderer.resetState()
  const pmrem = new PMREMGenerator(renderer)
  const air = pmrem.fromScene(studio, 0.03).texture
  pmrem.dispose()
  hand()

  return {
    async add(build: BuildScene, screens: Screens) {
      const scene = new Scene()
      scene.environment = air
      const sun = new DirectionalLight('#ffffff', 2.4)
      sun.position.set(rtl ? 2.6 : -2.6, 5, 3.6)
      sun.castShadow = !phone
      sun.shadow.mapSize.set(1024, 1024)
      Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 1, far: 12 })
      sun.shadow.radius = 4
      sun.shadow.normalBias = 0.012
      scene.add(sun)

      const built = build({ rtl, phone, screens })
      scene.add(built.root)
      const shared = { uShow: { value: [9, -9, 0, 1] }, uEdge: { value: [1, 1, 1] }, uDir: { value: rtl ? -1 : 1 } }
      const seen = new Set<Material>()
      built.root.traverse((o) => {
        const m = (o as Mesh).material as Material | undefined
        if (!m || seen.has(m)) return
        seen.add(m)
        m.transparent = true
        m.premultipliedAlpha = true
        m.depthFunc = LessDepth
        m.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, shared)
          shader.vertexShader = `varying vec3 vStand;\nvarying float vNear;\n${shader.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
            vStand = (modelMatrix * vec4(transformed, 1.0)).xyz;
            vNear = -mvPosition.z;`)
          shader.fragmentShader = `${WRITE}\n${shader.fragmentShader}`
            .replace('void main() {', `void main() {
              float place = clamp(0.5 + (vStand.x * uDir * 0.82 - vStand.y * 0.36) / 2.5, 0.0, 1.0) + (grainAt(vStand) - 0.5) * 0.13;
              float front = min(uShow.x - place, place - uShow.y);
              if (front < 0.0 && uShow.z < 0.01) discard;`)
            .replace('#include <dithering_fragment>', `#include <dithering_fragment>
              gl_FragColor.rgb = mix(uEdge * gl_FragColor.a, gl_FragColor.rgb, front < 0.0 ? 1.0 : smoothstep(0.0, 0.03, front));
              gl_FragColor *= uShow.w * (front < 0.0 ? uShow.z : 1.0) * smoothstep(0.35, 1.9, vNear);`)
        }
      })

      const camera = new PerspectiveCamera()
      camera.matrixAutoUpdate = false
      camera.matrixWorldAutoUpdate = false
      let lit: boolean | null = null
      const world = { m: new Matrix4() }
      const light = (on: boolean) => {
        lit = on
        built.theme(on)
        scene.environmentIntensity = on ? 1.5 : 1.15
        sun.intensity = on ? 2.9 : 2.3
      }

      light(false)
      built.pose(1, 0)
      camera.projectionMatrix.makePerspective(-0.1, 0.1, 0.1, -0.1, 0.2, 40)
      camera.matrixWorldInverse.makeTranslation(0, 0, -6)
      camera.matrixWorld.copy(camera.matrixWorldInverse).invert()
      renderer.resetState()
      // Compiled beside the drawing where the browser can, so that nothing stops when it is first seen.
      const compiled = renderer.compileAsync(scene, camera)
      hand()
      await compiled
      /** Its shadow has never been worked out yet. */
      let unlit = true

      return {
        surface: surfaceOf(built.root),
        draw(look: Look) {
          if (lit !== look.light) light(look.light)
          if (built.pose(look.open, look.time) || unlit) renderer.shadowMap.needsUpdate = true
          unlit = false
          shared.uShow.value = [look.written, look.read, look.rest, look.alpha * (1 - look.depth)]
          shared.uEdge.value = look.edge
          camera.projectionMatrix.fromArray(look.lens)
          camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
          camera.matrixWorldInverse.fromArray(look.at)
          camera.matrixWorld.copy(world.m.copy(camera.matrixWorldInverse).invert())
          const { width, height } = gl.canvas
          renderer.resetState()
          renderer.setViewport(0, 0, width, height)
          renderer.render(scene, camera)
          hand(width, height)
        },
      }
    },
  }
}

/** Everything that stands, as plain triangles: the symbols land on it. */
function surfaceOf(root: Object3D) {
  root.updateMatrixWorld(true)
  const out: number[] = []
  root.traverse((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh || !mesh.visible || mesh.userData['bare']) return
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
    const p = g.getAttribute('position').clone().applyMatrix4(mesh.matrixWorld)
    const ink = (mesh.material as Material).userData['ink'] as number | undefined
    for (let i = 0; i < p.count; i++) out.push(p.getX(i), p.getY(i), p.getZ(i), 0, 0, 0, ink ?? 0, 0)
  })
  const vertices = Float32Array.from(out)
  return { vertices, index: Uint32Array.from({ length: vertices.length / VERTEX }, (_, i) => i) }
}

// ── Making things ───────────────────────────────────────────────────────
const slabs = new Map<string, BufferGeometry>()

/** A plate with round corners and a fine worked edge, its face towards z. Shared: `parts` takes a copy. */
export function slab(w: number, h: number, d: number, r: number) {
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001)
  // Working out the edges is the slow part of a scene, so equal plates are made once and small corners stay simple.
  const key = [w, h, d, r].join()
  const known = slabs.get(key)
  if (known) return known
  const fine = r < 0.02 ? 3 : r < 0.05 ? 6 : 12
  const s = new Shape()
  const a = w / 2, b = h / 2, q = Math.PI / 2
  s.moveTo(-a + r, -b)
  s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -q, 0)
  s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, q)
  s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, q, 2 * q)
  s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, 2 * q, 3 * q)
  const e = Math.min(0.012, d / 4)
  const g = new ExtrudeGeometry(s, { depth: d - 2 * e, bevelSize: e, bevelThickness: e, bevelOffset: -e, bevelSegments: r < 0.02 ? 1 : 3, curveSegments: fine })
  g.translate(0, 0, -d / 2 + e)
  const made = toCreasedNormals(g, 0.6)
  slabs.set(key, made)
  return made
}

/** Parts that move together, joined into one mesh for each material. */
export function parts() {
  const by = new Map<Material, BufferGeometry[]>()
  const group = new Group()
  return {
    group,
    add(geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0, turn?: [number, number, number]) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
      for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
      if (turn) g.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2])
      g.translate(x, y, z)
      by.set(material, [...(by.get(material) ?? []), g])
    },
    done(glass?: Material) {
      for (const [material, all] of by) {
        const m = new Mesh(mergeGeometries(all), material)
        m.castShadow = material !== glass
        m.receiveShadow = material !== glass
        if (material === glass) m.renderOrder = 2
        group.add(m)
      }
      return group
    },
  }
}

/** A picture drawn on the page, lit by itself like a screen. */
export function screen(picture: ImageBitmap | HTMLCanvasElement | undefined, w: number, h: number, r: number) {
  const s = new Shape()
  const a = w / 2, b = h / 2
  s.moveTo(-a + r, -b)
  s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r)
  s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b)
  s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r)
  s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b)
  const flat = new ExtrudeGeometry(s, { depth: 0.001, bevelEnabled: false, curveSegments: 8 })
  const p = flat.getAttribute('position')
  // Pictures come top row first.
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = 0.5 - p.getY(i) / h }
  flat.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  const map = new Texture(picture as HTMLCanvasElement)
  map.colorSpace = SRGBColorSpace
  map.flipY = false
  map.anisotropy = 8
  map.needsUpdate = true
  const mesh = new Mesh(flat, new MeshBasicMaterial({ map, toneMapped: false }))
  mesh.userData['bare'] = true
  return mesh
}
