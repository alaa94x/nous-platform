import type { CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'
import { servicePanels, type Service } from '@/sections/capabilities/panels'
import Station from './Station'

/**
 * The services: their names in one list, and beside it the thing each one is,
 * written by symbols out of the one before. Half a screen of scroll each; a
 * name in the list goes straight to its own.
 */
export default function WorldServices({ services, locale, title, subtitle, joins }: {
  services: Service[]
  locale: Locale
  title: string
  subtitle: string
  joins: boolean
}) {
  const panels = servicePanels(services, locale)
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const more = isAr ? 'تفاصيل الخدمة' : 'View service'
  const suffix = isAr ? '-ar' : ''

  return (
    <Station id="capabilities" title="capabilities-title" shapes={panels.map(p => p.mark)} joins={joins} lang={locale} dir={getDictionary(locale).direction}>
      <div className="n-container w-svc">
        <div className="w-copy w-svc__side">
          <h2 id="capabilities-title" className="n-h2 w-svc__title">{title}</h2>
          <p className="n-lead w-svc__lead">{subtitle}</p>
          <ol className="w-svc__list">
            {panels.map((p, i) => (
              <li key={p.id}>
                <button type="button" data-beat={i} data-on={i === 0 ? '' : undefined} aria-current={i === 0 || undefined}>
                  <span className="w-svc__full">{p.name}</span>
                  <span className="w-svc__short">{p.short}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="w-figure" aria-hidden="true">
          {panels.map((p, i) => (
            <span
              key={p.id}
              className="w-still"
              data-beat={i}
              data-on={i === 0 ? '' : undefined}
              style={{ '--still-dark': `url(/services/${p.mark}-dark${suffix}.webp)`, '--still-light': `url(/services/${p.mark}-light${suffix}.webp)` } as CSSProperties}
            />
          ))}
        </div>

        <div className="w-copy w-svc__parts">
          {panels.map((p, i) => (
            <article key={p.id} className="w-part w-svc__part" data-beat={i} data-on={i === 0 ? '' : undefined}>
              <h3 className="w-svc__name">{p.name}</h3>
              {p.plain && <p className="w-svc__plain">{p.plain}</p>}
              <p className="n-body">{p.summary}</p>
              {p.outcomes.length > 0 && <p className="w-svc__outcomes">{p.outcomes.map(item => <span className="n-chip" key={item}>{item}</span>)}</p>}
              {p.href && <Link href={p.href} className="w-svc__go" aria-label={`${more}: ${p.name}`}>{more}<Arrow size={18} aria-hidden="true" /></Link>}
            </article>
          ))}
        </div>
      </div>

      <style>{`
        .w-svc { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: clamp(24px, 4vw, 64px); }
        .w-svc__side { grid-column: 1; }
        .w-svc__lead { margin-top: 14px; max-width: 40ch; }
        .w-svc__list { display: none; list-style: none; margin: 0; padding: 0; }
        .w-svc__short { display: none; }
        .w-svc__parts { grid-column: 1 / -1; display: grid; gap: 40px; margin-top: 40px; }
        .w-svc .w-figure { display: none; }
        .w-svc__part { display: grid; gap: 10px; justify-items: start; }
        .w-svc__part .n-body { margin: 0; max-width: 46ch; }
        .w-svc__name { margin: 0; font-family: var(--font-display); font-size: clamp(1.75rem, 3vw, 2.5rem); font-weight: 500; line-height: 1.1; letter-spacing: -.03em; color: var(--n-ink); }
        [dir="rtl"] .w-svc__name { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.4; }
        .w-svc__plain { margin: 0; font-size: 1.125rem; font-weight: 500; color: var(--n-mark); }
        .w-svc__outcomes { display: flex; flex-wrap: wrap; gap: 8px; margin: 2px 0 0; }
        .w-svc__go { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 500; color: var(--n-mark); text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 6px; transition: text-decoration-color var(--motion-ui) ease; }
        .w-svc__go svg { transition: transform var(--motion-ui) var(--ease-out); }
        @media (hover: hover) and (pointer: fine) {
          .w-svc__go:hover { text-decoration-color: currentColor; }
          .w-svc__go:hover svg { transform: translateX(calc(4px * var(--w-dir))); }
        }
        .w-svc { --w-dir: 1; }
        [dir="rtl"] .w-svc { --w-dir: -1; }
        .w-still { position: absolute; inset: 0; background: var(--still-light) center / contain no-repeat; }
        [data-theme="dark"] .w-still { background-image: var(--still-dark); }

        @media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
          html:not([data-world="still"]) .n-page[data-motion="standard"] {
            & .w-svc { grid-template-rows: minmax(0, 1fr) auto; min-height: 100svh; padding-block: max(104px, calc(50svh - 410px)) max(48px, calc(50svh - 410px)); box-sizing: border-box; }
            & .w-svc__side { grid-row: 1 / -1; align-self: center; }
            & .w-svc .w-figure { display: block; grid-column: 2; grid-row: 1; min-height: 0; }
            & .w-svc__parts { grid-column: 2; grid-row: 2; margin: 0; gap: 0; align-items: start; }
            & .w-svc__part { grid-area: 1 / 1; }
            & .w-svc__list { display: grid; margin-top: clamp(16px, 3.4svh, 36px); }
            & .w-svc__list button {
              display: block; width: 100%; min-height: 44px; padding: clamp(4px, .7svh, 9px) 0; border: 0; background: none; cursor: pointer;
              font-family: var(--font-display); font-size: clamp(1.45rem, min(2.5vw, 4.2svh), 2.25rem); font-weight: 500; line-height: 1.2; letter-spacing: -.025em; text-align: start;
              color: var(--n-muted); transition: color .3s ease, transform .45s var(--ease-out);
            }
            & [dir="rtl"] .w-svc__list button { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.45; }
            & .w-svc__list button[data-on] { color: var(--n-ink); transform: translateX(calc(18px * var(--w-dir))); }
            @media (hover: hover) and (pointer: fine) { & .w-svc__list button:hover { color: var(--n-ink); } }
            /* The list already names the service here; the heading stays for screen readers. */
            @media (min-width: 861px) {
              & .w-svc__name { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
              @media (max-height: 760px) { & .w-svc__lead { display: none; } }
            }
            @media (max-width: 860px) {
              & .w-svc { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(120px, 1fr) auto auto; padding-block: 20px 84px; row-gap: 10px; }
              & .w-svc__side { display: contents; }
              & .w-svc__title { grid-row: 1; font-size: 1.375rem; }
              & .w-svc__lead { display: none; }
              & .w-svc .w-figure { grid-column: 1; grid-row: 2; }
              & .w-svc__parts { grid-column: 1; grid-row: 3; }
              & .w-svc__part { gap: 6px; align-content: start; }
              & .w-svc__plain { font-size: 1rem; }
              & .w-svc__list { grid-row: 4; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 8px; margin-top: 4px; transition: opacity .28s ease; }
              & .w-st:not([data-on]) :is(.w-svc__title, .w-svc__list) { opacity: 0; }
              & .w-svc__full { display: none; }
              & .w-svc__short { display: inline; }
              & .w-svc__list button { font-family: inherit; font-size: 1rem; letter-spacing: 0; text-align: center; border-radius: var(--n-r-sm); }
              & .w-svc__list button[data-on] { transform: none; color: var(--n-mark); background: var(--n-tint); }
              @media (max-height: 700px) { & .w-svc__outcomes { display: none; } }
            }
          }
        }
      `}</style>
    </Station>
  )
}
