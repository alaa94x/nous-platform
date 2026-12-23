import type { Metadata, Viewport } from 'next'
import HomeExperience from '@/sections/home/HomeExperience'
import { getHomePageData } from '@/lib/home-data'

export const revalidate = 60
export const viewport: Viewport = { themeColor: '#0B0819' }

// The new home design, to be looked at before it is switched on. Not for search engines.
export const metadata: Metadata = { title: { absolute: 'Nous' }, robots: { index: false, follow: false } }

export default async function ArabicPreviewHome() {
  const data = await getHomePageData()
  return <HomeExperience locale="ar" data={data} design="world" />
}
