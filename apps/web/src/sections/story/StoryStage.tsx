'use client'

import { ViewTransition, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { MORPH_CLASS, armMorph, morphStore, projectMorph } from '@/lib/morph'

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
}

const EASE = [0.25, 0.75, 0.2, 1] as const
const SPEED = 0.65

// A project index: the list names each project, the stage beside it shows the
// one in focus. Pointing at, focusing or tapping a row brings its picture in
// with a wipe, so the eye follows the change; the stage itself opens the case
// study. Doha closes the list on the lime panel with the contact button.
export default function StoryStage({ chapters, labels, rtl, prefix }: {
  chapters: StoryChapter[]
  labels: Labels
  rtl: boolean
  prefix: string
}) {
  const [active, setActive] = useState(0)
  const morphSource = useSyncExternalStore(morphStore.subscribe, morphStore.get, morphStore.server)
  const reduce = useReducedMotion()
  const router = useRouter()
  const rows = useRef<Array<HTMLButtonElement | null>>([])
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const Forward = rtl ? ArrowLeft : ArrowRight

  useEffect(() => () => { if (hoverTimer.current) clearTimeout(hoverTimer.current) }, [])

  // A short delay so sweeping the pointer across the list doesn't flash every picture.
  const hover = (index: number) => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setActive(index), 90)
  }
  const unhover = () => { if (hoverTimer.current) clearTimeout(hoverTimer.current) }

  const href = (c: StoryChapter) => (c.slug ? `${prefix}/work/${c.slug}` : null)

  // The row on show opens its case study; any other row brings itself on show.
  const choose = (index: number) => {
    const link = href(chapters[index])
    if (index === active && link) router.push(link)
    else setActive(index)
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
  // The new picture opens from the end side, so it reads in the language's direction.
  const hidden = rtl ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)'

  const layer = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.2 } }, exit: { opacity: 0, transition: { duration: 0.2 } } }
    : {
        initial: { clipPath: hidden, scale: 1.055, zIndex: 1 },
        animate: { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, zIndex: 1, transition: { duration: SPEED, ease: EASE } },
        exit: { opacity: 0, zIndex: 0, transition: { duration: 0.18, delay: SPEED * 0.72 } },
      }

  return (
    <div className="n-pix">
      <ol className="n-pix__list">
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
              onFocus={() => setActive(i)}
              onClick={() => choose(i)}
              onKeyDown={e => onKey(e, i)}
            >
              <span className="n-pix__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <span className="n-pix__text">
                <span className="n-pix__name">{c.name}</span>
                <span className="n-pix__cat">
                  {meta(c)}{c.sector && <> · {c.sector}</>}
                </span>
              </span>
              <span className="n-pix__rowarrow" aria-hidden="true"><Forward size={15} weight="regular" /></span>
            </button>
          </li>
        ))}
      </ol>

      <div id="story-stage" className="n-pix__stage">
        {/* Every picture loads once, quietly, so a wipe never opens on an empty frame. */}
        <div className="n-pix__preload" aria-hidden="true">
          {chapters.map(c => c.image && (
            <Image key={c.image} src={c.image} alt="" fill sizes="(max-width: 860px) 100vw, 58vw" />
          ))}
        </div>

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
                {chapter.image && (
                  // The shown chapter's picture grows into its case study's hero.
                  <ViewTransition name={chapter.slug && morphSource === 'story' ? projectMorph(chapter.slug) : undefined} share={MORPH_CLASS} default="none">
                    <Image
                      src={chapter.image}
                      alt={chapter.imageAlt ?? ''}
                      fill
                      sizes="(max-width: 860px) 100vw, 58vw"
                      priority={active === 0}
                      className="n-pix__img"
                    />
                  </ViewTransition>
                )}
                <span className="n-pix__scrim" aria-hidden="true" />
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
      </div>
    </div>
  )
}
