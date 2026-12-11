import InnerShell from '@/components/layout/InnerShell'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CaseStudyPage from '@/sections/work/CaseStudyPage'
import { getCaseStudy, getCaseStudySlugs } from '@/lib/case-studies'

export const revalidate = 60

export async function generateStaticParams() {
  return (await getCaseStudySlugs()).map(slug => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const project = await getCaseStudy(slug)
  if (!project) return { title: 'دراسة حالة' }
  const title = `${project.nameAr || project.name}، دراسة حالة`
  const description = project.overviewAr || project.taglineAr
  return {
    title,
    description,
    alternates: {
      canonical: `/ar/work/${slug}`,
      languages: { en: `/work/${slug}`, ar: `/ar/work/${slug}`, 'x-default': `/work/${slug}` },
    },
    openGraph: { title: `${title} | نوس`, description, url: `/ar/work/${slug}`, locale: 'ar_AR', alternateLocale: ['en_US'], type: 'article', images: ['/opengraph-image'] },
  }
}

export default async function ArabicWorkCaseStudy({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = await getCaseStudy(slug)
  if (!project) notFound()

  return (
    <InnerShell locale="ar">
      <CaseStudyPage project={project} slug={slug} locale="ar" />
    </InnerShell>
  )
}
