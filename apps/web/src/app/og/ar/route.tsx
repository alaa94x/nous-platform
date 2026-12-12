// Arabic brand share card, at a stable URL (/og/ar). File-convention
// opengraph-image files inside route groups get hashed URLs, which the
// twitter:image tag and the sitemap cannot point at reliably.
import { renderOgCard } from '@/lib/og-card'

export const dynamic = 'force-static'

export function GET() {
  return renderOgCard({
    locale: 'ar',
    eyebrow: 'ذكاء اصطناعي · مواقع · تطبيقات · Shopify',
    title: 'نُحدّث الآلة بلغتها، ونكتب للناس بلغتهم.',
    subtitle: 'منتجات رقمية بالعربية والإنجليزية، من الدوحة.',
    footer: 'nous.qa',
  })
}
