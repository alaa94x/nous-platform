'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import ServiceMark from './ServiceMark'
import type { ObjectKind } from './serviceObjects'
import { ALGEBRA, BRIDGE, CODE, isArabicDigit } from '@/lib/glyphs'

export interface ServicePanel {
  id: string
  /** One plain word for the folded panel. */
  short: string
  name: string
  /** What the service is in plain terms, when the name alone does not say it. */
  plain?: string
  summary: string
  outcomes: string[]
  stack: string[]
  href?: string
  mark: ObjectKind
}

interface ServiceStageProps {
  panels: ServicePanel[]
  rtl: boolean
  labels: { open: string; more: string }
  arrow: ReactNode
}

/** Symbol grid of the light strip, as the hero sets its symbols. */
const CELL = { w: 13, h: 19 }
const STRIP_FPS = 12

/** The sets by how far through the services he is: his numerals first, the code they became last. */
function pick(share: number, h: number) {
  const s = share + (h - 0.5) * 0.45
  return s < 0.34 ? ALGEBRA : s < 0.67 ? BRIDGE : CODE
}
const hash = (i: number, j: number) => Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5) % 1

/**
 * The services, one open and the rest folded beside it. On wide screens the
 * stage holds still while the page scrolls past, and each stretch of scroll
 * opens the next panel; the scroll itself is never taken over. The panels
 * keep their full width and only slide over one another, so nothing is laid
 * out again while they move. Phones get a stack of cards in CSS alone, and
 * without scripting or with reduced motion every service is simply listed
 * (styles in Capabilities.tsx).
 */
