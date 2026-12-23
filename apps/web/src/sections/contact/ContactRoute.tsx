import InnerShell from '@/components/layout/InnerShell'
import { getSiteChrome } from '@/lib/site-chrome'
import ContactPage, { type ContactService } from '@/sections/contact/ContactPage'
import { getHomePageData } from '@/lib/home-data'
import type { Locale } from '@/i18n/config'

interface ServiceSource {
  id: string
  idx?: string | null
  name: string
  name_ar?: string | null
  name_tech?: string | null
  name_tech_ar?: string | null
  category?: string | null
  tech_pills?: string[] | null
  engineering_stack?: string[] | null
}

export default async function ContactRoute({ locale }: { locale: Locale }) {
  const [{ settings, services: sourceServices }, chrome] = await Promise.all([getHomePageData(), getSiteChrome()])
  const whatsapp = chrome.contactItems.find(item => item.enabled && item.icon === 'phone')?.href.replace('tel:', '')
  const services: ContactService[] = (sourceServices as ServiceSource[]).map(service => ({
    id: service.id,
    idx: service.idx ?? null,
    name: service.name_tech || service.name,
    name_ar: service.name_tech_ar || service.name_ar || null,
    category: service.category ?? null,
    tech_pills: service.tech_pills ?? service.engineering_stack ?? [],
  }))

  return (
    <InnerShell locale={locale} withContact={false} withBar={false}>
      <ContactPage
        services={services}
        contactEmail={settings['contact_email']}
        whatsapp={whatsapp}
        locale={locale}
        motionMode={settings['hero_motion_mode'] === 'calm' || settings['hero_motion_mode'] === 'off' ? settings['hero_motion_mode'] : 'standard'}
      />
    </InnerShell>
  )
}
