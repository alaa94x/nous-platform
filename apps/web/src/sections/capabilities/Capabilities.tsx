import Link from 'next/link'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { SERVICE_PAGE_SLUGS } from '@/lib/service-slugs'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'

interface Service {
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

interface CapabilitiesProps {
  services: Service[]
  locale?: Locale
  title?: string
  subtitle?: string
}

type ServiceKey = 'ai' | 'full-stack' | 'mobile' | 'ecommerce' | 'cloud' | 'design'

const SUMMARY: Record<ServiceKey, { en: string; ar: string }> = {
  ai: { en: 'Assistants, agents and automations that take repetitive work off your team.', ar: 'مساعدون ووكلاء وأتمتة تخفف العمل المتكرر عن فريقك.' },
  'full-stack': { en: 'Portals, platforms and APIs shaped around how your business runs.', ar: 'بوابات ومنصات وواجهات برمجية مصممة حول طريقة عمل مؤسستك.' },
  mobile: { en: 'iOS and Android apps that feel native and keep people coming back.', ar: 'تطبيقات iOS وAndroid بتجربة أصيلة تجعل المستخدم يعود إليها.' },
  ecommerce: { en: 'Stores and checkouts built to convert, in Arabic and English.', ar: 'متاجر وتجارب دفع مصممة للبيع، بالعربية والإنجليزية.' },
  cloud: { en: 'Infrastructure that stays fast, secure and affordable as you grow.', ar: 'بنية تحتية سريعة وآمنة وبتكلفة معقولة مع نموك.' },
  design: { en: 'Brand, interface and motion that make the product easy to trust.', ar: 'هوية وواجهات وحركة تجعل المنتج جديراً بالثقة.' },
}

function slugFor(service: Service) {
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
  'Delight Users': 'تجربة ممتعة',
  'Fast Delivery': 'تسليم سريع',
  'Global Scale': 'انتشار عالمي',
  'High Conversion': 'تحويل أعلى',
  'Instant Scale': 'توسّع فوري',
  'Lower Costs': 'تكلفة أقل',
  'Loyal Customers': 'عملاء أوفياء',
  'Memorable Brand': 'علامة لا تُنسى',
  'More Revenue': 'مبيعات أكثر',
  'Native Speed': 'سرعة أصيلة',
  'Offline-Ready': 'يعمل دون اتصال',
  'Predictive Insight': 'رؤى استباقية',
  'Reach More Users': 'وصول أوسع',
  'Seamless Checkout': 'دفع سلس',
  'Secure by Design': 'آمن من الأساس',
  'Smarter Decisions': 'قرارات أذكى',
  'Stand Out': 'حضور مميز',
  'Zero Downtime': 'بلا توقف',
}

export default function Capabilities({ services, locale = 'en', title, subtitle }: CapabilitiesProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const prefix = isAr ? '/ar' : ''

  return (
    <section id="capabilities" className="n-section" lang={locale} dir={dictionary.direction} aria-labelledby="capabilities-title">
      <div className="n-container">
        <header className="n-head" data-reveal="copy">
          <h2 id="capabilities-title" className="n-h2">{title ?? dictionary.capabilities.title}</h2>
          <p className="n-lead">{subtitle ?? dictionary.capabilities.subtitle}</p>
        </header>

        <ul className="n-svc">
          {services.slice(0, 6).map((service, index) => {
            const slug = slugFor(service)
            const name = isAr ? service.name_ar || service.name : service.name
            const summary = (isAr ? service.business_subtext_ar : service.business_subtext)
              || (slug ? SUMMARY[slug][isAr ? 'ar' : 'en'] : '')
            const outcomes = (service.business_outcomes ?? service.business_pills ?? [])
              .slice(0, 3)
              .map(item => (isAr ? OUTCOME_AR[item] ?? item : item))
            const stack = (service.engineering_stack ?? service.tech_pills ?? []).slice(0, 4)
            const content = (
              <>
                <h3 className="n-svc__name">{name}</h3>
                <div className="n-svc__copy">
                  {summary && <p className="n-body">{summary}</p>}
                  {outcomes.length > 0 && (
                    <div className="n-chips">{outcomes.map(item => <span className="n-chip" key={item}>{item}</span>)}</div>
                  )}
                  {stack.length > 0 && <span className="n-small n-svc__stack" dir="ltr">{stack.join(', ')}</span>}
                </div>
                {slug && <span className="n-svc__go"><Arrow size={24} weight="regular" aria-hidden="true" /></span>}
              </>
            )
            return (
              <li
                key={service.id}
                data-reveal="grid"
                style={{ '--reveal-delay': `${index * 50}ms` } as React.CSSProperties}
              >
                {slug ? (
                  <Link href={`${prefix}/services/${slug}`} className="n-svc__row" data-arrive="depth">{content}</Link>
                ) : (
                  <div className="n-svc__row" data-arrive="depth">{content}</div>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      <style>{`
        .n-svc { --svc-hi: var(--n-accent); --svc-on: #fff; list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; margin-inline: -24px; }
        /* Lime reads on the dark page; on white the brand indigo takes its place. */
        [data-theme="dark"] .n-svc { --svc-hi: var(--lime-300); --svc-on: var(--indigo-900, #14102F); }
        .n-svc__row {
          display: grid;
          grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) 48px;
          align-items: center;
          gap: 32px;
          padding: 28px 24px;
          border-radius: var(--n-r-md);
          color: var(--n-ink);
          transition: background-color var(--motion-ui) ease;
        }
        .n-svc__name {
          margin: 0;
          font-family: var(--font-display);
          font-size: clamp(2rem, 4.2vw, 3.75rem);
          font-weight: 500;
          line-height: 1.05;
          letter-spacing: -.03em;
          text-wrap: balance;
          transition: color var(--motion-ui) ease, transform var(--motion-ui) var(--ease-out);
        }
        [dir="rtl"] .n-svc__name { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.3; }
        .n-svc__copy { display: grid; gap: 14px; justify-items: start; }
        .n-svc__copy .n-body { margin: 0; max-width: 46ch; }
        .n-svc__stack { color: var(--muted); }
        .n-svc__go {
          display: grid; place-items: center;
          width: 48px; height: 48px;
          border-radius: 999px;
          border: 1px solid var(--n-line);
          color: var(--svc-hi);
          transition: background-color var(--motion-ui) ease, color var(--motion-ui) ease, border-color var(--motion-ui) ease;
        }
        a.n-svc__row:focus-visible { outline: 2px solid var(--n-accent); outline-offset: 2px; }

        @media (hover: hover) and (pointer: fine) {
          a.n-svc__row:hover { background: var(--n-tint); }
          a.n-svc__row:hover .n-svc__name { color: var(--svc-hi); transform: translateX(6px); }
          [dir="rtl"] a.n-svc__row:hover .n-svc__name { transform: translateX(-6px); }
          a.n-svc__row:hover .n-svc__go { background: var(--svc-hi); border-color: var(--svc-hi); color: var(--svc-on); }
        }

        @media (max-width: 960px) {
          .n-svc__row { grid-template-columns: minmax(0, 1fr) 48px; gap: 16px 20px; }
          .n-svc__copy { grid-column: 1; grid-row: 2; }
          .n-svc__go { grid-column: 2; grid-row: 1; }
        }
        @media (max-width: 640px) {
          .n-svc { margin-inline: -16px; }
          .n-svc__row { padding: 20px 16px; gap: 12px 16px; }
          .n-svc__go { width: 40px; height: 40px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .n-svc__name, .n-svc__go, .n-svc__row { transition: none; }
          a.n-svc__row:hover .n-svc__name { transform: none; }
        }
      `}</style>
    </section>
  )
}
