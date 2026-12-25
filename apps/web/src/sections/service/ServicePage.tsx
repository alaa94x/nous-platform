// Server component: all service content renders without JavaScript.
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft, ArrowRight, Brain, Browsers, CheckCircle, Cloud, DeviceMobile, PenNib, ShoppingBagOpen,
} from '@phosphor-icons/react/dist/ssr'
import type { Locale } from '@/i18n/config'
import { FAQ } from '@/sections/about/About'
import { getCaseStudies } from '@/lib/case-studies'
import { serviceSlug } from '@/lib/service-slugs'
import { SERVICE_SEO } from '@/lib/service-seo'
import { caseStudyImageAlt } from '@/lib/case-study-seo'
import { BRAND, ORG_ID, absolute, arPath, breadcrumbJsonLd, faqJsonLd, jsonLdScript } from '@/lib/seo'

export interface ServicePageData {
  name: string
  nameAr: string
  slug: string
  tagline: string
  description: string
  whatWeDeliver: string[]
  techStack: string[]
  useCases: Array<{ title: string; body: string }>
  faq: Array<{ q: string; a: string }>
}

const ICONS = {
  ai: Brain,
  'full-stack': Browsers,
  mobile: DeviceMobile,
  ecommerce: ShoppingBagOpen,
  cloud: Cloud,
  design: PenNib,
} as const

const COPY = {
  en: {
    back: 'All services', start: 'Start a project', seeWork: 'See related work',
    deliver: 'What you get', deliverIntro: 'Everything we hand over when the work is done.',
    useCases: 'Where it makes a difference', tech: 'Built with',
    related: 'Work in this field', readCase: 'Interested? Explore more',
    faq: 'Questions before we start', faqIntro: 'Straight answers to what people ask most.',
  },
  ar: {
    back: 'كل الخدمات', start: 'ابدأ مشروعك', seeWork: 'شاهد أعمالاً مشابهة',
    deliver: 'ماذا يصل إلى يديك', deliverIntro: 'كل ما تستلمه منّا حين يكتمل العمل.',
    useCases: 'أين يصنع الفرق', tech: 'عُدّتنا',
    related: 'من شغلنا في هذا المجال', readCase: 'أعجبك؟ للقصة بقية',
    faq: 'أسئلة قبل أن نبدأ', faqIntro: 'أكثر ما نُسأل عنه، بأجوبة مباشرة.',
  },
} as const

