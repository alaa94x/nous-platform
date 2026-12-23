'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, EnvelopeSimple } from '@phosphor-icons/react'
import type { Locale } from '@/i18n/config'
import { STARTERS, withStarter } from './starters'
import { mountScene, wantsStill } from '@/components/scene/mountScene'

type Mind = ReturnType<typeof import('./mindScene').createMind>

/** The contact page's own draft: an idea typed here is waiting in its message field. */
const DRAFT_KEY = 'nous-contact-draft'
const MAX = 400

/** Adds the idea to the draft, keeping whatever else the visitor already wrote there. */
function keepIdea(idea: string) {
  const text = idea.trim()
  if (!text) return
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null') ?? {}
    const before = typeof draft.message === 'string' ? draft.message.trim() : ''
    if (!before.includes(text)) draft.message = before ? `${before}\n${text}` : text
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
  } catch { /* storage blocked: the contact page starts empty */ }
}

/**
 * The idea field and the mind it feeds. Symbols rush in through a tunnel and
 * fold into a brain; each letter typed flies into it and lights the place it
 * lands. The button opens the mind like a door onto the contact page, with the
 * idea already in its message. Nothing leaves the device until the visitor
 * sends that form. Without WebGL or motion, the field and button work alone.
 */
export default function MindPortal({ rtl, href, cta, email, label, placeholder }: {
  rtl: boolean
  href: string
  cta: string
  email: string
  label: string
  placeholder: string
}) {
  const host = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const mind = useRef<Mind | null>(null)
  const still = useRef(true)
  const flying = useRef(0)
  const router = useRouter()
  const Arrow = rtl ? ArrowLeft : ArrowRight

  useEffect(() => {
    const el = host.current
    const panel = el?.closest<HTMLElement>('.n-cta__panel')
    if (!el || !panel) return
    still.current = wantsStill(el)
    let visible = false
    const unmount = mountScene({
      host: el,
      still: still.current,
      create: async canvas => (await import('./mindScene')).createMind(canvas, { rtl, still: still.current, phone: window.innerWidth <= 860 }),
      onScene: (scene) => {
        mind.current = scene
        scene?.fill(Math.min(1, (field.current?.value.length ?? 0) / 80))
        if (visible) scene?.enter()
      },
      onVisible: (v) => { visible = v; if (v) mind.current?.enter() },
    })
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || still.current) return
      const box = el.getBoundingClientRect()
      mind.current?.point(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1)
    }
    const leave = () => mind.current?.point(0, 0)
    panel.addEventListener('pointermove', move)
    panel.addEventListener('pointerleave', leave)
    return () => {
      panel.removeEventListener('pointermove', move)
      panel.removeEventListener('pointerleave', leave)
      unmount()
    }
  }, [rtl])

  /** Sends a letter from the field into the mind. */
  const fly = (letter: string | undefined, input: HTMLTextAreaElement) => {
    const scene = mind.current
    const el = host.current
    if (!letter || !scene || !el || still.current || flying.current >= 8) return
    const from = input.getBoundingClientRect()
    const to = el.getBoundingClientRect()
    const aim = scene.aim()
    // Roughly where the text is being written: along the line, from the language's own start.
    const along = Math.min(0.9, ((input.value.length % 42) + 1) / 44) * (from.width - 32) + 16
    const x = rtl ? from.right - along : from.left + along
    const y = from.top + 26
    const span = document.createElement('span')
    span.className = 'n-cta__letter'
    span.textContent = letter
    span.setAttribute('aria-hidden', 'true')
    span.style.left = `${x}px`
    span.style.top = `${y}px`
    ;(el.closest('.n-page') ?? document.body).append(span)
    flying.current++
    const dx = to.left + aim.x - x
    const dy = to.top + aim.y - y
    const flight = span.animate([
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
      { transform: `translate(-50%, -50%) translate(${dx * 0.35}px, ${dy * 0.35 - 70}px) scale(1.7) rotate(${rtl ? -14 : 14}deg)`, opacity: 1, offset: 0.4 },
      { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(.5)`, opacity: 0.6 },
    ], { duration: 720, easing: 'cubic-bezier(.4, 0, .3, 1)' })
    const land = () => { span.remove(); flying.current-- }
    flight.onfinish = () => { land(); aim.land() }
    flight.oncancel = land
  }

  const onInput = (event: React.InputEvent<HTMLTextAreaElement>) => {
    const input = event.currentTarget
    mind.current?.fill(Math.min(1, input.value.length / 80))
    fly(Array.from(event.nativeEvent.data ?? '').at(-1)?.trim(), input)
  }

  const start = (starter: string) => {
    const input = field.current
    if (!input) return
    input.value = withStarter(input.value, starter).slice(0, MAX)
    input.focus()
    input.setSelectionRange(input.value.length, input.value.length)
    input.scrollTop = input.scrollHeight
    mind.current?.fill(Math.min(1, input.value.length / 80))
    // A few of its letters make the trip, one after another. Whole words would crowd the air.
    const letters = Array.from(starter.replace(/[\s…]/g, ''))
    for (let i = 0; i < 8; i++) setTimeout(() => fly(letters[Math.floor((i / 8) * letters.length)], input), i * 55)
  }

  const go = (event: React.MouseEvent<HTMLAnchorElement>) => {
    keepIdea(field.current?.value ?? '')
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
    if (!plain || !mind.current || still.current) return
    event.preventDefault()
    mind.current.open()
    setTimeout(() => router.push(href), 380)
    setTimeout(() => mind.current?.close(), 4000)
  }

  return (
    <>
      <div className="n-cta__idea">
        <label htmlFor="cta-idea" className="n-cta__label">{label}</label>
        <div className="n-chips n-cta__starters">
          {STARTERS[(rtl ? 'ar' : 'en') satisfies Locale].map(starter => (
            <button key={starter} type="button" className="n-chip n-cta__starter" onClick={() => start(starter)}>{starter}</button>
          ))}
        </div>
        <textarea ref={field} id="cta-idea" className="n-cta__field" rows={2} maxLength={MAX} placeholder={placeholder} onInput={onInput} />
        <div className="n-cta__actions">
          <Link href={href} className="n-btn n-btn--primary" onClick={go}>
            {cta}
            <Arrow size={18} weight="regular" aria-hidden="true" />
          </Link>
          <a href={`mailto:${email}`} className="n-btn n-btn--secondary" dir="ltr">
            <EnvelopeSimple size={18} weight="regular" aria-hidden="true" />
            {email}
          </a>
        </div>
      </div>
      <div ref={host} className="n-cta__mind" data-dust="quiet" aria-hidden="true" />
    </>
  )
}
