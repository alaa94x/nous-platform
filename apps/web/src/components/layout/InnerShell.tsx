// Shared light shell for every page except the homepage: the same command bar,
// reveal observer, closing contact block and Footer, so moving between
// pages never feels like changing websites.
import type { ReactNode } from 'react'
import CommandBar from '@/components/nav/CommandBar'
import DocumentLocale from '@/components/language/DocumentLocale'
import MotionObserver from '@/components/motion/MotionObserver'
import ContactCTA from '@/sections/contact/ContactCTA'
import Footer from '@/sections/footer/Footer'
import { getSiteChrome } from '@/lib/site-chrome'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'

interface InnerShellProps {
  locale?: Locale
  children: ReactNode
  /** Closing "Got an idea?" block above the footer. Off on the contact page. */
  withContact?: boolean
  /** Floating command bar. Off on the contact page, which is itself the form. */
  withBar?: boolean
}

export default async function InnerShell({ locale = 'en', children, withContact = true, withBar = true }: InnerShellProps) {
  const chrome = await getSiteChrome()
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
  const whatsappHref = chrome.contactItems.find(item => item.enabled && item.icon === 'whatsapp')?.href
    ?? 'https://wa.me/97477484004'
  const phone = chrome.contactItems.find(item => item.enabled && item.icon === 'phone')?.href.replace('tel:', '')

  return (
    <div className="n-page n-inner" lang={locale} dir={dictionary.direction}>
      <DocumentLocale locale={locale} />
      <MotionObserver />
      <CommandBar siteName={chrome.siteName} locale={locale} whatsappHref={whatsappHref} ctaLabel={dictionary.hero.primary} withHero={false} withBar={withBar} />
      <main id="main-content">
        {children}
        {withContact && (
          <ContactCTA
            contactEmail={chrome.contactEmail}
            phone={phone}
            locale={locale}
            title={`${dictionary.contact.titleTop} ${dictionary.contact.titleBottom}`}
            support={dictionary.contact.body}
            cta={dictionary.hero.primary}
            responseNote={isAr ? 'نرد خلال ٢٤ ساعة' : 'We reply within 24 hours'}
          />
        )}
      </main>
      <Footer
        siteName={chrome.siteName}
        companyName={chrome.companyName}
        contactItems={chrome.contactItems}
        socialItems={chrome.socialItems}
        footerCopyright={chrome.footerCopyright}
        locale={locale}
      />
    </div>
  )
}
