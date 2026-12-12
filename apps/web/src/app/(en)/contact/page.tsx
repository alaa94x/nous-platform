import type { Metadata } from 'next'
import ContactRoute from '@/sections/contact/ContactRoute'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 60

export const metadata: Metadata = buildMetadata({
  locale: 'en',
  path: '/contact',
  title: 'Start a Project',
  description: 'Tell us what you are building: AI, a website, a mobile app or a Shopify store. We reply to every inquiry within 24 hours.',
})

export default function Contact() {
  return <ContactRoute locale="en" />
}
