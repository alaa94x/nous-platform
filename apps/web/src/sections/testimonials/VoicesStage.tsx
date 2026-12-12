'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from '@phosphor-icons/react'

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

/**
 * One client at a time: their words beside the work we did for them.
 * The switcher advances by itself, timed by the lime line under the active
 * client (a CSS animation, so hovering or focusing the stage pauses it).
 * Every quote stays in the DOM, stacked in one grid cell, so the height
 * never jumps and all of them remain readable to search and assistive tech.
 * With reduced motion nothing advances by itself.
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

  return (
    <div
      ref={ref}
      className="n-voices"
      data-auto={(autoplay && !picked && voices.length > 1) || undefined}
      style={{ '--voices-dur': `${seconds}s` } as React.CSSProperties}
    >
      <div className="n-voices__media" aria-hidden="true">
        {voices.map((v, i) => (
          <div key={v.company} className="n-voices__shot" data-on={i === active || undefined}>
            {v.image
              ? <Image src={v.image} alt="" fill sizes="(max-width: 860px) 100vw, 46vw" className="n-voices__img" />
              : <span className="n-voices__fallback">{v.company}</span>}
          </div>
        ))}
      </div>

      <div className="n-voices__copy">
        <div className="n-voices__quotes">
          {voices.map((v, i) => (
            <figure key={v.company} className="n-voices__quote" data-on={i === active || undefined} aria-hidden={i !== active} inert={i !== active}>
              <blockquote><p>{isAr ? v.quote : `“${v.quote}”`}</p></blockquote>
              <figcaption>
                <strong>{v.author}</strong>
                <span>{v.company}</span>
                {v.href && (
                  v.internal
                    ? <Link href={v.href} className="n-link">{isAr ? 'شاهد المشروع' : 'See the project'}<ArrowUpRight size={16} aria-hidden="true" /></Link>
                    : <a href={v.href} className="n-link" target="_blank" rel="noopener noreferrer">{isAr ? 'شاهد المشروع' : 'See the project'}<ArrowUpRight size={16} aria-hidden="true" /></a>
                )}
              </figcaption>
            </figure>
          ))}
        </div>

        {voices.length > 1 && (
          <div className="n-voices__tabs" role="group" aria-label={isAr ? 'اختر العميل' : 'Choose a client'}>
            {voices.map((v, i) => (
              <button
                key={v.company}
                type="button"
                className="n-voices__tab"
                aria-pressed={i === active}
                onClick={() => pick(i)}
              >
                <span className="n-voices__thumb">
                  {v.image && <Image src={v.image} alt="" fill sizes="48px" />}
                </span>
                <span className="n-voices__name">{v.company}</span>
                {i === active && <span key={active} className="n-voices__timer" onAnimationEnd={next} />}
              </button>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .n-voices {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr);
          gap: clamp(32px, 5vw, 72px);
          align-items: center;
        }
        .n-voices__media {
          position: relative;
          aspect-ratio: 4 / 3.4;
          border-radius: var(--n-r-md);
          overflow: hidden;
          background: var(--n-strong);
          box-shadow: var(--n-shadow);
        }
        .n-voices__shot {
          position: absolute; inset: 0;
          opacity: 0; transform: scale(1.04);
          transition: opacity .7s var(--ease-out), transform 1.2s var(--ease-out);
        }
        .n-voices__shot[data-on] { opacity: 1; transform: none; }
        .n-voices__img { object-fit: cover; }
        .n-voices__fallback {
          position: absolute; inset: 0; display: grid; place-items: center; padding: 24px; text-align: center;
          font-family: var(--font-display); font-size: var(--t-h2); color: var(--lime-300);
        }

        .n-voices__copy { display: grid; gap: 40px; }
        .n-voices__quotes { display: grid; }
        .n-voices__quote {
          grid-area: 1 / 1;
          display: grid; align-content: start; gap: 28px;
          margin: 0;
          opacity: 0; transform: translateY(12px);
          transition: opacity .5s var(--ease-out), transform .6s var(--ease-out);
        }
        .n-voices__quote[data-on] { opacity: 1; transform: none; transition-delay: .12s; }
        .n-voices__quote blockquote { margin: 0; }
        .n-voices__quote blockquote p {
          margin: 0;
          font-family: var(--font-display);
          font-size: clamp(22px, 2.1vw, 28px);
          font-weight: 500;
          line-height: 1.35;
          letter-spacing: -.02em;
          color: var(--n-ink);
          text-wrap: pretty;
        }
        [dir="rtl"] .n-voices__quote blockquote p { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.7; }
        .n-voices__quote figcaption { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
        .n-voices__quote strong { font-size: var(--t-body); font-weight: 600; color: var(--n-ink); }
        .n-voices__quote figcaption > span { font-size: var(--t-body); color: var(--n-muted); }
        .n-voices__quote .n-link { margin-inline-start: auto; }

        .n-voices__tabs {
          display: grid;
          grid-template-columns: repeat(${voices.length}, minmax(0, 1fr));
          gap: 8px;
          padding-top: 20px;
          border-top: 1px solid var(--n-line);
        }
        .n-voices__tab {
          position: relative;
          display: flex; align-items: center; gap: 12px;
          min-height: 64px; padding: 8px 10px 12px;
          border-radius: var(--n-r-sm);
          color: var(--n-muted);
          text-align: start; cursor: pointer;
          transition: background .25s var(--ease-out), color .25s var(--ease-out);
        }
        .n-voices__tab:hover { background: var(--n-tint); color: var(--n-ink); }
        .n-voices__tab[aria-pressed="true"] { color: var(--n-ink); }
        .n-voices__tab:focus-visible { outline: 2px solid var(--n-accent); outline-offset: 2px; }
        .n-voices__thumb {
          position: relative; flex: 0 0 auto;
          width: 44px; height: 44px; border-radius: var(--n-r-sm); overflow: hidden;
          background: var(--n-tint);
          filter: grayscale(1); opacity: .6;
          transition: filter .3s var(--ease-out), opacity .3s var(--ease-out);
        }
        .n-voices__thumb img { object-fit: cover; }
        .n-voices__tab[aria-pressed="true"] .n-voices__thumb,
        .n-voices__tab:hover .n-voices__thumb { filter: none; opacity: 1; }
        .n-voices__name { font-size: var(--t-small); font-weight: 500; line-height: 1.3; }

        /* The lime line under the active client. When the stage auto-advances it
           grows over the reading time; otherwise it simply marks the choice. */
        .n-voices__timer {
          position: absolute; bottom: 0; inset-inline: 10px;
          height: 2px; border-radius: 2px;
          background: var(--lime-300);
          transform-origin: left center;
        }
        [dir="rtl"] .n-voices__timer { transform-origin: right center; }
        .n-voices[data-auto] .n-voices__timer { animation: n-voices-timer var(--voices-dur, 8s) linear both; }
        .n-voices[data-auto]:not([data-seen]) .n-voices__timer,
        .n-voices[data-auto]:hover .n-voices__timer,
        .n-voices[data-auto]:focus-within .n-voices__timer { animation-play-state: paused; }
        @keyframes n-voices-timer { from { transform: scaleX(0); } to { transform: scaleX(1); } }

        @media (max-width: 860px) {
          .n-voices { grid-template-columns: 1fr; gap: 28px; }
          .n-voices__media { aspect-ratio: 4 / 3; }
          .n-voices__copy { gap: 28px; }
          .n-voices__quote { gap: 20px; }
          .n-voices__quote blockquote p { font-size: 19px; }
          .n-voices__quote .n-link { margin-inline-start: 0; flex-basis: 100%; }
          .n-voices__tab { flex-direction: column; align-items: flex-start; gap: 8px; padding: 8px 6px 12px; }
          .n-voices__timer { inset-inline: 6px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .n-voices__shot, .n-voices__quote { transition: none; transform: none; }
          .n-voices[data-auto] .n-voices__timer { animation: none; }
        }
      `}</style>
    </div>
  )
}
