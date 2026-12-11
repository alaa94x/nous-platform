import type { Metadata, Viewport } from 'next'
import HomeExperience from '@/sections/home/HomeExperience'
import { getHomePageData } from '@/lib/home-data'

export const revalidate = 60

// The homepage is light; match the browser chrome to the page.
export const viewport: Viewport = { themeColor: '#E4F5D4' }

export const metadata: Metadata = {
  // Absolute: the root template would append "| Nous" a second time.
  title: { absolute: 'نوس | استوديو تطوير الذكاء الاصطناعي والمواقع والتطبيقات' },
  description: 'تصمم نوس وتبني أنظمة الذكاء الاصطناعي والمنصات الرقمية وتطبيقات الجوال والمتاجر الإلكترونية، بالعربية والإنجليزية، لفرق في كل مكان.',
  alternates: {
    canonical: '/ar',
    languages: { en: '/', ar: '/ar', 'x-default': '/' },
  },
  openGraph: {
    locale: 'ar_AR',
    alternateLocale: ['en_US'],
    title: 'نوس | استوديو تطوير الذكاء الاصطناعي والمواقع والتطبيقات',
    description: 'نُحدّث الآلة بلغتها، ونكتب للناس بلغتهم.',
    url: '/ar',
  },
}

export default async function ArabicHomePage() {
  const data = await getHomePageData()
  return <HomeExperience locale="ar" data={data} />
}
