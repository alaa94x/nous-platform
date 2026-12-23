import {
  Camera,
  CanvasTexture,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three'
import { drawAtlas, quadFor } from './atlas'
import { fragment, vertex } from './shaders'

/** One symbol's journey: where it starts and ends (page px) and how it looks. */
export interface Flight {
  fromX: number
  fromY: number
  toX: number
  toY: number
  glyphFrom: number
  glyphTo: number
  seed: number
  /** When it sets off, as a fraction of the moment's progress. */
  delay: number
  /** Opacity at the start (0 for symbols that join in mid-flight). */
  alpha: number
  tone: number
}

export interface Look {
  /** Font size of the symbols at rest, in CSS px. */
  fontPx: number
  /** Share of the progress each symbol spends in flight. */
  span: number
  /** How wide the stream turns about its own line, and how far that line bows sideways (px). */
  swing: number
  bow: number
  /** The symbols' size when they land, against their size on the face. */
  land: number
}

const PALETTE = {
  dark: { warm: '#EEFACE', cool: '#E2ECFF', rest: '#CCC4FF', heat: '#A3E635' },
  light: { warm: '#1E1860', cool: '#28246E', rest: '#4634AA', heat: '#7C3AED' },
}

export type GlyphEngine = ReturnType<typeof createEngine>

/**
 * The glyph stage's renderer: a fixed, transparent canvas over the page with
 * up to `capacity` instanced symbols. It draws only when asked (render()),
 * so it costs nothing between moments.
 */
export function createEngine(canvas: HTMLCanvasElement, capacity: number, maxDpr: number) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)

  const atlas = drawAtlas()
  const texture = new CanvasTexture(atlas.canvas)
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = false

  const plane = new PlaneGeometry(1, 1)
  const geometry = new InstancedBufferGeometry()
  geometry.index = plane.index
  geometry.setAttribute('position', plane.getAttribute('position'))
  geometry.setAttribute('uv', plane.getAttribute('uv'))
  const from = new InstancedBufferAttribute(new Float32Array(capacity * 2), 2)
  const to = new InstancedBufferAttribute(new Float32Array(capacity * 2), 2)
  const data = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
  const lookAttr = new InstancedBufferAttribute(new Float32Array(capacity * 2), 2)
  geometry.setAttribute('aFrom', from)
  geometry.setAttribute('aTo', to)
  geometry.setAttribute('aData', data)
  geometry.setAttribute('aLook', lookAttr)
  geometry.instanceCount = 0

  const uniforms = {
    uView: { value: [1, 1] },
    uScroll: { value: [0, 0] },
    uMix: { value: 0 },
    uSpan: { value: 0.45 },
    uIn: { value: 0 },
    uSize: { value: quadFor(15) },
    uFocal: { value: 900 },
    uSwing: { value: 90 },
    uBow: { value: 0 },
    uLand: { value: 1 },
    uStart: { value: [0, 0] },
    uCore: { value: [0, 0] },
    uCols: { value: atlas.cols },
    uCount: { value: atlas.count },
    uAtlas: { value: texture },
    uWarm: { value: new Color() },
    uCool: { value: new Color() },
    uRest: { value: new Color() },
    uHeat: { value: new Color() },
  }
  const material = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
  })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  const scene = new Scene()
  scene.add(mesh)
  const camera = new Camera()

  let width = 1
  let height = 1
  const resize = () => {
    width = window.innerWidth
    height = window.innerHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr))
    renderer.setSize(width, height, false)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    uniforms.uView.value = [width, height]
  }

  const setTheme = (dark: boolean) => {
    const p = dark ? PALETTE.dark : PALETTE.light
    uniforms.uWarm.value.set(p.warm)
    uniforms.uCool.value.set(p.cool)
    uniforms.uRest.value.set(p.rest)
    uniforms.uHeat.value.set(p.heat)
  }

  const load = (flights: Flight[], look: Look) => {
    const n = Math.min(flights.length, capacity)
    for (let i = 0; i < n; i++) {
      const f = flights[i]!
      from.array[i * 2] = f.fromX
      from.array[i * 2 + 1] = f.fromY
      to.array[i * 2] = f.toX
      to.array[i * 2 + 1] = f.toY
      data.array[i * 4] = f.glyphFrom
      data.array[i * 4 + 1] = f.glyphTo
      data.array[i * 4 + 2] = f.seed
      data.array[i * 4 + 3] = f.delay
      lookAttr.array[i * 2] = f.alpha
      lookAttr.array[i * 2 + 1] = f.tone
    }
    from.needsUpdate = to.needsUpdate = data.needsUpdate = lookAttr.needsUpdate = true
    geometry.instanceCount = n
    uniforms.uSize.value = quadFor(look.fontPx)
    uniforms.uSpan.value = look.span
    uniforms.uSwing.value = look.swing
    uniforms.uBow.value = look.bow
    uniforms.uLand.value = look.land
    // The line the stream turns about: from the middle of where they start to the middle of where they land.
    const middle = (x: 'fromX' | 'toX', y: 'fromY' | 'toY') => {
      let sx = 0
      let sy = 0
      for (let i = 0; i < n; i++) { sx += flights[i]![x]; sy += flights[i]![y] }
      return [sx / Math.max(1, n), sy / Math.max(1, n)]
    }
    uniforms.uStart.value = middle('fromX', 'fromY')
    uniforms.uCore.value = middle('toX', 'toY')
  }
  /** Draw one frame at this progress; `fadeIn` crossfades the 3D layer in over the 2D one. */
  const render = (mix: number, fadeIn: number) => {
    uniforms.uMix.value = mix
    uniforms.uIn.value = fadeIn
    uniforms.uScroll.value = [window.scrollX, window.scrollY]
    renderer.render(scene, camera)
  }
  const clear = () => {
    renderer.clear()
  }

  const dispose = () => {
    geometry.dispose()
    plane.dispose()
    material.dispose()
    texture.dispose()
    renderer.dispose()
  }

  resize()
  return { resize, setTheme, load, render, clear, dispose, capacity }
}
