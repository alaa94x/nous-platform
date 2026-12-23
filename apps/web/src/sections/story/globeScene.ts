import {
  BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Group, LinearSRGBColorSpace,
  Mesh, PerspectiveCamera, Points, RingGeometry, Scene, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3, WebGLRenderer,
} from 'three'
import type { SceneHandle } from '@/components/scene/mountScene'
import { landDots } from './land'

/** The journey: where the team started, then one stop per chapter. Latitude, longitude. */
const STOPS = [
  [31.95, 35.93], // Amman
  [59.91, 10.75], // Oslo
  [52.52, 13.4], // Berlin
  [59.33, 18.07], // Stockholm
  [48.86, 2.35], // Paris
  [25.29, 51.53], // Doha
] as const
/** For the last stop the globe pulls back to show the whole road. */
const OVERVIEW = [41, 27] as const
const TRAVEL = 1.25
const RAD = Math.PI / 180

const onGlobe = ([lat, lon]: readonly [number, number], r = 1) =>
  new Vector3(Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)).multiplyScalar(r)
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

const COLORS = {
  dark: { dot: '#A79DFF', body: '#130F2A', rim: '#7C6BF2', hi: '#BEF668' },
  light: { dot: '#6552CF', body: '#F1EDFF', rim: '#A796F5', hi: '#5B21D6' },
}

