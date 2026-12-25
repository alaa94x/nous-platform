import type { ServicePanel } from './ServiceStage'
import type { ObjectKind } from './serviceObjects'
import { SERVICE_PAGE_SLUGS } from '@/lib/service-slugs'
import type { Locale } from '@/i18n/config'

export interface Service {
  id: string
  idx: string | null
  name: string
  name_ar?: string | null
  name_tech?: string | null
  name_tech_ar?: string | null
  category: string | null
  tech_pills?: string[] | null
  business_pills?: string[] | null
  business_tags?: string[] | null
  engineering_tags?: string[] | null
  business_outcomes?: string[] | null
  engineering_stack?: string[] | null
  business_subtext?: string | null
  business_subtext_ar?: string | null
}

export type ServiceKey = 'ai' | 'full-stack' | 'mobile' | 'ecommerce' | 'cloud' | 'design'

const SUMMARY: Record<ServiceKey, { en: string; ar: string }> = {
  ai: { en: 'Assistants, agents and automations that take repetitive work off your team.', ar: 'مساعدون ووكلاء أذكياء يحملون المتكرر عن فريقك، ليتفرّغ للمهم.' },
  'full-stack': { en: 'Portals, platforms and APIs shaped around how your business runs.', ar: 'منصات وبوابات تُفصَّل على مقاس عملك، لا العكس.' },
  mobile: { en: 'iOS and Android apps that feel native and keep people coming back.', ar: 'تطبيقات iOS وAndroid خفيفة على اليد، يعود إليها المستخدم من تلقاء نفسه.' },
  ecommerce: { en: 'Stores and checkouts built to convert, in Arabic and English.', ar: 'متاجر تبيع بالعربية كما تبيع بالإنجليزية، ودفع لا يتعثّر.' },
  cloud: { en: 'Infrastructure that stays fast, secure and affordable as you grow.', ar: 'بنية تكبر معك: سريعة، وآمنة، وفاتورتها معقولة.' },
  design: { en: 'Brand, interface and motion that make the product easy to trust.', ar: 'هوية وواجهات وحركة تكسب الثقة من أول نظرة.' },
}

/** The object that stands for each service, one plain word for its folded panel, and what it is in plain terms under the name. */
const LABEL: Record<ServiceKey, { mark: ObjectKind; short: { en: string; ar: string }; plain: { en: string; ar: string } }> = {
  ai: { mark: 'chat', short: { en: 'AI', ar: 'ذكاء' }, plain: { en: 'AI & Automation', ar: 'الذكاء الاصطناعي والأتمتة' } },
  'full-stack': { mark: 'laptop', short: { en: 'Platforms', ar: 'منصات' }, plain: { en: 'Custom Digital Platforms', ar: 'منصات رقمية مخصصة' } },
  mobile: { mark: 'phone', short: { en: 'Apps', ar: 'تطبيقات' }, plain: { en: 'Mobile Apps', ar: 'تطبيقات الجوال' } },
  ecommerce: { mark: 'shop', short: { en: 'Stores', ar: 'متاجر' }, plain: { en: 'Online Commerce', ar: 'التجارة الإلكترونية' } },
  cloud: { mark: 'cloud', short: { en: 'Cloud', ar: 'سحابة' }, plain: { en: 'Cloud & Scale', ar: 'السحابة والتوسع' } },
  design: { mark: 'design', short: { en: 'Design', ar: 'تصميم' }, plain: { en: 'Design & Brand', ar: 'التصميم والهوية' } },
}

export function slugFor(service: Service) {
  return (SERVICE_PAGE_SLUGS[service.name] ?? (service.name_tech ? SERVICE_PAGE_SLUGS[service.name_tech] : undefined)) as ServiceKey | undefined
}

/** Arabic labels for the outcome tags saved in English; unknown tags stay as written. */
const OUTCOME_AR: Record<string, string> = {
  'Always On': 'يعمل دائماً',
  'App Store Ready': 'جاهز للمتاجر',
  'Automation': 'أتمتة',
  'Clear Communication': 'تواصل واضح',
  'Cost Reduction': 'تكلفة أقل',
  'Custom Portals': 'بوابات مخصصة',
  'Delight Users': 'تجربة تُحَب',
  'Fast Delivery': 'تسليم سريع',
  'Global Scale': 'انتشار عالمي',
  'High Conversion': 'زوّار يصيرون عملاء',
  'Instant Scale': 'توسّع فوري',
  'Lower Costs': 'تكلفة أقل',
  'Loyal Customers': 'عملاء أوفياء',
  'Memorable Brand': 'علامة لا تُنسى',
  'More Revenue': 'مبيعات أكثر',
  'Native Speed': 'سرعة بلا تقطيع',
  'Offline-Ready': 'يعمل دون اتصال',
  'Predictive Insight': 'ترى القادم',
  'Reach More Users': 'وصول أوسع',
  'Seamless Checkout': 'دفع سلس',
  'Secure by Design': 'آمن من الأساس',
  'Smarter Decisions': 'قرارات أذكى',
  'Stand Out': 'تميّز يُرى',
  'Zero Downtime': 'بلا توقف',
}

/** The services as the home page shows them, in the admin's order and the page's language. */
export function servicePanels(services: Service[], locale: Locale): ServicePanel[] {
  const isAr = locale === 'ar'
  const lang = isAr ? 'ar' : 'en'
  const prefix = isAr ? '/ar' : ''
  return services.slice(0, 6).map((service): ServicePanel => {
    const slug = slugFor(service)
    const label = slug ? LABEL[slug] : undefined
    const name = isAr ? service.name_ar || service.name : service.name
    return {
      id: service.id,
      name,
      short: label?.short[lang] ?? name,
      plain: label && label.plain[lang] !== name ? label.plain[lang] : undefined,
      summary: (isAr ? service.business_subtext_ar : service.business_subtext) || (slug ? SUMMARY[slug][lang] : ''),
      outcomes: (service.business_outcomes ?? service.business_pills ?? [])
        .slice(0, 3)
        .map(item => (isAr ? OUTCOME_AR[item] ?? item : item)),
      stack: (service.engineering_stack ?? service.tech_pills ?? []).slice(0, 4),
      href: slug ? `${prefix}/services/${slug}` : undefined,
      mark: label?.mark ?? 'laptop',
    }
  })
}
