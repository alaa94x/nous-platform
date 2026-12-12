// Search titles for case studies. "Stitched, Case Study" matches nobody's
// search; "Stitched: Shopify Store for a Doha Abaya Brand" matches people
// looking for the brand, for Shopify work in Qatar, and for who built it.
// Projects added in the admin without an entry here fall back to
// "<name>: <tagline>".
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import type { CaseStudyProject } from '@/lib/case-studies'
import { buildMetadata } from '@/lib/seo'

interface CaseStudySeo {
  title: { en: string; ar: string }
  /** What the project image shows, for alt text and image search. */
  imageAlt: { en: string; ar: string }
}

export const CASE_STUDY_SEO: Record<string, CaseStudySeo> = {
  stitched: {
    title: {
      en: 'Stitched: Shopify Store for a Doha Abaya Brand',
      ar: 'ستيتشد: متجر Shopify لعلامة عبايات في الدوحة',
    },
    imageAlt: {
      en: 'Stitched abaya online store on Shopify, designed and built by Nous',
      ar: 'متجر ستيتشد للعبايات على Shopify، من تصميم وتطوير نوس',
    },
  },
  'elite-collections': {
    title: {
      en: 'Elite Collection: Bilingual Website for a Qatari Shoe Brand',
      ar: 'إيليت كولكشن: موقع بلغتين لعلامة أحذية قطرية',
    },
    imageAlt: {
      en: 'Elite Collection footwear website in Arabic and English, designed and built by Nous',
      ar: 'موقع إيليت كولكشن للأحذية بالعربية والإنجليزية، من تصميم وتطوير نوس',
    },
  },
  'the-seventh-sense': {
    title: {
      en: 'The Seventh Sense: Bilingual Shopify Store for Qatari Body Care',
      ar: 'الحاسة السابعة: متجر Shopify بلغتين لعلامة عناية قطرية',
    },
    imageAlt: {
      en: 'The Seventh Sense body care store on Shopify in Arabic and English, designed and built by Nous',
      ar: 'متجر الحاسة السابعة للعناية بالجسم على Shopify بالعربية والإنجليزية، من تصميم وتطوير نوس',
    },
  },
}

export function caseStudyName(project: CaseStudyProject, locale: Locale) {
  return locale === 'ar' ? project.nameAr || project.name : project.name
}

export function caseStudyTitle(slug: string, project: CaseStudyProject, locale: Locale) {
  const known = CASE_STUDY_SEO[slug]?.title[locale]
  if (known) return known
  const tagline = (locale === 'ar' ? project.taglineAr : project.tagline).replace(/[.。]$/, '')
  return tagline ? `${caseStudyName(project, locale)}: ${tagline}` : caseStudyName(project, locale)
}

export function caseStudyImageAlt(slug: string, project: CaseStudyProject, locale: Locale) {
  return CASE_STUDY_SEO[slug]?.imageAlt[locale]
    ?? (locale === 'ar'
      ? `${caseStudyName(project, locale)}، من تصميم وتطوير نوس`
      : `${project.name}, designed and built by Nous`)
}

export function caseStudyDescription(project: CaseStudyProject, locale: Locale) {
  return locale === 'ar'
    ? project.overviewAr || project.taglineAr
    : project.overview || project.tagline
}

export function caseStudyMetadata(slug: string, project: CaseStudyProject, locale: Locale): Metadata {
  return buildMetadata({
    locale,
    path: `/work/${slug}`,
    title: caseStudyTitle(slug, project, locale),
    description: caseStudyDescription(project, locale),
    image: `/og/work/${locale}/${slug}`,
    imageAlt: caseStudyImageAlt(slug, project, locale),
    type: 'article',
  })
}
