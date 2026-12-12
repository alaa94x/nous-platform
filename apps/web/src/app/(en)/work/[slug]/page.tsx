import InnerShell from '@/components/layout/InnerShell'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CaseStudyPage from '@/sections/work/CaseStudyPage'
import { getCaseStudy, getCaseStudySlugs } from '@/lib/case-studies'
import { caseStudyMetadata } from '@/lib/case-study-seo'

export const revalidate = 60

export async function generateStaticParams() {
  const slugs = await getCaseStudySlugs()
  return slugs.map(slug => ({ slug }))
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params
  const project = await getCaseStudy(slug)
  if (!project) return { title: 'Case Study' }
  return caseStudyMetadata(slug, project, 'en')
}

export default async function WorkCaseStudy(
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const project = await getCaseStudy(slug)
  if (!project) notFound()

  return (
    <InnerShell>
      <CaseStudyPage project={project} slug={slug} />
    </InnerShell>
  )
}
