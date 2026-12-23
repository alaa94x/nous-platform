import { ArrowLeft, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import ServiceStage, { type ServicePanel } from './ServiceStage'
import type { ObjectKind } from './serviceObjects'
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

export default function Capabilities({ services, locale = 'en', title, subtitle }: CapabilitiesProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const prefix = isAr ? '/ar' : ''
  const lang = isAr ? 'ar' : 'en'

  const panels = services.slice(0, 6).map((service): ServicePanel => {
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

  return (
    <section id="capabilities" className="n-section" lang={locale} dir={dictionary.direction} aria-labelledby="capabilities-title">
      <div className="n-container">
        <header className="n-head" data-reveal="copy">
          <h2 id="capabilities-title" className="n-h2">{title ?? dictionary.capabilities.title}</h2>
          <p className="n-lead">{subtitle ?? dictionary.capabilities.subtitle}</p>
        </header>

        <ServiceStage
          panels={panels}
          rtl={isAr}
          labels={isAr ? { open: 'افتح', more: 'تفاصيل الخدمة' } : { open: 'Open', more: 'View service' }}
          arrow={<Arrow size={18} weight="regular" aria-hidden="true" />}
        />
      </div>

      <style>{`
        /* The base is a plain list of cards: what shows without scripting or with reduced motion. */
        .n-svc { --svc-hi: var(--n-accent); --svc-edge: var(--n-line); }
        .n-svc { --edge: right; }
        [dir="rtl"] .n-svc { --edge: left; }
        /* Lime reads on the dark page; on white the brand indigo takes its place. */
        [data-theme="dark"] .n-svc { --svc-hi: var(--lime-300); }
        .n-svc__list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 16px; }
        .n-svc__panel {
          position: relative;
          display: flex;
          border-radius: var(--n-r-md);
          border: 1px solid var(--svc-edge);
          background: var(--n-card);
          color: var(--n-ink);
        }
        .n-svc__tab { position: relative; flex: none; width: 96px; padding: 28px 8px; display: grid; justify-items: center; align-content: start; gap: 12px; }
        .n-svc__mark { display: block; width: 64px; height: 64px; }
        .n-obj { position: relative; background: var(--still-light) center / contain no-repeat; }
        [data-theme="dark"] .n-obj { background-image: var(--still-dark); }
        .n-obj[data-ready], [data-theme="dark"] .n-obj[data-ready] { background-image: none; }
        .n-obj canvas { display: block; width: 100%; height: 100%; }
        .n-svc__figure { display: none; }
        .n-svc__short { display: none; font-size: 15px; font-weight: 500; line-height: 1.4; }
        .n-svc__open { display: none; }
        .n-svc__body { flex: 1; min-width: 0; display: grid; gap: 24px; padding: 28px 32px 32px 8px; }
        [dir="rtl"] .n-svc__body { padding: 28px 8px 32px 32px; }
        .n-svc__name {
          margin: 0;
          font-family: var(--font-display);
          font-size: clamp(1.75rem, 4.2vw, 3.5rem);
          font-weight: 500;
          line-height: 1.05;
          letter-spacing: -.03em;
          text-wrap: balance;
        }
        [dir="rtl"] .n-svc__name { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.3; }
        .n-svc__plain { margin: 8px 0 0; font-size: 1.125rem; font-weight: 500; color: var(--svc-hi); }
        .n-svc__copy { display: grid; gap: 16px; justify-items: start; align-content: end; }
        .n-svc__copy .n-body { margin: 0; max-width: 46ch; }
        .n-svc__stack { color: var(--n-muted); }
        .n-svc__go {
          display: inline-flex; align-items: center; gap: 8px;
          min-height: 44px;
          font-weight: 500;
          color: var(--svc-hi);
          text-decoration: underline;
          text-decoration-color: transparent;
          text-underline-offset: 6px;
          transition: text-decoration-color var(--motion-ui) ease;
        }
        .n-svc__go svg { transition: transform var(--motion-ui) var(--ease-out); }
        @media (hover: hover) and (pointer: fine) {
          .n-svc__go:hover { text-decoration-color: currentColor; }
          .n-svc__go:hover svg { transform: translateX(calc(4px * var(--dir))); }
        }
        .n-svc__strip { display: none; }

        /* Wide screens: the stage holds while the page scrolls, one panel open and the rest folded. */
        @media (min-width: 961px) and (min-height: 640px) and (scripting: enabled) and (prefers-reduced-motion: no-preference) {
          .n-page:not([data-motion="off"]) .n-svc {
            --tab: clamp(84px, 7.6vw, 108px);
            --strip: clamp(64px, 6.4vw, 92px);
            --h: clamp(440px, calc(100dvh - 220px), 600px);
            --slide: .5s cubic-bezier(.5, 0, .15, 1);
            height: calc(var(--h) + (var(--n) - 1) * 26vh);
          }
          .n-page:not([data-motion="off"]) .n-svc__stage {
            position: sticky;
            top: max(104px, calc((100dvh - var(--h)) / 2 + 16px));
            height: var(--h);
            overflow: clip;
            border-radius: var(--n-r-md);
            border: 1px solid var(--svc-edge);
            background: var(--n-card);
          }
          .n-page:not([data-motion="off"]) .n-svc__list { display: block; height: 100%; }
          /* Every panel keeps the open width and slides; the next one covers what is folded.
             100% in the transform is the panel's own width. */
          .n-page:not([data-motion="off"]) .n-svc__panel {
            --x: calc(var(--i) * var(--tab));
            position: absolute;
            inset-block: 0;
            inset-inline-start: 0;
            width: calc(100% - (var(--n) - 1) * var(--tab));
            border: 0;
            border-inline-start: 1px solid var(--svc-edge);
            border-radius: 0;
            transform: translateX(calc(var(--x) * var(--dir)));
            transition: transform var(--slide), background-color .5s ease;
          }
          .n-page:not([data-motion="off"]) .n-svc__panel:first-child { border-inline-start-color: transparent; }
          .n-page:not([data-motion="off"]) .n-svc__panel[data-state="after"] {
            transform: translateX(calc((var(--x) + 100% - var(--tab)) * var(--dir)));
          }
          .n-page:not([data-motion="off"]) .n-svc__panel[data-state="open"] { background: color-mix(in oklab, var(--n-card) 55%, var(--n-tint)); }
          .n-page:not([data-motion="off"]) .n-svc__tab { width: var(--tab); height: 100%; }
          .n-page:not([data-motion="off"]) .n-svc__short { display: block; color: var(--n-body); transition: color .4s ease; }
          .n-page:not([data-motion="off"]) .n-svc__panel[data-state="open"] .n-svc__short { color: var(--n-ink); }
          .n-page:not([data-motion="off"]) .n-svc__mark { transition: opacity .4s ease; }
          .n-page:not([data-motion="off"]) .n-svc__panel:not([data-state="open"]) .n-svc__mark { opacity: .72; }
          .n-page:not([data-motion="off"]) .n-svc__open {
            display: block; position: absolute; inset: 0;
            padding: 0; border: 0; background: transparent; cursor: pointer;
          }
          .n-page:not([data-motion="off"]) .n-svc__open:focus-visible { outline-offset: -4px; }
          .n-page:not([data-motion="off"]) .n-svc__body {
            height: 100%;
            grid-template-rows: auto minmax(0, 1fr) auto;
            padding-block: 32px 28px;
            padding-inline: 16px calc(var(--strip) + 32px);
            opacity: 0;
            transition: opacity .25s ease;
          }
          .n-page:not([data-motion="off"]) .n-svc__panel[data-state="open"] .n-svc__body { opacity: 1; transition: opacity .35s ease .16s; }
          .n-page:not([data-motion="off"]) .n-svc__panel:not([data-state="open"]) .n-svc__body { pointer-events: none; }
          @media (hover: hover) and (pointer: fine) {
            .n-page:not([data-motion="off"]) .n-svc__tab:hover .n-svc__short { color: var(--n-ink); }
            .n-page:not([data-motion="off"]) .n-svc__tab:hover .n-svc__mark { opacity: 1; }
          }

          /* The service's object, on the side the strip of light falls from. */
          .n-page:not([data-motion="off"]) .n-svc__figure { display: grid; justify-items: end; align-items: center; min-height: 0; container-type: size; margin-inline-end: -28px; }
          .n-page:not([data-motion="off"]) .n-svc__drawing { display: block; width: min(100cqw, 118cqh, 340px); aspect-ratio: 1; }

          /* The light from the hero's face, on the far edge of the open panel. */
          .n-page:not([data-motion="off"]) .n-svc__strip {
            display: block;
            position: absolute;
            inset-block: 0;
            inset-inline-start: calc(100% - (var(--n) - 1) * var(--tab) - var(--strip));
            width: var(--strip);
            pointer-events: none;
            transform: translateX(calc(var(--at) * var(--tab) * var(--dir)));
            transition: transform var(--slide);
            background: linear-gradient(to bottom,
              transparent 4%, rgba(150, 132, 255, .22) 20%, rgba(255, 142, 64, .36) 36%,
              rgba(190, 246, 104, .66) 52%, rgba(255, 142, 64, .36) 68%, rgba(150, 132, 255, .22) 84%, transparent 98%);
            /* It falls off toward the copy, so it reads as light from the edge and not as a ribbon. */
            -webkit-mask-image: linear-gradient(to var(--edge), transparent, rgb(0 0 0 / .55) 45%, #000);
            mask-image: linear-gradient(to var(--edge), transparent, rgb(0 0 0 / .55) 45%, #000);
          }
          .n-svc__strip canvas { display: block; width: 100%; height: 100%; }
        }

        /* Short windows: the object keeps its place, and the list of tools gives up its own. */
        @media (max-height: 799px) and (min-width: 961px) { .n-page .n-svc__stack { display: none; } }

        /* Narrow screens: cards that stack, each one rising over the last and leaving its edge showing. */
        @media (max-width: 960px) {
          .n-svc__panel { flex-direction: column; min-height: 400px; overflow: hidden; }
          .n-svc__panel::before {
            content: ''; position: absolute; inset-inline: 0; top: 0; height: 3px;
            background: linear-gradient(to right, transparent, rgba(255, 142, 64, .8) 25%, rgb(190, 246, 104) 50%, rgba(255, 142, 64, .8) 75%, transparent);
          }
          .n-svc__tab { width: auto; padding: 22px 20px 0; justify-items: start; }
          .n-svc__mark { width: 150px; height: 150px; margin: -8px -10px -14px; }
          .n-svc__body, [dir="rtl"] .n-svc__body { padding: 16px 20px 16px; gap: 16px; grid-template-rows: auto 1fr; }
          .n-svc__name { font-size: clamp(1.75rem, 8vw, 2.5rem); }
          .n-svc__plain { margin-top: 4px; font-size: 1rem; }
          .n-svc__copy { gap: 14px; }
          .n-svc__stack { display: none; }
        }
        @media (max-width: 960px) and (min-height: 640px) and (prefers-reduced-motion: no-preference) {
          .n-page:not([data-motion="off"]) .n-svc__panel {
            position: sticky;
            top: calc(16px + var(--i) * 10px);
            box-shadow: 0 -8px 14px -12px rgb(3 2 10 / .35);
          }
        }
      `}</style>
    </section>
  )
}
