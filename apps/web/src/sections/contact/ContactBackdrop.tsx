import type { FieldMotionMode } from '@/sections/hero/NameMorph'
import GlyphDust from '@/components/ambient/GlyphDust'

/**
 * The hero's fog and its lime and orange light, behind the contact form. The
 * light sits where the project stands and grows with each answer, so the whole
 * page warms as the brief fills in, and one wave crosses it once it is sent.
 * `share` runs 0 to 1.
 */
export default function ContactBackdrop({ share, sent = false, mode }: { share: number; sent?: boolean; mode: FieldMotionMode }) {
  return (
    <>
      <div className="n-cbg" aria-hidden="true">
        <div className="n-cbg__at">
          <span className="n-cbg__cool" />
          <span className="n-cbg__warm" style={{ opacity: 0.14 + share * 0.66, transform: `scale(${0.62 + share * 0.38})` }} />
          {sent && <span className="n-cbg__pulse" />}
        </div>
      </div>
      <GlyphDust mode={mode} />
      <style>{`
        .n-page:has(.n-cbg) { isolation: isolate; }
        .n-cbg {
          position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none;
          background:
            radial-gradient(90% 70% at 12% -6% in oklab, rgb(74 60 176 / .5), rgb(74 60 176 / .16) 45%, transparent 74%),
            radial-gradient(70% 80% at 100% 100% in oklab, rgb(58 44 146 / .34), transparent 70%);
        }
        [data-theme="light"] .n-cbg {
          background:
            radial-gradient(90% 70% at 12% -6% in oklab, #FFFFFF, rgb(255 255 255 / .4) 45%, transparent 74%),
            radial-gradient(80% 90% at 100% 100% in oklab, rgb(150 132 240 / .42), transparent 72%);
        }
        /* Centred on the project's panel: the end half of the page's container. */
        .n-cbg__at { position: absolute; top: 54%; left: calc(50% + min(25vw, 330px)); width: 0; height: 0; }
        [dir="rtl"] .n-cbg__at { left: calc(50% - min(25vw, 330px)); }
        .n-cbg__at > span { position: absolute; border-radius: 50%; inset: calc(var(--s) / -2); width: var(--s); height: var(--s); }
        .n-cbg__cool { --s: min(1100px, 95vw); background: radial-gradient(closest-side in oklab, rgb(124 107 242 / .34), rgb(124 107 242 / .12) 50%, transparent); }
        .n-cbg__warm {
          --s: min(980px, 88vw);
          background: radial-gradient(closest-side in oklab, rgb(190 246 104 / .6) 0%, rgb(190 246 104 / .4) 26%, rgb(255 142 64 / .34) 52%, rgb(255 96 128 / .12) 74%, transparent 100%);
          transition: opacity 1.1s var(--ease-out), transform 1.4s var(--ease-out);
        }
        [data-theme="light"] .n-cbg__warm { background: radial-gradient(closest-side in oklab, rgb(163 230 53 / .42) 0%, rgb(190 246 104 / .3) 28%, rgb(255 176 124 / .2) 54%, rgb(255 150 160 / .06) 76%, transparent 100%); }
        /* Sent: one wave of light over the whole page, as the services reach the mind (projectScene.ts). */
        .n-cbg__pulse { --s: min(900px, 90vw); opacity: 0; background: radial-gradient(closest-side in oklab, transparent 40%, rgb(190 246 104 / .5) 72%, transparent); }
        @media (prefers-reduced-motion: no-preference) { .n-cbg__pulse { animation: n-cbg-pulse 1.9s 1.3s var(--ease-out) both; } }
        @keyframes n-cbg-pulse { 0% { opacity: 0; transform: scale(.2); } 18% { opacity: .8; } 100% { opacity: 0; transform: scale(2.6); } }
        @media (max-width: 900px) { .n-cbg__at, [dir="rtl"] .n-cbg__at { left: 50%; top: 58%; } .n-cbg__at > span { --s: 150vw; } }
        @media (prefers-reduced-motion: reduce) { .n-cbg__warm { transition: none; } }
      `}</style>
    </>
  )
}
