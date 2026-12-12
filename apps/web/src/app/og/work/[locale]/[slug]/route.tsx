// Per-project share card: /og/work/en/stitched and /og/work/ar/stitched.
// Shows the client's name, its domain and the project tagline, so a shared
// case-study link looks like that project, not like every other page.
import { notFound } from 'next/navigation'
import { renderOgCard } from '@/lib/og-card'
import { getCaseStudy, getCaseStudySlugs } from '@/lib/case-studies'
import { caseStudyName } from '@/lib/case-study-seo'
import type { Locale } from '@/i18n/config'

export const revalidate = 3600

export async function generateStaticParams() {
  const slugs = await getCaseStudySlugs()
  return (['en', 'ar'] as const).flatMap(locale => slugs.map(slug => ({ locale, slug })))
}

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: raw, slug } = await params
  if (raw !== 'en' && raw !== 'ar') notFound()
  const locale = raw as Locale
  const project = await getCaseStudy(slug)
  if (!project) notFound()

  const isAr = locale === 'ar'
  const host = project.externalUrl ? new URL(project.externalUrl).hostname.replace(/^www\./, '') : 'nous.qa'
  return renderOgCard({
    locale,
    eyebrow: `${isAr ? 'دراسة حالة' : 'Case study'}  |  ${host}`,
    title: caseStudyName(project, locale),
    subtitle: isAr ? project.taglineAr || project.tagline : project.tagline,
    footer: isAr ? 'من تصميم وتطوير نوس' : 'Designed and built by Nous',
  })
}
