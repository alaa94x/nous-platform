import type { CSSProperties } from 'react'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'
import { aboutFacts } from '@/sections/about/facts'
import Station from './Station'

interface Props {
  locale: Locale
  title: string
  origin: string
  originHighlight: string
  body: string
  highlight?: string
  facts?: Array<{ title?: string; text?: string }>
  hands: boolean
}

/** Splits a text round one phrase, to give that phrase the logo-mark colour. */
function Marked({ text, mark }: { text: string; mark: string }) {
  const at = mark ? text.indexOf(mark) : -1
  if (at < 0) return <>{text}</>
  return <>{text.slice(0, at)}<span className="w-mark">{mark}</span>{text.slice(at + mark.length)}</>
}

/** The body in two: up to the end of the sentence that carries the phrase, and what follows it. */
function split(text: string, mark: string) {
  const from = Math.max(0, text.indexOf(mark))
  const end = text.slice(from).search(/[.!?؟。](\s|$)/)
  return end < 0 ? [text, ''] as const : [text.slice(0, from + end + 1), text.slice(from + end + 1).trim()] as const
}

/** Why Nous, read in one place: the symbols off the hero write the mind, and beside it what the name means, what we build for and how. */
export default function WorldAbout({ locale, title, origin, originHighlight, body, highlight, facts, hands }: Props) {
  const isAr = locale === 'ar'
  const mark = highlight || (isAr ? 'يُستخدم فعلاً' : 'gets used')
  const [line, more] = split(body, mark)
  // For a visitor who gets no moving world (scripts/shoot-stills.mjs).
  const still = (theme: string) => `url(/world/stills/brain-${theme}${isAr ? '-ar' : ''}.webp)`
  return (
    <Station id="about" title="about-title" shapes={['brain']} joins hands={hands} lang={locale} dir={getDictionary(locale).direction}>
      <div className="n-container w-about">
        <h2 id="about-title" className="n-sr">{title}</h2>
        <div className="w-figure" aria-hidden="true"><span className="w-still w-still--mind" data-beat="0" data-on="" style={{ '--still-dark': still('dark'), '--still-light': still('light') } as CSSProperties} /></div>
        <div className="w-copy w-about__copy">
          <div className="w-part" data-depth="" data-beat="0" data-on="">
            <p className="n-lead w-about__origin"><Marked text={origin} mark={originHighlight} /></p>
            <p className="w-about__line"><Marked text={line} mark={mark} /></p>
            {more && <p className="n-body w-about__more">{more}</p>}
            <ul className="w-about__facts">
              {aboutFacts(isAr, facts).map(({ Icon, value, label }) => (
                <li key={value}>
                  <Icon size={26} weight="regular" aria-hidden="true" />
                  <div>
                    <h3 className="n-h3">{value}</h3>
                    <p className="n-body">{label}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <style>{`
        .w-mark { color: var(--n-mark); }
        .w-about { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 64px); align-items: center; }
        .w-about .w-figure { grid-column: 2; grid-row: 1; height: min(62svh, 560px); }
        .w-about .w-still--mind { display: block; position: absolute; inset: 0; background: var(--still-light) center / contain no-repeat; }
        [data-theme="dark"] .w-about .w-still--mind { background-image: var(--still-dark); }
        .w-about__copy { grid-column: 1; grid-row: 1; }
        .w-about__origin { max-width: 44ch; margin-bottom: 16px; font-size: 1.0625rem; }
        .w-about__line {
          margin: 0; max-width: 22ch;
          font-family: var(--font-display); font-size: var(--t-h2); font-weight: 500; line-height: 1.14; letter-spacing: -.03em;
          color: var(--n-ink); text-wrap: balance;
        }
        [dir="rtl"] .w-about__line { max-width: 20ch; font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.5; }
        .w-about__more { max-width: 46ch; margin: 16px 0 0; }
        .w-about__facts { display: grid; gap: clamp(14px, 2.4svh, 24px); margin: clamp(24px, 4.4svh, 40px) 0 0; padding: 0; list-style: none; }
        .w-about__facts li { display: flex; gap: 18px; }
        .w-about__facts svg { flex: none; margin-top: 4px; color: var(--n-mark); }
        .w-about__facts .n-body { margin: 4px 0 0; }
        @media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
          html:not([data-world="still"]):not([data-world="pictures"]) .n-page[data-motion="standard"] .w-about .w-still--mind { display: none; }
          /* Read in order: the name, the line, then the three points. It all goes at once. */
          html:not([data-world="still"]) .n-page[data-motion="standard"] {
            & .w-about .w-part > *, & .w-about__facts li { transition: opacity .3s ease-out, translate .45s cubic-bezier(.16, 1, .3, 1); }
            & .w-about [data-stand="off"] > *, & .w-about [data-stand="off"] li { opacity: 0; translate: 0 10px; transition: opacity 0s .16s, translate 0s .16s; }
            & .w-about [data-stand="here"] > :nth-child(2) { transition-delay: .08s; }
            & .w-about [data-stand="here"] > :nth-child(n + 3) { transition-delay: .16s; }
            & .w-about [data-stand="here"] li:nth-child(1) { transition-delay: .2s; }
            & .w-about [data-stand="here"] li:nth-child(2) { transition-delay: .27s; }
            & .w-about [data-stand="here"] li:nth-child(3) { transition-delay: .34s; }
          }
        }
        @media (max-width: 860px) {
          .w-about { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto; gap: 12px; align-content: center; padding-block: 24px 84px; }
          .w-about .w-figure, .w-about__copy { grid-column: 1; grid-row: auto; }
          .w-about .w-figure { height: clamp(180px, 36svh, 340px); }
          .w-about__origin { margin-bottom: 10px; font-size: 1rem; }
          .w-about__line { font-size: 1.625rem; }
          .w-about__more { display: none; }
          .w-about__facts { gap: 12px; margin-top: 20px; }
          .w-about__facts li { gap: 14px; }
          .w-about__facts .n-h3 { font-size: 1.125rem; }
          .w-about__facts .n-body { margin: 0; font-size: .9375rem; }
          @media (max-height: 740px) { .w-about .w-figure { height: 32svh; } .w-about__facts .n-body { display: none; } }
        }
      `}</style>
    </Station>
  )
}
