import { Fragment } from 'react'
import CommandBar from '@/components/nav/CommandBar'
import HashLanding from '@/components/nav/HashLanding'
import DocumentLocale from '@/components/language/DocumentLocale'
import { SectionBoundary } from '@/components/SectionBoundary'
import Hero from '@/sections/hero/Hero'
import Capabilities from '@/sections/capabilities/Capabilities'
import Works from '@/sections/works/Works'
import Story from '@/sections/story/Story'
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
import GlyphStage from '@/components/glyph-stage/GlyphStage'
import GlyphDust from '@/components/ambient/GlyphDust'
import type { FieldMotionMode } from '@/sections/hero/NameMorph'

interface HomeExperienceProps {
  locale: Locale
  data: HomePageData
  /** Which home page to show. Left out, the admin's switch decides (home_world), and the current one is the default. */
  design?: 'current' | 'world'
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

export default async function HomeExperience({ locale, data, design }: HomeExperienceProps) {
  const { settings: s, services, projects, testimonials } = data
  const dictionary = getDictionary(locale)
  const setting = (base: string, fallback: string) =>
    tidy(s[`${base}_${locale}`] || s[base] || fallback)

  const requestedMotion = s['hero_motion_mode']
  const motionMode: FieldMotionMode = requestedMotion === 'calm' || requestedMotion === 'off'
    ? requestedMotion
    : 'standard'

  // Section visibility and behaviour, set from the admin. Anything not set keeps today's behaviour.
  const shown = (id: string) => s[`section_visible_${id}`] !== 'false'
  // Only the design on show is loaded, on the server and in the browser.
  const world = (design ?? (s['home_world'] === 'on' ? 'world' : 'current')) === 'world' ? await import('@/sections/world') : null
  const isOff = (key: string) => s[key] === 'off'
  const seconds = Math.min(30, Math.max(3, Number(s['testimonials_interval']) || 8))
  const hiddenHashes = [
    ['capabilities', '#capabilities'], ['story', '#story'], ['works', '#works'], ['process', '#how-we-work'], ['faq', '#faq'],
  ].filter(([id]) => !shown(id!)).map(([, hash]) => hash!)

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

  // The hero is entered only when something of the world lies behind it.
  const Gate = world && (shown('about') || shown('capabilities') || shown('story')) ? world.WorldGate : Fragment

  return (
    <div className="n-page" lang={locale} dir={dictionary.direction} data-motion={motionMode}>
      <DocumentLocale locale={locale} />
      <MotionObserver />
      <HashLanding />
      {world ? (
        <>
          <world.WorldStyles />
          <world.World mode={motionMode} rtl={dictionary.direction === 'rtl'} />
        </>
      ) : (
        <>
          <GlyphStage mode={motionMode} rtl={dictionary.direction === 'rtl'} />
          <GlyphDust mode={motionMode} />
        </>
      )}
      {shown('faq') && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <CommandBar siteName={s['site_name']} locale={locale} whatsappHref={whatsappHref} ctaLabel={ctaLabel} hiddenHashes={hiddenHashes} />
      <main id="main-content">
        <SectionBoundary name="hero">
          <Gate>
          <Hero
            headline={setting('hero_headline', dictionary.hero.headline)}
            subtext={setting('hero_subtext', dictionary.hero.subtext)}
            ctaPrimary={ctaLabel}
            ctaSecondary={secondaryCta}
            whatsappHref={whatsappHref}
            motionMode={motionMode}
            locale={locale}
          />
          </Gate>
        </SectionBoundary>
        {shown('about') && (
        <SectionBoundary name="about">
          {world ? (
            <world.WorldAbout
              locale={locale}
              title={setting('about_title', dictionary.about.title)}
              origin={setting('about_origin', dictionary.about.origin)}
              originHighlight={setting('about_origin_highlight', dictionary.about.originHighlight)}
              body={setting('about_body', dictionary.about.body)}
              highlight={setting('about_highlight', '') || undefined}
              note={setting('about_note', dictionary.about.note)}
              facts={[1, 2, 3].map(n => ({ title: setting(`about_fact_${n}_title`, ''), text: setting(`about_fact_${n}_text`, '') }))}
              hands={shown('capabilities') || shown('story')}
            />
          ) : (
          <WhoWeAre
            locale={locale}
            title={setting('about_title', dictionary.about.title)}
            origin={setting('about_origin', dictionary.about.origin)}
            originHighlight={setting('about_origin_highlight', dictionary.about.originHighlight)}
            body={setting('about_body', dictionary.about.body)}
            note={setting('about_note', dictionary.about.note)}
            highlight={setting('about_highlight', '') || undefined}
            facts={[1, 2, 3].map(n => ({ title: setting(`about_fact_${n}_title`, ''), text: setting(`about_fact_${n}_text`, '') }))}
            still={isOff('about_motion')}
          />
          )}
        </SectionBoundary>
        )}
        {shown('capabilities') && (
        <SectionBoundary name="capabilities">
          {world ? (
            <world.WorldServices
              services={services}
              locale={locale}
              title={setting('capabilities_title', dictionary.capabilities.title)}
              subtitle={setting('capabilities_subtitle', dictionary.capabilities.subtitle)}
              setting={setting}
              joins
              hands={shown('story')}
            />
          ) : (
          <Capabilities
            services={services}
            locale={locale}
            title={setting('capabilities_title', dictionary.capabilities.title)}
            subtitle={setting('capabilities_subtitle', dictionary.capabilities.subtitle)}
          />
          )}
        </SectionBoundary>
        )}
        {shown('story') && (
        <SectionBoundary name="story">
          {world && motionMode === 'standard' ? (
            <world.WithoutWorld instead={<Story locale={locale} contactLabel={ctaLabel} setting={setting} />}>
              <world.WorldStory locale={locale} contactLabel={ctaLabel} setting={setting} joins={shown('about') || shown('capabilities')} />
            </world.WithoutWorld>
          ) : (
          <Story
            locale={locale}
            contactLabel={ctaLabel}
            setting={setting}
          />
          )}
        </SectionBoundary>
        )}
        {shown('works') && (
        <SectionBoundary name="works">
          <Works
            projects={projects}
            locale={locale}
            title={setting('works_title', dictionary.works.title)}
            intro={setting('works_intro', locale === 'ar' ? 'شغلٌ خرج إلى الناس. أدِر العجلة وشاهد.' : 'Real projects, real results. Turn the wheel to explore.')}
            autoSpin={!isOff('works_autospin')}
          />
        </SectionBoundary>
        )}
        {shown('process') && (
        <SectionBoundary name="how-we-work">
          <HowWeWork
            locale={locale}
            title={setting('process_title', dictionary.process.title)}
            subtitle={setting('process_subtitle', dictionary.process.subtitle)}
            engagementTitle={setting('process_engagement_title', dictionary.process.engagementTitle)}
            engagementIntro={setting('process_engagement_intro', locale === 'ar' ? 'مشروعك يحدّد شكل التعاون، لا قالب جاهز.' : 'The way we work follows what the project needs, not a preset package.')}
            steps={[1, 2, 3, 4].map(n => ({
              label: setting(`process_step_${n}_label`, ''),
              heading: setting(`process_step_${n}_heading`, ''),
              body: setting(`process_step_${n}_body`, ''),
            }))}
            engagements={[1, 2, 3].map(n => ({
              type: setting(`process_engagement_${n}_type`, ''),
              description: setting(`process_engagement_${n}_description`, ''),
            }))}
            still={isOff('process_motion')}
          />
        </SectionBoundary>
        )}
        {shown('testimonials') && (
        <SectionBoundary name="testimonials">
          <Testimonials
            testimonials={testimonials}
            projects={projects}
            locale={locale}
            title={setting('testimonials_title', dictionary.testimonials.title)}
            autoplay={!isOff('testimonials_autoplay')}
            seconds={seconds}
          />
        </SectionBoundary>
        )}
        {shown('faq') && (
        <SectionBoundary name="faq">
          <FAQ
            locale={locale}
            title={setting('faq_title', dictionary.faq.title)}
            intro={setting('faq_intro', locale === 'ar' ? 'سؤال صريح، وجواب أصرح.' : 'Direct answers before we begin.')}
            items={faqItems}
          />
        </SectionBoundary>
        )}
        {shown('contact') && (
        <SectionBoundary name="contact">
          <ContactCTA
            contactEmail={s['contact_email']}
            phone={contactItems.find(item => item.enabled && item.icon === 'phone')?.href.replace('tel:', '')}
            locale={locale}
            title={setting('contact_title', `${dictionary.contact.titleTop} ${dictionary.contact.titleBottom}`)}
            support={setting('contact_support', dictionary.contact.body)}
            cta={ctaLabel}
            ideaLabel={setting('contact_idea_label', '')}
            ideaHint={setting('contact_idea_hint', '')}
            responseNote={setting('contact_response_note', locale === 'ar' ? 'نرد خلال ٢٤ ساعة' : 'We reply within 24 hours')}
          />
        </SectionBoundary>
        )}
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
