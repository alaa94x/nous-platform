import { OG_SIZE, renderOgCard } from '@/lib/og-card'

export const alt = 'Nous: AI, web and app development company in Qatar'
export const size = OG_SIZE
export const contentType = 'image/png'

export default function OGImage() {
  return renderOgCard({
    locale: 'en',
    eyebrow: 'AI · Websites · Apps · Shopify',
    title: 'Fluent in machine. Written for humans.',
    subtitle: 'Arabic and English digital products, built in Doha.',
    footer: 'nous.qa',
  })
}
