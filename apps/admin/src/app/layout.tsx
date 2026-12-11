import type { Metadata } from 'next'
import { Alexandria, IBM_Plex_Sans_Arabic, Instrument_Sans } from 'next/font/google'
import './globals.css'

// Same type as nous.qa so the admin feels like the same brand.
const instrumentSans = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument-sans', display: 'swap' })
const alexandria = Alexandria({ subsets: ['arabic', 'latin'], variable: '--font-alexandria', display: 'swap' })
const ibmPlexArabic = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], variable: '--font-ibm-arabic', display: 'swap', weight: ['400', '500', '700'] })

export const metadata: Metadata = {
  title: 'Nous Admin',
  description: 'Nous internal admin portal',
  robots: { index: false, follow: false },
  icons: {
    icon: '/admin.svg',
    shortcut: '/admin.svg',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${instrumentSans.variable} ${alexandria.variable} ${ibmPlexArabic.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
