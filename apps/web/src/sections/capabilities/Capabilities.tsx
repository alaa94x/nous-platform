import Link from 'next/link'
import {
  ArrowLeft, ArrowRight, Brain, Browsers, Cloud, DeviceMobile, PenNib, ShoppingBagOpen,
} from '@phosphor-icons/react/dist/ssr'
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

const ICONS = {
  ai: Brain,
  'full-stack': Browsers,
  mobile: DeviceMobile,
  ecommerce: ShoppingBagOpen,
  cloud: Cloud,
  design: PenNib,
} as const

const SUMMARY: Record<keyof typeof ICONS, { en: string; ar: string }> = {
  ai: { en: 'Assistants, agents and automations that take repetitive work off your team.', ar: 'مساعدون ووكلاء وأتمتة تخفف العمل المتكرر عن فريقك.' },
  'full-stack': { en: 'Portals, platforms and APIs shaped around how your business runs.', ar: 'بوابات ومنصات وواجهات برمجية مصممة حول طريقة عمل مؤسستك.' },
  mobile: { en: 'iOS and Android apps that feel native and keep people coming back.', ar: 'تطبيقات iOS وAndroid بتجربة أصيلة تجعل المستخدم يعود إليها.' },
  ecommerce: { en: 'Stores and checkouts built to convert, in Arabic and English.', ar: 'متاجر وتجارب دفع مصممة للبيع، بالعربية والإنجليزية.' },
  cloud: { en: 'Infrastructure that stays fast, secure and affordable as you grow.', ar: 'بنية تحتية سريعة وآمنة وبتكلفة معقولة مع نموك.' },
  design: { en: 'Brand, interface and motion that make the product easy to trust.', ar: 'هوية وواجهات وحركة تجعل المنتج جديراً بالثقة.' },
}

