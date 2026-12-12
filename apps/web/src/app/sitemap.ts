import type { MetadataRoute } from 'next'
import { getCaseStudies } from '@/lib/case-studies'
import { SERVICE_SEO } from '@/lib/service-seo'
import { absolute, arPath } from '@/lib/seo'

// Bump when page copy changes. A real date lets Google trust lastmod; a
// lastmod of "now" on every request teaches it to ignore the field.
const CONTENT_UPDATED = new Date('2026-12-12')

type Entry = MetadataRoute.Sitemap[number]

// Every page is listed in both languages, and each entry names its twin so
// Google pairs /work/x with /ar/work/x even before it crawls the HTML.
function pair(path: string, priority: number, changeFrequency: Entry['changeFrequency'], images?: string[]): Entry[] {
  const languages = { en: absolute(path), ar: absolute(arPath(path)), 'x-default': absolute(path) }
  return [path, arPath(path)].map(url => ({
    url: absolute(url),
    lastModified: CONTENT_UPDATED,
    changeFrequency,
    priority,
    alternates: { languages },
    ...(images && { images }),
  }))
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const caseStudies = await getCaseStudies()

  return [
    ...pair('/', 1, 'weekly'),
    ...Object.keys(SERVICE_SEO).flatMap(slug => pair(`/services/${slug}`, 0.9, 'monthly')),
    // Case studies come from the projects table (seed fallback), so work
    // published in the admin appears here automatically. The project
    // screenshot is listed so it can surface in image search.
    ...caseStudies.flatMap(({ slug, project }) => pair(
      `/work/${slug}`, 0.8, 'monthly',
      project.imageUrl?.startsWith('http') ? [project.imageUrl] : undefined,
    )),
    ...pair('/contact', 0.6, 'yearly'),
  ]
}
