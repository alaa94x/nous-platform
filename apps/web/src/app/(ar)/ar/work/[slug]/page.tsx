import InnerShell from '@/components/layout/InnerShell'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CaseStudyPage from '@/sections/work/CaseStudyPage'
import { getCaseStudy, getCaseStudySlugs } from '@/lib/case-studies'
import { caseStudyMetadata } from '@/lib/case-study-seo'

export const revalidate = 60

export async function generateStaticParams() {
  return (await getCaseStudySlugs()).map(slug => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const project = await getCaseStudy(slug)
  if (!project) return { title: 'دراسة حالة' }
  return caseStudyMetadata(slug, project, 'ar')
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
