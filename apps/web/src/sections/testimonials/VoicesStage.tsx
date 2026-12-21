'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Quotes } from '@phosphor-icons/react'

export interface Voice {
  quote: string
  author: string
  company: string
  image: string | null
  href: string | null
  internal: boolean
}

interface VoicesStageProps {
  voices: Voice[]
  isAr: boolean
  /** Advance to the next client by itself (admin setting). */
  autoplay?: boolean
  /** Seconds each client stays before the next one. */
  seconds?: number
}

/* Card colors, all from the brand palette (indigo, lime, violet). They stay
   the same in light and dark mode so each client keeps its color. */
const SWATCHES = [
  { bg: '#1E1B4B', ink: '#F4F3FA' },
  { bg: '#A3E635', ink: '#1E1B4B' },
  { bg: '#4B3FA6', ink: '#F4F3FA' },
  { bg: '#E2DDFB', ink: '#1E1B4B' },
]

/**
 * Pennants: one open card holds a client's words, the others fold into
 * narrow pills with the client's name running up the side. Clicking a pill
 * opens it and folds the rest.
 *
 * Desktop: a horizontal row; the open card takes all the width the pills leave.
 * Phones (<= 760px): the same row turned on its side. Pills stack as
 * full-width bars and the open one unfolds downward, like an accordion.
 * Autoplay only runs on desktop, where opening a card never changes the
 * section's height; on phones it would move the page under the reader.
 * Every quote stays in the DOM for search and assistive tech.
 */
