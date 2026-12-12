import Link from 'next/link'
import { ArrowLeft, ArrowRight, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import HeroStage from './HeroStage'
import type { FieldMotionMode } from './NameMorph'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'

interface HeroProps {
  headline?: string
  subtext?: string
  ctaPrimary?: string
  ctaSecondary?: string
  whatsappHref?: string
  motionMode?: FieldMotionMode
  locale?: Locale
}

/**
 * Light hero: one headline, one supporting line, two actions and one visual.
 * The name morph is the page's single signature motion moment; it reacts
 * to the pointer and settles to a static frame under reduced motion.
 */
export default function Hero({
  headline,
  subtext,
  ctaPrimary,
  ctaSecondary,
  whatsappHref = 'https://wa.me/97477484004',
  motionMode = 'standard',
  locale = 'en',
}: HeroProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
  const contactHref = isAr ? '/ar/contact' : '/contact'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  return (
    <section id="hero" className="n-hero" lang={locale} dir={dictionary.direction}>
      <div className="n-container n-hero__grid">
        <div className="n-hero__copy">
          <h1 className="n-h1">{headline ?? dictionary.hero.headline}</h1>
          <p className="n-lead">{subtext ?? dictionary.hero.subtext}</p>
          <div className="n-hero__actions">
            <Link href={contactHref} className="n-btn n-btn--primary">
              {ctaPrimary ?? dictionary.hero.primary}
              <Arrow size={18} weight="regular" aria-hidden="true" />
            </Link>
            <a href={whatsappHref} className="n-btn n-btn--secondary" target="_blank" rel="noreferrer">
              <WhatsappLogo size={18} weight="regular" aria-hidden="true" />
              {ctaSecondary ?? dictionary.hero.secondary}
            </a>
          </div>
        </div>

        <HeroStage
          mode={motionMode}
          labels={{
            words: dictionary.hero.stageWords,
            pointerHint: dictionary.hero.pointerHint,
            tiltHint: dictionary.hero.tiltHint,
            tiltTitle: dictionary.hero.tiltTitle,
            tiltSub: dictionary.hero.tiltSub,
          }}
        />
      </div>

      <style>{`
        .n-hero { padding-top: 152px; }
        .n-hero__grid {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
          align-items: center;
          gap: 64px;
        }
        .n-hero__copy { display: grid; gap: 24px; }
        /* Sized for a two-line headline in both languages. */
        .n-hero__copy .n-h1 { font-size: clamp(38px, 4.1vw, 58px); }
        @media (max-width: 640px) { [dir="rtl"] .n-hero__copy .n-h1 { font-size: 31px; line-height: 1.35; } }
        .n-hero__actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
        .n-hero__visual {
          position: relative;
          height: clamp(360px, 38vw, 520px);
          overflow: hidden;
          border-radius: var(--n-r-md);
          background:
            radial-gradient(ellipse 70% 60% at 50% 50%, rgba(21, 114, 87, .45), transparent 70%),
            var(--n-strong);
          box-shadow: var(--n-shadow);
        }
        .n-hero__visual { display: flex; flex-direction: column; }
        .n-hero__canvas { position: relative; flex: 1 1 auto; min-height: 0; }
        .n-hero__canvas .n-name-morph { display: block; width: 100%; height: 100%; touch-action: pan-y; }
        .n-hero__caption {
          position: absolute;
          inset-inline: 16px;
          bottom: 22px;
          margin: 0;
          min-height: 1.5em;
          text-align: center;
          font-size: 14px;
          line-height: 1.5;
          letter-spacing: .01em;
          color: rgba(246, 250, 240, .8);
          pointer-events: none;
        }
        .n-hero__caption span { display: inline-block; }
        @media (prefers-reduced-motion: no-preference) {
          .n-hero__caption span { animation: n-caption-in .7s var(--ease-out) .35s both; }
        }
        @keyframes n-caption-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        /* While the grains fly to the command bar, the words around them step aside first. */
        .n-hero__visual[data-lifting] .n-hero__caption,
        .n-hero__visual[data-lifting] .n-tilt { opacity: 0; transition: opacity .25s ease; }
        /* Tilt badge: an invitation chip that turns into Nous's reply. */
        .n-tilt {
          position: absolute;
          top: 16px;
          inset-inline: 16px;
          display: flex;
          justify-content: center;
          pointer-events: none;
          z-index: 1;
        }
        .n-tilt__chip {
          pointer-events: auto;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          height: 34px;
          padding: 0 14px;
          border: 1px solid rgba(246, 250, 240, .24);
          border-radius: 999px;
          background: rgba(246, 250, 240, .1);
          -webkit-backdrop-filter: blur(10px);
          backdrop-filter: blur(10px);
          color: #F6FAF0;
          font: inherit;
          font-size: 13px;
          animation: n-tilt-in .6s var(--ease-out) 1.2s both;
        }
        button.n-tilt__chip { cursor: pointer; }
        button.n-tilt__chip:hover { background: rgba(246, 250, 240, .16); }
        button.n-tilt__chip:focus-visible { outline: 2px solid #B8E07A; outline-offset: 2px; }
        .n-tilt__phone { transform-origin: 50% 90%; animation: n-tilt-rock 1.8s ease-in-out 1.8s infinite; }
        .n-tilt__reply {
          margin: 0;
          display: grid;
          gap: 2px;
          text-align: center;
          font-size: 13px;
          line-height: 1.4;
          color: rgba(246, 250, 240, .82);
          opacity: 0;
          transform: translateY(-4px);
          transition: opacity .5s var(--ease-out), transform .5s var(--ease-out);
        }
        .n-tilt__reply strong { font-size: 17px; font-weight: 500; color: #F6FAF0; letter-spacing: -.01em; }
        .n-tilt__reply.is-active {
          opacity: 1;
          transform: none;
        }
        /* Text only: the glow pulses on the letters themselves. */
        .n-tilt__reply.is-active strong { animation: n-tilt-text 1.4s ease-in-out infinite; }
        .n-tilt__reply.is-active span:not(.n-tilt__word) { animation: n-tilt-sub 1.4s ease-in-out infinite; }
        .n-tilt__word { display: inline-block; white-space: pre; }
        .n-tilt__reply.is-active .n-tilt__word {
          animation: n-tilt-word .45s var(--ease-out) both;
          animation-delay: calc(var(--i) * 110ms);
        }
        @keyframes n-tilt-in { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
        @keyframes n-tilt-rock { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(-18deg); } 75% { transform: rotate(18deg); } }
        @keyframes n-tilt-word { from { opacity: 0; transform: translateY(6px); filter: blur(4px); } to { opacity: 1; transform: none; filter: none; } }
        @keyframes n-tilt-text {
          0%, 100% { color: #F6FAF0; text-shadow: 0 0 0 rgba(184, 224, 122, 0); }
          50% { color: #DDF5B8; text-shadow: 0 0 10px rgba(184, 224, 122, .85), 0 0 24px rgba(184, 224, 122, .45); }
        }
        @keyframes n-tilt-sub {
          0%, 100% { color: rgba(246, 250, 240, .82); text-shadow: none; }
          50% { color: #CDEB9C; text-shadow: 0 0 10px rgba(184, 224, 122, .55); }
        }

        @media (prefers-reduced-motion: no-preference) {
          .n-hero__copy > * { animation: n-hero-in .8s var(--ease-out) both; }
          .n-hero__copy > :nth-child(2) { animation-delay: .08s; }
          .n-hero__copy > :nth-child(3) { animation-delay: .16s; }
          .n-hero__visual { animation: n-hero-visual 1s var(--ease-out) .1s both; }
        }
        @keyframes n-hero-in { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        @keyframes n-hero-visual { from { opacity: 0; transform: scale(.98); } to { opacity: 1; transform: none; } }

        @media (max-width: 960px) {
          .n-hero { padding-top: 96px; }
          .n-hero__grid { grid-template-columns: 1fr; gap: 28px; }
          .n-hero__copy { gap: 18px; }
          /* A square stage that fits the first screen under the copy. */
          .n-hero__visual { height: auto; aspect-ratio: 1 / 1; max-height: 460px; }
        }
        @media (max-width: 480px) {
          .n-hero__actions { margin-top: 4px; }
          .n-hero__actions .n-btn { flex: 1 1 0; padding-inline: 12px; }
          .n-hero__caption { bottom: 16px; font-size: 13px; }
        }
      `}</style>
    </section>
  )
}
