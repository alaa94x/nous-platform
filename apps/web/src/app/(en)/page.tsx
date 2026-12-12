import type { Metadata, Viewport } from 'next'
import HomeExperience from '@/sections/home/HomeExperience'
import { getHomePageData } from '@/lib/home-data'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 60

// The homepage is light; match the browser chrome to the page.
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#F5F3FF' }, { media: '(prefers-color-scheme: dark)', color: '#0B0819' }] }

export const metadata: Metadata = buildMetadata({
  locale: 'en',
  path: '/',
  rawTitle: true,
  title: 'Nous | AI, Web & App Development Company in Qatar',
  description: 'Nous designs and builds AI systems, websites, mobile apps and Shopify stores in Arabic and English, from Doha, Qatar.',
  imageAlt: 'Nous: Fluent in machine. Written for humans.',
})

export default async function HomePage() {
  const data = await getHomePageData()
  return <HomeExperience locale="en" data={data} />
}
