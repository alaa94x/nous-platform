import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'
import VoicesStage, { type Voice } from './VoicesStage'

interface Testimonial {
  quote: string
  quote_ar?: string | null
  author: string
  author_ar?: string | null
  role: string | null
  role_ar?: string | null
  initials: string | null
}

interface TestimonialProject {
  name: string
  name_ar?: string | null
  slug?: string | null
  is_case_study?: boolean | null
  image_url: string | null
  url: string | null
}

interface TestimonialsProps {
  testimonials: Testimonial[]
  projects?: TestimonialProject[]
  locale?: Locale
  title?: string
  autoplay?: boolean
  seconds?: number
}

const key = (s: string | null | undefined) => (s ?? '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, '').replace(/s$/, '')

/** Voices: each client's words beside the work we did for them. */
export default function Testimonials({ testimonials, projects = [], locale = 'en', title, autoplay, seconds }: TestimonialsProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
  const source = testimonials.length ? testimonials : dictionary.testimonials.items
  if (source.length === 0) return null

  const voices: Voice[] = source.slice(0, 4).map(item => {
    const t = item as Testimonial
    const company = (isAr ? t.role_ar || t.role : t.role) ?? ''
    const project = projects.find(p => key(p.name) === key(t.role) || (!!t.role_ar && key(p.name_ar) === key(t.role_ar)))
    const internal = project?.is_case_study && project.slug ? `${isAr ? '/ar' : ''}/work/${project.slug}` : null
    return {
      quote: isAr ? t.quote_ar || t.quote : t.quote,
      author: isAr ? t.author_ar || t.author : t.author,
      company,
      image: project?.image_url ?? null,
      href: internal || project?.url || null,
      internal: Boolean(internal),
    }
  })

  return (
    <section id="testimonials" className="n-section" lang={locale} dir={dictionary.direction} aria-labelledby="testimonials-title">
      <div className="n-container">
        <header className="n-head" data-reveal="copy">
          <h2 id="testimonials-title" className="n-h2">{title ?? dictionary.testimonials.title}</h2>
        </header>
        <div data-reveal="copy">
          <VoicesStage voices={voices} isAr={isAr} autoplay={autoplay} seconds={seconds} />
        </div>
      </div>
    </section>
  )
}
