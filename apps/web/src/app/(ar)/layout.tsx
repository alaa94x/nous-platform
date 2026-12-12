import type { Metadata, Viewport } from 'next'
import '../globals.css'
import RootDocument from '@/components/RootDocument'
import { SITE_URL } from '@/lib/seo'

// Arabic root layout: serves <html lang="ar" dir="rtl"> for every /ar route.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  manifest: '/manifest.json',
  title: {
    default: 'نوس | شركة تطوير ذكاء اصطناعي ومواقع وتطبيقات في قطر',
    template: '%s | نوس',
  },
  description:
    'تصمم نوس وتبني أنظمة الذكاء الاصطناعي والمواقع وتطبيقات الجوال ومتاجر Shopify بالعربية والإنجليزية، من الدوحة، قطر.',
  authors: [{ name: 'نوس', url: SITE_URL }],
  robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#F5F3FF' }, { media: '(prefers-color-scheme: dark)', color: '#0B0819' }],
}

export default function ArabicRootLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument locale="ar">{children}</RootDocument>
}
