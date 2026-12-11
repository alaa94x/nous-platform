import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'

interface Testimonial {
  quote: string
  quote_ar?: string | null
  author: string
  author_ar?: string | null
  role: string | null
  role_ar?: string | null
  initials: string | null
}

interface TestimonialsProps {
  testimonials: Testimonial[]
  locale?: Locale
  title?: string
}

export default function Testimonials({ testimonials, locale = 'en', title }: TestimonialsProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
  const localized = testimonials.map(item => isAr ? {
    ...item,
    quote: item.quote_ar || item.quote,
    author: item.author_ar || item.author,
    role: item.role_ar || item.role,
  } : item)
  const items = localized.length ? localized : dictionary.testimonials.items
  if (items.length === 0) return null

  return (
    <section id="testimonials" className="n-section" lang={locale} dir={dictionary.direction} aria-labelledby="testimonials-title">
      <div className="n-container">
        <header className="n-head" data-reveal="copy">
          <h2 id="testimonials-title" className="n-h2">{title ?? dictionary.testimonials.title}</h2>
        </header>

        <div className="n-quotes">
          {items.slice(0, 3).map((item, index) => (
            <figure
              key={`${item.author}-${index}`}
              className={`n-quote${index === 0 ? ' n-quote--lead' : ''}`}
              data-reveal="grid"
            >
              <blockquote><p>{isAr ? item.quote : `“${item.quote}”`}</p></blockquote>
              <figcaption>
                <span className="n-quote__avatar" aria-hidden="true">{item.initials || item.author.slice(0, 1)}</span>
                <span>
                  <strong>{item.author}</strong>
                  {item.role && <span className="n-small">{item.role}</span>}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      <style>{`
        .n-quotes {
          display: grid;
          grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
          grid-template-rows: auto auto;
          gap: 16px;
        }
        .n-quote {
          display: flex; flex-direction: column; justify-content: space-between; gap: 28px;
          margin: 0; padding: 28px;
          background: var(--n-card); border: 1px solid var(--n-line); border-radius: var(--n-r-md);
        }
        .n-quote blockquote { margin: 0; }
        .n-quote blockquote p { margin: 0; font-size: 17px; line-height: 1.6; color: var(--n-ink); text-wrap: pretty; }
        .n-quote--lead { grid-row: 1 / span 2; padding: 40px; background: var(--n-tint); border-color: transparent; }
        .n-quote--lead blockquote p { font-family: var(--font-display); font-size: clamp(22px, 2.1vw, 28px); line-height: 1.4; letter-spacing: -.02em; }
        [dir="rtl"] .n-quote--lead blockquote p { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.7; }
        [dir="rtl"] .n-quote blockquote p { line-height: 1.85; }
        .n-quote figcaption { display: flex; align-items: center; gap: 12px; }
        .n-quote figcaption > span:last-child { display: grid; gap: 2px; }
        .n-quote strong { font-size: 15px; font-weight: 600; color: var(--n-ink); }
        .n-quote__avatar {
          display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
          width: 40px; height: 40px; border-radius: 999px;
          background: var(--n-strong); color: var(--lime-300); font-weight: 600; font-size: 15px;
        }
        @media (max-width: 860px) {
          .n-quotes { grid-template-columns: 1fr; }
          .n-quote--lead { grid-row: auto; padding: 28px; }
          .n-quote { padding: 24px; }
        }
      `}</style>
    </section>
  )
}
