'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { hasWebGL, wantsStill } from '@/components/scene/mountScene'
import type { ObjectKind, Studio } from './serviceObjects'

const FRAME = 1000 / 60
/** Late enough that every object has arrived: how it stands when nothing moves. */
const REST = 4.4

/** The one studio all the marks share: made when the first comes near, let go after the last leaves. */
let studio: Promise<Studio | null> | null = null
let users = 0
const enter = (rtl: boolean) => {
  users++
  studio ??= import('./serviceObjects').then(({ createStudio }) => createStudio(rtl)).catch(() => null)
  return studio
}
const leave = () => {
  users--
  if (users > 0) return
  const old = studio
  // A moment's grace, since a scroll back up brings them all in again.
  setTimeout(() => {
    if (users > 0 || studio !== old) return
    studio = null
    void old?.then(s => s?.dispose())
  }, 1500)
}

/**
 * A service as an object anyone knows, with one short motion that shows what
 * it does for you. `live` plays it when its panel opens and keeps it gently
 * moving; in a folded tab it stands still and plays while pointed at. A still
 * picture of the same object shows until the 3D is ready, and stays for good
 * without WebGL, on weak devices, or with motion reduced.
 */
export default function ServiceMark({ kind, live, rtl, className }: { kind: ObjectKind; live: boolean; rtl: boolean; className: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const liveRef = useRef(live)
  const change = useRef<(live: boolean) => void>(() => {})

  useEffect(() => { liveRef.current = live; change.current(live) }, [live])

  useEffect(() => {
    const host = ref.current
    const canvas = host?.querySelector('canvas')
    const ctx = canvas?.getContext('2d')
    if (!host || !canvas || !ctx || wantsStill(host) || !hasWebGL()) return
    const tab = host.closest<HTMLElement>('.n-svc__tab')
    const area = tab ?? host.closest<HTMLElement>('.n-svc__panel') ?? host
    let shared: Studio | null = null
    let near = false
    let visible = false
    let hovered = false
    let gone = false
    let size = 0
    let clock = REST
    let raf = 0
    let last = 0
    const lean = { x: 0, y: 0, tx: 0, ty: 0 }

    const paint = () => {
      if (!shared || !size) return
      shared.theme(document.documentElement.dataset['theme'] === 'light')
      // Small ones are drawn larger and scaled down, which keeps their edges clean.
      shared.shoot(ctx, kind, clock, canvas.width * (size < 100 ? 2 : 1), lean)
      host.dataset['ready'] = ''
    }
    // On a phone the tab carries the full object, so it plays there too.
    const big = () => size >= 100
    const running = () => !!shared && visible && size > 0 && (hovered || (tab ? big() : liveRef.current))
    const loop = (now: number) => {
      raf = running() ? requestAnimationFrame(loop) : 0
      if (now - last < FRAME - 4) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      clock += dt
      lean.x += (lean.tx - lean.x) * (1 - Math.exp(-dt * 5))
      lean.y += (lean.ty - lean.y) * (1 - Math.exp(-dt * 5))
      paint()
    }
    const start = () => { if (!raf && running()) { last = performance.now(); raf = requestAnimationFrame(loop) } }
    change.current = (now) => { if (now) clock = 0; start() }

    const resize = () => {
      size = canvas.clientWidth
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const px = Math.round(size * dpr)
      if (canvas.width !== px) canvas.width = canvas.height = px
      paint()
      start()
    }
    const nearby = new IntersectionObserver(([entry]) => {
      const now = !!entry?.isIntersecting
      if (now === near) return
      near = now
      if (!near) { shared = null; delete host.dataset['ready']; leave(); return }
      void enter(rtl).then((s) => {
        if (gone || !near || !s) return
        shared = s
        resize()
      })
    }, { rootMargin: '100% 0px' })
    let shown = false
    const inView = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting
      if (visible && !shown && (big() ? !!tab || liveRef.current : false)) { shown = true; clock = 0 }
      start()
    }, { threshold: 0.3 })
    const ro = new ResizeObserver(resize)
    const theme = new MutationObserver(paint)
    const over = () => { hovered = true; if (tab && !big()) clock = 0; start() }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const r = area.getBoundingClientRect()
      lean.tx = ((e.clientX - r.left) / r.width) * 2 - 1
      lean.ty = ((e.clientY - r.top) / r.height) * 2 - 1
    }
    const out = () => {
      hovered = false
      lean.tx = lean.ty = 0
      // A folded tab goes back to how it stands at rest.
      if (tab && !big()) { clock = REST; lean.x = lean.y = 0; paint() }
    }
    // A closed panel's object is clipped away, so it is made ready with the whole section.
    nearby.observe(tab ? host : host.closest('.n-svc') ?? host)
    inView.observe(host)
    ro.observe(canvas)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    if (tab) area.addEventListener('pointerenter', over)
    area.addEventListener('pointermove', move)
    area.addEventListener('pointerleave', out)
    return () => {
      gone = true
      change.current = () => {}
      cancelAnimationFrame(raf)
      nearby.disconnect(); inView.disconnect(); ro.disconnect(); theme.disconnect()
      area.removeEventListener('pointerenter', over)
      area.removeEventListener('pointermove', move)
      area.removeEventListener('pointerleave', out)
      if (near) leave()
    }
  }, [kind, rtl])

  return (
    <span
      ref={ref}
      className={`n-obj ${className}`}
      aria-hidden="true"
      style={{ '--still-dark': `url(/services/${kind}-dark${rtl ? '-ar' : ''}.webp)`, '--still-light': `url(/services/${kind}-light${rtl ? '-ar' : ''}.webp)` } as CSSProperties}
    >
      <canvas />
    </span>
  )
}