export default async function ServicePage({ service, locale = 'en' }: { service: ServicePageData; locale?: Locale }) {
  const isAr = locale === 'ar'
  const copy = COPY[locale]
  const prefix = isAr ? '/ar' : ''
  const name = isAr ? service.nameAr || service.name : service.name
  const Icon = ICONS[service.slug as keyof typeof ICONS] ?? Brain
  const Back = isAr ? ArrowRight : ArrowLeft
  const Forward = isAr ? ArrowLeft : ArrowRight

  const related = (await getCaseStudies())
    .filter(({ project }) => project.services.some(item => serviceSlug(item) === service.slug))
    .slice(0, 2)
  const hero = related.find(({ project }) => project.imageUrl)
  const heroImage = hero?.project

  // Service + breadcrumb + FAQ (the FAQ is rendered below), in the page's language.
  const path = `/services/${service.slug}`
  const pageUrl = absolute(isAr ? arPath(path) : path)
  const seo = SERVICE_SEO[service.slug]
  const jsonLd = jsonLdScript([
    {
      '@type': 'Service',
      '@id': `${pageUrl}#service`,
      name,
      serviceType: seo?.serviceType[locale] ?? name,
      description: seo?.description[locale] ?? service.description,
      url: pageUrl,
      inLanguage: locale,
      provider: { '@id': ORG_ID },
      areaServed: [{ '@type': 'Country', name: 'Qatar' }, { '@type': 'Place', name: 'GCC' }],
      ...(related.length > 0 && {
        subjectOf: related.map(({ slug }) => ({ '@id': `${absolute(isAr ? arPath(`/work/${slug}`) : `/work/${slug}`)}#work` })),
      }),
    },
    breadcrumbJsonLd([
      { name: BRAND[locale], path: isAr ? '/ar' : '/' },
      { name, path: isAr ? arPath(path) : path },
    ]),
    ...(service.faq.length > 0 ? [faqJsonLd(service.faq, locale)] : []),
  ])

  return (
    <article className="n-svc" lang={locale} dir={isAr ? 'rtl' : 'ltr'}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <header className="n-container n-page-hero n-svc__hero">
        <div className="n-svc__copy" data-reveal="copy">
          <Link href={`${prefix}/#capabilities`} className="n-back pressable"><Back size={16} weight="regular" aria-hidden="true" />{copy.back}</Link>
          <h1 className="n-h1">{name}</h1>
          <p className="n-lead">{service.tagline}</p>
          <p className="n-body">{service.description}</p>
          <div className="n-svc__actions">
            <Link href={`${prefix}/contact`} className="n-btn n-btn--primary">{copy.start}<Forward size={18} weight="regular" aria-hidden="true" /></Link>
            {related.length > 0 && <a href="#related" className="n-btn n-btn--secondary">{copy.seeWork}</a>}
          </div>
        </div>
        <figure className="n-svc__visual" data-reveal="media" style={{ ['--reveal-delay' as string]: '120ms' }}>
          {hero && heroImage?.imageUrl
            ? <Image src={heroImage.imageUrl} alt={caseStudyImageAlt(hero.slug, heroImage, locale)} fill priority sizes="(max-width: 900px) 100vw, 45vw" />
            : <span className="n-svc__glyph"><Icon size={120} weight="thin" aria-hidden="true" /></span>}
        </figure>
      </header>

      <section className="n-section" aria-labelledby="svc-deliver">
        <div className="n-container">
          <div className="n-head" data-reveal="copy">
            <h2 id="svc-deliver" className="n-h2">{copy.deliver}</h2>
            <p className="n-lead">{copy.deliverIntro}</p>
          </div>
          <ul className="n-svc__deliver">
            {service.whatWeDeliver.map((item, index) => (
              <li key={item} className="n-card" data-reveal="grid" style={{ ['--reveal-delay' as string]: `${(index % 4) * 60}ms` }}>
                <CheckCircle size={22} weight="regular" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="n-section" aria-labelledby="svc-uses">
        <div className="n-container">
          <div className="n-head" data-reveal="copy"><h2 id="svc-uses" className="n-h2">{copy.useCases}</h2></div>
          <div className="n-svc__uses" data-count={service.useCases.length}>
            {service.useCases.map((item, index) => (
              <article key={item.title} className={`n-svc__use${index === 0 ? ' n-svc__use--strong' : ''}`} data-reveal="grid" style={{ ['--reveal-delay' as string]: `${index * 80}ms` }}>
                {index === 0 && <Icon size={32} weight="regular" aria-hidden="true" />}
                <h3 className="n-h3 n-h3--lg">{item.title}</h3>
                <p className="n-body">{item.body}</p>
              </article>
            ))}
          </div>
          <div className="n-svc__tech" data-reveal="copy">
            <h3 className="n-h3">{copy.tech}</h3>
            <div className="n-chips">{service.techStack.map(item => <span className="n-chip" key={item}>{item}</span>)}</div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section id="related" className="n-section" aria-labelledby="svc-related">
          <div className="n-container">
            <div className="n-head" data-reveal="copy"><h2 id="svc-related" className="n-h2">{copy.related}</h2></div>
            <div className="n-svc__related">
              {related.map(({ slug, project }, index) => {
                const title = isAr ? project.nameAr || project.name : project.name
                return (
                  <Link key={slug} href={`${prefix}/work/${slug}`} className="n-card n-svc__work" data-reveal="grid" style={{ ['--reveal-delay' as string]: `${index * 80}ms` }}>
                    <span className="n-svc__work-img">
                      {project.imageUrl
                        ? <Image src={project.imageUrl} alt={caseStudyImageAlt(slug, project, locale)} fill sizes="(max-width: 900px) 100vw, 40vw" />
                        : <b aria-hidden="true">{title.charAt(0)}</b>}
                    </span>
                    <span className="n-svc__work-copy">
                      <span className="n-h3 n-h3--lg">{title}</span>
                      <span className="n-body">{isAr ? project.taglineAr : project.tagline}</span>
                      <span className="n-link">{copy.readCase}<Forward size={16} weight="regular" aria-hidden="true" /></span>
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {service.faq.length > 0 && <FAQ locale={locale} title={copy.faq} intro={copy.faqIntro} items={service.faq} />}

      <style>{`
        .n-svc__hero {
          display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, .95fr);
          gap: 64px; align-items: center;
        }
        .n-svc__copy { display: grid; gap: 20px; justify-items: start; }
        .n-svc__actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
        .n-svc__visual {
          position: relative; margin: 0; aspect-ratio: 4 / 3.4; overflow: hidden;
          border-radius: var(--n-r-md); background: var(--n-tint); box-shadow: var(--n-shadow);
          display: grid; place-items: center;
        }
        .n-svc__visual img { object-fit: cover; }
        .n-svc__glyph { color: var(--n-accent); opacity: .85; }

        .n-svc__deliver { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        .n-svc__deliver li { display: flex; align-items: flex-start; gap: 14px; padding: 20px 22px; font-size: 16px; line-height: 1.5; color: var(--n-ink); }
        .n-svc__deliver svg { flex: 0 0 auto; margin-top: 1px; color: var(--n-accent); }

        .n-svc__uses { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
        .n-svc__uses[data-count="3"] { grid-template-columns: 1.15fr 1fr; grid-template-rows: auto auto; }
        .n-svc__uses[data-count="3"] .n-svc__use--strong { grid-row: span 2; }
        .n-svc__use {
          display: flex; flex-direction: column; justify-content: flex-end; gap: 12px;
          min-height: 220px; padding: 28px; border-radius: var(--n-r-md);
          background: var(--n-card); border: 1px solid var(--n-line);
        }
        .n-svc__use:nth-child(3) { background: var(--n-tint); border-color: transparent; }
        .n-svc__use--strong { background: var(--n-strong); border-color: transparent; color: var(--paper-100); }
        .n-svc__use--strong svg { color: var(--lime-300); margin-bottom: auto; }
        .n-svc__use--strong .n-h3 { color: var(--paper-100); font-size: clamp(26px, 2.4vw, 34px); }
        .n-svc__use--strong .n-body { color: rgba(242, 245, 236, .8); }
        .n-svc__tech { display: grid; gap: 14px; margin-top: 40px; }

        .n-svc__related { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
        .n-svc__work { display: grid; overflow: hidden; transition: transform var(--motion-ui) var(--ease-out), box-shadow var(--motion-ui) ease; }
        .n-svc__work-img { position: relative; aspect-ratio: 16 / 9; background: var(--n-tint); display: grid; place-items: center; }
        .n-svc__work-img img { object-fit: cover; }
        .n-svc__work-img b { font-family: var(--font-display); font-size: 72px; font-weight: 500; color: var(--n-accent); }
        .n-svc__work-copy { display: grid; gap: 10px; padding: 24px; }
        .n-svc__work:only-child { grid-column: 1 / -1; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); }
        .n-svc__work:only-child .n-svc__work-img { aspect-ratio: auto; min-height: 300px; }
        .n-svc__work:only-child .n-svc__work-copy { align-content: center; padding: 40px; }
        @media (hover: hover) and (pointer: fine) {
          .n-svc__work:hover { transform: translateY(-3px); box-shadow: var(--n-shadow); }
        }

        @media (max-width: 900px) {
          .n-svc__hero { grid-template-columns: 1fr; gap: 40px; }
          .n-svc__deliver, .n-svc__related { grid-template-columns: 1fr; }
          .n-svc__work:only-child { grid-template-columns: 1fr; }
          .n-svc__work:only-child .n-svc__work-img { min-height: 220px; }
          .n-svc__work:only-child .n-svc__work-copy { padding: 24px; }
          .n-svc__uses[data-count="3"] { grid-template-columns: 1fr; }
          .n-svc__uses[data-count="3"] .n-svc__use--strong { grid-row: auto; }
          .n-svc__use { min-height: 0; padding: 24px; }
          .n-svc__use--strong { min-height: 240px; }
        }
        @media (max-width: 640px) {
          .n-svc__use { padding: 20px; }
          .n-svc__use--strong { min-height: 0; }
          .n-svc__use--strong .n-h3 { font-size: 22px; }
          .n-svc__deliver li { padding: 16px 18px; }
        }
      `}</style>
    </article>
  )
}
