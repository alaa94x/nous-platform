import type { CSSProperties } from 'react'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'
import { servicePanels, slugFor, type Service } from '@/sections/capabilities/panels'
import { BUILT_WITH, skillsOf } from '@/sections/capabilities/skills'
import { storyContent, type Setting } from '@/sections/story/chapters'
import Station from './Station'

/**
 * The services, one at a time and complete where they stand: what it is, and
 * the four things it includes, all on show together. Scrolling only goes from
 * one service to the next. The next one waits in the distance with its name
 * beside it, and the bars below show how far along the visitor is and lead
 * straight to any.
 */
export default function WorldServices({ services, locale, title, subtitle, setting, joins, hands }: {
  services: Service[]
  locale: Locale
  title: string
  subtitle: string
  setting: Setting
  joins: boolean
  hands: boolean
}) {
  const isAr = locale === 'ar'
  const keys = services.map(slugFor)
  const skills = keys.map(key => skillsOf(key, locale, setting))
  const panels = servicePanels(services, locale)
  const Arrow = isAr ? ArrowLeft : ArrowRight
  /** The scene as a picture (scripts/shoot-stills.mjs), for a visitor who gets no moving world. */
  const still = (mark: string) => {
    const at = (theme: string) => `url(/world/stills/${mark}-${theme}${isAr ? '-ar' : ''}.webp)`
    return { '--still-dark': at('dark'), '--still-light': at('light') } as CSSProperties
  }
  const next = isAr ? 'التالي' : 'Next'
  /** What waits after the last: the way over the globe. */
  const after = hands ? storyContent(locale, setting).title.replace(/[.。]\s*$/, '') : undefined

  return (
    <Station id="capabilities" title="capabilities-title" shapes={panels.map(p => p.mark)} joins={joins} hands={hands} lang={locale} dir={getDictionary(locale).direction}>
      <div className="n-container w-svc">
        <header className="w-copy w-svc__head">
          <h2 id="capabilities-title" className="n-h2 w-svc__title" data-depth="">{title}</h2>
          <p className="n-lead w-svc__lead w-part" data-depth="" data-beat={0} data-on="">{subtitle}</p>
        </header>

        <div className="w-figure" aria-hidden="true">
          {panels.map((p, i) => (
            <span
              key={p.id}
              className="w-still"
              data-beat={i}
              data-on={i === 0 ? '' : undefined}
              style={still(p.mark)}
            />
          ))}
        </div>

        <div className="w-copy w-svc__parts">
          {panels.map((p, i) => (
            <article key={p.id} className="w-part w-svc__part" data-depth="" data-beat={i} data-on={i === 0 ? '' : undefined}>
              <span className="w-svc__pic" style={still(p.mark)} aria-hidden="true" />
              <h3 className="w-svc__name">{p.name}</h3>
              {p.plain && <p className="w-svc__plain">{p.plain}</p>}
              <p className="n-body w-svc__sum">{p.summary}</p>
              {skills[i]?.length ? (
                <>
                  <ul className="w-svc__skills">
                    {skills[i].map(s => (
                      <li key={s.name}>
                        <strong className="w-svc__skill"><span className="w-here">{s.name}</span></strong>
                        <p className="w-svc__line">{s.line}</p>
                      </li>
                    ))}
                  </ul>
                  <p className="w-svc__tech" lang="en" dir="ltr">{BUILT_WITH[keys[i]!]}</p>
                </>
              ) : p.outcomes.length > 0 && <p className="w-svc__outcomes">{p.outcomes.map(item => <span className="n-chip" key={item}>{item}</span>)}</p>}
            </article>
          ))}
        </div>

        <div className="w-copy w-svc__next">
          <span className="w-svc__spot" data-next-place="" aria-hidden="true" />
          {panels.map((p, i) => {
            const name = panels[i + 1]?.plain ?? panels[i + 1]?.name ?? after
            return name && (
              <div key={p.id} className="w-part" data-depth="" data-beat={i} data-on={i === 0 ? '' : undefined}>
                <button type="button" className="w-svc__go" data-go={i + 1}>
                  <span className="w-svc__then">{next}</span>
                  <span className="w-svc__to">{name}<Arrow size={18} aria-hidden="true" /></span>
                </button>
              </div>
            )
          })}
        </div>

        <ol className="w-copy w-svc__rail" data-depth="">
          {panels.map((p, i) => (
            <li key={p.id}>
              <button type="button" data-beat={i} data-on={i === 0 ? '' : undefined} aria-current={i === 0 || undefined}>
                <span className="w-svc__bar" aria-hidden="true"><span data-bar={i} /></span>
                {p.short}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <style>{`
        .w-svc { --w-dir: 1; }
        [dir="rtl"] .w-svc { --w-dir: -1; }
        .w-svc__lead { margin-top: 12px; max-width: 44ch; }
        .w-svc .w-figure, .w-svc__next, .w-svc__rail { display: none; }
        .w-svc__parts { display: grid; gap: 64px; margin-top: 48px; }
        .w-svc__part { display: grid; gap: 12px; justify-items: start; }
        .w-svc__name { margin: 0; font-family: var(--font-display); font-size: clamp(2rem, min(4vw, 7.4svh), 3.5rem); font-weight: 500; line-height: 1.06; letter-spacing: -.035em; color: var(--n-ink); text-wrap: balance; }
        [dir="rtl"] .w-svc__name { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.35; }
        .w-svc__plain { margin: 0; font-size: 1.125rem; font-weight: 500; color: var(--n-mark); }
        .w-svc__sum { margin: 0; max-width: 44ch; font-size: 1.0625rem; }
        .w-svc__outcomes { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0 0; }
        .w-svc__skills { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px clamp(20px, 2.4vw, 36px); max-width: 520px; margin: clamp(6px, 1.6svh, 18px) 0 0; padding: 0; list-style: none; }
        /* All four are marked, one after another as the service arrives. */
        .w-svc__skill { display: block; padding-inline-start: .3em; font-size: 1.0625rem; font-weight: 600; line-height: 1.5; }
        .w-svc__skill .w-here { color: #0B0819; }
        .w-svc__skill .w-here::before { transform: none; }
        .w-svc__line { margin: 6px 0 0; line-height: 1.45; color: var(--n-body); text-wrap: pretty; }
        .w-svc__tech { margin: clamp(4px, 1vh, 10px) 0 0; font-size: .875rem; color: var(--n-muted); }
        [dir="rtl"] .w-svc__tech { justify-self: start; }
        .w-still { position: absolute; inset: 0; }
        .w-svc__pic { width: 100%; aspect-ratio: 25 / 28; max-width: 500px; }
        .w-still, .w-svc__pic { background: var(--still-light) center / contain no-repeat; }
        [data-theme="dark"] :is(.w-still, .w-svc__pic) { background-image: var(--still-dark); }
        /* Standing still, each service has its picture beside it. */
        @media (min-width: 861px) {
          .w-svc__part { grid-template-columns: minmax(0, 1fr) minmax(0, 1.02fr); column-gap: clamp(24px, 4vw, 64px); }
          .w-svc__part > * { grid-column: 1; }
          .w-svc__part > .w-svc__pic { grid-area: 1 / 2 / span 8; align-self: center; justify-self: center; }
        }

        @media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
          html:not([data-world="still"]) .n-page[data-motion="standard"] {
            & .w-svc {
              display: grid; min-height: 100svh; box-sizing: border-box; padding-block: max(100px, calc(50svh - 420px)) max(28px, calc(50svh - 420px));
              grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr) minmax(0, 1.02fr) clamp(132px, 13vw, 196px); column-gap: clamp(16px, 2.4vw, 40px);
            }
            & .w-svc__head { grid-area: 1 / 1; }
            /* It opens the section, then steps back to a line at the top. */
            & .w-svc .w-svc__head .w-svc__title { transform-origin: left top; transition: scale .4s var(--ease-out), opacity .24s ease-out, transform .32s var(--ease-out); }
            & [dir="rtl"] .w-svc .w-svc__head .w-svc__title { transform-origin: right top; }
            & .w-svc__head:has(.w-svc__lead:not([data-on])) .w-svc__title { scale: .5; }
            & .w-svc .w-figure { display: block; grid-area: 1 / 2 / 3; min-height: 0; margin-block: 24px 12px; }
            & .w-svc__parts { grid-area: 2 / 1; align-self: center; margin: 0; gap: 0; align-items: start; }
            & .w-svc__part { grid-area: 1 / 1; grid-template-columns: minmax(0, 1fr); gap: clamp(8px, 1.4svh, 14px); }
            & .w-svc__pic { display: none; }

            & .w-svc__part:not([data-on]) .w-here { color: var(--n-ink); }
            & .w-svc__part:not([data-on]) .w-here::before { transform: scaleX(0); }
            & .w-svc__skills li:nth-child(2) .w-here::before { transition-delay: .07s; }
            & .w-svc__skills li:nth-child(3) .w-here::before { transition-delay: .14s; }
            & .w-svc__skills li:nth-child(4) .w-here::before { transition-delay: .21s; }

            /* The next one stands in the distance above its name (World.tsx reads the place). */
            & .w-svc__next { display: grid; grid-area: 1 / 3 / 3; align-content: start; align-self: start; justify-items: center; padding-top: 8px; }
            & .w-svc__spot { grid-area: 1 / 1; width: 100%; height: clamp(96px, 15svh, 140px); }
            & .w-svc__next .w-part { grid-area: 1 / 1; width: 100%; }
            & .w-svc__go { display: grid; justify-items: center; gap: 2px; width: 100%; padding: clamp(100px, 15.6svh, 146px) 4px 8px; border: 0; background: none; cursor: pointer; font: inherit; text-align: center; border-radius: var(--n-r-md); }
            & .w-svc__then { font-size: .875rem; color: var(--n-muted); }
            & .w-svc__to { font-weight: 500; line-height: 1.35; color: var(--n-ink); text-wrap: balance; }
            & .w-svc__to svg { display: inline-block; vertical-align: -3px; margin-inline-start: 6px; color: var(--n-mark); transition: transform var(--motion-ui) var(--ease-out); }
            @media (hover: hover) and (pointer: fine) { & .w-svc__go:hover .w-svc__to svg { transform: translateX(calc(4px * var(--w-dir))); } }

            & .w-svc__rail { display: grid; grid-area: 3 / 1 / auto / -1; grid-template-columns: repeat(${Math.max(1, panels.length)}, minmax(0, 1fr)); gap: clamp(6px, 1vw, 14px); margin: 0; padding: 0; list-style: none; }
            & .w-svc__rail button { display: grid; gap: 10px; width: 100%; min-height: 44px; align-content: center; padding: 0; border: 0; background: none; cursor: pointer; font: inherit; font-size: .9375rem; text-align: start; color: var(--n-muted); transition: color .3s ease; }
            & .w-svc__rail button[data-on] { color: var(--n-ink); }
            & .w-svc__bar { display: block; height: 3px; overflow: hidden; border-radius: 2px; background: var(--n-line); }
            & .w-svc__bar > span { display: block; height: 100%; border-radius: inherit; background: var(--n-mark); transform: scaleX(0); transform-origin: left; transition: transform .16s linear; }
            & [dir="rtl"] .w-svc__bar > span { transform-origin: right; }
            @media (hover: hover) and (pointer: fine) { & .w-svc__rail button:hover { color: var(--n-ink); } }

            @media (min-width: 861px) and (max-height: 720px) { & :is(.w-svc__sum, .w-svc__tech) { display: none; } }
            @media (max-width: 860px) {
              & .w-svc { grid-template: auto minmax(96px, 1fr) auto auto auto / minmax(0, 1fr); padding-block: 20px 84px; row-gap: 6px; }
              & .w-svc__title { font-size: 1.375rem; }
              & .w-svc__head:has(.w-svc__lead:not([data-on])) .w-svc__title { scale: none; }
              & .w-svc__lead { display: none; }
              & .w-svc .w-figure { grid-area: 2 / 1; margin: 0; }
              & .w-svc__parts { grid-area: 3 / 1; align-self: end; }
              & .w-svc__part { gap: 4px; align-content: end; }
              & .w-svc__name { font-size: 1.75rem; }
              & .w-svc__plain, & .w-svc__sum { font-size: 1rem; }
              & .w-svc__skills { gap: 12px 16px; margin-top: 6px; }
              & .w-svc__skill { font-size: clamp(.8125rem, 3.7vw, .9375rem); white-space: nowrap; }
              & .w-svc__line { margin-top: 3px; font-size: .9375rem; line-height: 1.4; }
              & .w-svc__tech { font-size: .8125rem; }
              & .w-svc__next { grid-area: 4 / 1; padding: 0; align-self: auto; }
              & .w-svc__spot { display: none; }
              & .w-svc__go { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0; text-align: start; }
              & .w-svc__rail { grid-area: 5 / 1; gap: 5px; }
              & .w-svc__rail button { gap: 6px; font-size: clamp(.6875rem, 3vw, .75rem); letter-spacing: -.01em; text-align: center; white-space: nowrap; }
              @media (max-height: 740px) { & :is(.w-svc__sum, .w-svc__tech) { display: none; } }
            }
          }
        }
      `}</style>
    </Station>
  )
}
