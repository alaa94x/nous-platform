'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowCounterClockwise, ArrowLeft, ArrowRight, Pause, Play } from '@phosphor-icons/react/dist/ssr'

export interface StoryChapter {
  /** past: a project delivered from Amman. now: Doha, the story's ending. */
  state: 'past' | 'now'
  when: string
  where: string
  sector?: string
  stake: string
  line?: string
  slug?: string
  image?: string
  imageAlt?: string
  /** Doha only: the journey in one line, its stops, and what comes next. */
  summary?: string
  route?: string[]
  nextLine?: string
}

interface Labels {
  cta: string
  pause: string
  play: string
  replay: string
  /** e.g. "Chapter {n} of {total}" */
  chapterOf: string
  /** The page's one contact label, the same as the nav and hero. */
  contact: string
}

// One preview card, two ways to drive it. On desktop the chapter index sits
// beside the card: hovering, focusing or scrolling past a chapter shows it.
// On phones the index is replaced by story-style segments, and the card is
// tapped or swiped through. Changing the active chapter is a discrete state
// change, so plain React state is fine here.
export default function StoryStage({ chapters, labels, rtl, prefix, autoplay: enabled = true, seconds = 7 }: {
  chapters: StoryChapter[]
  labels: Labels
  rtl: boolean
  prefix: string
  /** Set from the admin; phones without reduced motion only. */
  autoplay?: boolean
  seconds?: number
}) {
  const [active, setActive] = useState(0)
  // Phones play the chapters like stories. Each bar fills over STORY_MS and
  // its animationend moves on, so pausing is just pausing the CSS animation.
  const [paused, setPaused] = useState(false)
  const [holding, setHolding] = useState(false)
  const [inView, setInView] = useState(false)
  const [autoplay, setAutoplay] = useState(false)
  const pressAt = useRef(0)
  const card = useRef<HTMLDivElement>(null)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pointerAt = useRef(0)
  const touchX = useRef<number | null>(null)
  const items = useRef<Array<HTMLLIElement | null>>([])
  const last = chapters.length - 1
  const chapterLabel = (n: number) => labels.chapterOf.replace('{n}', String(n)).replace('{total}', String(chapters.length))

  const go = useCallback((index: number) => setActive(Math.max(0, Math.min(last, index))), [last])

  // Desktop: the chapter crossing the middle of the screen becomes active,
  // unless the reader has just pointed at one.
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 861px)')
    if (!desktop.matches || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(entries => {
      if (Date.now() - pointerAt.current < 1200) return
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const index = items.current.indexOf(entry.target as HTMLLIElement)
        if (index !== -1) setActive(index)
      }
    }, { rootMargin: '-48% 0px -48% 0px' })
    items.current.forEach(item => item && observer.observe(item))
    return () => observer.disconnect()
  }, [])

  useEffect(() => () => { if (hoverTimer.current) clearTimeout(hoverTimer.current) }, [])

  // Autoplay only on phones, only without reduced motion, only while the card is on screen.
  useEffect(() => {
    const query = window.matchMedia('(max-width: 860px) and (prefers-reduced-motion: no-preference)')
    const sync = () => setAutoplay(enabled && query.matches)
    sync()
    query.addEventListener('change', sync)
    const el = card.current
    if (!el || !('IntersectionObserver' in window)) return () => query.removeEventListener('change', sync)
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.6 })
    observer.observe(el)
    return () => { query.removeEventListener('change', sync); observer.disconnect() }
  }, [enabled])

  // A short delay so sweeping the pointer across the list doesn't flicker the card.
  const hover = (index: number) => {
    pointerAt.current = Date.now()
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setActive(index), 80)
  }
  const unhover = () => { if (hoverTimer.current) clearTimeout(hoverTimer.current) }

  // Phones: tap the leading third to go back, anywhere else to go on.
  // Leading means right in Arabic.
  const tap = (event: React.MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('a, button')) return
    // A long press was a pause, not a tap.
    if (Date.now() - pressAt.current > 350) return
    const box = event.currentTarget.getBoundingClientRect()
    const fromStart = rtl ? box.right - event.clientX : event.clientX - box.left
    go(fromStart < box.width / 3 ? active - 1 : active + 1)
  }
  const swipeStart = (event: React.TouchEvent) => { touchX.current = event.touches[0]?.clientX ?? null }
  const swipeEnd = (event: React.TouchEvent) => {
    if (touchX.current === null) return
    const dx = (event.changedTouches[0]?.clientX ?? touchX.current) - touchX.current
    touchX.current = null
    if (Math.abs(dx) < 40) return
    const forward = rtl ? dx > 0 : dx < 0
    go(active + (forward ? 1 : -1))
  }

  const press = () => { pressAt.current = Date.now(); setHolding(true) }
  const release = () => setHolding(false)
  const running = autoplay && inView && !paused && !holding
  const chapter = chapters[active]
  const Forward = rtl ? ArrowLeft : ArrowRight
  const meta = (c: StoryChapter) => `${c.when}${rtl ? '، ' : ', '}${c.where}`

  return (
    <div className="n-stage">
      <ol className="n-stage__index">
        {chapters.map((c, i) => (
          <li key={c.when + c.where} ref={el => { items.current[i] = el }}>
            <button
              type="button"
              className="n-stage__row"
              data-state={c.state}
              aria-pressed={i === active}
              aria-controls="story-card"
              onMouseEnter={() => hover(i)}
              onMouseLeave={unhover}
              onFocus={() => { pointerAt.current = Date.now(); setActive(i) }}
              onClick={() => { pointerAt.current = Date.now(); setActive(i) }}
            >
              <span className="n-stage__date">
                <span className="n-stage__year">{c.when}</span>
                <span>{c.where}</span>
              </span>
              <span className="n-stage__stake">{c.stake}</span>
              <span className="n-stage__thumb" aria-hidden="true">
                {c.image && <Image src={c.image} alt="" fill sizes="72px" />}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="n-stage__aside">
        <div
          id="story-card"
          ref={card}
          className="n-stage__card"
          data-state={chapter.state}
          onClick={tap}
          onPointerDown={press}
          onPointerUp={release}
          onPointerCancel={release}
          onPointerLeave={release}
          onContextMenu={e => { if (autoplay) e.preventDefault() }}
          onTouchStart={swipeStart}
          onTouchEnd={swipeEnd}
        >
          <div className="n-stage__bar">
            <div className="n-stage__segments" role="group" aria-label={chapterLabel(active + 1)}>
              {chapters.map((c, i) => (
                <button
                  key={c.when + c.where}
                  type="button"
                  className="n-stage__seg"
                  data-done={i < active || (i === active && (i === last || !autoplay)) || undefined}
                  aria-label={`${chapterLabel(i + 1)}: ${meta(c)}`}
                  aria-current={i === active ? 'step' : undefined}
                  onClick={() => go(i)}
                >
                  {i === active && autoplay && i < last && (
                    <span
                      key={active}
                      className="n-stage__fill"
                      data-running={running || undefined}
                    style={{ animationDuration: `${seconds}s` }}
                      onAnimationEnd={() => go(active + 1)}
                    />
                  )}
                </button>
              ))}
            </div>
            {/* Always there, so the bars never change width. At the end it replays. */}
            {autoplay && (active === last ? (
              <button
                type="button"
                className="n-stage__pause"
                aria-label={labels.replay}
                onClick={() => { setPaused(false); go(0) }}
              >
                <ArrowCounterClockwise size={15} weight="bold" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="n-stage__pause"
                aria-label={paused ? labels.play : labels.pause}
                aria-pressed={paused}
                onClick={() => setPaused(p => !p)}
              >
                {paused ? <Play size={14} weight="fill" aria-hidden="true" /> : <Pause size={14} weight="fill" aria-hidden="true" />}
              </button>
            ))}
          </div>
          <div className="n-stage__media">
            {chapters.map((c, i) => c.image && (
              <Image
                key={c.image}
                src={c.image}
                alt={i === active ? (c.imageAlt ?? '') : ''}
                aria-hidden={i === active ? undefined : true}
                fill
                sizes="(max-width: 860px) 100vw, 560px"
                data-on={i === active || undefined}
              />
            ))}
            {chapter.state === 'now' && (
              <div className="n-stage__finale" key={active}>
                <span className="n-stage__finale-when">{meta(chapter)}</span>
                {chapter.summary && <p className="n-stage__finale-title">{chapter.summary}</p>}
                {chapter.route && (
                  <p className="n-stage__route">
                    {chapter.route.map((stop, i) => (
                      <span key={stop} className="n-stage__stop">
                        {i > 0 && <Forward size={14} weight="regular" aria-hidden="true" />}
                        {stop}
                      </span>
                    ))}
                  </p>
                )}
                {chapter.nextLine && <p className="n-stage__finale-next">{chapter.nextLine}</p>}
              </div>
            )}
          </div>

          <div className="n-stage__copy" key={active}>
            <p className="n-stage__meta" data-finale={chapter.state === 'now' || undefined}>
              <span className="n-stage__when">{meta(chapter)}</span>
              {chapter.sector && <span>{chapter.sector}</span>}
            </p>
            <h3 className="n-h3 n-stage__title">{chapter.stake}</h3>
            {chapter.line && <p className="n-body n-stage__line">{chapter.line}</p>}
            {chapter.slug && (
              <Link href={`${prefix}/work/${chapter.slug}`} className="n-stage__link pressable">
                {labels.cta}<Forward size={16} weight="regular" aria-hidden="true" />
              </Link>
            )}
            {chapter.state === 'now' && (
              <div className="n-stage__end">
                <Link href={`${prefix}/contact`} className="n-btn n-btn--primary n-btn--sm pressable">
                  {labels.contact}<Forward size={16} weight="regular" aria-hidden="true" />
                </Link>
                {chapter.nextLine && <p className="n-stage__nextline">{chapter.nextLine}</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
