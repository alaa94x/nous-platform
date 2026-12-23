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
  note: string
  facts?: Array<{ title?: string; text?: string }>
  hands: boolean
}

/** Splits a text round one phrase, to give that phrase the logo-mark colour. */
function Marked({ text, mark }: { text: string; mark: string }) {
  const at = mark ? text.indexOf(mark) : -1
  if (at < 0) return <>{text}</>
  return <>{text.slice(0, at)}<span className="w-mark">{mark}</span>{text.slice(at + mark.length)}</>
}

/** Why Nous: the symbols off the hero write the mind. First what the name means, then, closer, what that gives you. */
export default function WorldAbout({ locale, title, origin, originHighlight, body, highlight, note, facts, hands }: Props) {
  const isAr = locale === 'ar'
  return (
    <Station id="about" title="about-title" shapes={['brain', 'brain']} joins hands={hands} lang={locale} dir={getDictionary(locale).direction}>
      <div className="n-container w-about">
        <h2 id="about-title" className="n-sr">{title}</h2>
        <div className="w-figure" aria-hidden="true"><span className="w-still w-still--mind" data-beat="0" data-on="" /></div>
        <div className="w-copy w-about__copy">
          <div className="w-part" data-depth="" data-beat="0" data-on="">
            <p className="n-lead w-about__origin"><Marked text={origin} mark={originHighlight} /></p>
            <p className="w-about__line"><Marked text={body} mark={highlight || (isAr ? 'يُستخدم فعلاً' : 'gets used')} /></p>
          </div>
          <div className="w-part" data-depth="" data-beat="1">
            <p className="n-lead w-about__note">{note}</p>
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
        .w-about__copy { grid-column: 1; grid-row: 1; display: grid; gap: 40px; align-items: center; }
        .w-about__origin { max-width: 44ch; margin-bottom: 24px; }
        .w-about__line {
          margin: 0; max-width: 22ch;
          font-family: var(--font-display); font-size: var(--t-h2); font-weight: 500; line-height: 1.14; letter-spacing: -.03em;
          color: var(--n-ink); text-wrap: balance;
        }
        [dir="rtl"] .w-about__line { max-width: 20ch; font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.5; }
        .w-about__note { max-width: 44ch; }
        .w-about__facts { display: grid; gap: 28px; margin: 36px 0 0; padding: 0; list-style: none; }
        .w-about__facts li { display: flex; gap: 18px; }
        .w-about__facts svg { flex: none; margin-top: 4px; color: var(--n-mark); }
        .w-about__facts .n-body { margin: 4px 0 0; }
        @media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
          html:not([data-world="still"]) .n-page[data-motion="standard"] .w-about__copy > .w-part { grid-area: 1 / 1; }
        }
        @media (max-width: 860px) {
          .w-about { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto; gap: 12px; align-content: center; padding-block: 24px 84px; }
          .w-about .w-figure, .w-about__copy { grid-column: 1; grid-row: auto; }
          .w-about .w-figure { height: clamp(180px, 36svh, 340px); }
          .w-about__copy { align-items: start; }
          .w-about__origin { margin-bottom: 16px; }
          .w-about__facts { gap: 18px; margin-top: 22px; }
        }
      `}</style>
    </Station>
  )
}
