import type { Viewport } from 'next'
import HomeExperience from '@/sections/home/HomeExperience'
import { getHomePageData } from '@/lib/home-data'

export const revalidate = 60

// The homepage is light; match the browser chrome to the page.
export const viewport: Viewport = { themeColor: '#E4F5D4' }

export default async function HomePage() {
  const data = await getHomePageData()
  return <HomeExperience locale="en" data={data} />
}
