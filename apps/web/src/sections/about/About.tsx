import { CursorClick, Eye, Plus, UsersThree } from '@phosphor-icons/react/dist/ssr'
import { getDictionary } from '@/i18n/dictionaries'
import Manifesto from './Manifesto'
import NameToGrid from './NameToGrid'
import type { Locale } from '@/i18n/config'

export const faqs = getDictionary('en').faq.items

interface AboutProps {
  locale?: Locale
  title?: string
  /** Where the company's name comes from: the line above the statement. */
  origin?: string
  /** The name inside that line, shown in the logo-mark colour. */
  originHighlight?: string
  body?: string
  note?: string
  /** Phrase inside the statement that gets the lime stroke. */
  highlight?: string
  /** Overrides for the three facts, by position. Empty entries keep the built-in text. */
  facts?: Array<{ title?: string; text?: string }>
  /** Turns the section's motion off: the statement and the scene show complete. */
  still?: boolean
}

export default function WhoWeAre({ locale = 'en', title, origin, originHighlight, body, note, highlight, facts: factOverrides, still }: AboutProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
  const originText = origin || dictionary.about.origin
  const mark = originHighlight || dictionary.about.originHighlight
  const [before, ...rest] = originText.split(mark)
  const builtInFacts = isAr
    ? [
        { Icon: CursorClick, value: 'صُنع ليُستخدم', label: 'التسليم سهل. الامتحان أن يُستخدم.' },
        { Icon: UsersThree, value: 'طاولة واحدة', label: 'من يرسم الخطة ينفّذها بيده' },
        { Icon: Eye, value: 'جرّب بنفسك', label: 'نسخ حيّة بين يديك، لا تقارير على مكتبك' },
      ]
    : [
        { Icon: CursorClick, value: 'Built to be used', label: 'Adoption is the goal, not delivery' },
        { Icon: UsersThree, value: 'One table', label: 'The people who plan it build it' },
        { Icon: Eye, value: 'Proof, not reports', label: 'Live previews you can click' },
      ]
  const facts = builtInFacts.map((fact, i) => ({
    ...fact,
    value: factOverrides?.[i]?.title || fact.value,
    label: factOverrides?.[i]?.text || fact.label,
  }))

  return (
    <section id="about" className="n-section n-about" data-still={still || undefined} lang={locale} dir={dictionary.direction} aria-labelledby="about-title">
      <div className="n-container">
        <h2 id="about-title" className="n-sr">{title ?? dictionary.about.title}</h2>

        <div className="n-about__lead">
          <p className="n-lead n-about__origin" data-reveal="copy">
            {before}{rest.length > 0 && <><span className="n-about__name">{mark}</span>{rest.join(mark)}</>}
          </p>
          <Manifesto
            text={body ?? dictionary.about.body}
            highlight={highlight ?? (isAr ? 'يُستخدم فعلاً' : 'gets used')}
          />
          <NameToGrid rtl={isAr} still={still ?? false} replayLabel={dictionary.about.replay} />
          <p className="n-lead n-about__note" data-reveal="copy">{note ?? dictionary.about.note}</p>
        </div>

        <ul className="n-about__facts" data-reveal-group>
          {facts.map(({ Icon, value, label }) => (
            <li key={value} data-reveal="copy">
              <span className="n-about__icon"><Icon size={22} weight="regular" aria-hidden="true" /></span>
              <div>
                <p className="n-h3">{value}</p>
                <p className="n-small">{label}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <style>{`
        /* The statement is the section's visible title; "Why Nous" stays for screen readers. */
        .n-mf {
          margin: 0;
          max-width: 22ch;
          font-family: var(--font-display);
          font-size: var(--t-h2);
          font-weight: 500;
          line-height: 1.14;
          letter-spacing: -.03em;
          color: var(--n-ink);
          text-wrap: balance;
        }
        [dir="rtl"] .n-mf { max-width: 20ch; font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.5; }
        .n-mf__w { display: inline-block; }
        /* Held back only when script has armed it below the fold. */
        .n-mf[data-armed]:not([data-in]) .n-mf__w { opacity: 0; transform: translateY(.45em); filter: blur(6px); }
        .n-mf[data-armed] .n-mf__w {
          transition: opacity .5s var(--ease-out), transform .6s var(--ease-out), filter .5s var(--ease-out);
          transition-delay: calc(var(--i) * 45ms);
        }
        /* The key phrase takes the logo-mark colour (lime in dark, violet in
           light), no underline. */
        .n-mf__mark { color: var(--n-mark); background: none; }
        /* Fallback: the colour comes in once, after the words are in. */
        .n-mf[data-armed] .n-mf__mark { transition: color .9s var(--ease-out) var(--mark-delay); }
        .n-mf[data-armed]:not([data-in]) .n-mf__mark { color: inherit; }
        /* While the scene beside it plays, the phrase waits for the mind. */
        .n-about:has(.n-n2g[data-playing]) .n-mf .n-mf__mark { color: inherit; transition: color .3s ease; }
        .n-about:has(.n-n2g[data-done]) .n-mf .n-mf__mark { transition: color .9s var(--ease-out); }
        .n-about[data-still] .n-mf__mark { color: var(--n-mark) !important; }
        .n-about[data-still] .n-mf__w, .n-about[data-still] .n-mf__mark { transition: none !important; animation: none !important; opacity: 1 !important; transform: none !important; filter: none !important; }
        @media (prefers-reduced-motion: reduce) {
          .n-mf__mark { color: var(--n-mark) !important; }
          .n-mf__w, .n-mf__mark { transition: none !important; animation: none !important; opacity: 1 !important; transform: none !important; filter: none !important; }
        }

        /* The name's story and the statement on the start side, the scene filling the other half. */
        .n-about__lead {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          grid-template-rows: auto auto 1fr;
          column-gap: clamp(24px, 4vw, 64px);
        }
        .n-about__lead > :not(.n-n2g) { grid-column: 1; }
        .n-about__origin { margin: 0 0 24px; max-width: 46ch; }
        .n-about__name { color: var(--n-mark); font-weight: 600; white-space: nowrap; }
        .n-about__note { margin-top: 28px; max-width: 46ch; }
        .n-n2g {
          grid-column: 2; grid-row: 1 / -1; align-self: center;
          position: relative; display: block; width: 100%; height: clamp(380px, 58vh, 560px);
          margin: 0; padding: 0; border: 0; border-radius: var(--n-r-md); background: none; color: var(--n-mark);
          cursor: pointer; -webkit-tap-highlight-color: transparent;
        }
        .n-n2g:focus-visible { outline: 2px solid var(--n-accent); outline-offset: 4px; }
        .n-n2g canvas { display: block; width: 100%; height: 100%; }
        .n-about__facts {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 32px;
          margin: 56px 0 0;
          padding: 32px 0 0;
          list-style: none;
          border-top: 1px solid var(--n-line);
        }
        .n-about__facts li { display: flex; gap: 16px; }
        .n-about__facts .n-h3 { margin: 0 0 4px; }
        .n-about__facts .n-small { margin: 0; }
        .n-about__icon {
          display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
          width: 44px; height: 44px; border-radius: var(--n-r-sm);
          background: var(--n-tint); color: var(--n-accent);
        }
        @media (max-width: 860px) {
          .n-about__lead { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; }
          .n-about__origin { margin-bottom: 18px; }
          .n-n2g { grid-column: 1; grid-row: auto; height: 290px; margin-top: 20px; }
          .n-about__facts { grid-template-columns: 1fr; gap: 24px; margin-top: 40px; padding-top: 28px; }
          .n-about__note { margin-top: 20px; }
        }
      `}</style>
    </section>
  )
}

interface FAQProps {
  locale?: Locale
  title?: string
  label?: string
  intro?: string
  items?: Array<{ q: string; a: string }>
}

export function FAQ({ locale = 'en', title, intro, items }: FAQProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'

  return (
    <section id="faq" className="n-section n-faq" lang={locale} dir={dictionary.direction} aria-labelledby="faq-title">
      <div className="n-container n-faq__grid">
        <div className="n-faq__head" data-reveal="copy">
          <h2 id="faq-title" className="n-h2">{title ?? dictionary.faq.title}</h2>
          <p className="n-lead">{intro ?? (isAr ? 'سؤال صريح، وجواب أصرح.' : 'Direct answers before we begin.')}</p>
        </div>

        <div className="n-card n-faq__list">
          {(items ?? dictionary.faq.items).map(faq => (
            <details key={faq.q}>
              <summary>
                <span className="n-h3">{faq.q}</span>
                <Plus size={20} weight="regular" aria-hidden="true" />
              </summary>
              <p className="n-body">{faq.a}</p>
            </details>
          ))}
        </div>
      </div>

      <style>{`
        .n-faq__grid {
          display: grid;
          grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr);
          gap: 64px;
          align-items: start;
        }
        .n-faq__head { display: grid; gap: 16px; position: sticky; top: 108px; }
        .n-faq__list { padding: 0 24px; }
        .n-faq__list details + details { border-top: 1px solid var(--n-line); }
        .n-faq__list summary {
          display: flex; align-items: center; justify-content: space-between; gap: 16px;
          min-height: 72px; cursor: pointer; list-style: none;
        }
        .n-faq__list summary::-webkit-details-marker { display: none; }
        .n-faq__list summary svg { flex: 0 0 auto; color: var(--n-accent); transition: transform var(--motion-ui) var(--ease-out); }
        .n-faq__list details[open] summary svg { transform: rotate(45deg); }
        .n-faq__list details > p { padding: 0 36px 24px 0; }
        [dir="rtl"] .n-faq__list details > p { padding: 0 0 24px 36px; }
        @media (max-width: 860px) {
          .n-faq__grid { grid-template-columns: 1fr; gap: 32px; }
          .n-faq__head { position: static; }
          .n-faq__list { padding: 0 20px; }
          .n-faq__list details > p, [dir="rtl"] .n-faq__list details > p { padding: 0 0 20px; }
        }
      `}</style>
    </section>
  )
}
