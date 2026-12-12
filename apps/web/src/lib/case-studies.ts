// Case-study data layer. Reads the /work/[slug] content from the `projects`
// table (see migration 009) and maps a DB row to the shape CaseStudyPage
// renders. A seed of the three launch case studies is kept here so the pages
// still render if the migration has not been applied yet or Supabase is
// unreachable — the same seed-fallback pattern used elsewhere in the app.

export interface ResultMetric {
  metric: string
  value:  string
  note:   string
}

export interface CaseStudyProject {
  name:        string
  nameAr:      string
  tagline:     string
  taglineAr:   string
  year:        string
  tags:        string[]
  externalUrl: string | null
  services:    string[]
  servicesAr:  string[]
  overview:    string
  overviewAr:  string
  challenge:   string
  challengeAr: string
  solution:    string
  solutionAr:  string
  results:     ResultMetric[]
  resultsAr:   ResultMetric[]
  tech:        string[]
  imageUrl:    string | null
}

// ── Seed fallback (mirrors the original hardcoded pages) ──────────────────────

const SEED: Record<string, CaseStudyProject> = {
  'stitched': {
    name: 'Stitched',
    nameAr: 'ستيتشد',
    tagline: 'A Shopify store for a Doha abaya label.',
    taglineAr: 'متجر Shopify لعلامة عبايات من الدوحة.',
    year: '2024',
    tags: ['E-Commerce', 'Shopify', 'Fashion'],
    externalUrl: 'https://stitched.qa',
    services: ['E-Commerce Solutions', 'Design & Motion'],
    servicesAr: ['حلول التجارة الإلكترونية', 'التصميم والحركة'],
    overview:
      'Stitched is a Doha label making modest abayas and kaftans, released in seasonal edits for Ramadan, Eid and winter. Nous designed and built its online store on Shopify.',
    overviewAr: 'ستيتشد علامة من الدوحة تصمم العبايات والقفاطين المحتشمة، وتطرحها في مجموعات موسمية لرمضان والعيد والشتاء. صممت نوس وبنت متجرها الإلكتروني على Shopify.',
    challenge:
      'The label sells in drops, so the store had to make each new edit easy to launch and easy to shop, with prices and checkout in Qatari riyals and a way to keep customers coming back between seasons.',
    challengeAr: 'تطرح العلامة قطعها على دفعات، فكان على المتجر أن يجعل إطلاق كل مجموعة جديدة وتصفحها سهلاً، مع أسعار ودفع بالريال القطري، وطريقة تُبقي العملاء على تواصل بين موسم وآخر.',
    solution:
      'We built the store on Shopify with collections for each seasonal edit, so the team can add pieces and launch a new edit without a developer. Prices and checkout are in QAR, and an email signup keeps customers updated on new arrivals.',
    solutionAr: 'بنينا المتجر على Shopify مع مجموعة لكل موسم، ليضيف الفريق القطع ويطلق المجموعات الجديدة دون الحاجة إلى مطوّر. الأسعار والدفع بالريال القطري، ونموذج الاشتراك بالبريد يُبقي العملاء على اطلاع بكل جديد.',
    results: [
      { metric: 'Local checkout', value: 'QAR', note: 'prices and payment in riyals' },
      { metric: 'Edits', value: 'Seasonal', note: 'Ramadan, Eid and winter drops' },
      { metric: 'Platform', value: 'Shopify', note: 'run by the team, no developer needed' },
    ],
    resultsAr: [
      { metric: 'دفع محلي', value: 'ريال قطري', note: 'الأسعار والدفع بالريال' },
      { metric: 'المجموعات', value: 'موسمية', note: 'رمضان والعيد والشتاء' },
      { metric: 'المنصة', value: 'Shopify', note: 'يديرها الفريق دون مطوّر' },
    ],
    tech: ['Shopify', 'Figma'],
    imageUrl: null,
  },
  'elite-collections': {
    name: 'Elite Collection',
    nameAr: 'إيليت كولكشن',
    tagline: 'Qatari footwear, crafted in Italy.',
    taglineAr: 'أحذية قطرية، مصنوعة في إيطاليا.',
    year: '2024',
    tags: ['Footwear', 'Bilingual', 'Web App'],
    externalUrl: 'https://elitecollections.qa',
    services: ['Full-Stack Engineering', 'Design & Motion'],
    servicesAr: ['هندسة البرمجيات المتكاملة', 'التصميم والحركة'],
    overview:
      'Elite Collection is a Qatari footwear brand founded in 2018. Its shoes are designed in Qatar and crafted in Italy, and sold from two stores, at The Pearl and in Al Rayyan. Nous designed and built its website.',
    overviewAr: 'إيليت كولكشن علامة أحذية قطرية تأسست عام 2018. تُصمَّم أحذيتها في قطر وتُصنع في إيطاليا، وتُباع في فرعين: اللؤلؤة والريان. صممت نوس وبنت موقعها الإلكتروني.',
    challenge:
      'The brand needed a site that carries the feel of its stores, works fully in Arabic and English, and gets visitors the practical answers they need: sizing, care, and how to reach the right branch.',
    challengeAr: 'احتاجت العلامة موقعاً ينقل إحساس متاجرها، ويعمل بالكامل بالعربية والإنجليزية، ويعطي الزائر ما يحتاجه فعلاً: المقاسات، والعناية بالحذاء، والوصول إلى الفرع المناسب.',
    solution:
      'We built a custom Angular web app with complete Arabic and English versions, size and care guides, and a contact page that lists both stores with opening hours, maps, call and WhatsApp.',
    solutionAr: 'بنينا تطبيق ويب مخصصاً بـ Angular بنسختين كاملتين عربية وإنجليزية، مع دليل للمقاسات ودليل للعناية، وصفحة تواصل تعرض الفرعين مع مواعيد العمل والخرائط والاتصال والواتساب.',
    results: [
      { metric: 'Languages', value: '2', note: 'complete Arabic and English' },
      { metric: 'Stores', value: '2', note: 'The Pearl and Al Rayyan' },
      { metric: 'Build', value: 'Custom', note: 'Angular web app' },
    ],
    resultsAr: [
      { metric: 'اللغات', value: '٢', note: 'عربية وإنجليزية كاملتان' },
      { metric: 'الفروع', value: '٢', note: 'اللؤلؤة والريان' },
      { metric: 'البناء', value: 'مخصص', note: 'تطبيق ويب بـ Angular' },
    ],
    tech: ['Angular', 'Figma'],
    imageUrl: null,
  },
  'the-seventh-sense': {
    name: 'The Seventh Sense',
    nameAr: 'الحاسة السابعة',
    tagline: 'A bilingual Shopify store for a Qatari organic body care brand.',
    taglineAr: 'متجر Shopify بالعربية والإنجليزية لعلامة قطرية للعناية الطبيعية بالجسم.',
    year: '2026',
    tags: ['Wellness', 'Shopify', 'Bilingual'],
    externalUrl: 'https://the-seventhsense.com',
    services: ['E-Commerce Solutions', 'Design & Motion'],
    servicesAr: ['حلول التجارة الإلكترونية', 'التصميم والحركة'],
    overview:
      "The Seventh Sense is a Qatari organic and natural body care brand, developed in Qatar and made in the UK. Its range of body oil, body mist, body scrub and a travel bundle is sold online in Qatar. Nous designed and built the brand's online store on Shopify, in English and Arabic.",
    overviewAr: 'الحاسة السابعة علامة قطرية للعناية الطبيعية والعضوية بالجسم، تُطوَّر منتجاتها في قطر وتُصنع في المملكة المتحدة. تضم مجموعتها زيت الجسم ورذاذ الجسم ومقشر الجسم ومجموعة سفر، وتُباع أونلاين داخل قطر. صممت نوس وبنت متجر العلامة على Shopify باللغتين العربية والإنجليزية.',
    challenge:
      'The brand sells a calm, ritual-led idea of self-care, so the store had to feel unhurried while still making buying easy. It also had to read naturally in Arabic as well as English, show prices in Qatari riyals, and let the team update products and pages on its own.',
    challengeAr: 'تقوم العلامة على فكرة العناية الهادئة كطقس يومي، فكان على المتجر أن يعكس هذا الهدوء وأن يبقى الشراء منه سهلاً. وكان لازماً أن يُقرأ بالعربية بشكل طبيعي كما بالإنجليزية، وأن تظهر الأسعار بالريال القطري، وأن يتمكن الفريق من تحديث المنتجات والصفحات بنفسه.',
    solution:
      "We built a custom Shopify theme with a soft, editorial layout: long-form brand copy, product cards with size and price, and a featured bundle on the home page. The whole store runs in English and Arabic with a right-to-left layout, checkout is in QAR, an Our Story page lays out the brand's timeline, and a newsletter signup grows its mailing list. Everything is managed from Shopify's admin.",
    solutionAr: 'بنينا قالب Shopify مخصصاً بتصميم هادئ ومريح للقراءة: نصوص تحكي قصة العلامة، وبطاقات منتجات تعرض الحجم والسعر، ومساحة بارزة لمجموعة السفر في الصفحة الرئيسية. يعمل المتجر كاملاً بالعربية والإنجليزية مع اتجاه من اليمين إلى اليسار، والدفع بالريال القطري، وصفحة «قصتنا» تعرض مسيرة العلامة، ونموذج اشتراك بالنشرة البريدية. ويُدار كل شيء من لوحة تحكم Shopify.',
    results: [
      { metric: 'Full store', value: 'AR + EN', note: 'right-to-left Arabic layout' },
      { metric: 'Local checkout', value: 'QAR', note: 'prices and payment in riyals' },
      { metric: 'Self-managed', value: 'Shopify', note: 'team updates products and pages' },
    ],
    resultsAr: [
      { metric: 'متجر كامل', value: 'عربي + إنجليزي', note: 'واجهة عربية من اليمين لليسار' },
      { metric: 'دفع محلي', value: 'ريال قطري', note: 'الأسعار والدفع بالريال' },
      { metric: 'إدارة ذاتية', value: 'Shopify', note: 'الفريق يحدّث المنتجات والصفحات' },
    ],
    tech: ['Shopify', 'Liquid', 'Figma'],
    imageUrl: null,
  },
}

