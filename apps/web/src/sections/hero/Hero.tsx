import Link from 'next/link'
import { ArrowLeft, ArrowRight, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import HeroPortrait from './HeroPortrait'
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
 * Splits a two-part headline ("machine" part, then "human" part) so the
 * first part can sit in a quieter tone. One-part headlines render as is.
 */
function headlineParts(text: string) {
  const parts = text.split(/(?<=[.،,])\s+/).filter(Boolean)
  return parts.length === 2 ? parts : null
}

/**
 * The hero: headline, one supporting line and two actions beside an out of
 * focus portrait of al-Khwarizmi, standing in blue fog, with light on his
 * face and code surfacing from it. One even fog covers the whole hero, so
 * the copy sits on the same ground as everything else. The portrait is the
 * page's single signature motion moment and holds still under reduced motion.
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
  const title = headline ?? dictionary.hero.headline
  const parts = headlineParts(title)

  return (
    <section id="hero" className="n-hero" lang={locale} dir={dictionary.direction}>
      <HeroPortrait mode={motionMode} rtl={isAr} />
      {/* Mosaic filter: rebuilds the headline from 3px blocks so it reads as a screen, not print. */}
      <svg className="n-hero__defs" aria-hidden="true" focusable="false">
        <filter id="n-hero-pixel" x="0" y="0" width="100%" height="100%">
          <feFlood x="1" y="1" width="1" height="1" />
          <feComposite width="3" height="3" />
          <feTile result="grid" />
          <feComposite in="SourceGraphic" in2="grid" operator="in" />
          <feMorphology operator="dilate" radius="1" />
        </filter>
        <filter id="n-hero-pixel-sm" x="0" y="0" width="100%" height="100%">
          <feFlood x="1" y="1" width="1" height="1" />
          <feComposite width="2" height="2" />
          <feTile result="grid" />
          <feComposite in="SourceGraphic" in2="grid" operator="in" />
          <feMorphology operator="dilate" radius="1" />
        </filter>
      </svg>
      <div className="n-container n-hero__grid">
        <div className="n-hero__copy">
          <h1 className="n-h1 n-hero__title">
            {parts ? (
              <>
                <span className="n-hero__quiet">{parts[0]}</span>{' '}
                <span>{parts[1]}</span>
              </>
            ) : title}
          </h1>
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
      </div>

      <style>{`
        .n-hero {
          --fog-deep: #0B0819;
          --fog-mid: #1C1650;
          --fog-lift: #3A2F92;
          --fog-core: rgba(84, 66, 190, .5);
          --fig-glow-a: rgba(196, 255, 110, .95);
          --fig-glow-b: rgba(255, 142, 64, .7);
          --fig-glow-d: rgba(255, 96, 128, .22);
          --fig-glow-c: rgba(150, 132, 255, .45);
          position: relative;
          isolation: isolate;
          display: flex;
          align-items: center;
          min-height: min(100dvh, 860px);
          padding-block: 112px 72px;
          overflow: hidden;
          color: var(--n-ink);
          /* One fog over the whole hero: lighter toward the top start, deep at the far edge. */
          background:
            radial-gradient(120% 90% at 18% 8%, var(--fog-lift) 0%, transparent 62%),
            radial-gradient(60% 70% at 62% 48%, var(--fog-core) 0%, transparent 70%),
            radial-gradient(90% 80% at 92% 95%, var(--fog-deep) 0%, transparent 70%),
            linear-gradient(160deg, var(--fog-mid) 0%, #161040 55%, var(--fog-deep) 100%);
        }
        [data-theme="light"] .n-hero {
          --fog-deep: #B9B0F0;
          --fog-mid: #D9D3FB;
          --fog-lift: #F5F3FF;
          --fog-core: rgba(150, 132, 240, .35);
          --fig-glow-a: rgba(163, 230, 53, .75);
          --fig-glow-b: rgba(255, 150, 90, .35);
          --fig-glow-d: rgba(255, 110, 140, .12);
          --fig-glow-c: rgba(110, 90, 230, .3);
          background:
            radial-gradient(120% 90% at 18% 8%, var(--fog-lift) 0%, transparent 62%),
            radial-gradient(60% 70% at 62% 48%, var(--fog-core) 0%, transparent 70%),
            radial-gradient(90% 80% at 88% 92%, var(--fog-deep) 0%, transparent 70%),
            linear-gradient(160deg, var(--fog-mid) 0%, #CCC4F8 55%, var(--fog-deep) 100%);
        }

        /* The portrait: a blurred dark figure, two soft lights and the code layer, in one box. */
        .n-hero__portrait {
          position: absolute;
          z-index: 0;
          bottom: 0;
          inset-inline-start: 57%;
          height: 94%;
          aspect-ratio: 195 / 278;
          transform: translateX(-50%);
          pointer-events: none;
        }
        [dir="rtl"] .n-hero__portrait { transform: translateX(50%); }
        .n-hero__sil, .n-hero__glyphs { position: absolute; inset: 0; width: 100%; height: 100%; }
        .n-hero__sil { filter: blur(clamp(18px, 2.6vw, 34px)); transform: scale(1.06); }
        .n-hero__glow {
          position: absolute;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          filter: blur(clamp(16px, 2.2vw, 30px));
          mix-blend-mode: screen;
        }
        [data-theme="light"] .n-hero__glow { mix-blend-mode: normal; }
        .n-hero__glow--face {
          left: 44%; /* FACE in HeroPortrait */
          top: 46%;
          width: 64%;
          aspect-ratio: 1.2;
          background: radial-gradient(closest-side, var(--fig-glow-a) 0%, var(--fig-glow-a) 18%, var(--fig-glow-b) 48%, var(--fig-glow-d) 72%, transparent 100%);
        }
        .n-hero__glow--chest {
          left: 26%;
          top: 93%;
          width: 46%;
          aspect-ratio: 1;
          background: radial-gradient(closest-side, rgba(232, 228, 255, .55) 0%, var(--fig-glow-c) 45%, transparent 100%);
        }
        @media (prefers-reduced-motion: no-preference) {
          .n-hero__glow--face { animation: n-hero-breathe 7s ease-in-out infinite alternate; }
        }
        @keyframes n-hero-breathe { from { opacity: .82; } to { opacity: 1; } }

        /* Film grain over everything, as in the reference print. */
        .n-hero::after {
          content: '';
          position: absolute;
          inset: 0;
          z-index: 3;
          pointer-events: none;
          opacity: .14;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
          mix-blend-mode: overlay;
        }
        [data-theme="light"] .n-hero::after { opacity: .1; mix-blend-mode: multiply; }
        /* The hero melts into the page instead of ending on a hard edge. */
        .n-hero::before {
          content: '';
          position: absolute;
          inset-inline: 0;
          bottom: 0;
          height: 120px;
          z-index: 1;
          pointer-events: none;
          background: linear-gradient(to bottom, transparent, var(--n-page));
        }
        .n-hero__grid { position: relative; z-index: 2; display: block; width: 100%; }
        .n-hero__copy { display: grid; gap: 24px; max-width: 540px; }
        /* On wide screens the copy steps out of the container toward the screen edge (mirrors in Arabic). */
        .n-hero__copy { margin-inline-start: calc(-1 * clamp(0px, ((100vw - var(--n-container)) / 2 - 48px) * .5, 140px)); }
        [data-theme="dark"] .n-hero .n-lead { color: rgba(232, 228, 255, .78); }
        .n-hero__defs { position: absolute; width: 0; height: 0; overflow: hidden; }
        /* English headline in the mono face: it reads as the code around it learning to speak. */
        .n-hero[dir="ltr"] .n-hero__title {
          font-family: var(--font-mono);
          font-weight: 400;
          font-size: clamp(1.55rem, 3.4vw, 2.9rem);
          line-height: 1.1;
          letter-spacing: -.035em;
          filter: url(#n-hero-pixel);
        }
        .n-hero__title > span { display: block; }
        .n-hero[dir="rtl"] .n-hero__title { font-size: clamp(1.75rem, 3.5vw, 3rem); }
        .n-hero__quiet { color: color-mix(in srgb, var(--n-ink) 55%, transparent); }
        .n-hero__actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }

        @media (prefers-reduced-motion: no-preference) {
          .n-hero__copy > * { animation: n-hero-in .8s var(--ease-out) both; }
          .n-hero__copy > :nth-child(2) { animation-delay: .08s; }
          .n-hero__copy > :nth-child(3) { animation-delay: .16s; }
        }
        @keyframes n-hero-in { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }

        @media (max-width: 960px) {
          /* Phones: the portrait fills the screen and the copy sits at the bottom, over his dark robe. */
          /* Sized from the portrait's width: the copy starts just under his chin, over the shoulders. */
.n-hero {
  --pw: min(110vw, 520px);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-start;
  min-height: 100svh;
  padding-block: calc(24px + var(--pw) * 1.02) clamp(64px, 12vh, 120px); /* moved up */
}
           .n-hero__copy { gap: 18px; }
          /* Smaller blocks at phone sizes, so the letters stay readable. */
          .n-hero[dir="ltr"] .n-hero__title { filter: url(#n-hero-pixel-sm); }
          /* Centred on the face, not the box: the turban's tail would pull him off centre. */
          .n-hero__portrait { inset-inline-start: 50%; top: 24px; bottom: auto; width: var(--pw); height: auto; transform: translateX(-44%); }
          [dir="rtl"] .n-hero__portrait { transform: translateX(56%); }
          .n-hero__glow--chest { width: 34%; opacity: .45; }
        }
        @media (max-width: 480px) {
          .n-hero__actions { margin-top: 4px; }
          .n-hero__actions .n-btn { flex: 1 1 0; padding-inline: 12px; }
        }
      `}</style>
    </section>
  )
}
