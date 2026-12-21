import { ViewTransition } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, EnvelopeSimple, Phone, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'
import { CONTACT_MORPH, MORPH_CLASS } from '@/lib/morph'

interface ContactCTAProps {
  contactEmail?: string
  /** One number for calls and WhatsApp, in international form, e.g. +97477484004. */
  phone?: string
  locale?: Locale
  title?: string
  support?: string
  cta?: string
  responseNote?: string
}

export default function ContactCTA({ contactEmail = 'we@nous.qa', phone = '+97477484004', locale = 'en', title, support, cta, responseNote }: ContactCTAProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const digits = phone.replace(/[^\d]/g, '')
  // +974 7748 4004: country code, then the local number in groups of four.
  const phoneLabel = digits.length > 8 ? `+${digits.slice(0, -8)} ${digits.slice(-8, -4)} ${digits.slice(-4)}` : phone

  return (
    <section id="contact" className="n-section n-cta" lang={locale} dir={dictionary.direction} aria-labelledby="contact-title">
      <div className="n-container">
        {/* P2: the panel grows into the brief on the contact page. */}
        <ViewTransition name={CONTACT_MORPH} share={MORPH_CLASS} default="none">
        <div className="n-cta__panel" data-reveal="copy">
          <h2 id="contact-title" className="n-h2">{title ?? `${dictionary.contact.titleTop} ${dictionary.contact.titleBottom}`}</h2>
          <p className="n-lead">{support ?? dictionary.contact.body}</p>
          <div className="n-cta__actions">
            <Link href={isAr ? '/ar/contact' : '/contact'} className="n-btn n-btn--primary">
              {cta ?? dictionary.contact.cta}
              <Arrow size={18} weight="regular" aria-hidden="true" />
            </Link>
            <a href={`mailto:${contactEmail}`} className="n-btn n-btn--secondary" dir="ltr">
              <EnvelopeSimple size={18} weight="regular" aria-hidden="true" />
              {contactEmail}
            </a>
          </div>
          {digits && (
            <div className="n-cta__phone">
              <a href={`tel:+${digits}`} className="n-cta__number" dir="ltr" aria-label={`${isAr ? 'اتصل على' : 'Call'} ${phoneLabel}`}>
                <Phone size={18} weight="regular" aria-hidden="true" />
                {phoneLabel}
              </a>
              <a
                href={`https://wa.me/${digits}`}
                className="n-cta__wa"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={isAr ? 'راسلنا على واتساب' : 'Message us on WhatsApp'}
                title={isAr ? 'واتساب' : 'WhatsApp'}
              >
                <WhatsappLogo size={18} weight="regular" aria-hidden="true" />
              </a>
              <span className="n-small">{isAr ? 'للاتصال و واتساب' : 'Call or WhatsApp'}</span>
            </div>
          )}
          {responseNote && <p className="n-small">{responseNote}</p>}
        </div>
        </ViewTransition>
      </div>

      <style>{`
        .n-cta { padding-bottom: var(--n-section); }
        .n-cta__panel {
          display: grid;
          justify-items: center;
          gap: 20px;
          padding: clamp(48px, 7vw, 88px) 24px;
          text-align: center;
          border-radius: var(--n-r-md);
          background:
            radial-gradient(ellipse 60% 80% at 50% 0%, color-mix(in srgb, var(--n-card) 70%, transparent), transparent 70%),
            var(--n-tint);
        }
        /* The glyph stage's field settles into the panel's edge (T8). */
        .n-cta__panel { transition: box-shadow .6s var(--ease-out); }
        .n-cta__panel[data-settled] { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--n-mark) 55%, transparent); }
        .n-cta__panel .n-h2 { max-width: 16ch; }
        .n-cta__panel .n-lead { margin-inline: auto; }
        .n-cta__actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-top: 8px; }
        .n-cta__panel .n-small { margin: 0; }
        .n-cta__phone { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px 12px; }
        .n-cta__number {
          display: inline-flex; align-items: center; gap: 8px;
          font-size: var(--t-lead); font-weight: 500; color: var(--n-ink);
          font-variant-numeric: tabular-nums; letter-spacing: .01em;
          text-decoration: underline; text-decoration-color: var(--n-line); text-underline-offset: 5px;
          transition: text-decoration-color .2s var(--ease-out);
        }
        .n-cta__number:hover { text-decoration-color: currentColor; }
        .n-cta__wa {
          display: grid; place-items: center; width: 36px; height: 36px;
          border: 1px solid var(--n-line); border-radius: 999px; color: var(--n-ink);
          transition: background-color .2s var(--ease-out), transform .2s var(--ease-out);
        }
        .n-cta__wa:hover { background: color-mix(in srgb, var(--n-card) 80%, transparent); }
        .n-cta__wa:active { transform: scale(.96); }
        .n-cta__phone .n-small { flex-basis: 100%; }
        @media (max-width: 480px) {
          .n-cta__actions { width: 100%; }
          .n-cta__actions .n-btn { flex: 1 1 100%; }
        }
      `}</style>
    </section>
  )
}
