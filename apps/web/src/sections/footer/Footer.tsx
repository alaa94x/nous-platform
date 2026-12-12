import Link from 'next/link'
import {
  EnvelopeSimple, WhatsappLogo, Phone, InstagramLogo, LinkedinLogo,
  XLogo, TiktokLogo, YoutubeLogo, GithubLogo, BehanceLogo, DribbbleLogo,
  FacebookLogo, TelegramLogo, ThreadsLogo,
} from '@phosphor-icons/react/dist/ssr'
import type { Locale } from '@/i18n/config'
import { brandName } from '@/lib/brand'

// ── Types ─────────────────────────────────────────────────────────────────────

export type ContactIconSlug = 'email' | 'whatsapp' | 'phone'
export type SocialIconSlug  =
  | 'instagram' | 'linkedin' | 'x' | 'tiktok' | 'youtube'
  | 'github' | 'behance' | 'dribbble' | 'facebook' | 'telegram' | 'threads'

export interface ContactItem {
  id:        string
  label:     string
  href:      string
  icon:      ContactIconSlug
  primary:   boolean   // true = full-width accent button; false = secondary pill
  enabled:   boolean
}

export interface SocialItem {
  id:          string
  label:       string
  href:        string
  icon:        SocialIconSlug
  displayMode: 'text' | 'icon' | 'both'
  enabled:     boolean
}

export interface FooterProps {
  siteName?:        string
  contactItems?:    ContactItem[]
  socialItems?:     SocialItem[]
  companyName?:     string
  footerCopyright?: string
  locale?:         Locale
}

// ── Site-map navigation ─────────────────────────────────────────────────────
// These are the routes that had zero inbound links (the /services/* pages were
// orphans reachable only via the sitemap). Surfacing them in the footer makes
// them discoverable to visitors and passes internal link equity for SEO.

interface FooterNavGroup { title: string; links: { label: string; href: string }[] }

