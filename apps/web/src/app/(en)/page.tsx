import type { Metadata, Viewport } from 'next'
import HomeExperience from '@/sections/home/HomeExperience'
import { getHomePageData } from '@/lib/home-data'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 60

// The homepage is light; match the browser chrome to the page.
export const viewport: Viewport = { themeColor: '#0B0819' }

export const metadata: Metadata = buildMetadata({
  locale: 'en',
  path: '/',
  rawTitle: true,
  title: 'Nous | Software, AI, Web & App Development Company in Qatar',
  description: 'Nous is a software development and technology company in Doha, Qatar. We build custom web platforms, mobile apps, e-commerce, AI systems, and cloud infrastructure.',
  imageAlt: 'Nous: Fluent in machine. Written for humans.',
})

export default async function HomePage() {
  const data = await getHomePageData()
  return <HomeExperience locale="en" data={data} />
}