/** A dotted globe that carries the light from one stop of the journey to the next. */
export function createGlobe(canvas: HTMLCanvasElement, { rtl, still }: { rtl: boolean; still: boolean }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)
  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, 0.1, 20)
  camera.position.z = 6
  const globe = new Group()
  scene.add(globe)

  const uDot = { value: new Color() }
  const uBody = { value: new Color() }
  const uRim = { value: new Color() }
  const uHi = { value: new Color() }
  const uCity = { value: onGlobe(STOPS[0]) }
  const uLit = { value: 0 }
  const uSize = { value: 3 }

  const sphere = new SphereGeometry(0.992, 64, 48)
  const body = new Mesh(sphere, new ShaderMaterial({
    uniforms: { uBody, uRim },
    transparent: true,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix*p; }',
    fragmentShader: 'uniform vec3 uBody; uniform vec3 uRim; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - max(0., dot(vN,vV)), 2.6); gl_FragColor = vec4(mix(uBody,uRim,f*.75), .9); }',
  }))
  globe.add(body)

  // The air around it: a slightly larger shell seen from inside, fading outward.
  const air = new Mesh(sphere, new ShaderMaterial({
    uniforms: { uRim },
    transparent: true,
    depthWrite: false,
    side: BackSide,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix*p; }',
    fragmentShader: 'uniform vec3 uRim; varying vec3 vN; varying vec3 vV; void main(){ float f = max(0., dot(-vN,vV)); gl_FragColor = vec4(uRim, pow(smoothstep(0., .5, f), 2.) * .34); }',
  }))
  air.scale.setScalar(1.13)
  globe.add(air)

  const landGeometry = new BufferGeometry()
  landGeometry.setAttribute('position', new BufferAttribute(landDots(), 3))
  const land = new Points(landGeometry, new ShaderMaterial({
    uniforms: { uDot, uHi, uCity, uLit, uSize },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform vec3 uCity; uniform float uLit; uniform float uSize;
      varying float vFace; varying float vNear;
      void main(){
        vec4 p = modelViewMatrix * vec4(position, 1.);
        vFace = dot(normalize(normalMatrix * position), normalize(-p.xyz));
        // The country being visited lights up around its city.
        vNear = smoothstep(.9925, .9985, dot(position, uCity)) * uLit;
        gl_PointSize = uSize * (.55 + .45 * max(0., vFace)) * (1. + vNear * .5);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform vec3 uDot; uniform vec3 uHi; varying float vFace; varying float vNear;
      void main(){
        float r = length(gl_PointCoord - .5);
        float a = smoothstep(.5, .34, r) * smoothstep(.02, .55, vFace);
        gl_FragColor = vec4(mix(uDot, uHi, vNear), a * mix(.82, 1., vNear));
      }`,
  }))
  globe.add(land)

  const arcs = STOPS.slice(1).map((to, i) => {
    const a = onGlobe(STOPS[i]!)
    const b = onGlobe(to)
    const angle = a.angleTo(b)
    const points = Array.from({ length: 33 }, (_, n) => {
      const t = n / 32
      const p = a.clone().multiplyScalar(Math.sin((1 - t) * angle)).addScaledVector(b, Math.sin(t * angle)).divideScalar(Math.sin(angle))
      return p.multiplyScalar(1.004 + Math.sin(Math.PI * t) * (0.03 + angle * 0.22))
    })
    const material = new ShaderMaterial({
      uniforms: { uHi, uDraw: { value: 0 }, uLevel: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      vertexShader: 'varying float vT; void main(){ vT = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform vec3 uHi; uniform float uDraw; uniform float uLevel; varying float vT; void main(){ if (vT > uDraw) discard; float head = smoothstep(uDraw - .22, uDraw, vT) * step(uDraw, .999); gl_FragColor = vec4(mix(uHi, vec3(1.), head * .5), uLevel + head * (1. - uLevel)); }',
    })
    const mesh = new Mesh(new TubeGeometry(new CatmullRomCurve3(points), 64, 0.0042, 6), material)
    globe.add(mesh)
    return { mesh, material, draw: 0, level: 0 }
  })

  const dotGeometry = new RingGeometry(0, 1, 24)
  const ringGeometry = new RingGeometry(0.86, 1, 40)
  const flat = () => new ShaderMaterial({
    uniforms: { uHi, uAlpha: { value: 1 } },
    transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uHi; uniform float uAlpha; void main(){ gl_FragColor = vec4(uHi, uAlpha); }',
  })
  const cities = STOPS.map((stop) => {
    const mesh = new Mesh(dotGeometry, flat())
    mesh.position.copy(onGlobe(stop, 1.006))
    mesh.lookAt(onGlobe(stop, 2))
    globe.add(mesh)
    return mesh
  })
  const pulses = [0, 1].map(() => {
    const mesh = new Mesh(ringGeometry, flat())
    globe.add(mesh)
    return mesh
  })

  let width = 1
  let height = 1
  let time = 0
  let stop = 0
  /** Where the view is and where it travels from: latitude, longitude, zoom, 0 for the city view and 1 for the overview. */
  let view = { lat: STOPS[0][0] as number, lon: STOPS[0][1] as number, zoom: 1 }
  let from = view
  let to = view
  let clock = TRAVEL
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 }

  const place = () => {
    const phone = width < 560
    const radius = (phone ? Math.min(width * 0.5, height * 0.42) : Math.min(width * 0.44, height * 0.46)) * view.zoom
    camera.fov = (2 * Math.atan(height / radius / 2 / 6)) / RAD
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    const cx = phone ? 0.5 : rtl ? 0.38 : 0.62
    const cy = phone ? 0.4 : 0.5
    globe.position.set(((cx - 0.5) * width) / radius, ((0.5 - cy) * height) / radius, 0)
    // The city stands above the card, a little toward the open side.
    const side = phone ? 0 : (rtl ? -1 : 1) * 9
    globe.rotation.set((view.lat - (phone ? 22 : 24)) * RAD + tilt.y * 0.06, -(view.lon - side) * RAD + tilt.x * 0.09, 0, 'XYZ')
  }

  const frame = (dt: number) => {
    time += dt
    clock = still ? TRAVEL : Math.min(TRAVEL, clock + dt)
    const k = ease(clock / TRAVEL)
    view = {
      lat: mix(from.lat, to.lat, k),
      lon: mix(from.lon, to.lon, k),
      // Rises a little on the way and comes back down on the new city.
      zoom: mix(from.zoom, to.zoom, k) - Math.sin(Math.PI * k) * 0.1,
    }
    tilt.x += (tilt.tx - tilt.x) * (1 - Math.exp(-dt * 5))
    tilt.y += (tilt.ty - tilt.y) * (1 - Math.exp(-dt * 5))
    const last = stop === STOPS.length - 1
    const step = still ? 1 : 1 - Math.exp(-dt * 6)
    arcs.forEach((arc, i) => {
      const current = i === stop - 1
      if (current) arc.draw = Math.max(arc.draw, k)
      else arc.draw += ((i < stop - 1 ? 1 : 0) - arc.draw) * step
      arc.level += ((last || current ? 0.95 : 0.3) - arc.level) * step
      arc.mesh.visible = arc.draw > 0.01
      arc.material.uniforms['uDraw']!.value = arc.draw > 0.995 ? 1 : arc.draw
      arc.material.uniforms['uLevel']!.value = arc.level
    })
    uLit.value = clock < TRAVEL * 0.55 ? Math.max(0, uLit.value - dt * 4) : Math.min(1, uLit.value + (still ? 1 : dt * 2.2))
    if (clock >= TRAVEL * 0.55 || still) uCity.value.copy(onGlobe(STOPS[stop]!))
    cities.forEach((city, i) => {
      city.scale.setScalar(i === stop ? 0.02 : 0.011)
      ;(city.material as ShaderMaterial).uniforms['uAlpha']!.value = i <= stop ? 1 : 0.35
    })
    pulses.forEach((pulse, i) => {
      const t = still ? 0.35 + i * 0.3 : (time * 0.45 + i * 0.5) % 1
      pulse.position.copy(cities[stop]!.position)
      pulse.quaternion.copy(cities[stop]!.quaternion)
      pulse.scale.setScalar(0.02 + t * 0.1)
      ;(pulse.material as ShaderMaterial).uniforms['uAlpha']!.value = (1 - t) * 0.8 * uLit.value
    })
    place()
    renderer.render(scene, camera)
  }

  const handle: SceneHandle & { go(index: number, instant?: boolean): void; point(x: number, y: number): void } = {
    resize(w, h, dpr) {
      width = w
      height = h
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      uSize.value = Math.max(2.4, Math.min(w, h) / 165) * dpr
    },
    frame,
    theme(light) {
      const c = light ? COLORS.light : COLORS.dark
      uDot.value.setStyle(c.dot, LinearSRGBColorSpace)
      uBody.value.setStyle(c.body, LinearSRGBColorSpace)
      uRim.value.setStyle(c.rim, LinearSRGBColorSpace)
      uHi.value.setStyle(c.hi, LinearSRGBColorSpace)
    },
    /** Travels to a chapter's stop (0 is Amman, the start). */
    go(index, instant = false) {
      if (index === stop && !instant) return
      stop = index
      const last = index === STOPS.length - 1
      const [lat, lon] = last ? OVERVIEW : STOPS[index]!
      from = view
      to = { lat, lon, zoom: last || index === 0 ? 1 : 1.28 }
      clock = instant ? TRAVEL : 0
      arcs.forEach((arc, i) => { if (instant) arc.draw = i < index ? 1 : 0; else if (i === index - 1 && arc.draw < 0.9) arc.draw = 0 })
      if (still) frame(0)
    },
    point(x, y) { tilt.tx = x; tilt.ty = y },
    dispose() {
      scene.traverse((o) => {
        if (o instanceof Mesh || o instanceof Points) { o.geometry.dispose(); (o.material as ShaderMaterial).dispose() }
      })
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
  return handle
}
