'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useCloseOnScroll } from '@/hooks/useCloseOnScroll'
import { CaretDown, MagnifyingGlass } from '@phosphor-icons/react'

/**
 * The country the visitor is in, read from their device's time zone: nothing
 * to allow and nothing sent anywhere. The browser's language says little here
 * (English in Qatar is usually set to US or UK). Null when it can't be told.
 */
export function countryHere() {
  try {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
    return COUNTRY_CODES.find(({ iso }) => {
      const region = new Intl.Locale(`und-${iso}`) as Intl.Locale & { getTimeZones?: () => string[]; timeZones?: string[] }
      return (region.getTimeZones?.() ?? region.timeZones)?.includes(timeZone)
    })?.iso ?? null
  } catch {
    return null
  }
}

export const COUNTRY_CODES = [
  { iso: 'QA', code: '+974', name: 'Qatar',               flag: '🇶🇦' },
  { iso: 'SA', code: '+966', name: 'Saudi Arabia',        flag: '🇸🇦' },
  { iso: 'AE', code: '+971', name: 'UAE',                 flag: '🇦🇪' },
  { iso: 'KW', code: '+965', name: 'Kuwait',              flag: '🇰🇼' },
  { iso: 'OM', code: '+968', name: 'Oman',                flag: '🇴🇲' },
  { iso: 'BH', code: '+973', name: 'Bahrain',             flag: '🇧🇭' },
  { iso: 'AF', code: '+93',  name: 'Afghanistan',         flag: '🇦🇫' },
  { iso: 'AL', code: '+355', name: 'Albania',             flag: '🇦🇱' },
  { iso: 'DZ', code: '+213', name: 'Algeria',             flag: '🇩🇿' },
  { iso: 'AR', code: '+54',  name: 'Argentina',           flag: '🇦🇷' },
  { iso: 'AU', code: '+61',  name: 'Australia',           flag: '🇦🇺' },
  { iso: 'AT', code: '+43',  name: 'Austria',             flag: '🇦🇹' },
  { iso: 'AZ', code: '+994', name: 'Azerbaijan',          flag: '🇦🇿' },
  { iso: 'BD', code: '+880', name: 'Bangladesh',          flag: '🇧🇩' },
  { iso: 'BE', code: '+32',  name: 'Belgium',             flag: '🇧🇪' },
  { iso: 'BR', code: '+55',  name: 'Brazil',              flag: '🇧🇷' },
  { iso: 'BG', code: '+359', name: 'Bulgaria',            flag: '🇧🇬' },
  { iso: 'CA', code: '+1',   name: 'Canada',              flag: '🇨🇦' },
  { iso: 'CL', code: '+56',  name: 'Chile',               flag: '🇨🇱' },
  { iso: 'CN', code: '+86',  name: 'China',               flag: '🇨🇳' },
  { iso: 'CO', code: '+57',  name: 'Colombia',            flag: '🇨🇴' },
  { iso: 'HR', code: '+385', name: 'Croatia',             flag: '🇭🇷' },
  { iso: 'CZ', code: '+420', name: 'Czech Republic',      flag: '🇨🇿' },
  { iso: 'DK', code: '+45',  name: 'Denmark',             flag: '🇩🇰' },
  { iso: 'EG', code: '+20',  name: 'Egypt',               flag: '🇪🇬' },
  { iso: 'EE', code: '+372', name: 'Estonia',             flag: '🇪🇪' },
  { iso: 'ET', code: '+251', name: 'Ethiopia',            flag: '🇪🇹' },
  { iso: 'FI', code: '+358', name: 'Finland',             flag: '🇫🇮' },
  { iso: 'FR', code: '+33',  name: 'France',              flag: '🇫🇷' },
  { iso: 'DE', code: '+49',  name: 'Germany',             flag: '🇩🇪' },
  { iso: 'GH', code: '+233', name: 'Ghana',               flag: '🇬🇭' },
  { iso: 'GR', code: '+30',  name: 'Greece',              flag: '🇬🇷' },
  { iso: 'HK', code: '+852', name: 'Hong Kong',           flag: '🇭🇰' },
  { iso: 'HU', code: '+36',  name: 'Hungary',             flag: '🇭🇺' },
  { iso: 'IN', code: '+91',  name: 'India',               flag: '🇮🇳' },
  { iso: 'ID', code: '+62',  name: 'Indonesia',           flag: '🇮🇩' },
  { iso: 'IR', code: '+98',  name: 'Iran',                flag: '🇮🇷' },
  { iso: 'IQ', code: '+964', name: 'Iraq',                flag: '🇮🇶' },
  { iso: 'IE', code: '+353', name: 'Ireland',             flag: '🇮🇪' },
  { iso: 'IL', code: '+972', name: 'Israel',              flag: '🇮🇱' },
  { iso: 'IT', code: '+39',  name: 'Italy',               flag: '🇮🇹' },
  { iso: 'JP', code: '+81',  name: 'Japan',               flag: '🇯🇵' },
  { iso: 'JO', code: '+962', name: 'Jordan',              flag: '🇯🇴' },
  { iso: 'KZ', code: '+7',   name: 'Kazakhstan',          flag: '🇰🇿' },
  { iso: 'KE', code: '+254', name: 'Kenya',               flag: '🇰🇪' },
  { iso: 'KR', code: '+82',  name: 'South Korea',         flag: '🇰🇷' },
  { iso: 'LB', code: '+961', name: 'Lebanon',             flag: '🇱🇧' },
  { iso: 'LY', code: '+218', name: 'Libya',               flag: '🇱🇾' },
  { iso: 'LT', code: '+370', name: 'Lithuania',           flag: '🇱🇹' },
  { iso: 'MY', code: '+60',  name: 'Malaysia',            flag: '🇲🇾' },
  { iso: 'MX', code: '+52',  name: 'Mexico',              flag: '🇲🇽' },
  { iso: 'MA', code: '+212', name: 'Morocco',             flag: '🇲🇦' },
  { iso: 'NL', code: '+31',  name: 'Netherlands',         flag: '🇳🇱' },
  { iso: 'NZ', code: '+64',  name: 'New Zealand',         flag: '🇳🇿' },
  { iso: 'NG', code: '+234', name: 'Nigeria',             flag: '🇳🇬' },
  { iso: 'NO', code: '+47',  name: 'Norway',              flag: '🇳🇴' },
  { iso: 'PK', code: '+92',  name: 'Pakistan',            flag: '🇵🇰' },
  { iso: 'PS', code: '+970', name: 'Palestine',           flag: '🇵🇸' },
  { iso: 'PH', code: '+63',  name: 'Philippines',         flag: '🇵🇭' },
  { iso: 'PL', code: '+48',  name: 'Poland',              flag: '🇵🇱' },
  { iso: 'PT', code: '+351', name: 'Portugal',            flag: '🇵🇹' },
  { iso: 'RO', code: '+40',  name: 'Romania',             flag: '🇷🇴' },
  { iso: 'RU', code: '+7',   name: 'Russia',              flag: '🇷🇺' },
  { iso: 'SN', code: '+221', name: 'Senegal',             flag: '🇸🇳' },
  { iso: 'RS', code: '+381', name: 'Serbia',              flag: '🇷🇸' },
  { iso: 'SG', code: '+65',  name: 'Singapore',           flag: '🇸🇬' },
  { iso: 'ZA', code: '+27',  name: 'South Africa',        flag: '🇿🇦' },
  { iso: 'ES', code: '+34',  name: 'Spain',               flag: '🇪🇸' },
  { iso: 'LK', code: '+94',  name: 'Sri Lanka',           flag: '🇱🇰' },
  { iso: 'SE', code: '+46',  name: 'Sweden',              flag: '🇸🇪' },
  { iso: 'CH', code: '+41',  name: 'Switzerland',         flag: '🇨🇭' },
  { iso: 'SY', code: '+963', name: 'Syria',               flag: '🇸🇾' },
  { iso: 'TW', code: '+886', name: 'Taiwan',              flag: '🇹🇼' },
  { iso: 'TZ', code: '+255', name: 'Tanzania',            flag: '🇹🇿' },
  { iso: 'TH', code: '+66',  name: 'Thailand',            flag: '🇹🇭' },
  { iso: 'TN', code: '+216', name: 'Tunisia',             flag: '🇹🇳' },
  { iso: 'TR', code: '+90',  name: 'Turkey',              flag: '🇹🇷' },
  { iso: 'UG', code: '+256', name: 'Uganda',              flag: '🇺🇬' },
  { iso: 'UA', code: '+380', name: 'Ukraine',             flag: '🇺🇦' },
  { iso: 'GB', code: '+44',  name: 'United Kingdom',      flag: '🇬🇧' },
  { iso: 'US', code: '+1',   name: 'United States',       flag: '🇺🇸' },
  { iso: 'UY', code: '+598', name: 'Uruguay',             flag: '🇺🇾' },
  { iso: 'UZ', code: '+998', name: 'Uzbekistan',          flag: '🇺🇿' },
  { iso: 'VN', code: '+84',  name: 'Vietnam',             flag: '🇻🇳' },
  { iso: 'YE', code: '+967', name: 'Yemen',               flag: '🇾🇪' },
  { iso: 'ZM', code: '+260', name: 'Zambia',              flag: '🇿🇲' },
  { iso: 'ZW', code: '+263', name: 'Zimbabwe',            flag: '🇿🇼' },
]