const FOOTER_NAV: FooterNavGroup[] = [
  {
    title: 'Services',
    links: [
      { label: 'AI & Automation',   href: '/services/ai' },
      { label: 'Full-Stack',        href: '/services/full-stack' },
      { label: 'Mobile Apps',       href: '/services/mobile' },
      { label: 'E-Commerce',        href: '/services/ecommerce' },
      { label: 'Cloud',             href: '/services/cloud' },
      { label: 'Design & Motion',   href: '/services/design' },
    ],
  },
  {
    title: 'Selected Work',
    links: [
      { label: 'Stitched',          href: '/work/stitched' },
      { label: 'Elite Collection',  href: '/work/elite-collections' },
      { label: 'The Seventh Sense', href: '/work/the-seventh-sense' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Home',              href: '/' },
      { label: 'Start a project',   href: '/contact' },
    ],
  },
]

// ── Icon maps ─────────────────────────────────────────────────────────────────

const CONTACT_ICONS: Record<ContactIconSlug, React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>> = {
  email:    EnvelopeSimple as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  whatsapp: WhatsappLogo   as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  phone:    Phone           as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
}

const SOCIAL_ICONS: Record<SocialIconSlug, React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>> = {
  instagram: InstagramLogo as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  linkedin:  LinkedinLogo  as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  x:         XLogo         as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  tiktok:    TiktokLogo    as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  youtube:   YoutubeLogo   as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  github:    GithubLogo    as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  behance:   BehanceLogo   as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  dribbble:  DribbbleLogo  as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  facebook:  FacebookLogo  as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  telegram:  TelegramLogo  as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
  threads:   ThreadsLogo   as unknown as React.ComponentType<{ size?: number; weight?: 'regular' | 'bold'; style?: React.CSSProperties }>,
}

// ── Defaults ──────────────────────────────────────────────────────────────────

export const DEFAULT_CONTACT_ITEMS: ContactItem[] = [
  { id: '1', label: 'we@nous.qa',           href: 'mailto:we@nous.qa',          icon: 'email',    primary: true,  enabled: true },
  { id: '2', label: 'WhatsApp',                href: 'https://wa.me/97477484004',     icon: 'whatsapp', primary: false, enabled: true },
  { id: '3', label: 'Call Us',                 href: 'tel:+97477484004',              icon: 'phone',    primary: false, enabled: true },
]

export const DEFAULT_SOCIAL_ITEMS: SocialItem[] = [
  { id: '1', label: 'LinkedIn',  href: 'https://linkedin.com/company/nous-qa', icon: 'linkedin',  displayMode: 'both', enabled: true },
  { id: '2', label: 'Instagram', href: 'https://instagram.com/nous.qa',        icon: 'instagram', displayMode: 'both', enabled: true },
]

// ── Component ─────────────────────────────────────────────────────────────────

export default function Footer({
  siteName: rawSiteName,
  companyName     = 'Nous',
  contactItems    = DEFAULT_CONTACT_ITEMS,
  socialItems     = DEFAULT_SOCIAL_ITEMS,
  footerCopyright,
  locale           = 'en',
}: FooterProps) {
  const siteName = brandName(rawSiteName)
  const isAr = locale === 'ar'
  const home = isAr ? '/ar' : '/'
  const year      = new Date().getFullYear()
  // Admin can override the copyright line verbatim; otherwise auto-generate it
  // so the year stays current without anyone having to edit it each January.
  const copyright = footerCopyright?.trim() || (isAr
    ? `© ${year} ${companyName}. جميع الحقوق محفوظة.`
    : `© ${year} ${companyName}. All Rights Reserved.`)
  const footerNav = isAr ? [
    {
      title: 'الخدمات',
      links: [
        { label: 'الذكاء الاصطناعي والأتمتة', href: '/ar/services/ai' },
        { label: 'المنصات الرقمية', href: '/ar/services/full-stack' },
        { label: 'تطبيقات الجوال', href: '/ar/services/mobile' },
        { label: 'التجارة الإلكترونية', href: '/ar/services/ecommerce' },
        { label: 'السحابة والتوسع', href: '/ar/services/cloud' },
        { label: 'التصميم والحركة', href: '/ar/services/design' },
      ],
    },
    {
      title: 'أعمال مختارة',
      links: [
        { label: 'ستيتشد', href: '/ar/work/stitched' },
        { label: 'إيليت كولكشن', href: '/ar/work/elite-collections' },
        { label: 'الحاسة السابعة', href: '/ar/work/the-seventh-sense' },
      ],
    },
    {
      title: 'نوس',
      links: [
        { label: 'الرئيسية', href: '/ar' },
        { label: 'ابدأ مشروعك', href: '/ar/contact' },
      ],
    },
  ] : FOOTER_NAV

  const localizedContactItems = isAr
    ? contactItems.map(item => ({
        ...item,
        label: item.icon === 'phone' ? 'اتصل بنا' : item.icon === 'whatsapp' ? 'واتساب' : item.label,
      }))
    : contactItems
  const contacts = localizedContactItems.filter(c => c.enabled)
  const socials = socialItems.filter(s => s.enabled)

  return (
    <footer aria-label={isAr ? 'تذييل الموقع' : 'Site footer'} lang={locale} dir={isAr ? 'rtl' : 'ltr'} className="n-chrome n-footer">
      <div className="n-container">
        <div className="n-footer__top">
          <div className="n-footer__brand">
            <Link href={home} className="n-footer__logo" aria-label={isAr ? `${siteName}، الرئيسية` : `${siteName}, home`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/nous-logo-light.svg" alt="" width={50} height={20} />
              <span dir="ltr">{siteName}</span>
            </Link>
            <p className="n-small">
              {isAr
                ? 'استوديو تقني يبني أنظمة الذكاء الاصطناعي والمنصات الرقمية والتطبيقات، بالعربية والإنجليزية.'
                : 'A technology studio building AI systems, digital platforms and apps, in Arabic and English.'}
            </p>
            <ul className="n-footer__contact">
              {contacts.map(item => {
                const Icon = CONTACT_ICONS[item.icon]
                const external = item.href.startsWith('http')
                return (
                  <li key={item.id}>
                    <a href={item.href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} dir={item.icon === 'email' ? 'ltr' : undefined}>
                      {Icon && <Icon size={18} weight="regular" />}
                      <span>{item.label}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>

          <nav className="n-footer__nav" aria-label={isAr ? 'روابط الموقع' : 'Site links'}>
            {footerNav.map(group => (
              <div key={group.title}>
                <p className="n-footer__heading">{group.title}</p>
                <ul>
                  {group.links.map(link => (
                    <li key={link.href}><Link href={link.href}>{link.label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="n-footer__bottom">
          <p className="n-small">{copyright}</p>
          {socials.length > 0 && (
            <ul className="n-footer__social">
              {socials.map(item => {
                const Icon = SOCIAL_ICONS[item.icon]
                return (
                  <li key={item.id}>
                    <a href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label}>
                      {Icon && <Icon size={20} weight="regular" />}
                      {item.displayMode !== 'icon' && <span>{item.label}</span>}
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      <style>{`
        .n-footer {
          position: relative;
          z-index: 10;
          padding: 64px 0 32px;
          background: var(--n-tint);
          color: var(--n-ink);
          border-top: 1px solid var(--n-line);
          font-family: var(--font-body);
        }
        .n-footer[dir="rtl"] { font-family: var(--font-arabic); }
        .n-footer ul { margin: 0; padding: 0; list-style: none; }
        .n-footer__top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr); gap: 64px; }
        .n-footer__brand { display: grid; align-content: start; gap: 16px; max-width: 340px; }
        .n-footer__brand .n-small { margin: 0; }
        .n-footer__logo { display: inline-flex; align-items: center; gap: 8px; color: var(--n-ink); }
        .n-footer__logo img { width: 50px; height: 20px; object-fit: contain; }
        .n-footer__logo span { font-family: var(--font-display); font-size: 20px; font-weight: 600; letter-spacing: -.03em; }
        .n-footer__contact { display: grid; gap: 4px; }
        .n-footer__contact a { display: inline-flex; align-items: center; gap: 10px; min-height: 36px; font-size: 14px; color: var(--n-body); }
        .n-footer__contact svg { color: var(--n-accent); }
        .n-footer__nav { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px; }
        .n-footer__heading { margin: 0 0 12px; font-size: 14px; font-weight: 600; color: var(--n-ink); }
        .n-footer__nav ul { display: grid; gap: 2px; }
        .n-footer__nav a { display: inline-flex; align-items: center; min-height: 32px; font-size: 14px; color: var(--n-body); }
        .n-footer__bottom {
          display: flex; align-items: center; justify-content: space-between; gap: 16px;
          margin-top: 56px; padding-top: 24px; border-top: 1px solid var(--n-line);
        }
        .n-footer__bottom .n-small { margin: 0; }
        .n-footer__social { display: flex; gap: 8px; }
        .n-footer__social a { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 10px; border-radius: 999px; font-size: 14px; color: var(--n-body); }
        @media (hover: hover) and (pointer: fine) {
          .n-footer a { transition: color var(--motion-ui) ease; }
          .n-footer__nav a:hover, .n-footer__contact a:hover, .n-footer__social a:hover { color: var(--n-ink); }
        }
        @media (max-width: 860px) {
          .n-footer { padding: 56px 0 28px; }
          .n-footer__top { grid-template-columns: 1fr; gap: 40px; }
          .n-footer__nav { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .n-footer__bottom { flex-direction: column-reverse; align-items: flex-start; }
        }
      `}</style>
    </footer>
  )
}
