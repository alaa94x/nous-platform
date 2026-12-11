'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { List, X } from '@phosphor-icons/react'
import LanguageSwitch from '@/components/language/LanguageSwitch'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'

interface NavProps {
  siteName?: string
  variant?: 'default' | 'contact'
  locale?: Locale
  showLanguageSwitch?: boolean
  /** Label for the contact button, so it matches the page's primary CTA. */
  ctaLabel?: string
}

// Absolute-path anchors so links resolve from any route, not just the homepage.
export default function Nav({
  siteName = 'nous.',
  locale = 'en',
  showLanguageSwitch = false,
  ctaLabel,
}: NavProps = {}) {
  const [open, setOpen] = useState(false)
  const dictionary = getDictionary(locale)
  const home = locale === 'ar' ? '/ar' : '/'
  const contactHref = locale === 'ar' ? '/ar/contact' : '/contact'
  const links = [
    { href: `${home}#capabilities`, label: dictionary.nav.capabilities },
    { href: `${home}#works`, label: dictionary.nav.proof },
    { href: `${home}#how-we-work`, label: dictionary.nav.process },
    { href: `${home}#faq`, label: dictionary.nav.faq },
  ]
  const cta = ctaLabel ?? dictionary.nav.contact

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="n-chrome n-nav" dir={dictionary.direction} lang={locale} data-open={open ? 'true' : 'false'}>
      <nav className="n-nav__bar" aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
        <Link
          href={home}
          className="n-nav__brand"
          aria-label={locale === 'ar' ? `${siteName}، العودة إلى الرئيسية` : `${siteName}, return to homepage`}
          onClick={() => setOpen(false)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/nous-logo.svg" alt="" width={50} height={20} />
          <span dir="ltr">{siteName}</span>
        </Link>

        <ul className="n-nav__links">
          {links.map(link => (
            <li key={link.href}><a href={link.href}>{link.label}</a></li>
          ))}
        </ul>

        <div className="n-nav__actions">
          {showLanguageSwitch && <LanguageSwitch locale={locale} label={dictionary.nav.switchLabel} />}
          <Link href={contactHref} className="n-btn n-btn--primary n-btn--sm n-nav__cta">{cta}</Link>
          <button
            type="button"
            className="n-nav__toggle"
            aria-expanded={open}
            aria-controls="n-nav-menu"
            aria-label={open ? dictionary.nav.close : dictionary.nav.menu}
            onClick={() => setOpen(value => !value)}
          >
            {open ? <X size={22} weight="regular" /> : <List size={22} weight="regular" />}
          </button>
        </div>
      </nav>

      <div id="n-nav-menu" className="n-nav__menu" hidden={!open}>
        <ul>
          {links.map(link => (
            <li key={link.href}><a href={link.href} onClick={() => setOpen(false)}>{link.label}</a></li>
          ))}
        </ul>
        <Link href={contactHref} className="n-btn n-btn--primary" onClick={() => setOpen(false)}>{cta}</Link>
      </div>

      <style>{`
        .n-nav {
          position: fixed;
          z-index: 300;
          top: 12px;
          left: 0;
          right: 0;
          padding-inline: 12px;
          pointer-events: none;
        }
        .n-nav__bar,
        .n-nav__menu {
          pointer-events: auto;
          max-width: calc(var(--n-container) + 24px);
          margin-inline: auto;
          background: rgba(246, 250, 240, .82);
          border: 1px solid var(--n-line);
          border-radius: var(--n-r-md);
          box-shadow: var(--n-shadow);
          backdrop-filter: blur(16px) saturate(140%);
          -webkit-backdrop-filter: blur(16px) saturate(140%);
        }
        @supports not (backdrop-filter: blur(1px)) {
          .n-nav__bar, .n-nav__menu { background: #F6FAF0; }
        }
        .n-nav__bar {
          height: 60px;
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          gap: 24px;
          padding-inline: 16px 10px;
        }
        [dir="rtl"] .n-nav__bar { padding-inline: 16px 10px; }
        .n-nav__brand { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; justify-self: start; color: var(--n-ink); }
        .n-nav__brand img { width: 50px; height: 20px; object-fit: contain; }
        .n-nav__brand span { font-family: var(--font-display); font-size: 20px; font-weight: 600; letter-spacing: -.03em; }
        .n-nav__links { display: flex; gap: 4px; margin: 0; padding: 0; list-style: none; }
        .n-nav__links a {
          display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px;
          border-radius: 999px; font-size: 14px; font-weight: 500; color: var(--n-body);
          transition: color var(--motion-ui) ease, background-color var(--motion-ui) ease;
        }
        @media (hover: hover) and (pointer: fine) {
          .n-nav__links a:hover { color: var(--n-ink); background: rgba(8, 71, 52, .06); }
          .n-lang:hover { color: var(--n-ink); background: rgba(8, 71, 52, .06); }
        }
        .n-nav__actions { display: flex; align-items: center; justify-content: flex-end; gap: 6px; }
        .n-lang {
          display: inline-flex; align-items: center; justify-content: center;
          min-width: 44px; min-height: 40px; padding: 0 12px; border-radius: 999px;
          font-size: 14px; font-weight: 500; color: var(--n-body);
          transition: color var(--motion-ui) ease, background-color var(--motion-ui) ease;
        }
        .n-lang[lang="ar"] { font-family: var(--font-arabic); }
        .n-lang[lang="en"] { font-family: var(--font-body); }
        .n-nav__toggle {
          display: none; width: 44px; height: 44px; align-items: center; justify-content: center;
          border-radius: 999px; color: var(--n-ink); cursor: pointer;
        }
        .n-nav__menu { margin-top: 8px; padding: 8px; }
        .n-nav__menu[hidden] { display: none; }
        .n-nav__menu ul { margin: 0 0 8px; padding: 0; list-style: none; }
        .n-nav__menu li a {
          display: flex; align-items: center; min-height: 52px; padding: 0 14px;
          border-radius: var(--n-r-sm); font-size: 17px; font-weight: 500; color: var(--n-ink);
        }
        .n-nav__menu li a:active { background: rgba(8, 71, 52, .06); }
        .n-nav__menu .n-btn { width: 100%; }

        @media (max-width: 960px) {
          .n-nav__bar { grid-template-columns: 1fr auto; padding-inline: 14px 6px; }
          .n-nav__links, .n-nav__cta { display: none; }
          .n-nav__toggle { display: inline-flex; }
        }
        @media (min-width: 961px) {
          .n-nav__menu { display: none !important; }
        }
      `}</style>
    </header>
  )
}
