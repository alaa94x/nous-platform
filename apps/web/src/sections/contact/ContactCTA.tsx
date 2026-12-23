import { ViewTransition } from 'react'
import { Phone, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'
import { CONTACT_MORPH, MORPH_CLASS } from '@/lib/morph'
import MindPortal from './MindPortal'

interface ContactCTAProps {
  contactEmail?: string
  /** One number for calls and WhatsApp, in international form, e.g. +97477484004. */
  phone?: string
  locale?: Locale
  title?: string
  support?: string
  cta?: string
  responseNote?: string
  /** The idea field's label, and the hint inside it. */
  ideaLabel?: string
  ideaHint?: string
}

export default function ContactCTA({ contactEmail = 'we@nous.qa', phone = '+97477484004', locale = 'en', title, support, cta, responseNote, ideaLabel, ideaHint }: ContactCTAProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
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
          <MindPortal
            rtl={isAr}
            href={isAr ? '/ar/contact' : '/contact'}
            cta={cta ?? dictionary.contact.cta}
            email={contactEmail}
            label={ideaLabel || (isAr ? 'ما فكرتك؟' : "What's your idea?")}
            placeholder={ideaHint || (isAr ? 'سطر واحد يكفي للبداية' : 'One line is enough to start')}
          />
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
              <span className="n-small">{isAr ? 'اتصال أو واتساب' : 'Call or WhatsApp'}</span>
            </div>
          )}
          {responseNote && <p className="n-small n-cta__note">{responseNote}</p>}
        </div>
        </ViewTransition>
      </div>

      <style>{`
        .n-cta { padding-bottom: var(--n-section); }
        /* The copy and the idea field on the start side; the mind on the other, its ring whole and centred in the panel's height. */
        .n-cta { overflow-x: clip; }
        .n-cta__panel {
          position: relative;
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.02fr);
          column-gap: clamp(16px, 3vw, 48px);
          row-gap: 18px;
          align-content: center;
          min-height: 560px;
          margin-top: 64px;
          padding: clamp(40px, 4.6vw, 64px);
          border-radius: var(--n-r-md);
          background:
            radial-gradient(ellipse 52% 90% at var(--mind-x, 73%) 50%, rgb(124 107 242 / .22), transparent 72%),
            var(--n-tint);
        }
        [dir="rtl"] .n-cta__panel { --mind-x: 27%; }
        .n-cta__panel > * { grid-column: 1; }
        .n-cta__panel .n-h2 { max-width: 16ch; }
        .n-cta__panel .n-lead { max-width: 44ch; }
        .n-cta__mind { position: absolute; inset-block: 0; inset-inline-end: 0; width: 54%; pointer-events: none; }
        .n-cta__mind canvas {
          position: absolute; inset: 0; display: block; width: 100%; height: 100%;
        }
        .n-cta__idea { display: grid; gap: 8px; margin-top: 6px; }
        .n-cta__label { font-size: 15px; font-weight: 600; color: var(--n-ink); }
        .n-cta__starters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        .n-cta__starter {
          min-height: 40px; padding: 8px 12px; border: 1px solid transparent; cursor: pointer;
          white-space: normal; text-align: start; line-height: 1.35;
          transition: border-color var(--motion-ui) ease, color var(--motion-ui) ease, transform var(--motion-fast) var(--ease-out);
        }
        .n-cta__starter:active { transform: scale(.97); }
        @media (hover: hover) and (pointer: fine) { .n-cta__starter:hover { border-color: var(--n-mark); color: var(--n-ink); } }
        .n-cta__field {
          width: 100%; min-height: 84px; padding: 14px 16px; resize: none;
          border: 1px solid color-mix(in srgb, var(--n-ink) 46%, transparent); border-radius: var(--n-r-sm);
          background: var(--n-card); color: var(--n-ink);
          font: inherit; font-size: 17px; line-height: 1.55;
        }
        .n-cta__field::placeholder { color: var(--n-muted); opacity: 1; }
        .n-cta__field:focus-visible { outline: 2px solid var(--n-accent); outline-offset: 2px; border-color: transparent; }
        .n-cta__letter {
          position: fixed; z-index: 3; color: var(--n-mark); font-size: 22px; font-weight: 600; line-height: 1;
          pointer-events: none; will-change: transform;
        }
        .n-cta__actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
        .n-cta__panel .n-small { margin: 0; }
        .n-cta__phone { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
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
        /* Phones: the mind on top, the words and the field under it. */
        @media (max-width: 860px) {
          .n-cta__panel { grid-template-columns: minmax(0, 1fr); min-height: 0; margin-top: 40px; padding: 0 20px 32px; --mind-x: 50%; background:
            radial-gradient(ellipse 90% 40% at 50% 14%, rgb(124 107 242 / .22), transparent 72%), var(--n-tint); }
          .n-cta__mind { grid-column: 1; grid-row: 1; position: relative; width: auto; height: 330px; margin-inline: -20px; }
          .n-cta__mind[data-empty] { height: 32px; }
        }
        @media (max-width: 480px) {
          .n-cta__actions { width: 100%; }
          .n-cta__actions .n-btn { flex: 1 1 100%; }
        }
      `}</style>
    </section>
  )
}
