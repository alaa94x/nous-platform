import InnerShell from '@/components/layout/InnerShell'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ServicePage from '@/sections/service/ServicePage'
import { ARABIC_SERVICES } from '@/lib/service-content-ar'
import { SERVICE_SEO, serviceMetadata } from '@/lib/service-seo'

export const revalidate = 60

export function generateStaticParams() {
  return Object.keys(ARABIC_SERVICES).map(slug => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  if (!ARABIC_SERVICES[slug] || !SERVICE_SEO[slug]) return { title: 'الخدمة' }
  return serviceMetadata(slug, 'ar')
}

export default async function ArabicServiceRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const service = ARABIC_SERVICES[slug]
  if (!service) notFound()
  return (
    <InnerShell locale="ar">
      <ServicePage service={service} locale="ar" />
    </InnerShell>
  )
}
