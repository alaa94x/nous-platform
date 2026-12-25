// The <html> document shared by the English and Arabic root layouts
// (app/(en)/layout.tsx and app/(ar)/layout.tsx). Each layout passes its own
// locale so the server HTML already carries the right lang and dir: search
// engines read Arabic pages as Arabic without waiting for JavaScript.
import type { ReactNode } from 'react'
import { Alexandria, IBM_Plex_Sans_Arabic, Instrument_Sans, Noto_Kufi_Arabic, Space_Mono } from 'next/font/google'
import AnalyticsInit from '@/components/analytics/AnalyticsInit'
import WebVitals from '@/components/WebVitals'
import { ORG_ID, SITE_URL } from '@/lib/seo'
import type { Locale } from '@/i18n/config'

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument-sans',
  display: 'swap',
  style: ['normal', 'italic'],
})

const spaceMono = Space_Mono({
  subsets: ['latin'],
  variable: '--font-space-mono',
  display: 'swap',
  weight: ['400', '700'],
  style: ['normal', 'italic'],
})

const alexandria = Alexandria({
  subsets: ['arabic', 'latin'],
  variable: '--font-alexandria',
  display: 'swap',
})

// Geometric Kufi: the Arabic counterpart of Space Mono, for the hero headline.
const kufi = Noto_Kufi_Arabic({
  subsets: ['arabic'],
  variable: '--font-kufi',
  display: 'swap',
  weight: ['400'],
})

// Highly readable Arabic body face; Alexandria carries the display voice.
const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  variable: '--font-ibm-arabic',
  display: 'swap',
  weight: ['400', '700'],
})

const SERVICES = [
  ['Artificial Intelligence Development', 'تطوير الذكاء الاصطناعي', 'ai', 'LLMs, RAG, AI agents and Arabic NLP: custom AI systems built around your business.'],
  ['Full-Stack Web Development', 'تطوير المواقع والمنصات', 'full-stack', 'React, Next.js, Node.js and PostgreSQL: end-to-end web applications and APIs.'],
  ['Mobile App Development', 'تطوير تطبيقات الجوال', 'mobile', 'React Native, Swift, Flutter and Kotlin: iOS and Android apps.'],
  ['E-Commerce and Shopify Development', 'تصميم المتاجر الإلكترونية وShopify', 'ecommerce', 'Shopify, headless commerce and local payments: online stores in Arabic and English.'],
  ['Cloud Infrastructure', 'البنية السحابية', 'cloud', 'AWS, GCP, Docker, Kubernetes and CI/CD: scalable cloud architecture and DevOps.'],
  ['UI/UX Design and Motion', 'تصميم الواجهات والحركة', 'design', 'Figma, Framer and GSAP: interface, brand and motion design.'],
] as const

// Sitewide only: this describes the business itself, so it is valid on every
// page. Page-specific structured data belongs on the page that shows it.
const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': ['Organization', 'ProfessionalService'],
  '@id': ORG_ID,
  name: 'Nous LLC',
  alternateName: ['نوس', 'Nous', 'Nous QA', 'nous.qa'],
  url: SITE_URL,
  // Google wants a raster logo of at least 112px for the knowledge panel.
  logo: { '@type': 'ImageObject', url: `${SITE_URL}/icons/icon-512.png`, width: 512, height: 512 },
  image: `${SITE_URL}/opengraph-image`,
  description: 'Nous is a software development and technology company in Doha, Qatar. We build custom web platforms, mobile apps, e-commerce, AI systems, and cloud infrastructure.',
  telephone: '+97477484004',
  email: 'we@nous.qa',
  address: { '@type': 'PostalAddress', streetAddress: 'Office No. 4, Floor 9, QFC Tower 1', addressLocality: 'Doha', addressRegion: 'Doha', addressCountry: 'QA' },
  geo: { '@type': 'GeoCoordinates', latitude: 25.2854, longitude: 51.531 },
  areaServed: [
    { '@type': 'Country', name: 'Qatar' },
    { '@type': 'Country', name: 'Saudi Arabia' },
    { '@type': 'Country', name: 'United Arab Emirates' },
    { '@type': 'Country', name: 'Kuwait' },
    { '@type': 'Country', name: 'Bahrain' },
    { '@type': 'Country', name: 'Oman' },
  ],
  knowsLanguage: ['en', 'ar'],
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
    opens: '09:00',
    closes: '18:00',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer service',
    telephone: '+97477484004',
    email: 'we@nous.qa',
    availableLanguage: ['English', 'Arabic'],
  },
  // Add the Google Business Profile, Behance and Clutch URLs here once they exist.
  sameAs: [
    'https://www.linkedin.com/company/nous-qa',
    'https://www.instagram.com/nous.qa',
  ],
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Technology Services',
    itemListElement: SERVICES.map(([name, nameAr, slug, description]) => ({
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Service',
        name,
        alternateName: nameAr,
        description,
        url: `${SITE_URL}/services/${slug}`,
      },
    })),
  },
}

const SERVICE_WORKER_SCRIPT = process.env.NODE_ENV === 'production' ? `
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () =>
      navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .then(registration => registration.update())
        .catch(() => {})
    )
  }
` : `
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(registrations =>
      Promise.all(registrations.map(registration => registration.unregister()))
    ).catch(() => {})
  }
  if ('caches' in window) {
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key.startsWith('nous-')).map(key => caches.delete(key)))
    ).catch(() => {})
  }
`

// Runs before first paint so the page never flashes the wrong theme.
// Dark unless the visitor picked light with the header switch. Kept tiny and inline.
const THEME_SCRIPT = `try{if(localStorage.getItem('nous-theme')==='light'){document.documentElement.dataset.theme='light';document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute('content','#F5F3FF')})})}}catch(e){}`

// Also before first paint: a visitor who paused motion gets the "reduce motion" answer
// from every script on the page (components/nav/MotionToggle.tsx).
const MOTION_SCRIPT = `try{if(localStorage.getItem('nous-motion')==='paused'){document.documentElement.setAttribute('data-motion-paused','');var mm=window.matchMedia.bind(window);window.matchMedia=function(q){return mm(q.indexOf('prefers-reduced-motion')<0?q:q.indexOf('no-preference')<0?'all':'not all')}}}catch(e){}`

export default function RootDocument({ locale, children }: { locale: Locale; children: ReactNode }) {
  const isAr = locale === 'ar'
  return (
    <html
      lang={locale}
      dir={isAr ? 'rtl' : 'ltr'}
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${instrumentSans.variable} ${alexandria.variable} ${spaceMono.variable} ${ibmPlexArabic.variable} ${kufi.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, '\\u003c') }}
        />
        {/* Development bundles use transient asset names. Never let a service
            worker cache them, otherwise a phone can receive cached HTML whose
            CSS and JavaScript no longer exist after the next rebuild. */}
        <script dangerouslySetInnerHTML={{ __html: SERVICE_WORKER_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>
        <a href="#main-content" className="skip-link">{isAr ? 'تخطَّ إلى المحتوى' : 'Skip to content'}</a>
        <AnalyticsInit />
        <WebVitals />
        <div className="page-wrap" suppressHydrationWarning>{children}</div>
      </body>
    </html>
  )
}
