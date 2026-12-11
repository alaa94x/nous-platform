import { Path, Plus, Translate, UsersThree } from '@phosphor-icons/react/dist/ssr'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'

export const faqs = getDictionary('en').faq.items

interface AboutProps {
  locale?: Locale
  title?: string
  body?: string
  note?: string
}

export default function WhoWeAre({ locale = 'en', title, body, note }: AboutProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
  const facts = isAr
    ? [
        { Icon: UsersThree, value: 'فريق خبير واحد', label: 'الاستراتيجية والتصميم والهندسة معاً' },
        { Icon: Translate, value: 'عربي وإنجليزي', label: 'ثنائي اللغة منذ اليوم الأول' },
        { Icon: Path, value: 'من الفكرة إلى الإطلاق', label: 'طريق واحد، بلا تسليم بين فرق' },
      ]
    : [
        { Icon: UsersThree, value: 'One senior team', label: 'Strategy, design and engineering together' },
        { Icon: Translate, value: 'English and Arabic', label: 'Bilingual from the first day' },
        { Icon: Path, value: 'Idea to launch', label: 'One path, no handoffs' },
      ]

  return (
    <section id="about" className="n-section n-about" lang={locale} dir={dictionary.direction} aria-labelledby="about-title">
      <div className="n-container n-about__grid">
        <div className="n-about__copy" data-reveal="copy">
          <h2 id="about-title" className="n-h2">{title ?? dictionary.about.title}</h2>
          <p className="n-lead">{body ?? dictionary.about.body}</p>
          <p className="n-body">{note ?? dictionary.about.note}</p>
        </div>

        <ul className="n-card n-about__facts" data-reveal="copy">
          {facts.map(({ Icon, value, label }) => (
            <li key={value}>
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
        .n-about__grid {
          display: grid;
          grid-template-columns: minmax(0, 1.2fr) minmax(0, .8fr);
          gap: 64px;
          align-items: start;
        }
        .n-about__copy { display: grid; gap: 20px; }
        .n-about__facts { margin: 0; padding: 8px 24px; list-style: none; }
        .n-about__facts li { display: flex; gap: 16px; padding: 20px 0; }
        .n-about__facts li + li { border-top: 1px solid var(--n-line); }
        .n-about__facts .n-h3 { margin: 0 0 4px; }
        .n-about__facts .n-small { margin: 0; }
        .n-about__icon {
          display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
          width: 44px; height: 44px; border-radius: var(--n-r-sm);
          background: var(--n-tint); color: var(--n-accent);
        }
        @media (max-width: 860px) {
          .n-about__grid { grid-template-columns: 1fr; gap: 32px; }
          .n-about__facts { padding: 4px 20px; }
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
        .n-faq__list summary .n-h3 { font-size: 18px; }
        .n-faq__list summary svg { flex: 0 0 auto; color: var(--n-accent); transition: transform var(--motion-ui) var(--ease-out); }
        .n-faq__list details[open] summary svg { transform: rotate(45deg); }
        .n-faq__list details > p { padding: 0 36px 24px 0; }
        [dir="rtl"] .n-faq__list details > p { padding: 0 0 24px 36px; }
        @media (max-width: 860px) {
          .n-faq__grid { grid-template-columns: 1fr; gap: 32px; }
          .n-faq__head { position: static; }
          .n-faq__list { padding: 0 20px; }
          .n-faq__list summary .n-h3 { font-size: 17px; }
          .n-faq__list details > p, [dir="rtl"] .n-faq__list details > p { padding: 0 0 20px; }
        }
      `}</style>
    </section>
  )
}
