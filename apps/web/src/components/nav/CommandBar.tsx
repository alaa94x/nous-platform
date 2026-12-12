'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useCloseOnScroll } from '@/hooks/useCloseOnScroll'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react'
import { useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import LanguageSwitch from '@/components/language/LanguageSwitch'
import NousLogo from '@/components/nav/NousLogo'
import ThemeToggle from '@/components/nav/ThemeToggle'
import { heroField } from '@/sections/hero/heroField'
import { getDictionary } from '@/i18n/dictionaries'
import { contactChannel, track } from '@/lib/analytics'
import { brandName } from '@/lib/brand'
import type { Locale } from '@/i18n/config'

interface CommandBarProps {
  locale: Locale
  siteName?: string
  whatsappHref: string
  /** The page's one "start a project" label. */
  ctaLabel: string
  /** Section anchors the admin has hidden; their shortcuts are left out. */
  hiddenHashes?: string[]
  /**
   * Whether the page opens with the particle stage. Without it (inner pages)
   * the bar grows out of the NOUS lockup instead, as soon as the visitor scrolls.
   */
  withHero?: boolean
  /** Off on pages that are already a form to fill (contact): brand and language switch only, hiding on scroll. */
  withBar?: boolean
}

interface Item {
  id: string
  label: string
  sub: string
  keys: string
  hash?: string
  href?: string
  brief?: string
}

const DRAFT_KEY = 'nous-contact-draft'
/** Upper bound on grains drawn in flight, so slow phones keep up. */
const MAX_GRAINS = 1400
/** Scroll distance, in viewport heights, over which the bar forms (before the stage is measured). */
const RUNWAY = 0.9
/** The flight starts once the stage's top climbs above this share of the viewport. */
const LIFT_AT = 0.15
/** Inner pages: scroll distance, in px, over which the lockup stretches into the bar. */
const LOGO_RUNWAY = 240

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** A point on the outline of a pill, u running 0..1 once around it. */
function pillPoint(r: DOMRect, u: number): [number, number] {
  const h = r.height
  const rad = h / 2
  const straight = Math.max(0, r.width - h)
  let s = u * (2 * straight + Math.PI * h)
  if (s < straight) return [r.left + rad + s, r.top]
  s -= straight
  if (s < Math.PI * rad) {
    const a = -Math.PI / 2 + s / rad
    return [r.left + rad + straight + Math.cos(a) * rad, r.top + rad + Math.sin(a) * rad]
  }
  s -= Math.PI * rad
  if (s < straight) return [r.left + rad + straight - s, r.top + h]
  s -= straight
  const a = Math.PI / 2 + s / rad
  return [r.left + rad + Math.cos(a) * rad, r.top + rad + Math.sin(a) * rad]
}

/**
 * The homepage's navigation. At the top of the page there is only the brand
 * and the language switch. As the visitor scrolls, the hero's particles lift
 * out of the stage and trace a floating command bar, which then becomes
 * solid: type what you want to build, or jump to a section.
 */
export default function CommandBar({ locale, siteName, whatsappHref, ctaLabel, hiddenHashes, withHero = true, withBar = true }: CommandBarProps) {
  const dictionary = getDictionary(locale)
  const copy = dictionary.command
  const isAr = locale === 'ar'
  const home = isAr ? '/ar' : '/'
  const contactHref = isAr ? '/ar/contact' : '/contact'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const name = brandName(siteName)
  // On inner pages with a bar, the bar itself starts as the NOUS lockup, so the header's copy hides.
  const lockupInBar = withBar && !withHero

  const router = useRouter()
  const reduceMotion = useReducedMotion() === true
  const { scrollY } = useScroll()
  const listId = useId()

  const topRef = useRef<HTMLElement>(null)
  const brandRef = useRef<HTMLAnchorElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const progress = useRef(0)
  const frame = useRef(0)

  const [docked, setDocked] = useState(false)
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const base = useMemo<Item[]>(() => [
    { id: 'services', label: dictionary.nav.capabilities, sub: copy.servicesSub, hash: '#capabilities',
      keys: 'ai app apps platform website web service services build bot chatbot ذكاء تطبيق تطبيقات منصة موقع خدمات' },
    { id: 'work', label: dictionary.nav.proof, sub: copy.workSub, hash: '#works',
      keys: 'work case portfolio projects examples أعمال مشاريع أمثلة' },
    { id: 'process', label: dictionary.nav.process, sub: copy.processSub, hash: '#how-we-work',
      keys: 'process how steps team طريقة خطوات فريق' },
    { id: 'faq', label: dictionary.nav.faq, sub: copy.faqSub, hash: '#faq',
      keys: 'faq cost price pricing time timeline long سعر أسعار تكلفة مدة وقت أسئلة' },
    { id: 'whatsapp', label: dictionary.hero.secondary, sub: copy.whatsappSub, href: whatsappHref,
      keys: 'whatsapp talk call contact chat واتساب تواصل اتصال محادثة' },
  ].filter((item) => !item.hash || !hiddenHashes?.includes(item.hash)), [dictionary, copy, whatsappHref, hiddenHashes])

  const items = useMemo<Item[]>(() => {
    const query = value.trim()
    if (!query) return base
    const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 1)
    const hits = base.filter((item) => words.some((w) => item.keys.includes(w)))
    return [
      { id: 'brief', label: ctaLabel, sub: copy.briefLabel + query, brief: query, keys: '' },
      ...(hits.length ? hits : base.slice(0, 3)),
    ]
  }, [value, base, ctaLabel, copy.briefLabel])

  /* Particles: lift the stage's grains onto the bar's outline. */
  const drawFlight = useCallback(() => {
    frame.current = 0
    const canvas = canvasRef.current
    const bar = barRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !bar || !ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = window.innerWidth
    const h = window.innerHeight
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const t = progress.current
    const stage = heroField.canvas
    const lifted = t > 0.004
    if (stage) {
      stage.style.opacity = lifted ? '0' : ''
      stage.closest('.n-hero__visual')?.toggleAttribute('data-lifting', lifted)
    }
    const alpha = 1 - clamp01((t - 0.86) / 0.14)
    if (!stage || !lifted || alpha <= 0) return

    const sr = stage.getBoundingClientRect()
    const br = bar.getBoundingClientRect()
    const k = clamp01(t / 0.82)
    const grains = heroField.particles
    const stride = Math.max(1, Math.ceil(grains.length / MAX_GRAINS))
    const onDark = new Path2D()
    const onLight = new Path2D()

    for (let i = 0, n = 0; i < grains.length; i += stride, n++) {
      const p = grains[i]
      // Each grain leaves a little later than the last, so the word unravels.
      const delay = ((n * 0.7548776) % 1) * 0.3
      const ki = easeInOut(clamp01((k - delay) / 0.7))
      const [ex, ey] = pillPoint(br, (n * 0.6180339) % 1)
      const x = sr.left + p.x + (ex - sr.left - p.x) * ki
      const y = sr.top + p.y + (ey - sr.top - p.y) * ki
      const size = p.bright ? 1.9 : 1.6
      const inStage = x >= sr.left && x <= sr.right && y >= sr.top && y <= sr.bottom
      ;(inStage ? onDark : onLight).rect(x, y, size, size)
    }
    ctx.globalAlpha = alpha
    ctx.fillStyle = 'rgba(163, 230, 53, .8)'
    ctx.fill(onDark)
    ctx.fillStyle = document.documentElement.dataset.theme === 'dark' ? 'rgba(244, 243, 248, .7)' : 'rgba(30, 27, 75, .78)'
    ctx.fill(onLight)
    ctx.globalAlpha = 1

    // The stage keeps twinkling underneath, so keep drawing while in flight.
    frame.current = requestAnimationFrame(drawFlight)
  }, [])

  /** Inner pages: the NOUS lockup stretches into the floating bar. */
  const applyLogo = useCallback((t: number) => {
    const bar = barRef.current
    const brand = brandRef.current
    if (!bar || !brand) return
    const W = window.innerWidth
    const mobile = W <= 760
    const b = brand.getBoundingClientRect()
    const rtl = dictionary.direction === 'rtl'
    // Start: a pill hugging the lockup, so the bar first reads as the brand.
    const sw = 170
    const sx = rtl ? b.right + 18 - sw : b.left - 18
    const sy = b.top + b.height / 2 - 28
    const ew = mobile ? W - 24 : Math.min(560, W - 24)
    const ex = (W - ew) / 2
    const ey = mobile ? 12 : 16
    const eh = mobile ? 54 : 56
    const k = reduceMotion ? (t > 0.5 ? 1 : 0) : easeInOut(clamp01(t / 0.9))
    bar.style.left = `${sx + (ex - sx) * k}px`
    bar.style.top = `${sy + (ey - sy) * k}px`
    bar.style.width = `${sw + (ew - sw) * k}px`
    bar.style.height = `${56 + (eh - 56) * k}px`
    const solid = reduceMotion ? k : clamp01((t - 0.1) / 0.35)
    const field = reduceMotion ? k : clamp01((t - 0.55) / 0.35)
    const word = reduceMotion ? 1 - k : 1 - clamp01((t - 0.08) / 0.3)
    bar.style.setProperty('--b', String(solid))
    bar.style.setProperty('--fg', String(solid))
    bar.style.setProperty('--in', String(field))
    bar.style.setProperty('--wm', String(word))
    bar.dataset.field = field > 0.02 ? 'on' : 'off'
    bar.dataset.word = word > 0.02 ? 'on' : 'off'
    const dock = t > 0.92
    setDocked(dock)
    if (!dock) {
      setOpen(false)
      if (document.activeElement === inputRef.current) inputRef.current?.blur()
    }
  }, [dictionary.direction, reduceMotion])

  const apply = useCallback((y: number) => {
    let t = clamp01(y / LOGO_RUNWAY)
    if (withHero) {
      // The grains leave only once the stage starts to leave the screen, and
      // the bar is whole by the time the stage has scrolled away, so the word
      // stays readable for as long as the visitor can see it.
      const stage = heroField.canvas?.closest('.n-hero__visual') ?? heroField.canvas
      if (stage) {
        const r = stage.getBoundingClientRect()
        const top = r.top + y
        const start = Math.max(0, top - window.innerHeight * LIFT_AT)
        const end = Math.max(start + 1, top + r.height - 64)
        t = clamp01((y - start) / (end - start))
      } else {
        t = clamp01(y / (window.innerHeight * RUNWAY))
      }
      // Hold the stage's word while its grains are in flight.
      heroField.frozen = t > 0
    }
    progress.current = t

    const top = topRef.current
    if (top) {
      const o = 1 - clamp01((t - 0.12) / 0.3)
      top.style.opacity = String(o)
      top.style.transform = `translateY(${(-14 * (1 - o)).toFixed(2)}px)`
      top.toggleAttribute('inert', o < 0.1)
    }

    if (!withHero) {
      applyLogo(t)
      return
    }

    const bar = barRef.current
    if (bar) bar.style.opacity = String(reduceMotion ? (t > 0.5 ? 1 : 0) : clamp01((t - 0.8) / 0.2))
    const dock = reduceMotion ? t > 0.5 : t > 0.92
    setDocked(dock)
    // Leaving the docked state closes the list and lets go of focus.
    if (!dock) {
      setOpen(false)
      if (document.activeElement === inputRef.current) inputRef.current?.blur()
    }

    if (reduceMotion) {
      if (heroField.canvas) heroField.canvas.style.opacity = ''
    } else if (!frame.current) {
      frame.current = requestAnimationFrame(drawFlight)
    }
  }, [applyLogo, drawFlight, reduceMotion, withHero])

  useMotionValueEvent(scrollY, 'change', apply)

  // Suggestions close once the page scrolls, so they never float over content.
  useCloseOnScroll(open, () => { setOpen(false); inputRef.current?.blur() })

  useEffect(() => {
    // The page may open part-way down (reload, back button): set the start state.
    const first = requestAnimationFrame(() => apply(window.scrollY))
    const onResize = () => apply(window.scrollY)
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(first)
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(frame.current)
      frame.current = 0
      heroField.frozen = false
      if (heroField.canvas) {
        heroField.canvas.style.opacity = ''
        heroField.canvas.closest('.n-hero__visual')?.removeAttribute('data-lifting')
      }
    }
  }, [apply])

  // Example ideas type themselves into the empty bar.
  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    if (reduceMotion) {
      input.placeholder = copy.placeholder
      return
    }
    let idea = 0
    let chars = 0
    let hold = 0
    const timer = window.setInterval(() => {
      if (!docked || document.activeElement === input || input.value) {
        input.placeholder = copy.placeholder
        return
      }
      const text = copy.examples[idea]
      if (chars < text.length) chars++
      else if (++hold > 22) {
        hold = 0
        chars = 0
        idea = (idea + 1) % copy.examples.length
      }
      input.placeholder = copy.examplePrefix + text.slice(0, chars)
    }, 70)
    return () => window.clearInterval(timer)
  }, [docked, reduceMotion, copy])

  const run = (item?: Item) => {
    if (!item) return
    setOpen(false)
    inputRef.current?.blur()
    if (item.hash) {
      const target = document.querySelector(item.hash)
      // Sections live on the homepage; from other pages, go there first.
      if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
      else router.push(`${home}${item.hash}`)
      return
    }
    if (item.href) {
      const channel = contactChannel(item.href)
      if (channel) track('contact_click', { channel, location: 'command_bar' })
      window.open(item.href, '_blank', 'noopener,noreferrer')
      return
    }
    if (item.brief !== undefined) {
      // Carry the idea into the contact form as the start of the brief.
      try {
        const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null') ?? {}
        if (!draft.message) draft.message = item.brief
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
      } catch { /* storage blocked: the form simply starts empty */ }
      // Already on the contact page: reload so the form picks up the idea.
      if (window.location.pathname === contactHref) window.location.reload()
      else router.push(contactHref)
    }
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const count = items.length
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((i) => (i + 1) % count)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      setActive((i) => (i - 1 + count) % count)
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  const activeId = open ? `${listId}-${items[Math.min(active, items.length - 1)]?.id}` : undefined

  return (
    <>
      <header ref={topRef} className="n-cmdtop" dir={dictionary.direction} lang={locale}>
        <div className="n-container n-cmdtop__row">
          <Link ref={brandRef} href={home} className="n-cmdtop__brand" aria-hidden={lockupInBar ? true : undefined} tabIndex={lockupInBar ? -1 : undefined} aria-label={isAr ? `${name}، الرئيسية` : `${name}, home`}>
            <NousLogo width={50} height={20} mint="var(--n-mark)" dark="currentColor" />
            <span dir="ltr">{name}</span>
          </Link>
          <div className="n-cmdtop__tools">
            <ThemeToggle locale={locale} />
            <LanguageSwitch locale={locale} label={dictionary.nav.switchLabel} className="n-cmdtop__lang" />
          </div>
        </div>
      </header>

      {withBar && (
        <>
      <canvas ref={canvasRef} className="n-cmdflight" aria-hidden="true" />

      <div
        ref={barRef}
        className="n-cmd"
        dir={dictionary.direction}
        lang={locale}
        role="search"
        inert={withHero ? !docked : undefined}
        data-docked={docked ? 'true' : 'false'}
        data-mode={withHero ? 'hero' : 'logo'}
      >
        <button
          type="button"
          className="n-cmd__logo"
          aria-label={withHero ? copy.home : (isAr ? `${name}، الرئيسية` : `${name}, home`)}
          onClick={() => {
            if (withHero) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
            else router.push(home)
          }}
        >
          <NousLogo width={44} height={18} mint="#A3E635" dark="currentColor" />
          {!withHero && <span className="n-cmd__word" dir="ltr">{name}</span>}
        </button>
        <form
          className="n-cmd__form"
          onSubmit={(event) => {
            event.preventDefault()
            // An empty bar has nothing to send: hand the cursor to the field and
            // show the shortcuts, instead of jumping to the first one.
            if (!value.trim() && !open) {
              inputRef.current?.focus()
              setActive(0)
              setOpen(true)
              return
            }
            run(items[open ? Math.min(active, items.length - 1) : 0])
          }}
        >
          <input
            ref={inputRef}
            type="text"
            value={value}
            maxLength={120}
            dir={value ? 'auto' : dictionary.direction}
            role="combobox"
            aria-label={copy.label}
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeId}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={copy.placeholder}
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 120)}
            onChange={(event) => {
              setValue(event.target.value)
              setActive(0)
              setOpen(true)
            }}
            onKeyDown={onKeyDown}
          />
          <button type="submit" className="n-cmd__go" aria-label={copy.submit}>
            <Arrow size={18} weight="bold" aria-hidden="true" />
          </button>
        </form>
        <ul id={listId} className="n-cmd__list" role="listbox" aria-label={copy.suggestions} hidden={!open}>
          {items.map((item, i) => (
            <li
              key={item.id}
              id={`${listId}-${item.id}`}
              role="option"
              aria-selected={i === active}
              className="n-cmd__opt"
              onMouseDown={(event) => {
                event.preventDefault()
                run(item)
              }}
              onMouseEnter={() => setActive(i)}
            >
              <span>{item.label}</span>
              <small dir={item.brief ? 'auto' : undefined}>{item.sub}</small>
            </li>
          ))}
        </ul>
      </div>

        </>
      )}

      <style>{`
        .n-cmdtop {
          position: fixed;
          z-index: 300;
          top: 0;
          left: 0;
          right: 0;
          will-change: opacity, transform;
        }
        .n-cmdtop__row { height: 76px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
        .n-cmdtop__brand { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; color: var(--n-ink); }
        .n-cmdtop__brand svg { width: 50px; height: 20px; flex: none; }
        .n-cmdtop__tools { display: flex; align-items: center; gap: 8px; }
        .n-cmdtop__brand span { font-family: var(--font-display); font-size: 20px; font-weight: 600; letter-spacing: -.01em; }
        .n-cmdtop__lang {
          display: inline-flex; align-items: center; justify-content: center;
          min-width: 56px; min-height: 40px; padding: 0 16px; border-radius: 999px;
          border: 1px solid var(--n-line-strong);
          background: color-mix(in srgb, var(--n-card) 72%, transparent);
          -webkit-backdrop-filter: blur(10px);
          backdrop-filter: blur(10px);
          font-size: 14px; font-weight: 500; color: var(--n-ink);
          transition: background-color var(--motion-ui) ease, border-color var(--motion-ui) ease;
        }
        .n-cmdtop__lang[lang="ar"] { font-family: var(--font-arabic); }
        .n-cmdtop__lang[lang="en"] { font-family: var(--font-body); }
        @media (hover: hover) and (pointer: fine) {
          .n-cmdtop__lang:hover { background: var(--n-card); border-color: var(--n-ink); }
        }

        .n-cmdflight {
          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100vh;
          z-index: 299;
          pointer-events: none;
        }

        .n-cmd {
          position: fixed;
          z-index: 300;
          top: 16px;
          left: 0;
          right: 0;
          margin-inline: auto;
          width: min(560px, calc(100% - 24px));
          height: 56px;
          display: flex;
          align-items: center;
          gap: 10px;
          padding-inline: 14px 7px;
          isolation: isolate;
          border-radius: 999px;
          color: color-mix(in srgb, #F4F3FA calc(var(--fg, 1) * 100%), var(--n-ink));
          opacity: 0;
        }
        .n-cmd::before {
          content: '';
          position: absolute;
          inset: 0;
          z-index: -1;
          border-radius: inherit;
          background: var(--n-bar);
          box-shadow: var(--n-bar-shadow);
          opacity: var(--b, 1);
        }
        /* Inner pages: the bar starts as the NOUS lockup (placed from script) and stretches out. */
        .n-cmd[data-mode="logo"] { opacity: 1; right: auto; bottom: auto; margin: 0; --b: 0; --fg: 0; --in: 0; --wm: 1; }
        .n-cmd[data-mode="logo"] .n-cmd__form { opacity: var(--in); }
        .n-cmd[data-mode="logo"]:not([data-field="on"]) .n-cmd__form { display: none; }
        .n-cmd[data-mode="logo"] .n-cmd__logo { display: inline-flex; align-items: center; width: auto; gap: 10px; padding-inline: 4px; color: inherit; }
        /* The mark is violet on the light page and turns lime as the indigo bar fills in behind it. */
        .n-cmd__logo svg [fill="#A3E635"] { fill: color-mix(in srgb, #A3E635 calc(var(--b, 1) * 100%), var(--n-mark)); }
        .n-cmd__word { font-family: var(--font-display); font-size: 20px; font-weight: 600; letter-spacing: -.01em; opacity: var(--wm, 0); }
        .n-cmd[data-word="off"] .n-cmd__word { display: none; }
        .n-cmdtop__brand[aria-hidden="true"] { visibility: hidden; }
        .n-cmd[data-docked="true"]:focus-within { box-shadow: 0 0 0 3px rgba(163, 230, 53, .45), 0 14px 34px -10px rgba(10, 8, 34, .45); }
        .n-cmd__logo {
          display: grid; place-items: center; flex: none; width: 52px; height: 40px;
          border: 0; border-radius: 999px; background: transparent; cursor: pointer;
        }
        .n-cmd .n-cmd__logo:focus-visible, .n-cmd .n-cmd__go:focus-visible { outline: 2px solid #A3E635; outline-offset: 2px; border-radius: 999px; }
        .n-cmd .n-cmd__logo:focus:not(:focus-visible), .n-cmd .n-cmd__go:focus:not(:focus-visible) { outline: none; }
        .n-cmd__form { flex: 1 1 auto; min-width: 0; height: 100%; display: flex; align-items: center; gap: 8px; }
        .n-cmd__form input {
          flex: 1 1 auto; min-width: 0; height: 100%;
          border: 0; background: transparent; color: #F4F3FA;
          font: inherit; font-size: 16px; outline: none;
        }
        .n-cmd__form input:focus, .n-cmd__form input:focus-visible { outline: none; box-shadow: none; }
        .n-cmd__form input::placeholder { color: rgba(244, 243, 250, .64); }
        .n-cmd__go {
          display: grid; place-items: center; flex: none; width: 42px; height: 42px;
          border: 0; border-radius: 999px; background: #A3E635; color: #1E1B4B; cursor: pointer;
          transition: background-color .2s var(--ease-out), transform .15s var(--ease-out);
        }
        .n-cmd__go:hover { background: #B8EE5C; }
        .n-cmd__go:active { transform: scale(.94); }
        .n-cmd__list {
          position: absolute; left: 0; right: 0; top: calc(100% + 8px);
          margin: 0; padding: 8px; list-style: none;
          background: var(--n-card); color: var(--n-ink);
          border: 1px solid var(--n-line); border-radius: 20px;
          box-shadow: 0 20px 50px -12px rgba(10, 8, 34, .3);
        }
        .n-cmd__list[hidden] { display: none; }
        .n-cmd__opt {
          display: flex; justify-content: space-between; align-items: center; gap: 12px;
          min-height: 48px; padding: 0 14px; border-radius: 12px; cursor: pointer; font-size: 15px; font-weight: 500;
        }
        .n-cmd__opt small {
          min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          font-size: 13px; font-weight: 400; color: var(--n-body);
        }
        .n-cmd__opt[aria-selected="true"] { background: var(--n-tint); }

        @media (max-width: 760px) {
          .n-cmdtop__row { height: 68px; }
          .n-cmd[data-mode="hero"] { top: 12px; height: 54px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .n-cmd { transition: opacity .01ms; }
        }
      `}</style>
    </>
  )
}
