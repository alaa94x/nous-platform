'use client'

import { ViewTransition, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react'
import Image from 'next/image'
import { flushSync } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@phosphor-icons/react'
import { useReducedMotion } from 'motion/react'
import { MORPH_CLASS, armMorph, morphStore, projectMorph, workSlugOf } from '@/lib/morph'

export interface CylinderItem {
  id: string
  name: string
  description: string | null
  year: string | null
  tags: string[]
  image: string | null
  imageAlt: string
  href: string | null
  internal: boolean
}

export interface CylinderLabels {
  region: string
  /** Label for the row of project thumbnails under the drum. */
  all: string
  caseStudy: string
  visit: string
}

interface WorkCylinderProps {
  items: CylinderItem[]
  labels: CylinderLabels
  rtl?: boolean
  /** Turn the drum by itself when nobody is touching it (admin setting). */
  autoSpin?: boolean
}

/** The drum always has at least this many strips; projects repeat to fill it. */
const MIN_SLOTS = 14
const AUTO_MS = 3600
/** Pause auto-spin this long after the visitor touches the drum. */
const IDLE_MS = 7000
/** The entrance: the drum arrives this many strips early and coasts to the first project. */
const ENTER_STRIPS = 5
const ENTER_MS = 1100

/**
 * Selected Work as a strip cylinder: projects stand as thin strips around a
 * slowly turning drum, and the strip facing the visitor opens wide. Drag or
 * swipe to spin, click a side strip to bring it forward, click the front one
 * to open it. Arrow keys and the thumbnails below do the same.
 */
export default function WorkCylinder({ items, labels, rtl = false, autoSpin = true }: WorkCylinderProps) {
  const reduceMotion = useReducedMotion()
  const router = useRouter()
  const stageRef = useRef<HTMLDivElement>(null)
  const stripRefs = useRef<(HTMLDivElement | null)[]>([])
  const railRef = useRef<HTMLDivElement>(null)
  /** The entrance spin runs once per visit to the page. */
  const entered = useRef(false)
  const [front, setFront] = useState(0)
  // The strip facing the visitor: the one that grows into the case study when opened.
  const [frontSlot, setFrontSlot] = useState(0)
  const morphSource = useSyncExternalStore(morphStore.subscribe, morphStore.get, morphStore.server)

  const slots = useMemo(() => {
    if (!items.length) return []
    const repeats = Math.max(1, Math.ceil(MIN_SLOTS / items.length))
    return Array.from({ length: items.length * repeats }, (_, i) => i % items.length)
  }, [items])

  // Imperative controls the buttons and keys call into the animation loop.
  const api = useRef<{ step: (dir: number) => void; bringForward: (slot: number) => void; goTo: (item: number) => void }>({ step: () => {}, bringForward: () => {}, goTo: () => {} })

  useEffect(() => {
    const stage = stageRef.current
    const count = slots.length
    if (!stage || !count) return

    const stepDeg = 360 / count
    const side = rtl ? -1 : 1
    let rot = 0
    let target = 0
    let radius = 0
    let stripWidth = 0
    let openWidth = 0
    let visible = false
    let hovered = false
    // Entrance: how far the drum still is from the first project, and when it set off (null: waiting).
    const still = reduceMotion || stage.closest<HTMLElement>('.n-page')?.dataset['motion'] === 'off'
    let enter: { from: number; at: number | null } | null =
      entered.current || still ? null : { from: side * stepDeg * ENTER_STRIPS, at: null }
    if (enter) rot = enter.from
    let lastTouch = -IDLE_MS
    let lastAuto = performance.now()
    let lastFront = -1
    let frame = 0
    let last = performance.now()
    let dragging = false
    let dragX = 0
    let moved = 0
    let velocity = 0

    const measure = () => {
      const width = stage.clientWidth
      const mobile = width < 640
      openWidth = Math.min(width * (mobile ? 0.58 : 0.4), 480)
      radius = Math.min(width * (mobile ? 0.58 : 0.34), 420)
      stripWidth = ((2 * Math.PI * radius) / count) * 0.62
      stage.style.setProperty('--open', `${openWidth}px`)
    }

    const angleOf = (slot: number) => {
      const a = (side * slot * stepDeg + rot) % 360
      return a > 180 ? a - 360 : a < -180 ? a + 360 : a
    }

    const render = () => {
      for (let i = 0; i < count; i++) {
        const el = stripRefs.current[i]
        if (!el) continue
        const angle = angleOf(i)
        const facing = Math.max(0, Math.cos((angle * Math.PI) / 180))
        // Opens only within one step of the front, eased, so neighbours stay strips.
        const near = Math.max(0, 1 - Math.abs(angle) / stepDeg)
        const open = near * near * (3 - 2 * near)
        const shown = stripWidth + open * (openWidth - stripWidth)
        // Real width (not a clip), so the 3D planes never cut through each other.
        el.style.width = `${shown}px`
        el.style.marginLeft = `${-shown / 2}px`
        // The drum sits back by its radius, so the front strip shows at true size.
        el.style.transform = `translateZ(${-radius}px) rotateY(${angle}deg) translateZ(${radius + open * 30}px)`
        el.style.setProperty('--shade', String(Math.abs(angle) > 90 ? 0.72 : (1 - facing) * 0.55))
        el.dataset.front = open > 0.9 ? 'true' : 'false'
      }
      const slot = ((Math.round((-side * rot) / stepDeg) % count) + count) % count
      // The copy under the drum waits for it to settle instead of flicking through every project.
      if (slot !== lastFront && !enter) {
        lastFront = slot
        setFront(slots[slot])
        setFrontSlot(slot)
      }
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (autoSpin && !reduceMotion && !hovered && !enter && !dragging && now - lastTouch > IDLE_MS && now - lastAuto > AUTO_MS) {
        lastAuto = now
        target -= side * stepDeg
      }
      if (enter) {
        if (enter.at !== null) {
          const k = Math.min(1, (now - enter.at) / ENTER_MS)
          rot = enter.from * (1 - k) ** 3
          if (k === 1) { enter = null; lastAuto = now }
        }
      } else if (!dragging) rot += (target - rot) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 7))
      render()
      frame = visible ? requestAnimationFrame(tick) : 0
    }
    const start = () => {
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }

    // Touching the drum ends the entrance where it stands.
    const settle = () => {
      entered.current = true
      if (!enter) return
      enter = null
      target = Math.round(rot / stepDeg) * stepDeg
    }

    // Dragging: the drum surface follows the finger, then snaps to a strip.
    const degPerPx = () => 180 / (Math.PI * radius)
    const onDown = (e: globalThis.PointerEvent) => {
      if (e.button !== 0) return
      settle()
      dragging = true
      dragX = e.clientX
      moved = 0
      velocity = 0
      lastTouch = performance.now()
    }
    const onMove = (e: globalThis.PointerEvent) => {
      if (!dragging) return
      const dx = e.clientX - dragX
      dragX = e.clientX
      moved += Math.abs(dx)
      if (moved > 6 && !stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId)
      rot += dx * degPerPx()
      velocity = dx * degPerPx()
      start()
    }
    const onUp = () => {
      if (!dragging) return
      dragging = false
      target = Math.round((rot + velocity * 8) / stepDeg) * stepDeg
      lastTouch = performance.now()
      start()
    }
    // A real drag must not also count as a click on a strip.
    const onClickCapture = (e: MouseEvent) => {
      if (moved > 6) {
        e.preventDefault()
        e.stopPropagation()
        moved = 0
      }
    }

    api.current = {
      step: (dir: number) => {
        settle()
        target -= side * dir * stepDeg
        lastTouch = performance.now()
        start()
      },
      bringForward: (slot: number) => {
        settle()
        target = rot - angleOf(slot)
        target = Math.round(target / stepDeg) * stepDeg
        lastTouch = performance.now()
        start()
      },
      // Turn the shortest way to the nearest strip showing this project.
      goTo: (item: number) => {
        let best = -1
        for (let i = 0; i < count; i++) {
          if (slots[i] !== item) continue
          if (best < 0 || Math.abs(angleOf(i)) < Math.abs(angleOf(best))) best = i
        }
        if (best >= 0) api.current.bringForward(best)
      },
    }

    const onEnter = () => { hovered = true }
    const onLeave = () => { hovered = false }
    const resize = new ResizeObserver(() => {
      measure()
      render()
    })
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (enter && enter.at === null && entry.intersectionRatio >= 0.35) {
        enter.at = performance.now()
        entered.current = true
      }
      if (visible) start()
    }, { threshold: [0, 0.35] })

    measure()
    render()
    resize.observe(stage)
    seen.observe(stage)
    stage.addEventListener('pointerdown', onDown)
    stage.addEventListener('pointermove', onMove)
    stage.addEventListener('pointerup', onUp)
    stage.addEventListener('pointercancel', onUp)
    stage.addEventListener('click', onClickCapture, true)
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (fine) {
      stage.addEventListener('pointerenter', onEnter)
      stage.addEventListener('pointerleave', onLeave)
    }

    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      seen.disconnect()
      stage.removeEventListener('pointerdown', onDown)
      stage.removeEventListener('pointermove', onMove)
      stage.removeEventListener('pointerup', onUp)
      stage.removeEventListener('pointercancel', onUp)
      stage.removeEventListener('click', onClickCapture, true)
      stage.removeEventListener('pointerenter', onEnter)
      stage.removeEventListener('pointerleave', onLeave)
    }
  }, [slots, rtl, reduceMotion, autoSpin])

  const open = (item: CylinderItem) => {
    if (!item.href) return
    // The name has to be on the strip before the router takes the snapshot.
    if (item.internal) { flushSync(() => armMorph('drum')); router.push(item.href) }
    else window.open(item.href, '_blank', 'noopener,noreferrer')
  }

  const onStripClick = (slot: number) => {
    const stripFront = stripRefs.current[slot]?.dataset.front === 'true'
    if (stripFront) open(items[slots[slot]])
    else api.current.bringForward(slot)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight'
    const back = rtl ? 'ArrowRight' : 'ArrowLeft'
    if (e.key === forward) api.current.step(1)
    else if (e.key === back) api.current.step(-1)
    else if (e.key === 'Enter') open(items[front])
    else return
    e.preventDefault()
  }

  // Keep the active thumbnail in view on narrow screens without moving the page.
  useEffect(() => {
    const rail = railRef.current
    const thumb = rail?.children[front] as HTMLElement | undefined
    if (!rail || !thumb || rail.scrollWidth <= rail.clientWidth) return
    // Measured from the screen, so it centres the same way in RTL and LTR.
    const r = rail.getBoundingClientRect()
    const t = thumb.getBoundingClientRect()
    rail.scrollBy({ left: (t.left + t.width / 2) - (r.left + r.width / 2), behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [front, reduceMotion])

  const current = items[front]
  if (!current) return null
  const Next = rtl ? ArrowLeft : ArrowRight
  const LinkArrow = current.internal ? Next : ArrowUpRight

  return (
    <div className="n-cyl">
      <div
        ref={stageRef}
        className="n-cyl__stage"
        role="group"
        aria-roledescription="carousel"
        aria-label={labels.region}
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        <div className="n-cyl__drum">
          {slots.map((itemIndex, slot) => {
            const item = items[itemIndex]
            // The project repeats round the drum; only its front strip carries the shared name.
            const slug = slot === frontSlot && item.internal && morphSource === 'drum' ? workSlugOf(item.href) : null
            return (
              <ViewTransition key={slot} name={slug ? projectMorph(slug) : undefined} share={MORPH_CLASS} default="none">
              <div
                ref={(el) => { stripRefs.current[slot] = el }}
                className="n-cyl__strip"
                aria-hidden="true"
                onClick={() => onStripClick(slot)}
                onPointerDown={(e: PointerEvent<HTMLDivElement>) => e.preventDefault()}
              >
                <span className="n-cyl__img">
                  {item.image ? (
                    <Image src={item.image} alt={slot < items.length ? item.imageAlt : ''} fill sizes="(max-width: 640px) 75vw, 520px" draggable={false} style={{ objectFit: 'cover' }} />
                  ) : (
                    <span className="n-cyl__empty">{item.name}</span>
                  )}
                </span>
                <span className="n-cyl__shade" />
              </div>
              </ViewTransition>
            )
          })}
        </div>
      </div>

      {items.length > 1 && (
        <div ref={railRef} className="n-cyl__rail" role="group" aria-label={labels.all}>
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className="n-cyl__thumb"
              aria-pressed={i === front}
              onClick={() => api.current.goTo(i)}
            >
              <span className="n-cyl__thumb-img">
                {item.image && <Image src={item.image} alt="" fill sizes="96px" style={{ objectFit: 'cover' }} />}
              </span>
              <span className="n-cyl__thumb-name">{item.name}</span>
            </button>
          ))}
        </div>
      )}

      <div className="n-cyl__info">
        <div className="n-cyl__copy" key={current.id} aria-live="polite">
          <div className="n-cyl__title">
            <h3 className="n-h3 n-h3--lg">{current.name}</h3>
            {current.year && <span className="n-small">{current.year}</span>}
          </div>
          {current.description && <p className="n-body">{current.description}</p>}
          {current.tags.length > 0 && (
            <div className="n-chips">{current.tags.slice(0, 3).map((tag) => <span className="n-chip" key={tag}>{tag}</span>)}</div>
          )}
          {current.href && (current.internal ? (
            <Link href={current.href} className="n-link" onPointerDown={() => armMorph('drum')} onFocus={() => armMorph('drum')}>
              {labels.caseStudy}<LinkArrow size={16} weight="regular" aria-hidden="true" />
            </Link>
          ) : (
            <a href={current.href} className="n-link" target="_blank" rel="noopener noreferrer">
              {labels.visit}<LinkArrow size={16} weight="regular" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
