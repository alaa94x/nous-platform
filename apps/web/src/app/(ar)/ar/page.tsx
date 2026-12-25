import type { Metadata, Viewport } from 'next'
import HomeExperience from '@/sections/home/HomeExperience'
import { getHomePageData } from '@/lib/home-data'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 60

// The homepage is light; match the browser chrome to the page.
export const viewport: Viewport = { themeColor: '#0B0819' }

export const metadata: Metadata = buildMetadata({
  locale: 'ar',
  path: '/',
  rawTitle: true,
  title: 'نوس | شركة برمجة وتطوير مواقع وتطبيقات وذكاء اصطناعي في قطر',
  description: 'نوس (Nous) شركة برمجة وحلول تقنية في الدوحة، قطر. نبني مواقع الويب، تطبيقات الجوال، المتاجر الإلكترونية، أنظمة الذكاء الاصطناعي، والبنية السحابية للشركات.',
  imageAlt: 'نوس: نُحدّث الآلة بلغتها، ونكتب للناس بلغتهم.',
})

export default async function ArabicHomePage() {
  const data = await getHomePageData()
  return <HomeExperience locale="ar" data={data} />
}
