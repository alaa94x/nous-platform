import type { Metadata } from 'next'
import ContactRoute from '@/sections/contact/ContactRoute'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 60

export const metadata: Metadata = buildMetadata({
  locale: 'ar',
  path: '/contact',
  title: 'ابدأ مشروعك',
  description: 'أخبرنا عما تريد بناءه: ذكاء اصطناعي أو موقع أو تطبيق جوال أو متجر Shopify. نرد على كل استفسار خلال 24 ساعة.',
})

export default function ArabicContact() {
  return <ContactRoute locale="ar" />
}
