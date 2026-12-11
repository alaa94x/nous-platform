import CommandBar from '@/components/nav/CommandBar'
import DocumentLocale from '@/components/language/DocumentLocale'
import { SectionBoundary } from '@/components/SectionBoundary'
import Hero from '@/sections/hero/Hero'
import Capabilities from '@/sections/capabilities/Capabilities'
import Works from '@/sections/works/Works'
import WhoWeAre, { FAQ } from '@/sections/about/About'
import Testimonials from '@/sections/testimonials/Testimonials'
import HowWeWork from '@/sections/howwework/HowWeWork'
import ContactCTA from '@/sections/contact/ContactCTA'
import Footer, { DEFAULT_CONTACT_ITEMS, DEFAULT_SOCIAL_ITEMS } from '@/sections/footer/Footer'
import type { ContactItem, SocialItem } from '@/sections/footer/Footer'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'
import type { HomePageData } from '@/lib/home-data'
import MotionObserver from '@/components/motion/MotionObserver'
import type { FieldMotionMode } from '@/sections/hero/NameMorph'

interface HomeExperienceProps {
  locale: Locale
  data: HomePageData
}

// Admin copy may still carry the old em-dash punctuation; render it as a comma.
const tidy = (value: string) => value.replace(/\s*[—–]\s*/g, ', ')

// Earlier contact labels that should now resolve to the single site-wide label.
const LEGACY_CTA = new Set([
  'Bring Us the Hard Problem', 'Bring us the hard problem', 'Bring Us Your Problem', 'Bring us your problem',
  'Contact us', 'Contact Us', 'اعرض علينا التحدّي', 'اعرض علينا التحدي', 'اعرض علينا مشكلتك', 'تواصل معنا',
])
const LEGACY_SECONDARY = new Set([
  'See What Shipped', 'View Selected Works', 'Talk to us on WhatsApp', 'شاهد ما أنجزناه', 'تحدث معنا عبر واتساب',
])

export default function HomeExperience({ locale, data }: HomeExperienceProps) {
  const { settings: s, services, projects, testimonials } = data
  const dictionary = getDictionary(locale)
  const setting = (base: string, fallback: string) =>
    tidy(s[`${base}_${locale}`] || s[base] || fallback)

  const requestedMotion = s['hero_motion_mode']
  const motionMode: FieldMotionMode = requestedMotion === 'calm' || requestedMotion === 'off'
    ? requestedMotion
    : 'standard'

  const faqItems = dictionary.faq.items.map((item, index) => ({
    q: setting(`faq_${index + 1}_question`, item.q),
    a: setting(`faq_${index + 1}_answer`, item.a),
  }))

  let contactItems: ContactItem[] = DEFAULT_CONTACT_ITEMS
  let socialItems: SocialItem[] = DEFAULT_SOCIAL_ITEMS
  try {
    if (s['footer_contact_items']) contactItems = JSON.parse(s['footer_contact_items'])
    if (s['footer_social_items']) socialItems = JSON.parse(s['footer_social_items'])
  } catch {
    // Invalid admin JSON should never take down the public homepage.
  }
  const whatsappHref = contactItems.find(item => item.enabled && item.icon === 'whatsapp')?.href
    ?? 'https://wa.me/97477484004'

  // One label per intent across the whole page: nav, hero and closing CTA.
  const primarySetting = setting('hero_cta_primary', dictionary.hero.primary)
  const ctaLabel = LEGACY_CTA.has(primarySetting) ? dictionary.hero.primary : primarySetting
  const secondarySetting = setting('hero_cta_secondary', dictionary.hero.secondary)
  const secondaryCta = LEGACY_SECONDARY.has(secondarySetting) ? dictionary.hero.secondary : secondarySetting

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: locale,
    mainEntity: faqItems.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }

  return (
    <div className="n-page" lang={locale} dir={dictionary.direction}>
      <DocumentLocale locale={locale} />
      <MotionObserver />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <CommandBar siteName={s['site_name']} locale={locale} whatsappHref={whatsappHref} ctaLabel={ctaLabel} />
      <main id="main-content">
        <SectionBoundary name="hero">
          <Hero
            headline={setting('hero_headline', dictionary.hero.headline)}
            subtext={setting('hero_subtext', dictionary.hero.subtext)}
            ctaPrimary={ctaLabel}
            ctaSecondary={secondaryCta}
            whatsappHref={whatsappHref}
            motionMode={motionMode}
            locale={locale}
          />
        </SectionBoundary>
        <SectionBoundary name="about">
          <WhoWeAre
            locale={locale}
            title={setting('about_title', dictionary.about.title)}
            body={setting('about_body', dictionary.about.body)}
            note={setting('about_note', dictionary.about.note)}
          />
        </SectionBoundary>
        <SectionBoundary name="capabilities">
          <Capabilities
            services={services}
            locale={locale}
            title={setting('capabilities_title', dictionary.capabilities.title)}
          />
        </SectionBoundary>
        <SectionBoundary name="works">
          <Works
            projects={projects}
            locale={locale}
            title={setting('works_title', dictionary.works.title)}
            intro={setting('works_intro', locale === 'ar' ? 'مشاريع حقيقية، ونتائج حقيقية. أدِر العجلة واكتشف.' : 'Real projects, real results. Turn the wheel to explore.')}
          />
        </SectionBoundary>
        <SectionBoundary name="how-we-work">
          <HowWeWork
            locale={locale}
            title={setting('process_title', dictionary.process.title)}
            subtitle={setting('process_subtitle', dictionary.process.subtitle)}
            engagementTitle={setting('process_engagement_title', dictionary.process.engagementTitle)}
            engagementIntro={setting('process_engagement_intro', locale === 'ar' ? 'نختار شكل التعاون بحسب ما يحتاجه المشروع، لا بحسب قالب جاهز.' : 'The way we work follows what the project needs, not a preset package.')}
          />
        </SectionBoundary>
        <SectionBoundary name="testimonials">
          <Testimonials
            testimonials={testimonials}
            locale={locale}
            title={setting('testimonials_title', dictionary.testimonials.title)}
          />
        </SectionBoundary>
        <SectionBoundary name="faq">
          <FAQ
            locale={locale}
            title={setting('faq_title', dictionary.faq.title)}
            intro={setting('faq_intro', locale === 'ar' ? 'إجابات مباشرة قبل أن نبدأ.' : 'Direct answers before we begin.')}
            items={faqItems}
          />
        </SectionBoundary>
        <SectionBoundary name="contact">
          <ContactCTA
            contactEmail={s['contact_email']}
            phone={contactItems.find(item => item.enabled && item.icon === 'phone')?.href.replace('tel:', '')}
            locale={locale}
            title={setting('contact_title', `${dictionary.contact.titleTop} ${dictionary.contact.titleBottom}`)}
            support={setting('contact_support', dictionary.contact.body)}
            cta={ctaLabel}
            responseNote={setting('contact_response_note', locale === 'ar' ? 'نرد خلال ٢٤ ساعة' : 'We reply within 24 hours')}
          />
        </SectionBoundary>
      </main>
      <Footer
        siteName={s['site_name']}
        companyName={s['company_name'] ?? 'Nous'}
        contactItems={contactItems}
        socialItems={socialItems}
        footerCopyright={s['footer_copyright'] || undefined}
        locale={locale}
      />
    </div>
  )
}
