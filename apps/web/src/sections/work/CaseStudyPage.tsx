import { ViewTransition } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from '@phosphor-icons/react/dist/ssr'
import { serviceSlug } from '@/lib/service-slugs'
import { getCaseStudies, type CaseStudyProject } from '@/lib/case-studies'
import type { Locale } from '@/i18n/config'
import { BRAND, ORG_ID, absolute, arPath, breadcrumbJsonLd, jsonLdScript } from '@/lib/seo'
import { caseStudyDescription, caseStudyImageAlt, caseStudyTitle } from '@/lib/case-study-seo'
import { MORPH_CLASS, projectMorph } from '@/lib/morph'

const COPY = {
  en: {
    back: 'Back to selected work', visit: 'Visit', results: 'The results',
    overview: 'The context', challenge: 'The challenge', solution: 'What we built', part: 'Our part',
    services: 'Services used', tech: 'Built with', next: 'Next project',
  },
  ar: {
    back: 'العودة إلى الأعمال', visit: 'زيارة', results: 'النتائج',
    overview: 'السياق', challenge: 'التحدي', solution: 'ما بنيناه', part: 'دورنا',
    services: 'الخدمات المستخدمة', tech: 'نبنيه باستخدام', next: 'المشروع التالي',
  },
} as const

export default async function CaseStudyPage({ project, slug, locale = 'en' }: { project: CaseStudyProject; slug?: string; locale?: Locale }) {
  const isAr = locale === 'ar'
  const copy = COPY[locale]
  const prefix = isAr ? '/ar' : ''
  const Back = isAr ? ArrowRight : ArrowLeft
  const Forward = isAr ? ArrowLeft : ArrowRight
  const name = isAr ? project.nameAr || project.name : project.name
  const results = isAr ? project.resultsAr : project.results
  const services = isAr ? project.servicesAr : project.services
  // Work delivered from Amman for another company's product: we name our part
  // of it, not the whole product.
  const location = isAr ? project.locationAr || project.location : project.location
  const story = [
    { title: copy.overview, body: isAr ? project.overviewAr : project.overview },
    { title: copy.challenge, body: isAr ? project.challengeAr : project.challenge },
    { title: location ? copy.part : copy.solution, body: isAr ? project.solutionAr : project.solution },
  ].filter(item => item.body)

  // Arabic service names do not map to slugs, so link by position from the English list.
  const linkedServices = services
    .map((label, index) => ({ label, slug: serviceSlug(project.services[index]) }))
    .filter((item): item is { label: string; slug: string } => Boolean(item.slug))

  const all = await getCaseStudies()
  const position = all.findIndex(item => item.slug === slug)
  const next = all.length > 1 && position !== -1 ? all[(position + 1) % all.length] : null

  const imageAlt = caseStudyImageAlt(slug ?? '', project, locale)
  const liveHost = project.externalUrl ? hostOf(project.externalUrl) : null

  // CreativeWork about the client's brand, made by Nous, so a search for the
  // client (or "who built <client>") can connect the brand, its live site and
  // this page. Plus a breadcrumb trail for the search result.
  const path = `/work/${slug ?? ''}`
  const pageUrl = absolute(isAr ? arPath(path) : path)
  const jsonLd = jsonLdScript([
    {
      '@type': 'CreativeWork',
      '@id': `${pageUrl}#work`,
      name: caseStudyTitle(slug ?? '', project, locale),
      headline: caseStudyTitle(slug ?? '', project, locale),
      description: caseStudyDescription(project, locale),
      url: pageUrl,
      inLanguage: locale,
      ...(project.year && { dateCreated: project.year }),
      ...(project.imageUrl && !project.imageUrl.startsWith('data:') && { image: project.imageUrl }),
      thumbnailUrl: absolute(`/og/work/${locale}/${slug ?? ''}`),
      keywords: Array.from(new Set([...project.tags, ...project.tech])).join(', '),
      ...(location ? { contributor: { '@id': ORG_ID } } : { creator: { '@id': ORG_ID } }),
      publisher: { '@id': ORG_ID },
      about: {
        '@type': 'Brand',
        name: project.name,
        ...(project.nameAr && { alternateName: project.nameAr }),
        ...(project.externalUrl && { url: project.externalUrl, sameAs: [project.externalUrl] }),
      },
    },
    breadcrumbJsonLd([
      { name: BRAND[locale], path: isAr ? '/ar' : '/' },
      { name, path: isAr ? arPath(path) : path },
    ]),
  ])

  return (
    <article className="n-case" lang={locale} dir={isAr ? 'rtl' : 'ltr'}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <header className="n-container n-page-hero n-case__hero" data-reveal="copy">
        <Link href={`${prefix}/#works`} className="n-back pressable"><Back size={16} weight="regular" aria-hidden="true" />{copy.back}</Link>
        <div className="n-chips">{project.tags.map(tag => <span className="n-chip" key={tag}>{tag}</span>)}<span className="n-chip">{project.year}</span></div>
        <h1 className="n-h1">{name}</h1>
        <p className="n-lead">{isAr ? project.taglineAr : project.tagline}</p>
        {location && <p className="n-small n-case__where"><MapPin size={16} weight="regular" aria-hidden="true" />{location}</p>}
        {project.externalUrl && (
          <a href={project.externalUrl} target="_blank" rel="noopener noreferrer" className="n-btn n-btn--secondary">
            {copy.visit} {liveHost}<ArrowUpRight size={18} weight="regular" aria-hidden="true" />
          </a>
        )}
      </header>

      <div className="n-container">
        {/* The picture the visitor opened grows into this hero (no scroll reveal: it must be there to land on). */}
        <ViewTransition name={slug ? projectMorph(slug) : undefined} share={MORPH_CLASS} default="none">
          <figure className="n-case__media">
            {project.imageUrl
              ? <Image src={project.imageUrl} alt={imageAlt} fill priority sizes="(max-width: 1248px) 100vw, 1200px" />
              : <b aria-hidden="true">{name.charAt(0)}</b>}
          </figure>
        </ViewTransition>
      </div>

      {results.length > 0 && (
        <section className="n-section" aria-labelledby="case-results">
          <div className="n-container">
            <h2 id="case-results" className="n-h2 n-case__label" data-reveal="copy">{copy.results}</h2>
            <div className="n-case__results">
              {results.map((result, index) => (
                <div key={`${result.metric}-${index}`} className="n-card" data-kind={/\d/.test(result.value) ? undefined : 'text'} data-reveal="grid" style={{ ['--reveal-delay' as string]: `${index * 70}ms` }}>
                  <strong>{result.value}</strong>
                  <span className="n-h3">{result.metric}</span>
                  {result.note && <span className="n-small">{result.note}</span>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="n-section">
        <div className="n-container n-case__story">
          {story.map(item => (
            <section key={item.title} data-reveal="copy">
              <h2 className="n-h2">{item.title}</h2>
              <p className="n-lead">{item.body}</p>
            </section>
          ))}
        </div>
      </div>

      <section className="n-section" aria-label={copy.services}>
        <div className="n-container n-case__meta">
          {linkedServices.length > 0 && (
            <div data-reveal="copy">
              <h2 className="n-h3">{copy.services}</h2>
              <ul className="n-card n-case__services">
                {linkedServices.map(item => (
                  <li key={item.slug}>
                    <Link href={`${prefix}/services/${item.slug}`}>{item.label}<Forward size={18} weight="regular" aria-hidden="true" /></Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {project.tech.length > 0 && (
            <div data-reveal="copy" style={{ ['--reveal-delay' as string]: '80ms' }}>
              <h2 className="n-h3">{copy.tech}</h2>
              <div className="n-chips n-case__tech">{project.tech.map(item => <span className="n-chip" key={item}>{item}</span>)}</div>
            </div>
          )}
        </div>
      </section>

      {next && (
        <div className="n-section">
          <div className="n-container">
            <Link href={`${prefix}/work/${next.slug}`} className="n-card n-case__next" data-reveal="grid">
              <span className="n-case__next-copy">
                <span className="n-small">{copy.next}</span>
                <span className="n-h2">{isAr ? next.project.nameAr || next.project.name : next.project.name}</span>
                <span className="n-body">{isAr ? next.project.taglineAr : next.project.tagline}</span>
              </span>
              {/* P3: the next project's picture becomes the next page's hero. */}
              <ViewTransition name={projectMorph(next.slug)} share={MORPH_CLASS} default="none">
              <span className="n-case__next-img">
                {next.project.imageUrl ? <Image src={next.project.imageUrl} alt={caseStudyImageAlt(next.slug, next.project, locale)} fill sizes="(max-width: 900px) 100vw, 40vw" /> : <Forward size={40} weight="regular" aria-hidden="true" />}
              </span>
              </ViewTransition>
            </Link>
          </div>
        </div>
      )}

      <style>{`
        .n-case__hero { display: grid; gap: 20px; justify-items: start; padding-bottom: 48px; }
        .n-case__hero .n-h1 { max-width: 16ch; }
        .n-case__where { display: inline-flex; align-items: center; gap: 8px; margin: -8px 0 0; color: var(--n-muted); }
        .n-case__where svg { flex: 0 0 auto; color: var(--n-accent); }
        .n-case__media {
          position: relative; margin: 0; aspect-ratio: 16 / 9; overflow: hidden;
          border-radius: var(--n-r-md); background: var(--n-tint); box-shadow: var(--n-shadow);
          display: grid; place-items: center;
        }
        .n-case__media img { object-fit: cover; }
        .n-case__media b { font-family: var(--font-display); font-size: clamp(96px, 14vw, 180px); font-weight: 500; color: var(--n-accent); }
        .n-case__label { margin-bottom: 32px; }
        .n-case__results { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
        .n-case__results > div { display: grid; gap: 8px; align-content: end; min-height: 180px; padding: 24px; }
        .n-case__results strong { font-family: var(--font-display); font-size: clamp(40px, 4.4vw, 60px); font-weight: 500; line-height: 1; letter-spacing: -.04em; color: var(--n-accent); }
        [dir="rtl"] .n-case__results strong { font-family: var(--font-display-ar); letter-spacing: 0; }
        /* A word ("Custom") would shout at number size; it sits a step smaller. */
        .n-case__results [data-kind="text"] strong { font-size: clamp(30px, 3vw, 40px); letter-spacing: -.03em; }
        .n-case__story { display: grid; gap: 72px; max-width: calc(760px + var(--n-gutter) * 2); }
        .n-case__story section { display: grid; gap: 16px; }
        .n-case__story .n-lead { max-width: 65ch; white-space: pre-line; }
        .n-case__meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 48px; align-items: start; }
        .n-case__meta .n-h3 { margin-bottom: 16px; }
        .n-case__services { list-style: none; margin: 0; padding: 0 20px; }
        .n-case__services li + li { border-top: 1px solid var(--n-line); }
        .n-case__services a { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 60px; font-size: 16px; font-weight: 500; color: var(--n-ink); }
        .n-case__services svg { color: var(--n-accent); transition: transform var(--motion-ui) var(--ease-out); }
        .n-case__next { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, .8fr); overflow: hidden; transition: box-shadow var(--motion-ui) ease, transform var(--motion-ui) var(--ease-out); }
        .n-case__next-copy { display: grid; gap: 12px; align-content: center; padding: 40px; }
        .n-case__next-img { position: relative; min-height: 240px; background: var(--n-tint); display: grid; place-items: center; color: var(--n-accent); }
        .n-case__next-img img { object-fit: cover; }
        @media (hover: hover) and (pointer: fine) {
          .n-case__services a:hover svg { transform: translateX(3px); }
          [dir="rtl"] .n-case__services a:hover svg { transform: translateX(-3px); }
          .n-case__next:hover { transform: translateY(-3px); box-shadow: var(--n-shadow); }
        }
        @media (max-width: 900px) {
          .n-case__hero { padding-bottom: 32px; }
          .n-case__media { aspect-ratio: 4 / 3; }
          .n-case__story { gap: 48px; }
          .n-case__meta, .n-case__next { grid-template-columns: 1fr; gap: 40px; }
          .n-case__next { gap: 0; }
          .n-case__next-copy { padding: 28px 24px; }
          .n-case__next-img { min-height: 200px; }
        }
        @media (max-width: 640px) {
          .n-case__label { margin-bottom: 20px; }
          .n-case__results { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          .n-case__results > div { min-height: 0; padding: 18px; gap: 6px; align-content: start; }
          .n-case__results > div:last-child:nth-child(odd) { grid-column: 1 / -1; }
          .n-case__results strong { font-size: clamp(28px, 8vw, 40px); }
          .n-case__results [data-kind="text"] strong { font-size: 24px; }
          .n-case__results .n-h3 { font-size: 16px; }
        }
      `}</style>
    </article>
  )
}

function hostOf(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}
