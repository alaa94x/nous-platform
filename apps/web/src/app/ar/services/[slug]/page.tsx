import InnerShell from '@/components/layout/InnerShell'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ServicePage from '@/sections/service/ServicePage'
import { ARABIC_SERVICES } from '@/lib/service-content-ar'

export const revalidate = 60

export function generateStaticParams() {
  return Object.keys(ARABIC_SERVICES).map(slug => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const service = ARABIC_SERVICES[slug]
  if (!service) return { title: 'الخدمة' }
  return {
    title: service.name, description: service.description,
    alternates: { canonical: `/ar/services/${slug}`, languages: { en: `/services/${slug}`, ar: `/ar/services/${slug}`, 'x-default': `/services/${slug}` } },
    openGraph: { title: `${service.name} | نوس`, description: service.description, url: `/ar/services/${slug}`, locale: 'ar_AR', alternateLocale: ['en_US'], images: ['/opengraph-image'] },
  }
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
