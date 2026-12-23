/** A 3D scene living in one section's canvas. */
export interface SceneHandle {
  resize(width: number, height: number, dpr: number): void
  /** Draws a frame; `dt` is the time since the last one, in seconds. */
  frame(dt: number): void
  theme(light: boolean): void
  dispose(): void
}

interface MountOptions<T extends SceneHandle> {
  /** The element the scene fills. It gets a fresh canvas each time the scene is built, since a released one cannot draw again. */
  host: HTMLElement
  /** Loads three.js and builds the scene; called only as the section comes near. */
  create: (canvas: HTMLCanvasElement) => Promise<T>
  /** Draw single frames instead of running. */
  still: boolean
  onScene: (scene: T | null) => void
  /** Turned true when the section is properly on screen, and false when it leaves. */
  onVisible?: (visible: boolean) => void
}

/** Few cores or little memory: one still frame is fine there, a running scene is not. */
const weak = () => {
  const nav = navigator as Navigator & { deviceMemory?: number }
  return (nav.hardwareConcurrency ?? 8) < 4 || (nav.deviceMemory ?? 8) < 4
}

/** Reduced motion, the admin's calm and off modes, or a weak device: scenes show their last picture. */
export const wantsStill = (el: Element) =>
  weak()
  || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  || (el.closest<HTMLElement>('.n-page')?.dataset['motion'] ?? 'standard') !== 'standard'

export const hasWebGL = () => {
  const probe = document.createElement('canvas')
  const gl = probe.getContext('webgl2')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return !!gl
}

/**
 * Runs a section's 3D scene only while it is wanted: three.js and the scene
 * load as the section comes within a screen of the visitor, draw only while it
 * is on screen, and are let go once it is far away. A device without WebGL
 * never loads it: the host is marked `data-empty` and the section stands without it.
 */
export function mountScene<T extends SceneHandle>({ host, create, still, onScene, onVisible }: MountOptions<T>) {
  if (typeof IntersectionObserver === 'undefined' || !hasWebGL()) {
    host.dataset['empty'] = ''
    return () => {}
  }
  let scene: T | null = null
  let canvas: HTMLCanvasElement | null = null
  let loading = false
  let near = false
  let visible = false
  let disposed = false
  let raf = 0
  let last = 0

  const size = () => {
    if (!scene || !canvas?.clientWidth) return
    const phone = window.innerWidth <= 860
    scene.resize(canvas.clientWidth, canvas.clientHeight, Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 1.75))
    scene.frame(0)
  }
  const loop = (now: number) => {
    raf = scene && visible && !still ? requestAnimationFrame(loop) : 0
    scene?.frame(Math.min(0.05, (now - last) / 1000))
    last = now
  }
  const run = () => { if (!raf && scene && visible && !still) { last = performance.now(); raf = requestAnimationFrame(loop) } }
  const isLight = () => document.documentElement.dataset['theme'] === 'light'

  const load = async () => {
    if (scene || loading || disposed) return
    loading = true
    await document.fonts?.ready
    const fresh = document.createElement('canvas')
    const made = await create(fresh).catch(() => null)
    loading = false
    if (!made) return
    if (disposed || !near) { made.dispose(); return }
    scene = made
    canvas = fresh
    host.append(fresh)
    scene.theme(isLight())
    size()
    host.dataset['ready'] = ''
    onScene(scene)
    run()
  }
  const unload = () => {
    if (!scene) return
    cancelAnimationFrame(raf)
    raf = 0
    delete host.dataset['ready']
    onScene(null)
    scene.dispose()
    scene = null
    canvas?.remove()
    canvas = null
  }

  const nearby = new IntersectionObserver(([entry]) => {
    near = !!entry?.isIntersecting
    if (near) void load()
    else unload()
  }, { rootMargin: '150% 0px' })
  const inView = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    run()
    onVisible?.(!!entry && entry.intersectionRatio >= 0.4)
  }, { threshold: [0, 0.4] })
  const ro = new ResizeObserver(size)
  const theme = new MutationObserver(() => { scene?.theme(isLight()); scene?.frame(0) })
  nearby.observe(host)
  inView.observe(host)
  ro.observe(host)
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

  return () => {
    disposed = true
    nearby.disconnect(); inView.disconnect(); ro.disconnect(); theme.disconnect()
    unload()
  }
}
