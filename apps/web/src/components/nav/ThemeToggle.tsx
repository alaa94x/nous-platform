'use client'

import { useSyncExternalStore } from 'react'
import type { Locale } from '@/i18n/config'

// Light / dark switch. The theme lives on <html data-theme>, set before first
// paint by the script in RootDocument. The choice is saved on this device;
// with no saved choice the site keeps following the device setting.
const KEY = 'nous-theme'
const PAGE = { light: '#F5F3FF', dark: '#0B0819' }

const isDark = () => document.documentElement.dataset.theme === 'dark'

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  const media = matchMedia('(prefers-color-scheme: dark)')
  const follow = () => {
    let saved: string | null = null
    try { saved = localStorage.getItem(KEY) } catch {}
    if (!saved) document.documentElement.dataset.theme = media.matches ? 'dark' : 'light'
  }
  media.addEventListener('change', follow)
  return () => { observer.disconnect(); media.removeEventListener('change', follow) }
}

function apply(next: 'light' | 'dark') {
  const root = document.documentElement
  try { localStorage.setItem(KEY, next) } catch {}
  // Switch the whole page in one frame. No page-wide fade (a View Transition
  // snapshots the page and jumps on phones when the toolbar or scroll moves),
  // and every other transition is paused for that frame so components do not
  // each animate their colours at their own speed. The switch keeps its motion.
  root.classList.add('n-theme-swapping')
  root.dataset.theme = next
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', PAGE[next]))
  void root.offsetHeight
  // A timer, not animation frames: frames pause in background tabs and the class would stick.
  setTimeout(() => root.classList.remove('n-theme-swapping'), 50)
}

