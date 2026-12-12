// One place for per-page metadata, so every route gets the same complete set:
// canonical, a single matching hreflang trio, Open Graph and Twitter in the
// page's own language, and a share image. Arabic pages never inherit English
// share text, and English pages always point at their Arabic twin.
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'

export const SITE_URL = 'https://nous.qa'
export const ORG_ID = `${SITE_URL}/#organization`

export const BRAND = { en: 'Nous', ar: 'نوس' } as const

/** `/work/x` -> `/ar/work/x`, `/` -> `/ar`. Paths are always the English form. */
export function arPath(path: string) {
  return path === '/' ? '/ar' : `/ar${path}`
}

export function absolute(path: string) {
  return path === '/' ? SITE_URL : `${SITE_URL}${path}`
}

/** Canonical + one en/ar/x-default set, both pointing at the twin of `path`. */
export function localeAlternates(path: string, locale: Locale): Metadata['alternates'] {
  const en = absolute(path)
  const ar = absolute(arPath(path))
  return {
    canonical: locale === 'ar' ? ar : en,
    languages: { en, ar, 'x-default': en },
  }
}

interface BuildMetadataInput {
  locale: Locale
  /** English path of the page, e.g. `/work/stitched`. */
  path: string
  /** Page title without the brand; the brand suffix is added here. */
  title: string
  description: string
  /** Absolute or root-relative share image. Defaults to the locale's brand card. */
  image?: string
  imageAlt?: string
  type?: 'website' | 'article'
  /** Use the title as-is (the homepage already carries the brand). */
  rawTitle?: boolean
}

export function buildMetadata({
  locale, path, title, description, image, imageAlt, type = 'website', rawTitle = false,
}: BuildMetadataInput): Metadata {
  const isAr = locale === 'ar'
  const brand = BRAND[locale]
  const fullTitle = rawTitle ? title : `${title} | ${brand}`
  const shareImage = image ?? (isAr ? '/og/ar' : '/opengraph-image')
  const url = absolute(isAr ? arPath(path) : path)
  const images = [{ url: shareImage, width: 1200, height: 630, alt: imageAlt ?? fullTitle }]

  return {
    // Absolute so the layout template never appends a second brand.
    title: { absolute: fullTitle },
    description,
    alternates: localeAlternates(path, locale),
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: brand,
      locale: isAr ? 'ar_AR' : 'en_US',
      alternateLocale: [isAr ? 'en_US' : 'ar_AR'],
      type,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [shareImage],
    },
  }
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  }
}

export function faqJsonLd(faq: Array<{ q: string; a: string }>, locale: Locale) {
  return {
    '@type': 'FAQPage',
    inLanguage: locale,
    mainEntity: faq.map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }
}

/** Serialises a JSON-LD graph; `<` is escaped so copy can never close the script tag. */
export function jsonLdScript(graph: object[]) {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
}