const SEED_SLUGS = Object.keys(SEED)

// ── DB row shape (only the columns we read) ──────────────────────────────────

interface ProjectRow {
  name:          string
  name_ar:       string | null
  tagline:       string | null
  tagline_ar:    string | null
  year:          string | null
  tags:          string[] | null
  external_url:  string | null
  services:      string[] | null
  services_ar:   string[] | null
  overview:      string | null
  overview_ar:   string | null
  challenge:     string | null
  challenge_ar:  string | null
  solution:      string | null
  solution_ar:   string | null
  results:       ResultMetric[] | null
  results_ar:    ResultMetric[] | null
  tech:          string[] | null
  image_url:     string | null
  slug:          string | null
  is_case_study: boolean | null
}

const PROJECT_COLUMNS =
  'name, name_ar, tagline, tagline_ar, year, tags, external_url, services, services_ar, overview, overview_ar, challenge, challenge_ar, solution, solution_ar, results, results_ar, tech, image_url, slug, is_case_study'

// Missing Arabic fields fall back to the seed's Arabic copy for the same
// slug before falling back to English.
function mapRow(row: ProjectRow): CaseStudyProject {
  const seed = row.slug ? SEED[row.slug] : undefined
  return {
    name:        row.name,
    nameAr:      row.name_ar ?? seed?.nameAr ?? '',
    tagline:     row.tagline ?? '',
    taglineAr:   row.tagline_ar ?? seed?.taglineAr ?? row.tagline ?? '',
    year:        row.year ?? '',
    tags:        row.tags ?? [],
    externalUrl: row.external_url ?? null,
    services:    row.services ?? [],
    servicesAr:  row.services_ar?.length ? row.services_ar : (seed?.servicesAr ?? row.services ?? []),
    overview:    row.overview ?? '',
    overviewAr:  row.overview_ar ?? seed?.overviewAr ?? row.overview ?? '',
    challenge:   row.challenge ?? '',
    challengeAr: row.challenge_ar ?? seed?.challengeAr ?? row.challenge ?? '',
    solution:    row.solution ?? '',
    solutionAr:  row.solution_ar ?? seed?.solutionAr ?? row.solution ?? '',
    results:     Array.isArray(row.results) ? row.results : [],
    resultsAr:   Array.isArray(row.results_ar) && row.results_ar.length ? row.results_ar : (seed?.resultsAr ?? (Array.isArray(row.results) ? row.results : [])),
    tech:        row.tech ?? [],
    imageUrl:    row.image_url ?? null,
  }
}

function getClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key || url.includes('your-project')) return null
  return { url, key }
}

async function withTimeout<T>(p: PromiseLike<T>, ms = 4000): Promise<T> {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Supabase request timed out')), ms),
  )
  return Promise.race([p, timeout])
}

// Returns the case study for a slug, DB first, seed fallback. null = 404.
export async function getCaseStudy(slug: string): Promise<CaseStudyProject | null> {
  const creds = getClient()
  if (creds) {
    try {
      const { createClient } = await import('@supabase/supabase-js')
      const supabase = createClient(creds.url, creds.key, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
      const { data } = await withTimeout(
        supabase
          .from('projects')
          .select(PROJECT_COLUMNS)
          .eq('slug', slug)
          .eq('is_case_study', true)
          .eq('active', true)
          .maybeSingle(),
      )
      // Only trust the DB row if it actually carries case-study content.
      if (data && (data as ProjectRow).overview) return mapRow(data as ProjectRow)
    } catch {
      /* fall through to seed */
    }
  }
  return SEED[slug] ?? null
}

// All case-study slugs (DB ∪ seed) for generateStaticParams / sitemap.
export async function getCaseStudySlugs(): Promise<string[]> {
  const creds = getClient()
  if (creds) {
    try {
      const { createClient } = await import('@supabase/supabase-js')
      const supabase = createClient(creds.url, creds.key, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
      const { data } = await withTimeout(
        supabase
          .from('projects')
          .select('slug')
          .eq('is_case_study', true)
          .eq('active', true)
          .not('slug', 'is', null),
      )
      const dbSlugs = ((data as { slug: string | null }[] | null) ?? [])
        .map(r => r.slug)
        .filter((s): s is string => Boolean(s))
      if (dbSlugs.length > 0) return Array.from(new Set([...dbSlugs, ...SEED_SLUGS]))
    } catch {
      /* fall through to seed */
    }
  }
  return SEED_SLUGS
}

// Every active case study with its slug, in slug order. Used for "related
// work" on service pages and "next project" on case study pages.
export async function getCaseStudies(): Promise<Array<{ slug: string; project: CaseStudyProject }>> {
  const slugs = await getCaseStudySlugs()
  const rows = await Promise.all(slugs.map(async slug => ({ slug, project: await getCaseStudy(slug) })))
  return rows.filter((row): row is { slug: string; project: CaseStudyProject } => row.project !== null)
}