export default function VoicesStage({ voices, isAr, autoplay = true, seconds = 8 }: VoicesStageProps) {
  const [active, setActive] = useState(0)
  const [picked, setPicked] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // The timer only runs while the stage is on screen, so nobody misses the first voice.
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) el.dataset['seen'] = 'true'
      else delete el.dataset['seen']
    }, { threshold: 0.4 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const next = () => setActive(i => (i + 1) % voices.length)
  const pick = (i: number) => { setActive(i); setPicked(true) }
  const seeLabel = isAr ? 'شاهد المشروع' : 'See the project'

  return (
    <div
      ref={ref}
      className="n-pen"
      data-auto={(autoplay && !picked && voices.length > 1) || undefined}
      style={{ '--pen-n': voices.length, '--voices-dur': `${seconds}s` } as React.CSSProperties}
    >
      {voices.map((v, i) => {
        const on = i === active
        const sw = SWATCHES[i % SWATCHES.length]!
        const panelId = `pen-panel-${i}`
        return (
          <div
            key={v.company}
            className="n-pen__item"
            data-on={on || undefined}
            data-arrive="depth"
            style={{ '--pen-bg': sw.bg, '--pen-ink': sw.ink, '--arrive-i': i } as React.CSSProperties}
          >
            <button
              type="button"
              className="n-pen__tab"
              aria-expanded={on}
              aria-controls={panelId}
              aria-hidden={on || undefined}
              tabIndex={on ? -1 : 0}
              onClick={() => pick(i)}
            >
              <span className="n-pen__label">{v.company}</span>
              <span className="n-pen__dot" aria-hidden="true">
                {v.image && <Image src={v.image} alt="" fill sizes="40px" />}
              </span>
            </button>

            <div className="n-pen__wrap">
              <figure id={panelId} className="n-pen__panel" aria-hidden={!on} inert={!on}>
                <Quotes className="n-pen__mark" size={34} weight="fill" aria-hidden="true" mirrored={isAr} />
                <blockquote><p>{v.quote}</p></blockquote>
                <figcaption className="n-pen__foot">
                  {on && <span key={active} className="n-pen__timer" onAnimationEnd={next} aria-hidden="true" />}
                  <span className="n-pen__shot" aria-hidden="true">
                    {v.image
                      ? <Image src={v.image} alt="" fill sizes="56px" />
                      : <span>{v.company.slice(0, 1)}</span>}
                  </span>
                  <span className="n-pen__who">
                    <strong>{v.author}</strong>
                    <span>{v.company}</span>
                  </span>
                  {v.href && (
                    v.internal
                      ? <Link href={v.href} className="n-pen__link">{seeLabel}<ArrowUpRight size={16} aria-hidden="true" /></Link>
                      : <a href={v.href} className="n-pen__link" target="_blank" rel="noopener noreferrer">{seeLabel}<ArrowUpRight size={16} aria-hidden="true" /></a>
                  )}
                </figcaption>
              </figure>
            </div>
          </div>
        )
      })}

      <style>{`
        .n-pen {
          --pen-tab: 64px;
          --pen-gap: 8px;
          --pen-pad: clamp(24px, 3vw, 40px);
          --pen-ease: cubic-bezier(.62, .02, .28, 1);
          --pen-dur: .6s;
          container-type: inline-size;
          display: flex;
          align-items: center;
          gap: var(--pen-gap);
          height: clamp(440px, 40vw, 520px);
        }

        /* ── Item: a pill when folded, a card when open ─────────────── */
        .n-pen__item {
          position: relative;
          flex: 0 0 var(--pen-tab);
          height: calc(100% - 72px);
          border-radius: calc(var(--pen-tab) / 2);
          overflow: hidden;
          background: var(--pen-bg);
          color: var(--pen-ink);
          transition:
            flex-grow var(--pen-dur) var(--pen-ease),
            height .35s var(--ease-out),
            border-radius var(--pen-dur) var(--pen-ease);
        }
        @media (hover: hover) { .n-pen__item:not([data-on]):hover { height: calc(100% - 48px); } }
        .n-pen__item[data-on] {
          flex-grow: 1;
          height: 100%;
          border-radius: var(--n-r-md);
          transition:
            flex-grow var(--pen-dur) var(--pen-ease),
            height var(--pen-dur) var(--pen-ease),
            border-radius var(--pen-dur) var(--pen-ease);
        }
        [data-theme="dark"] .n-pen__item { box-shadow: inset 0 0 0 1px rgb(255 255 255 / .06); }

        /* ── Folded face: vertical name, project dot at the foot ───── */
        .n-pen__tab {
          position: absolute; inset: 0;
          display: flex; flex-direction: column; align-items: center; justify-content: space-between;
          padding: 24px 0 12px;
          color: inherit; cursor: pointer;
          transition: opacity .25s var(--ease-out) .25s;
        }
        .n-pen__item[data-on] .n-pen__tab { opacity: 0; pointer-events: none; transition-delay: 0s; }
        .n-pen__tab:focus-visible { outline: 2px solid var(--n-accent); outline-offset: -4px; border-radius: inherit; }
        .n-pen__label {
          flex: 1; min-height: 0;
          writing-mode: vertical-rl; transform: rotate(180deg);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          font-size: var(--t-small); font-weight: 600; letter-spacing: .01em;
        }
        [dir="rtl"] .n-pen__label { font-family: var(--font-display-ar); letter-spacing: 0; }
        .n-pen__dot {
          position: relative; flex: none;
          width: 40px; height: 40px; border-radius: 50%; overflow: hidden;
          background: rgb(0 0 0 / .14);
        }
        .n-pen__dot img, .n-pen__shot img { object-fit: cover; }

        /* ── Open face: pinned to the start edge at full open width so the
              growing card reveals it instead of reflowing the text ───── */
        .n-pen__wrap {
          position: absolute; inset-block: 0; inset-inline-start: 0;
          width: calc(100cqw - (var(--pen-n) - 1) * (var(--pen-tab) + var(--pen-gap)));
        }
        .n-pen__item:not([data-on]) .n-pen__wrap { pointer-events: none; }
        .n-pen__panel {
          height: 100%; margin: 0;
          display: grid; grid-template-rows: auto 1fr auto; gap: 20px;
          padding: var(--pen-pad);
          opacity: 0; transform: translateY(8px);
          transition: opacity .2s ease, transform .2s ease;
        }
        .n-pen__item[data-on] .n-pen__panel {
          opacity: 1; transform: none;
          transition: opacity .35s var(--ease-out) .22s, transform .45s var(--ease-out) .22s;
        }
        .n-pen__mark { opacity: .9; }
        .n-pen__panel blockquote { margin: 0; align-self: center; }
        .n-pen__panel blockquote p {
          margin: 0; max-width: 34ch;
          font-family: var(--font-display);
          font-size: clamp(22px, 2.3vw, 32px);
          font-weight: 500; line-height: 1.3; letter-spacing: -.02em;
          text-wrap: pretty;
        }
        [dir="rtl"] .n-pen__panel blockquote p { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.65; }

        .n-pen__foot {
          position: relative;
          display: flex; align-items: center; gap: 14px;
          padding-top: 20px;
        }
        .n-pen__foot::before, .n-pen__timer {
          content: ""; position: absolute; top: 0; inset-inline: 0; height: 1px;
          background: currentColor;
        }
        .n-pen__foot::before { opacity: .25; }
        .n-pen__timer { height: 2px; top: -.5px; transform: scaleX(0); transform-origin: left center; }
        [dir="rtl"] .n-pen__timer { transform-origin: right center; }
        .n-pen[data-auto] .n-pen__timer { animation: n-pen-timer var(--voices-dur, 8s) linear both; }
        .n-pen[data-auto]:not([data-seen]) .n-pen__timer,
        .n-pen[data-auto]:hover .n-pen__timer,
        .n-pen[data-auto]:focus-within .n-pen__timer { animation-play-state: paused; }
        @keyframes n-pen-timer { from { transform: scaleX(0); } to { transform: scaleX(1); } }

        .n-pen__shot {
          position: relative; flex: none;
          width: 52px; height: 52px; border-radius: 12px; overflow: hidden;
          display: grid; place-items: center;
          background: rgb(0 0 0 / .14);
          font-weight: 600;
        }
        .n-pen__who { display: grid; gap: 2px; min-width: 0; }
        .n-pen__who strong { font-size: var(--t-body); font-weight: 600; }
        .n-pen__who span { font-size: var(--t-small); opacity: .75; }
        .n-pen__link {
          margin-inline-start: auto;
          display: inline-flex; align-items: center; gap: 6px;
          min-height: 44px; padding: 0 16px;
          border-radius: 999px;
          border: 1px solid currentColor;
          font-size: var(--t-small); font-weight: 600; white-space: nowrap;
          color: inherit;
          transition: background .2s var(--ease-out), color .2s var(--ease-out);
        }
        @media (hover: hover) { .n-pen__link:hover { background: var(--pen-ink); color: var(--pen-bg); } }
        .n-pen__link:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
        [dir="rtl"] .n-pen__link svg { transform: scaleX(-1); }

        /* ── Phones: the row turns on its side ──────────────────────── */
        @media (max-width: 760px) {
          .n-pen {
            --pen-tab: 60px;
            --pen-pad: 22px;
            flex-direction: column; align-items: stretch;
            height: auto;
          }
          .n-pen__item,
          .n-pen__item[data-on],
          .n-pen__item:not([data-on]):hover {
            flex: none; height: auto;
            display: grid;
            grid-template-rows: var(--pen-tab) 0fr;
            transition:
              grid-template-rows var(--pen-dur) var(--pen-ease),
              border-radius var(--pen-dur) var(--pen-ease);
          }
          .n-pen__item[data-on] { grid-template-rows: 0px 1fr; }
          .n-pen__tab {
            position: relative; inset: auto;
            flex-direction: row; justify-content: space-between;
            min-height: 0; overflow: hidden;
            padding: 0 10px 0 24px;
            text-align: start;
          }
          [dir="rtl"] .n-pen__tab { padding: 0 24px 0 10px; }
          .n-pen__label { writing-mode: horizontal-tb; transform: none; font-size: var(--t-body); }
          .n-pen__wrap { position: relative; inset: auto; width: auto; min-height: 0; overflow: hidden; }
          .n-pen__panel { height: auto; gap: 18px; }
          .n-pen__panel blockquote p { font-size: 20px; }
          .n-pen__foot { flex-wrap: wrap; }
          .n-pen__link { margin-inline-start: 0; flex-basis: 100%; justify-content: center; }
          /* No autoplay on phones: a card opening by itself would shift the page. */
          .n-pen[data-auto] .n-pen__timer { animation: none; }
        }

        @media (prefers-reduced-motion: reduce) {
          .n-pen__item, .n-pen__item[data-on], .n-pen__tab, .n-pen__panel,
          .n-pen__item[data-on] .n-pen__panel { transition: none !important; transform: none; }
          .n-pen[data-auto] .n-pen__timer { animation: none; }
        }
      `}</style>
    </div>
  )
}
