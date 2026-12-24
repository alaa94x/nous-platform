import type { Metadata, Viewport } from 'next'
import '../globals.css'
import RootDocument from '@/components/RootDocument'
import { SITE_URL } from '@/lib/seo'

// English root layout. Arabic routes live under app/(ar) with their own root
// layout, so each language ships the correct <html lang dir> from the server.
// Every page sets its own canonical and hreflang through lib/seo.ts.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  manifest: '/manifest.json',
  title: {
    default: 'Nous | AI, Web & App Development Company in Qatar',
    template: '%s | Nous',
  },
  description:
    'Nous designs and builds AI systems, websites, mobile apps and Shopify stores in Arabic and English, from Doha, Qatar.',
  authors: [{ name: 'Nous', url: SITE_URL }],
  robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  // ?v= makes browsers drop the icon they already hold.
  icons: {
    icon: [
      { url: '/icons/favicon.svg?v=2', type: 'image/svg+xml', sizes: 'any' },
      { url: '/icons/icon-192.png?v=2', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/icons/icon-192.png?v=2',
    apple: '/icons/apple-touch-icon.png?v=2',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0B0819',
}

export default function EnglishRootLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument locale="en">{children}</RootDocument>
}