export default function ThemeToggle({ locale, className = '' }: { locale: Locale; className?: string }) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false)
  const label = locale === 'ar' ? 'الوضع الداكن' : 'Dark mode'
  return (
    <button
      type="button"
      role="switch"
      className={`n-theme ${className}`}
      aria-label={label}
      aria-checked={dark}
      title={label}
      onClick={() => apply(isDark() ? 'light' : 'dark')}
    >
      {/* Day sky underneath, night sky with stars fades in over it. The knob
          holds a sun and a moon that cross-fade. All shapes are CSS gradients
          (circles), and the position comes from <html data-theme>, so the
          server HTML is already right before hydration. */}
      <span className="n-theme__clouds" aria-hidden="true" />
      <span className="n-theme__night" aria-hidden="true">
        <span className="n-theme__stars" />
        <span className="n-theme__stars n-theme__stars--twinkle" />
      </span>
      <span className="n-theme__knob" aria-hidden="true">
        <span className="n-theme__sun" />
        <span className="n-theme__moon" />
      </span>
      <style>{`
        .n-theme {
          --travel: 28px;
          --spring: cubic-bezier(.34, 1.36, .5, 1);
          position: relative; flex: none; overflow: hidden; isolation: isolate;
          width: 68px; height: 40px; padding: 0;
          border: 1px solid var(--n-line-strong); border-radius: 999px;
          background: linear-gradient(165deg, #A99CF2 0%, #C7BEFA 48%, #E6E1FE 100%);
          box-shadow: inset 0 1px 3px rgb(30 27 75 / .22), inset 0 -1px 0 rgb(255 255 255 / .35);
          cursor: pointer; -webkit-tap-highlight-color: transparent;
          transition: border-color .3s var(--ease-out);
        }
        [dir="rtl"] .n-theme, .n-theme:dir(rtl) { --travel: -28px; }

        /* Day: two soft cloud banks on the side the sun is not on. */
        .n-theme__clouds {
          position: absolute; inset: 0; z-index: 0; border-radius: inherit;
          /* Back bank (soft, higher) then front bank (solid, lower). */
          background:
            radial-gradient(circle at 63% 118%, #FDFDFF 0 9px, transparent 9.5px),
            radial-gradient(circle at 76% 96%, #FDFDFF 0 9px, transparent 9.5px),
            radial-gradient(circle at 90% 84%, #FDFDFF 0 10px, transparent 10.5px),
            radial-gradient(circle at 104% 100%, #FDFDFF 0 12px, transparent 12.5px),
            radial-gradient(circle at 70% 72%, rgb(253 253 255 / .5) 0 7px, transparent 7.5px),
            radial-gradient(circle at 84% 58%, rgb(253 253 255 / .5) 0 8px, transparent 8.5px),
            radial-gradient(circle at 100% 62%, rgb(253 253 255 / .5) 0 10px, transparent 10.5px);
          filter: drop-shadow(0 -1px 1.5px rgb(30 27 75 / .12));
          transition: translate .6s var(--spring), opacity .4s var(--ease-out);
        }
        .n-theme:dir(rtl) .n-theme__clouds { transform: scaleX(-1); }
        [data-theme="dark"] .n-theme__clouds { opacity: 0; translate: 0 10px; }

        /* Night sky: indigo to near-black, stars on the side the moon leaves. */
        .n-theme__night {
          position: absolute; inset: 0; z-index: 0; border-radius: inherit;
          background: linear-gradient(160deg, #262062 0%, #120E2C 70%, #0B0819 100%);
          box-shadow: inset 0 2px 5px rgb(3 2 10 / .55);
          opacity: 0; transition: opacity .5s var(--ease-out);
        }
        .n-theme:dir(rtl) .n-theme__night { transform: scaleX(-1); }
        .n-theme__stars {
          position: absolute; inset: 0;
          background:
            radial-gradient(circle at 16% 32%, #F4F3F8 0 .9px, transparent 1.4px),
            radial-gradient(circle at 28% 70%, #F4F3F8 0 .7px, transparent 1.2px),
            radial-gradient(circle at 40% 24%, #F4F3F8 0 .6px, transparent 1.1px),
            radial-gradient(circle at 11% 64%, #CFCAE8 0 .6px, transparent 1.1px),
            radial-gradient(circle at 46% 56%, #CFCAE8 0 .5px, transparent 1px);
          transform: translateY(5px); opacity: 0;
          transition: transform .6s var(--spring), opacity .5s var(--ease-out);
        }
        .n-theme__stars--twinkle {
          background:
            radial-gradient(circle at 24% 46%, #F4F3F8 0 1.1px, transparent 1.7px),
            radial-gradient(circle at 36% 82%, #F4F3F8 0 .6px, transparent 1.1px),
            radial-gradient(circle at 52% 30%, #F4F3F8 0 .7px, transparent 1.2px);
        }

        /* The knob: a sun by day, a cratered moon by night. */
        .n-theme__knob {
          position: absolute; z-index: 1; top: 3px; inset-inline-start: 3px;
          width: 32px; height: 32px; border-radius: 999px;
          transition: transform .6s var(--spring), scale .2s var(--ease-out), box-shadow .5s var(--ease-out);
          /* Halo rings, like light spreading from the sun. */
          box-shadow: 0 0 0 5px rgb(253 253 255 / .22), 0 0 0 10px rgb(253 253 255 / .12), 0 3px 8px -1px rgb(46 42 112 / .45);
        }
        .n-theme__sun, .n-theme__moon {
          position: absolute; inset: 0; border-radius: inherit;
          transition: opacity .45s var(--ease-out), transform .6s var(--spring);
        }
        .n-theme__sun {
          background: radial-gradient(circle at 34% 28%, #FBFFF0 0%, #E3F8B4 22%, #BDEE62 55%, #A3E635 80%, #86C21F 100%);
          box-shadow: inset -2px -3px 5px rgb(77 124 15 / .35), inset 1px 1px 2px rgb(255 255 255 / .6);
        }
        .n-theme__moon {
          opacity: 0; transform: rotate(-70deg) scale(.7);
          background:
            radial-gradient(circle at 62% 32%, #B7B3CB 0 3.4px, transparent 3.9px),
            radial-gradient(circle at 36% 60%, #B7B3CB 0 4.6px, transparent 5.1px),
            radial-gradient(circle at 70% 70%, #BEBAD1 0 2.4px, transparent 2.9px),
            radial-gradient(circle at 32% 28%, #FAF9FD 0%, #DCD9E8 60%, #B9B5CB 100%);
          box-shadow: inset -2px -2px 4px rgb(30 24 70 / .28);
        }

        [data-theme="dark"] .n-theme { border-color: #3A3268; }
        [data-theme="dark"] .n-theme__night { opacity: 1; }
        [data-theme="dark"] .n-theme__stars { opacity: 1; transform: none; }
        [data-theme="dark"] .n-theme__knob {
          transform: translateX(var(--travel));
          box-shadow: 0 0 0 5px rgb(244 243 248 / .07), 0 0 0 10px rgb(244 243 248 / .035), 0 3px 8px -1px rgb(3 2 10 / .6);
        }
        [data-theme="dark"] .n-theme__sun { opacity: 0; transform: scale(.6); }
        [data-theme="dark"] .n-theme__moon { opacity: 1; transform: none; }

        @media (prefers-reduced-motion: no-preference) {
          [data-theme="dark"] .n-theme__stars--twinkle { animation: n-theme-twinkle 2.8s ease-in-out .6s infinite alternate; }
        }
        @keyframes n-theme-twinkle { from { opacity: 1; } to { opacity: .25; } }

        @media (hover: hover) and (pointer: fine) {
          .n-theme:hover { border-color: var(--n-ink); }
        }
        .n-theme:active .n-theme__knob { scale: 1.08 .94; }
        .n-theme:focus-visible { outline: 2px solid var(--n-accent); outline-offset: 3px; }
        .n-theme-swapping *:not(.n-theme, .n-theme *),
        .n-theme-swapping *:not(.n-theme, .n-theme *)::before,
        .n-theme-swapping *:not(.n-theme, .n-theme *)::after { transition: none !important; }
        @media (prefers-reduced-motion: reduce) {
          .n-theme__knob, .n-theme__sun, .n-theme__moon, .n-theme__night, .n-theme__stars, .n-theme__clouds { transition: none; }
        }
      `}</style>
    </button>
  )
}
