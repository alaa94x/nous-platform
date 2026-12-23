'use client'

import { ViewTransition, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { ArrowLeft, ArrowRight, Pause, Play } from '@phosphor-icons/react/dist/ssr'
import { MORPH_CLASS, armMorph, morphStore, projectMorph } from '@/lib/morph'
import { wantsStill } from '@/components/scene/mountScene'
import JourneyGlobe from './JourneyGlobe'

export interface StoryChapter {
  /** past: a project delivered from Amman. now: Doha, the story's ending. */
  state: 'past' | 'now'
  /** The project (or city) as the list names it. */
  name: string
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
  /** The page's one contact label, the same as the nav and hero. */
  contact: string
  play: string
  pause: string
}

const EASE = [0.2, 0.8, 0.2, 1] as const
/** How long the journey stands at each stop while it plays by itself. */
const STAY = 3400

// The journey: the list names each project, and choosing one turns the globe to
// its country, where the project's card rises off the map to face the visitor.
// The card opens the case study. The first time the section is on screen the
// journey plays itself, stop by stop, until the visitor touches anything.
// Doha closes it on the lime card with the contact button.
export default function StoryStage({ chapters, labels, rtl, prefix }: {
  chapters: StoryChapter[]
  labels: Labels
  rtl: boolean
  prefix: string
}) {
  const [active, setActive] = useState(0)
  const morphSource = useSyncExternalStore(morphStore.subscribe, morphStore.get, morphStore.server)
  const reduce = useReducedMotion()
  /** The globe waits in Amman until the section is first seen. */
  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLOListElement>(null)
  /** The pointer's pull on the card. */
  const pullX = useMotionValue(0)
  const pullY = useMotionValue(0)
  const rotateY = useSpring(pullX, { stiffness: 90, damping: 18 })
  const rotateX = useSpring(pullY, { stiffness: 90, damping: 18 })
  const router = useRouter()
  const rows = useRef<Array<HTMLButtonElement | null>>([])
  const begun = useRef(false)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const Forward = rtl ? ArrowLeft : ArrowRight

  useEffect(() => () => { if (hoverTimer.current) clearTimeout(hoverTimer.current) }, [])

  const seen = useCallback((visible: boolean) => {
    if (!visible || begun.current) return
    begun.current = true
    setStarted(true)
    if (root.current && !wantsStill(root.current)) setPlaying(true)
  }, [])

  useEffect(() => {
    if (!playing) return
    if (active >= chapters.length - 1) return
    const timer = setTimeout(() => setActive(active + 1), STAY)
    return () => clearTimeout(timer)
  }, [playing, active, chapters.length])
  const running = playing && active < chapters.length - 1

  // On phones the stops are a row that scrolls sideways: keep the current one in sight, never moving the page.
  useEffect(() => {
    const row = rows.current[active]
    const ol = list.current
    if (!row || !ol || ol.scrollWidth <= ol.clientWidth) return
    const a = row.getBoundingClientRect()
    const b = ol.getBoundingClientRect()
    ol.scrollBy({ left: a.left + a.width / 2 - (b.left + b.width / 2), behavior: reduce ? 'auto' : 'smooth' })
  }, [active, reduce])

  const show = (index: number) => { setPlaying(false); setStarted(true); setActive(index) }
  const togglePlay = () => {
    if (running) { setPlaying(false); return }
    if (active >= chapters.length - 1) setActive(0)
    setPlaying(true)
  }
  const pull = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || reduce) return
    const box = event.currentTarget.getBoundingClientRect()
    pullX.set((((event.clientX - box.left) / box.width) * 2 - 1) * 7)
    pullY.set((((event.clientY - box.top) / box.height) * 2 - 1) * -5)
  }
  const release = () => { pullX.set(0); pullY.set(0) }

  // A short delay so sweeping the pointer across the list doesn't flash every picture.
  const hover = (index: number) => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => show(index), 120)
  }
  const unhover = () => { if (hoverTimer.current) clearTimeout(hoverTimer.current) }

  const href = (c: StoryChapter) => (c.slug ? `${prefix}/work/${c.slug}` : null)

  // The row on show opens its case study; any other row brings itself on show.
  const choose = (index: number) => {
    const link = href(chapters[index])
    if (index === active && link) router.push(link)
    else show(index)
  }

  const onKey = (event: React.KeyboardEvent, index: number) => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (index + step + chapters.length) % chapters.length
    rows.current[next]?.focus()
  }

  const chapter = chapters[active]
  const meta = (c: StoryChapter) => `${c.where}${rtl ? "، " : ", "}${c.when}`
  // The card rises off the country it belongs to and turns to face the visitor.
  const way = rtl ? -1 : 1
  const layer = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.2 } }, exit: { opacity: 0, transition: { duration: 0.2 } } }
    : {
        initial: { opacity: 0, scale: 0.12, x: way * 150, y: -210, rotateY: way * -75, rotateX: 38, zIndex: 1 },
        animate: { opacity: 1, scale: 1, x: 0, y: 0, rotateY: 0, rotateX: 0, zIndex: 1, transition: { duration: 0.85, delay: 0.42, ease: EASE } },
        exit: { opacity: 0, scale: 0.86, rotateY: way * 32, y: 26, zIndex: 0, transition: { duration: 0.32, ease: 'easeIn' as const } },
      }

  return (
    <div ref={root} className="n-pix" data-journey={started || undefined}>
      <ol ref={list} className="n-pix__list">
        {chapters.map((c, i) => (
          <li key={c.name}>
            <button
              ref={el => { rows.current[i] = el }}
              type="button"
              className="n-pix__row"
              data-state={c.state}
              aria-pressed={i === active}
              aria-controls="story-stage"
              onMouseEnter={() => hover(i)}
              onMouseLeave={unhover}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) show(i) }}
              onClick={() => choose(i)}
              onKeyDown={e => onKey(e, i)}
            >
              <span className="n-pix__num">{c.when}</span>
              <span className="n-pix__text">
                <span className="n-pix__name">{c.name}</span>
                <span className="n-pix__cat">
                  {c.state === 'now' ? c.stake : <span className="n-pix__place">{c.where}</span>}
                  {c.sector && <span className="n-pix__sector"> · {c.sector}</span>}
                </span>
              </span>
              <span className="n-pix__rowarrow" aria-hidden="true"><Forward size={15} weight="regular" /></span>
            </button>
          </li>
        ))}
      </ol>

      <div id="story-stage" className="n-pix__stage" data-dust="quiet" onPointerMove={pull} onPointerLeave={release} onFocus={() => setPlaying(false)} onPointerDown={() => setPlaying(false)}>
        <JourneyGlobe stop={started ? active + 1 : 0} rtl={rtl} onVisible={seen} />
        {/* Every picture loads once, quietly, so a wipe never opens on an empty frame. */}
        <div className="n-pix__preload" aria-hidden="true">
          {chapters.map(c => c.image && (
            <Image key={c.image} src={c.image} alt="" fill sizes="(max-width: 860px) 92vw, 480px" />
          ))}
        </div>

        <motion.div className="n-pix__float" style={{ rotateX, rotateY }}>
        <AnimatePresence initial={false}>
          {chapter.state === 'now' ? (
            <motion.div key={chapter.name} className="n-pix__layer n-pix__finale" {...layer}>
              <span className="n-pix__meta">{meta(chapter)}</span>
              {chapter.summary && <p className="n-pix__summary">{chapter.summary}</p>}
              {chapter.route && (
                <p className="n-pix__route">
                  {chapter.route.map((stop, i) => (
                    <span key={stop} className="n-pix__stop">
                      {i > 0 && <Forward size={14} weight="regular" aria-hidden="true" />}
                      {stop}
                    </span>
                  ))}
                </p>
              )}
              <div className="n-pix__end">
                <Link href={`${prefix}/contact`} className="n-btn n-btn--sm n-pix__contact pressable">
                  {labels.contact}<Forward size={16} weight="regular" aria-hidden="true" />
                </Link>
                {chapter.nextLine && <p className="n-pix__next">{chapter.nextLine}</p>}
              </div>
            </motion.div>
          ) : (
            <motion.div key={chapter.name} className="n-pix__layer" {...layer}>
              <Link href={href(chapter) ?? '#'} className="n-pix__open" onPointerDown={() => armMorph('story')} onFocus={() => armMorph('story')} aria-label={`${labels.cta}: ${chapter.name}`}>
                <span className="n-pix__shot">
                {chapter.image && (
                  // The shown chapter's picture grows into its case study's hero.
                  <ViewTransition name={chapter.slug && morphSource === 'story' ? projectMorph(chapter.slug) : undefined} share={MORPH_CLASS} default="none">
                    <Image
                      src={chapter.image}
                      alt={chapter.imageAlt ?? ''}
                      fill
                      sizes="(max-width: 860px) 92vw, 480px"
                      priority={active === 0}
                      className="n-pix__img"
                    />
                  </ViewTransition>
                )}
                </span>
                <span className="n-pix__bar">
                  <span className="n-pix__copy">
                    <span className="n-pix__meta">
                      {meta(chapter)}{chapter.sector && <> · {chapter.sector}</>}
                    </span>
                    <span className="n-pix__title">{chapter.stake}</span>
                    {chapter.line && <span className="n-pix__line">{chapter.line}</span>}
                  </span>
                  <span className="n-pix__go">
                    <span className="n-pix__golabel">{labels.cta}</span>
                    <span className="n-pix__arrow" aria-hidden="true"><Forward size={19} weight="regular" /></span>
                  </span>
                </span>
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
        </motion.div>
      </div>

      <button type="button" className="n-pix__play" onClick={togglePlay} aria-label={running ? labels.pause : labels.play}>
        {running ? <Pause size={18} weight="fill" aria-hidden="true" /> : <Play size={18} weight="fill" aria-hidden="true" />}
      </button>
    </div>
  )
}