export default function ServiceStage({ panels, rtl, labels, arrow }: ServiceStageProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLCanvasElement>(null)
  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  const count = panels.length

  /** Where the stage stands and how far it is held, or null when it is not pinned. */
  const measure = useCallback(() => {
    const track = trackRef.current
    const stage = stageRef.current
    if (!track || !stage) return null
    const style = getComputedStyle(stage)
    if (style.position !== 'sticky') return null
    const room = track.offsetHeight - stage.offsetHeight
    if (room <= 0) return null
    const top = parseFloat(style.top) || 0
    return { top, room, passed: top - track.getBoundingClientRect().top }
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    let raf = 0
    let near = false
    const read = () => {
      raf = near ? requestAnimationFrame(read) : 0
      const m = measure()
      if (!m) return
      const next = Math.max(0, Math.min(count - 1, Math.floor((m.passed / m.room) * count)))
      if (next === activeRef.current) return
      activeRef.current = next
      setActive(next)
    }
    // Only follows the scroll while the services are on screen.
    const io = new IntersectionObserver(([entry]) => {
      near = !!entry?.isIntersecting
      if (!raf) raf = requestAnimationFrame(read)
    })
    io.observe(track)
    return () => { io.disconnect(); cancelAnimationFrame(raf); near = false }
  }, [count, measure])

  const goTo = useCallback((index: number) => {
    const m = measure()
    if (!m || index === activeRef.current) return
    const target = window.scrollY - m.passed + ((index + 0.5) / count) * m.room
    window.scrollTo({ top: target, behavior: 'smooth' })
  }, [count, measure])

  // The strip of light on the open panel's edge: the hero's symbols, turning from algebra to code.
  useEffect(() => {
    const canvas = stripRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let raf = 0
    let visible = false
    let last = 0
    let w = 0
    let h = 0
    let font = ''
    let arFont = ''
    let share = 0
    const setup = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const root = getComputedStyle(document.documentElement)
      font = `400 14px ${root.getPropertyValue('--font-space-mono').trim() || 'ui-monospace'}, ui-monospace, monospace`
      arFont = `500 16px ${root.getPropertyValue('--font-ibm-arabic').trim() || 'sans-serif'}, sans-serif`
    }
    const loop = (now: number) => {
      raf = visible ? requestAnimationFrame(loop) : 0
      if (document.hidden || w === 0 || now - last < 1000 / STRIP_FPS) return
      last = now
      const t = now / 1000
      share += ((count > 1 ? activeRef.current / (count - 1) : 0) - share) * 0.22
      const dark = document.documentElement.dataset['theme'] !== 'light'
      ctx.clearRect(0, 0, w, h)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const cols = Math.floor(w / CELL.w)
      const inset = (w - cols * CELL.w) / 2
      for (let j = 0; j * CELL.h < h; j++) {
        // Brightest in the middle, gone at both ends.
        const v = (j + 0.5) * CELL.h / h
        const fade = Math.sin(Math.PI * Math.min(1, v))
        for (let i = 0; i < cols; i++) {
          const r = hash(i, j)
          if (r > 0.82) continue
          const set = pick(share, r)
          const ch = set[Math.floor(r * 97 + t * (0.15 + r * 0.35)) % set.length]!
          const a = fade * (0.45 + 0.55 * Math.sin(t * 0.8 + r * 6.28) ** 2)
          ctx.fillStyle = dark ? `rgba(238,250,206,${a.toFixed(2)})` : `rgba(30,24,96,${a.toFixed(2)})`
          ctx.font = isArabicDigit(ch) ? arFont : font
          ctx.fillText(ch, inset + (i + 0.5) * CELL.w, (j + 0.5) * CELL.h)
        }
      }
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting
      if (visible && !raf) raf = requestAnimationFrame(loop)
    })
    io.observe(canvas)
    const ro = new ResizeObserver(setup)
    ro.observe(canvas)
    return () => { visible = false; io.disconnect(); ro.disconnect(); cancelAnimationFrame(raf) }
  }, [count])

  return (
    <div ref={trackRef} className="n-svc" style={{ '--n': count, '--dir': rtl ? -1 : 1, '--at': active } as CSSProperties}>
      <div ref={stageRef} className="n-svc__stage">
        <ul className="n-svc__list">
          {panels.map((panel, index) => (
            <li
              key={panel.id}
              className="n-svc__panel"
              data-state={index === active ? 'open' : index < active ? 'before' : 'after'}
              style={{ '--i': index } as CSSProperties}
            >
              <div className="n-svc__tab">
                <ServiceMark rtl={rtl} kind={panel.mark} live={false} className="n-svc__mark" />
                <span className="n-svc__short" aria-hidden="true">{panel.short}</span>
                <button
                  type="button"
                  className="n-svc__open"
                  aria-label={`${labels.open}: ${panel.name}`}
                  aria-current={index === active || undefined}
                  onClick={() => goTo(index)}
                />
              </div>
              <div className="n-svc__body">
                <div className="n-svc__title">
                  <h3 className="n-svc__name">{panel.name}</h3>
                  {panel.plain && <p className="n-svc__plain">{panel.plain}</p>}
                </div>
                <div className="n-svc__figure" aria-hidden="true">
                  <ServiceMark rtl={rtl} kind={panel.mark} live={index === active} className="n-svc__drawing" />
                </div>
                <div className="n-svc__copy">
                  {panel.summary && <p className="n-body">{panel.summary}</p>}
                  {panel.outcomes.length > 0 && (
                    <div className="n-chips">{panel.outcomes.map(item => <span className="n-chip" key={item}>{item}</span>)}</div>
                  )}
                  {panel.stack.length > 0 && <span className="n-small n-svc__stack" dir="ltr">{panel.stack.join(', ')}</span>}
                  {panel.href && (
                    <Link
                      href={panel.href}
                      className="n-svc__go"
                      aria-label={`${labels.more}: ${panel.name}`}
                      onFocus={() => goTo(index)}
                    >
                      {labels.more}{arrow}
                    </Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="n-svc__strip" aria-hidden="true"><canvas ref={stripRef} /></div>
      </div>
    </div>
  )
}
