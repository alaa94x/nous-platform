import type { Metadata, Viewport } from 'next'
import HomeExperience from '@/sections/home/HomeExperience'
import { getHomePageData } from '@/lib/home-data'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 60

// The homepage is light; match the browser chrome to the page.
export const viewport: Viewport = { themeColor: '#E4F5D4' }

export const metadata: Metadata = buildMetadata({
  locale: 'ar',
  path: '/',
  rawTitle: true,
  title: 'نوس | شركة تطوير ذكاء اصطناعي ومواقع وتطبيقات في قطر',
  description: 'تصمم نوس وتبني أنظمة الذكاء الاصطناعي والمواقع وتطبيقات الجوال ومتاجر Shopify بالعربية والإنجليزية، من الدوحة، قطر.',
  imageAlt: 'نوس: نُحدّث الآلة بلغتها، ونكتب للناس بلغتهم.',
})

export default async function ArabicHomePage() {
  const data = await getHomePageData()
  return <HomeExperience locale="ar" data={data} />
}
