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

/** One burst of signal trouble: [moment 0..1, shift x px, slice top %, slice bottom %]. */
const BURST: Array<[number, number, number, number]> = [
  [0, -7, 12, 62], [.14, 9, 58, 14], [.28, -4, 30, 48], [.42, 12, 74, 4], [.56, -9, 6, 78], [.7, 5, 44, 30], [.84, -3, 66, 18],
]
/**
 * Keyframes that play the burst within the first `share` of their run and rest for the remainder.
 * The line itself jolts sideways; its two coloured ghosts show in slices, each pulled its own way.
 */
const glitch = (name: string, share: number) => {
  const at = (t: number) => `${(t * share * 100).toFixed(2)}%`
  const ghost = (way: number, turn: number) => BURST.map(([t], i) => {
    const [, x, top, bottom] = BURST[(i + turn) % BURST.length]!
    return `${at(t)} { transform: translateX(${x * way}px); clip-path: inset(${top}% -20px ${bottom}% -20px); }`
  }).join(' ')
  return `
    @keyframes ${name}-line { ${BURST.map(([t, x], i) => `${at(t)} { transform: translateX(${i % 3 === 1 ? x / 3 : 0}px) skewX(${i % 3 === 1 ? x / 2 : 0}deg); }`).join(' ')} ${at(1)}, 100% { transform: none; } }
    @keyframes ${name}-a { ${ghost(1, 0)} ${at(1)}, 100% { transform: none; clip-path: inset(0 0 100% 0); } }
    @keyframes ${name}-b { ${ghost(-1, 3)} ${at(1)}, 100% { transform: none; clip-path: inset(0 0 100% 0); } }`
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
      {/* Three planes for depth: far fog, the man, and mist drifting in front of him. */}
      <div className="n-hero__fog" aria-hidden="true" />
      <HeroPortrait mode={motionMode} rtl={isAr} />
      <div className="n-hero__mist" aria-hidden="true">
        <span className="n-hero__mist-a" />
        <span className="n-hero__mist-b" />
      </div>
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
                <span className="n-hero__quiet n-hero__line" data-text={parts[0]}>{parts[0]}</span>{' '}
                <span className="n-hero__line" data-text={parts[1]}>{parts[1]}</span>
              </>
            ) : <span className="n-hero__line" data-text={title}>{title}</span>}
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
          --fig-glow-a: rgba(190, 246, 104, .78);
          --fig-glow-b: rgba(255, 142, 64, .62);
          --fig-glow-d: rgba(255, 96, 128, .22);
          --fig-glow-c: rgba(150, 132, 255, .45);
          position: relative;
          isolation: isolate;
          display: flex;
          align-items: center;
          min-height: min(100dvh, 860px);
          padding-block: 112px 72px;
          --halo: rgba(112, 92, 236, .6);
          --mist: rgba(140, 124, 236, .2);
          overflow: hidden;
          color: var(--n-ink);
          background: var(--fog-deep);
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
          --halo: rgba(255, 255, 255, .7);
          --mist: rgba(245, 243, 255, .55);
        }
        /* Far plane: one fog over the whole hero, lighter toward the top start, deep at the far edge.  */
        .n-hero__fog {
          position: absolute;
          inset: -32px;
          z-index: -1;
          pointer-events: none;
          background:
            radial-gradient(120% 90% at 18% 8%, var(--fog-lift) 0%, transparent 62%),
            radial-gradient(60% 70% at 62% 48%, var(--fog-core) 0%, transparent 70%),
            radial-gradient(90% 80% at 92% 95%, var(--fog-deep) 0%, transparent 70%),
            linear-gradient(160deg, var(--fog-mid) 0%, #161040 55%, var(--fog-deep) 100%);
        }
        /* Light fog: close lavender tones band into visible lines, so these blend in oklab
           and fade out over eased stops instead of one straight run. */
        [data-theme="light"] .n-hero__fog {
          background:
            radial-gradient(120% 90% at 18% 8% in oklab, var(--fog-lift) 0%, color-mix(in oklab, var(--fog-lift) 55%, transparent) 30%, color-mix(in oklab, var(--fog-lift) 18%, transparent) 50%, transparent 66%),
            radial-gradient(60% 70% at 62% 48% in oklab, var(--fog-core) 0%, color-mix(in oklab, var(--fog-core) 45%, transparent) 38%, transparent 72%),
            radial-gradient(90% 80% at 88% 92% in oklab, var(--fog-deep) 0%, color-mix(in oklab, var(--fog-deep) 45%, transparent) 40%, transparent 72%),
            linear-gradient(160deg in oklab, var(--fog-mid) 0%, #CCC4F8 55%, var(--fog-deep) 100%);
        }
        /* Light on the fog behind his head and shoulders, so the dark figure stands off it. */
        .n-hero__halo {
          position: absolute;
          left: 46%;
          top: 34%;
          width: 95%;
          aspect-ratio: .9;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          background: radial-gradient(closest-side, var(--halo) 0%, color-mix(in srgb, var(--halo) 40%, transparent) 45%, transparent 100%);
          filter: blur(24px);
        }
        /* Near plane: mist in front of his robe.  */
        .n-hero__mist {
          position: absolute;
          inset-inline: -10%;
          bottom: -4%;
          height: 46%;
          z-index: 1;
          pointer-events: none;
        }
        .n-hero__mist > span {
          position: absolute;
          border-radius: 50%;
          background: radial-gradient(closest-side, var(--mist) 0%, transparent 100%);
          filter: blur(36px);
        }
        .n-hero__mist-a { left: 22%; bottom: 4%; width: 70%; height: 46%; opacity: .75; }
        .n-hero__mist-b { left: 48%; bottom: -6%; width: 62%; height: 38%; opacity: .6; }
        @media (prefers-reduced-motion: no-preference) {
          .n-hero__mist-a { animation: n-hero-drift 26s ease-in-out infinite alternate; }
          .n-hero__mist-b { animation: n-hero-drift 34s ease-in-out -12s infinite alternate-reverse; }
        }
        @keyframes n-hero-drift { from { transform: translateX(-6%); } to { transform: translateX(8%); } }

        /* The portrait: a blurred dark figure, two soft lights and the code layer, in one box.
           Taller than the hero, so he starts under the bar and runs out of the bottom edge.
           Placed by his face (43.6% across the box, FACE in HeroPortrait), not by the box. */
        .n-hero__portrait {
          position: absolute;
          z-index: 0;
          top: 36px;
          inset-inline-start: 56%;
          height: 124%;
          aspect-ratio: 380 / 440;
          transform: translateX(-43.6%);
          pointer-events: none;
        }
        [dir="rtl"] .n-hero__portrait { transform: translateX(43.6%); }
        .n-hero__sil, .n-hero__detail, .n-hero__folds, .n-hero__glyphs { position: absolute; inset: 0; width: 100%; height: 100%; }
        .n-hero__folds { filter: blur(2.5px); }
        .n-hero__sil { filter: blur(clamp(15px, 2.2vw, 30px)); transform: scale(1.05); }
        /* Close to focus, never in it: his features read, but only just. */
        .n-hero__detail { filter: blur(clamp(6px, .8vw, 11px)); opacity: .66; }
        [data-theme="light"] .n-hero__detail { opacity: .45; }
        .n-hero__glow {
          position: absolute;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          filter: blur(clamp(16px, 2.2vw, 30px));
          mix-blend-mode: screen;
        }
        [data-theme="light"] .n-hero__glow { mix-blend-mode: normal; }
        .n-hero__glow--face {
          left: 42.8%; /* FACE in HeroPortrait, a little toward the near eye so the light covers it */
          top: 32.25%;
          width: 50%;
          aspect-ratio: 1;
          background: radial-gradient(closest-side, var(--fig-glow-a) 0%, var(--fig-glow-a) 36%, var(--fig-glow-b) 62%, var(--fig-glow-d) 80%, transparent 100%);
        }
        /* Second light: cool, from below the copy, on his near shoulder (SHOULDER in HeroPortrait). */
        .n-hero__glow--chest {
          left: 27%;
          top: 71%;
          width: 46%;
          aspect-ratio: 1.1;
          background: radial-gradient(closest-side, rgba(226, 236, 255, .62) 0%, rgba(206, 214, 255, .4) 30%, var(--fig-glow-c) 58%, transparent 100%);
        }
        [dir="rtl"] .n-hero__glow--face { left: 57.2%; }
        [dir="rtl"] .n-hero__glow--chest { left: 73%; }
        [dir="rtl"] .n-hero__halo { left: 54%; }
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
          /* Grain ends with the hero, so it fades out with it instead of stopping on a line. */
          -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 240px), transparent);
          mask-image: linear-gradient(to bottom, #000 calc(100% - 240px), transparent);
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
          mix-blend-mode: overlay;
        }
        /* In light mode the grain doubles as dithering: fine, even noise that hides 8-bit steps. */
        [data-theme="light"] .n-hero::after {
          opacity: .2;
          mix-blend-mode: overlay;
          background-size: 120px 120px;
        }
        /* The hero melts into the page instead of ending on a hard edge. */
        .n-hero::before {
          content: '';
          position: absolute;
          inset-inline: 0;
          bottom: 0;
          height: 240px;
          z-index: 2; /* over the mist and the code, under the copy (later in the tree) */
          pointer-events: none;
          /* Eased, not linear: a straight ramp leaves a visible line where it starts. */
          background: linear-gradient(to bottom in oklab,
            transparent 0%,
            color-mix(in oklab, var(--n-page) 8%, transparent) 20%,
            color-mix(in oklab, var(--n-page) 28%, transparent) 40%,
            color-mix(in oklab, var(--n-page) 60%, transparent) 60%,
            color-mix(in oklab, var(--n-page) 88%, transparent) 78%,
            var(--n-page) 92%);
        }
        .n-hero__grid { position: relative; z-index: 2; display: block; width: 100%; }
        .n-hero__copy { display: grid; gap: 24px; max-width: 540px; }
        /* On wide screens the copy steps out of the container toward the screen edge (mirrors in Arabic). */
        .n-hero__copy { margin-inline-start: calc(-1 * clamp(0px, ((100vw - var(--n-container)) / 2 - 48px) * .5, 140px)); }
        [data-theme="dark"] .n-hero .n-lead { color: rgba(232, 228, 255, .78); }
        /* Tablets and small laptops: the lead ends before the light on his face. */
        @media (min-width: 961px) and (max-width: 1320px) { .n-hero .n-lead { max-width: 38vw; } }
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
        /* Arabic gets the same treatment: a geometric Kufi (Space Mono has no Arabic) under the same mosaic. */
        .n-hero[dir="rtl"] .n-hero__title {
          font-family: var(--font-kufi), var(--font-display-ar);
          font-weight: 400;
          font-size: clamp(1.6rem, 3.3vw, 2.8rem);
          line-height: 1.45;
          letter-spacing: 0;
          filter: url(#n-hero-pixel);
        }
        /* The headline speaks machine first: now and then its signal breaks up and comes back clean.
           Whole lines are repeated, never letters, so Arabic keeps its joins. */
        .n-hero__line { position: relative; --ghost-a: #BEF668; --ghost-b: #8F7BFF; }
        [data-theme="light"] .n-hero__line { --ghost-a: #7C3AED; --ghost-b: #5E9410; }
        /* At rest they are clipped away, not transparent: a line turning visible later would be measured as late content. */
        .n-hero__line::before, .n-hero__line::after {
          content: attr(data-text); content: attr(data-text) / '';
          position: absolute; inset: 0; clip-path: inset(0 0 100% 0); pointer-events: none; color: var(--ghost-a);
        }
        .n-hero__line::after { color: var(--ghost-b); }
        @media (prefers-reduced-motion: no-preference) {
          .n-page[data-motion="standard"] {
            & .n-hero__line { animation: n-glitch-line 7s steps(1) 1.3s infinite; }
            & .n-hero__line::before { animation: n-glitch-a 7s steps(1) 1.3s infinite; }
            & .n-hero__line::after { animation: n-glitch-b 7s steps(1) 1.3s infinite; }
            /* It runs down from the first line to the second. */
            & .n-hero__line + .n-hero__line, & .n-hero__line + .n-hero__line::before, & .n-hero__line + .n-hero__line::after { animation-delay: 1.65s; }
            @media (hover: hover) and (pointer: fine) {
              & .n-hero__title:hover .n-hero__line { animation: n-glitch-now-line .55s steps(1); }
              & .n-hero__title:hover .n-hero__line::before { animation: n-glitch-now-a .55s steps(1); }
              & .n-hero__title:hover .n-hero__line::after { animation: n-glitch-now-b .55s steps(1); }
            }
          }
        }
        ${glitch('n-glitch', .085)}
        ${glitch('n-glitch-now', 1)}
        .n-hero__quiet { color: color-mix(in srgb, var(--n-ink) 55%, transparent); }
        [data-theme="light"] .n-hero__quiet { color: color-mix(in srgb, var(--n-ink) 62%, transparent); }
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
  --pw: min(135vw, 640px); /* head and shoulders fit the screen, so the figure reads whole */
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-start;
  min-height: 100svh;
  padding-block: calc(24px + var(--pw) * .6) clamp(64px, 12vh, 120px); /* moved up */
}
           .n-hero__copy { gap: 18px; }
          /* Smaller blocks at phone sizes, so the letters stay readable. */
          .n-hero .n-hero__title, .n-hero[dir="rtl"] .n-hero__title { filter: url(#n-hero-pixel-sm); }
          /* Centred on the face, not the box: the turban's tail would pull him off centre. */
          .n-hero__portrait { inset-inline-start: 50%; top: 56px; width: var(--pw); height: auto; }
          .n-hero__glow--chest { opacity: .45; }
          /* Light theme: his robe thins out under the copy, so the dark text keeps its contrast. */
          [data-theme="light"] .n-hero__sil {
            -webkit-mask-image: linear-gradient(to bottom, #000 42%, rgba(0, 0, 0, .22) 60%, transparent 92%);
            mask-image: linear-gradient(to bottom, #000 42%, rgba(0, 0, 0, .22) 60%, transparent 92%);
          }
        }
        @media (max-width: 480px) {
          .n-hero__actions { margin-top: 4px; }
          .n-hero__actions .n-btn { flex: 1 1 0; padding-inline: 12px; }
        }
      `}</style>
    </section>
  )
}
