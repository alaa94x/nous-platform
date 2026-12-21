import { CursorClick, Eye, Plus, UsersThree } from '@phosphor-icons/react/dist/ssr'
import { getDictionary } from '@/i18n/dictionaries'
import Manifesto from './Manifesto'
import type { Locale } from '@/i18n/config'

export const faqs = getDictionary('en').faq.items

interface AboutProps {
  locale?: Locale
  title?: string
  body?: string
  note?: string
  /** Phrase inside the statement that gets the lime stroke. */
  highlight?: string
  /** Overrides for the three facts, by position. Empty entries keep the built-in text. */
  facts?: Array<{ title?: string; text?: string }>
  /** Turns off the scroll-linked words and stroke; the statement shows complete. */
  still?: boolean
}

export default function WhoWeAre({ locale = 'en', title, body, note, highlight, facts: factOverrides, still }: AboutProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
  const builtInFacts = isAr
    ? [
        { Icon: CursorClick, value: 'مصمم ليُستخدم', label: 'الهدف أن يُستخدم، لا أن يُسلَّم' },
        { Icon: UsersThree, value: 'طاولة واحدة', label: 'من يخطط هو من يبني' },
        { Icon: Eye, value: 'نتائج لا تقارير', label: 'نسخ حية تجربها بنفسك' },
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

        <Manifesto
          text={body ?? dictionary.about.body}
          highlight={highlight ?? (isAr ? 'يُستخدم فعلاً' : 'gets used')}
        />

        <p className="n-lead n-about__note" data-reveal="copy">{note ?? dictionary.about.note}</p>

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
        /* Where supported, the colour follows the scroll: it starts once the
           line is fully on screen and is complete as it reaches mid-screen. */
        @supports (animation-timeline: view()) {
          .n-mf { view-timeline: --n-mf block; }
          /* Words light up one after another as the line scrolls in. */
          .n-mf .n-mf__w, .n-mf[data-armed] .n-mf__w {
            transition: none;
            animation: n-mf-word linear both;
            animation-timeline: --n-mf;
            animation-range:
              cover calc(14% + var(--i) / var(--n) * 26%)
              cover calc(20% + var(--i) / var(--n) * 26%);
          }
          /* Then the key phrase takes its colour. */
          .n-mf .n-mf__mark, .n-mf[data-armed] .n-mf__mark {
            transition: none;
            animation: n-mf-ink linear both;
            animation-timeline: --n-mf;
            animation-range: cover 40% cover 56%;
          }
        }
        @keyframes n-mf-word {
          from { opacity: .16; transform: translateY(.3em); }
          to { opacity: 1; transform: none; }
        }
        @keyframes n-mf-ink { from { color: var(--n-ink); } to { color: var(--n-mark); } }
        /* With the glyph stage running, the words light up as al-Khwarizmi's
           symbols land on them: the stage sets --lit (0..1) per word and
           data-marked once the line is complete. */
        .n-mf[data-stage] .n-mf__w {
          animation: none !important;
          filter: none !important;
          opacity: calc(.16 + .84 * var(--lit, 0)) !important;
          transform: translateY(calc((1 - var(--lit, 0)) * .3em)) !important;
          transition: opacity .25s linear, transform .45s var(--ease-out) !important;
        }
        .n-mf[data-stage] .n-mf__mark { animation: none !important; color: var(--n-ink); transition: color .9s var(--ease-out) !important; }
        .n-mf[data-stage][data-marked] .n-mf__mark { color: var(--n-mark); }
        .n-about[data-still] .n-mf__mark { color: var(--n-mark) !important; }
        .n-about[data-still] .n-mf__w, .n-about[data-still] .n-mf__mark { transition: none !important; animation: none !important; opacity: 1 !important; transform: none !important; filter: none !important; }
        @media (prefers-reduced-motion: reduce) {
          .n-mf__mark { color: var(--n-mark) !important; }
          .n-mf__w, .n-mf__mark { transition: none !important; animation: none !important; opacity: 1 !important; transform: none !important; filter: none !important; }
        }

        .n-about__note { margin-top: 28px; }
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
          <p className="n-lead">{intro ?? (isAr ? 'إجابات مباشرة قبل أن نبدأ.' : 'Direct answers before we begin.')}</p>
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