function slugFor(service: Service) {
  return (SERVICE_PAGE_SLUGS[service.name] ?? (service.name_tech ? SERVICE_PAGE_SLUGS[service.name_tech] : undefined)) as keyof typeof ICONS | undefined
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

        <div className="n-bento">
          {services.slice(0, 6).map((service, index) => {
            const slug = slugFor(service)
            const Icon = slug ? ICONS[slug] : Brain
            const name = isAr ? service.name_ar || service.name : service.name
            const summary = (isAr ? service.business_subtext_ar : service.business_subtext)
              || (slug ? SUMMARY[slug][isAr ? 'ar' : 'en'] : '')
            const outcomes = (service.business_outcomes ?? service.business_pills ?? [])
              .slice(0, index === 0 || index === 5 ? 4 : 3)
              .map(item => (isAr ? OUTCOME_AR[item] ?? item : item))
            const stack = (service.engineering_stack ?? service.tech_pills ?? []).slice(0, 4)
            const tone = index === 0 ? 'strong' : index === 5 ? 'tint' : 'card'
            const content = (
              <>
                <span className="n-bento__icon"><Icon size={24} weight="regular" aria-hidden="true" /></span>
                <div className="n-bento__copy">
                  <h3 className="n-h3 n-h3--lg">{name}</h3>
                  {summary && <p className="n-body">{summary}</p>}
                </div>
                {outcomes.length > 0 && (
                  <div className="n-chips">{outcomes.map(item => <span className="n-chip" key={item}>{item}</span>)}</div>
                )}
                <div className="n-bento__foot">
                  {stack.length > 0 && <span className="n-small" dir="ltr">{stack.join(', ')}</span>}
                  {slug && <Arrow className="n-bento__arrow" size={20} weight="regular" aria-hidden="true" />}
                </div>
              </>
            )
            return slug ? (
              <Link
                key={service.id}
                href={`${prefix}/services/${slug}`}
                className={`n-bento__cell n-bento__cell--${tone}`}
                data-reveal="grid"
                style={{ '--reveal-delay': `${index * 60}ms` } as React.CSSProperties}
              >
                {content}
              </Link>
            ) : (
              <div key={service.id} className={`n-bento__cell n-bento__cell--${tone}`} data-reveal="grid">{content}</div>
            )
          })}
        </div>
      </div>

      <style>{`
        .n-bento {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
        }
        .n-bento__cell {
          display: flex;
          flex-direction: column;
          gap: 20px;
          min-height: 300px;
          padding: 28px;
          border-radius: var(--n-r-md);
          border: 1px solid var(--n-line);
          background: var(--n-card);
          color: var(--n-ink);
          transition: transform var(--motion-ui) var(--ease-out), box-shadow var(--motion-ui) ease, border-color var(--motion-ui) ease;
        }
        .n-bento__cell:nth-child(1),
        .n-bento__cell:nth-child(6) { grid-column: span 2; }
        .n-bento__copy { display: grid; gap: 8px; }
        .n-bento__icon {
          display: inline-flex; align-items: center; justify-content: center;
          width: 48px; height: 48px; border-radius: var(--n-r-sm);
          background: var(--n-tint); color: var(--n-accent);
        }
        .n-bento__foot { margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .n-bento__arrow { flex: 0 0 auto; color: var(--n-accent); transition: transform var(--motion-ui) var(--ease-out); }

        .n-bento__cell--tint { background: var(--n-tint); border-color: transparent; }
        .n-bento__cell--tint .n-bento__icon { background: var(--n-card); }
        .n-bento__cell--tint .n-chip { background: color-mix(in srgb, var(--n-card) 70%, transparent); }

        .n-bento__cell--strong {
          background:
            radial-gradient(ellipse 80% 90% at 100% 0%, rgba(75, 63, 166, .55), transparent 65%),
            var(--n-strong);
          border-color: transparent;
          color: var(--paper-100);
        }
        .n-bento__cell--strong .n-h3 { color: var(--paper-100); }
        .n-bento__cell--strong .n-body { color: rgba(242, 245, 236, .78); }
        .n-bento__cell--strong .n-small { color: rgba(242, 245, 236, .66); }
        .n-bento__cell--strong .n-bento__icon { background: rgba(163, 230, 53, .14); color: var(--lime-300); }
        .n-bento__cell--strong .n-chip { background: rgba(163, 230, 53, .14); color: var(--paper-100); }
        .n-bento__cell--strong .n-bento__arrow { color: var(--lime-300); }

        @media (hover: hover) and (pointer: fine) {
          a.n-bento__cell:hover { transform: translateY(-3px); box-shadow: var(--n-shadow); border-color: var(--n-line-strong); }
          a.n-bento__cell--strong:hover, a.n-bento__cell--tint:hover { border-color: transparent; }
          a.n-bento__cell:hover .n-bento__arrow { transform: translateX(3px); }
          [dir="rtl"] a.n-bento__cell:hover .n-bento__arrow { transform: translateX(-3px); }
        }

        @media (max-width: 960px) {
          .n-bento { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 640px) {
          .n-bento { grid-template-columns: 1fr; gap: 12px; }
          .n-bento__cell:nth-child(1), .n-bento__cell:nth-child(6) { grid-column: auto; }
          /* On a phone the corner glow reads as a smudge: flat panels with a
             lime top edge keep the six cards even down the scroll. */
          /* Lime is lost on white, so the light theme takes the brand indigo
             for the edge; the dark lead card keeps lime in both themes. */
          .n-bento__cell { --edge: var(--n-accent); min-height: 0; padding: 22px; gap: 14px; border-top: 2px solid var(--edge); box-shadow: var(--n-shadow); }
          [data-theme="dark"] .n-bento__cell { --edge: var(--lime-300); }
          [data-theme="dark"] .n-bento__cell:not(.n-bento__cell--strong) { box-shadow: none; }
          .n-bento__cell--strong { background: var(--n-strong); border-color: transparent; border-top-color: var(--lime-300); }
          .n-bento__cell--tint { border-top-color: var(--edge); }
          .n-bento__icon { width: 40px; height: 40px; }
        }
      `}</style>
    </section>
  )
}