interface CountryPickerProps {
  /** ISO country code, since several countries share a dial code. */
  value: string
  onChange: (iso: string) => void
  labels: { button: string; search: string; empty: string; results: string }
}

/** Light popover for the phone country code, with search. Escape, outside clicks and page scroll close it. */
export default function CountryPicker({ value, onChange, labels }: CountryPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const wrap = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const listId = useId()
  const selected = COUNTRY_CODES.find(item => item.iso === value) ?? COUNTRY_CODES[0]

  useCloseOnScroll(open, () => { setOpen(false); setQuery('') })

  useEffect(() => {
    if (!open) return
    search.current?.focus()
    const onDown = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const term = query.trim().toLowerCase()
  const matches = term
    ? COUNTRY_CODES.filter(item => item.name.toLowerCase().includes(term) || item.code.includes(term) || item.iso.toLowerCase() === term)
    : COUNTRY_CODES

  const pick = (iso: string) => {
    onChange(iso)
    setOpen(false)
    setQuery('')
    trigger.current?.focus()
  }

  return (
    <div className="n-cc" ref={wrap}>
      <button
        ref={trigger}
        type="button"
        className="n-cc__btn"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${labels.button}: ${selected.name} ${selected.code}`}
        onClick={() => setOpen(current => !current)}
      >
        <span aria-hidden="true">{selected.flag}</span>
        <span dir="ltr">{selected.code}</span>
        <CaretDown size={14} weight="bold" aria-hidden="true" />
      </button>
      {open && (
        <div className="n-cc__pop">
          <label className="n-cc__search">
            <MagnifyingGlass size={16} aria-hidden="true" />
            <span className="n-sr">{labels.search}</span>
            <input ref={search} type="text" enterKeyHint="search" value={query} placeholder={labels.search} onChange={event => setQuery(event.target.value)} autoComplete="off" />
          </label>
          <p role="status" className="n-sr">{term ? (matches.length ? `${labels.results}: ${matches.length}` : labels.empty) : ''}</p>
          <ul id={listId} aria-label={labels.button} className="n-cc__list">
            {matches.length === 0 && <li className="n-cc__empty">{labels.empty}</li>}
            {matches.map(item => (
              <li key={item.iso}>
                <button type="button" aria-current={item.iso === selected.iso || undefined} onClick={() => pick(item.iso)}>
                  <span aria-hidden="true">{item.flag}</span>
                  <span className="n-cc__name">{item.name}</span>
                  <span dir="ltr" className="n-cc__code">{item.code}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
