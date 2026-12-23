import Link from 'next/link'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import type { Locale } from '@/i18n/config'
import { storyContent, type Setting } from '@/sections/story/chapters'
import Station from './Station'
import StoryLink from './StoryLink'

/**
 * Built for Europe, flown over: scrolling carries the visitor low across the
 * globe from one country to the next, each with its project, and draws back
 * over Doha to show the whole road. The page scrolls on from there.
 */
export default function WorldStory({ locale, contactLabel, setting, joins }: {
  locale: Locale
  contactLabel: string
  setting: Setting
  joins: boolean
}) {
  const isAr = locale === 'ar'
  const { title, intro, cta, chapters } = storyContent(locale, setting)
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const prefix = isAr ? '/ar' : ''

  return (
    <Station id="story" title="story-title" shapes={chapters.map(() => 'globe' as const)} joins={joins} lang={locale} dir={isAr ? 'rtl' : 'ltr'}>
      <div className="n-container w-sto">
        <div className="w-copy w-sto__side">
          <header className="w-sto__head" data-depth="">
            <h2 id="story-title" className="n-h2">{title}</h2>
            <p className="n-lead">{intro}</p>
          </header>
          <div className="w-sto__parts">
            {chapters.map((c, i) => (
              <article key={c.name} className="w-part w-sto__part" data-depth="" data-beat={i} data-on={i === 0 ? '' : undefined}>
                <h3 className="w-sto__where"><span className="w-here">{c.where}</span></h3>
                <p className="w-sto__meta">
                  <span>{c.when}</span>
                  {c.state === 'past' && <strong>{c.name}</strong>}
                  {c.sector && <span>{c.sector}</span>}
                </p>
                {c.slug && c.image ? (
                  <StoryLink href={`${prefix}/work/${c.slug}`} slug={c.slug} image={c.image} alt={c.imageAlt ?? ''} label={`${cta}: ${c.name}`}>
                    <span className="w-sto__text">
                      <span className="w-sto__stake">{c.stake}</span>
                      {c.line && <span className="w-sto__line">{c.line}</span>}
                      <span className="w-sto__go">{cta}<Arrow size={18} aria-hidden="true" /></span>
                    </span>
                  </StoryLink>
                ) : (
                  <div className="w-sto__card w-sto__end">
                    <p className="w-sto__stake">{c.summary}</p>
                    {c.route && (
                      <p className="w-sto__route">
                        {c.route.map((stop, n) => <span key={stop}>{n > 0 && <Arrow size={14} aria-hidden="true" />}{stop}</span>)}
                      </p>
                    )}
                    <p className="w-sto__last">
                      <Link href={`${prefix}/contact`} className="n-btn n-btn--sm w-sto__contact pressable">{contactLabel}<Arrow size={16} aria-hidden="true" /></Link>
                      {c.nextLine && <span>{c.nextLine}</span>}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
          <ol className="w-sto__stops" data-depth="">
            {chapters.map((c, i) => (
              <li key={c.name}>
                <button type="button" data-beat={i} data-on={i === 0 ? '' : undefined} aria-current={i === 0 || undefined}>{c.where}</button>
              </li>
            ))}
          </ol>
        </div>
        <div className="w-figure" aria-hidden="true" />
      </div>

      <style>{`
        .w-sto__head { display: grid; gap: 14px; }
        .w-sto__head .n-h2 { text-wrap: balance; }
        .w-sto__head .n-lead { max-width: 46ch; }
        .w-sto .w-figure, .w-sto__stops { display: none; }
        .w-sto__parts { display: grid; gap: 40px; margin-top: 32px; }
        .w-sto__part { display: grid; gap: 14px; justify-items: start; min-width: 0; }
        .w-sto__where { margin: 0; padding-inline: .34em; font-family: var(--font-display); font-size: clamp(2rem, min(4vw, 7svh), 3.5rem); font-weight: 500; line-height: 1.12; letter-spacing: -.035em; color: var(--n-ink); }
        [dir="rtl"] .w-sto__where { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.4; }
        .w-sto__meta { display: flex; flex-wrap: wrap; gap: 4px 16px; margin: 0; font-size: 15px; color: var(--n-body); font-variant-numeric: tabular-nums; }
        .w-sto__meta strong { font-weight: 600; color: var(--n-ink); }
        .w-sto__card {
          display: grid; grid-template-columns: minmax(0, 38%) minmax(0, 1fr); width: 100%; max-width: 580px; overflow: hidden;
          border: 1px solid var(--n-line); border-radius: var(--n-r-md); background: var(--n-card); color: var(--n-ink); text-decoration: none;
        }
        .w-sto__card:focus-visible { outline: 2px solid var(--n-accent); outline-offset: 3px; }
        .w-sto__shot { position: relative; min-height: 190px; }
        .w-sto__shot img { object-fit: cover; }
        .w-sto__text { display: grid; align-content: center; gap: 8px; padding: 18px 20px; }
        .w-sto__stake { margin: 0; font-family: var(--font-display); font-size: 1.1875rem; font-weight: 500; line-height: 1.2; letter-spacing: -.02em; text-wrap: balance; }
        [dir="rtl"] .w-sto__stake { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.45; }
        .w-sto__line { font-size: 14px; line-height: 1.5; color: var(--n-body); }
        .w-sto__go { display: inline-flex; align-items: center; gap: 8px; margin-top: 4px; font-size: 14px; font-weight: 500; color: var(--n-mark); }
        .w-sto__go svg { transition: transform var(--motion-ui) var(--ease-out); }
        .w-sto__end { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; padding: 24px; border-color: transparent; background: var(--lime-300); color: #0B0819; }
        .w-sto__end .w-sto__stake { font-size: 1.5rem; }
        .w-sto__route { display: flex; flex-wrap: wrap; gap: 4px 10px; margin: 0; font-size: 14px; }
        .w-sto__route span { display: inline-flex; align-items: center; gap: 10px; }
        .w-sto__last { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; margin: 0; font-size: 14px; }
        .w-sto__contact { background: #0B0819; color: var(--lime-300); }
        @media (hover: hover) and (pointer: fine) {
          .w-sto__card:hover .w-sto__go svg { transform: translateX(4px); }
          [dir="rtl"] .w-sto__card:hover .w-sto__go svg { transform: translateX(-4px); }
          .w-sto__contact:hover { background: #1A1435; }
        }

        @media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
          html:not([data-world="still"]) .n-page[data-motion="standard"] {
            & .w-sto { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: clamp(24px, 4vw, 64px); align-items: center; min-height: 100svh; padding-block: 96px 40px; box-sizing: border-box; }
            & .w-sto .w-figure { display: block; grid-column: 2; height: min(62svh, 560px); }
            & .w-sto__side { grid-column: 1; }
            & .w-sto__parts { gap: 0; margin-top: clamp(20px, 5svh, 48px); }
            & .w-sto__part { grid-area: 1 / 1; align-content: start; }
            & .w-sto__stops { display: flex; flex-wrap: wrap; gap: 0 22px; list-style: none; margin: clamp(12px, 2.4svh, 24px) 0 0; padding: 0; }
            & .w-sto__stops button { min-height: 44px; padding: 0; border: 0; border-bottom: 2px solid transparent; background: none; font: inherit; font-size: 15px; color: var(--n-muted); cursor: pointer; transition: color .3s ease, border-color .3s ease; }
            & .w-sto__stops button[data-on] { color: var(--n-ink); font-weight: 600; border-color: var(--n-mark); }
            @media (hover: hover) and (pointer: fine) { & .w-sto__stops button:hover { color: var(--n-ink); } }
            @media (min-width: 861px) and (max-height: 860px) { & .w-sto__head .n-lead { display: none; } }
            @media (max-width: 860px) {
              & .w-sto { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(110px, 1fr) auto auto; align-items: stretch; padding-block: 20px 84px; row-gap: 8px; }
              & .w-sto__side { display: contents; }
              & .w-sto__head { grid-row: 1; }
              & .w-sto__head .n-h2 { font-size: 1.375rem; }
              & .w-sto__head .n-lead { display: none; }
              & .w-sto .w-figure { grid-column: 1; grid-row: 2; height: auto; }
              & .w-sto__parts { grid-row: 3; margin: 0; }
              & .w-sto__part { gap: 8px; align-content: end; }
              & .w-sto__stops { grid-row: 4; flex-wrap: nowrap; justify-content: space-between; gap: 6px; margin: 0; }
              & .w-sto__stops button { font-size: 14px; }
            }
          }
        }
        @media (max-width: 860px) {
          .w-sto__where { font-size: 1.75rem; }
          .w-sto__meta { font-size: 14px; }
          .w-sto__shot { min-height: 130px; }
          .w-sto__card:not(.w-sto__end) { grid-template-columns: minmax(0, 34%) minmax(0, 1fr); }
          .w-sto__text { padding: 12px 14px; gap: 5px; }
          .w-sto__stake { font-size: 1rem; }
          .w-sto__line { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 13px; }
          .w-sto__end { padding: 16px; gap: 10px; }
          .w-sto__end .w-sto__stake { font-size: 1.1875rem; }
          .w-sto__end .w-sto__route { display: none; }
        }
      `}</style>
    </Station>
  )
}
