'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { localizedPath, type Locale } from '@/i18n/config'

interface LanguageSwitchProps {
  locale: Locale
  label: string
  className?: string
}

export default function LanguageSwitch({ locale, label, className = '' }: LanguageSwitchProps) {
  const pathname = usePathname() || '/'
  const nextLocale: Locale = locale === 'ar' ? 'en' : 'ar'

  return (
    <Link
      href={localizedPath(pathname, nextLocale)}
      hrefLang={nextLocale}
      lang={nextLocale}
      aria-label={label}
      className={`n-lang ${className}`}
    >
      {nextLocale === 'ar' ? 'عربي' : 'EN'}
    </Link>
  )
}
