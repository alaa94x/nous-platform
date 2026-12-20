'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useCloseOnScroll } from '@/hooks/useCloseOnScroll'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowLeft, ArrowRight } from '@phosphor-icons/react'
import { useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import LanguageSwitch from '@/components/language/LanguageSwitch'
import NousLogo from '@/components/nav/NousLogo'
import ThemeToggle from '@/components/nav/ThemeToggle'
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
/** Scroll distance, in px, over which the NOUS lockup shrinks and stretches into the bar. */
const LOGO_RUNWAY = 240

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/**
 * The site's navigation. At the top of the page there is a large NOUS lockup
 * and the language switch. As the visitor scrolls, the lockup shrinks and
 * stretches into a floating command bar: type what you want to build, or jump
 * to a section. On the homepage the bar also offers the next section.
 */
export default function CommandBar({ locale, siteName, whatsappHref, ctaLabel, hiddenHashes, withBar = true }: CommandBarProps) {
  const dictionary = getDictionary(locale)
  const copy = dictionary.command
  const isAr = locale === 'ar'
  const home = isAr ? '/ar' : '/'
  const contactHref = isAr ? '/ar/contact' : '/contact'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const name = brandName(siteName)
  // With a bar, the bar itself starts as the NOUS lockup, so the header's copy hides.
  const lockupInBar = withBar

  const router = useRouter()
  const reduceMotion = useReducedMotion() === true
  const { scrollY } = useScroll()
  const listId = useId()

  const topRef = useRef<HTMLElement>(null)
  const brandRef = useRef<HTMLAnchorElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [docked, setDocked] = useState(false)
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  /** The homepage section crossing the middle of the screen; null above the first one. */
  const [here, setHere] = useState<string | null>(null)
  /** Which of the shortcut sections this page actually has. */
  const [present, setPresent] = useState<string[]>([])
  const hasSections = present.length > 0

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

  /** The NOUS lockup shrinks and stretches into the floating bar. */
  const applyLogo = useCallback((t: number) => {
    const bar = barRef.current
    const brand = brandRef.current
    if (!bar || !brand) return
    const W = window.innerWidth
    const mobile = W <= 760
    const b = brand.getBoundingClientRect()
    const rtl = dictionary.direction === 'rtl'
    // Start: a pill hugging the large lockup, so the bar first reads as the brand.
    const sw = b.width + 36
    const sh = Math.max(56, b.height + 20)
    const sx = rtl ? b.right + 18 - sw : b.left - 18
    const sy = b.top + b.height / 2 - sh / 2
    const ew = mobile ? W - 24 : Math.min(640, W - 24)
    const ex = (W - ew) / 2
    const ey = mobile ? 12 : 16
    const eh = mobile ? 54 : 56
    const k = reduceMotion ? (t > 0.5 ? 1 : 0) : easeInOut(clamp01(t / 0.9))
    bar.style.left = `${sx + (ex - sx) * k}px`
    bar.style.top = `${sy + (ey - sy) * k}px`
    bar.style.width = `${sw + (ew - sw) * k}px`
    bar.style.height = `${sh + (eh - sh) * k}px`
    // The lockup is set large on the page and settles to bar size as it docks.
    bar.style.setProperty('--big', (1 - k).toFixed(3))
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
    const t = clamp01(y / LOGO_RUNWAY)
    const top = topRef.current
    if (top) {
      const o = 1 - clamp01((t - 0.12) / 0.3)
      top.style.opacity = String(o)
      top.style.transform = `translateY(${(-14 * (1 - o)).toFixed(2)}px)`
      top.toggleAttribute('inert', o < 0.1)
    }
    applyLogo(t)
  }, [applyLogo])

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
    }
  }, [apply])

  // Homepage: follow which section crosses the middle of the screen, so the
  // bar can offer the one after it.
  const sectionHashes = useMemo(() => base.flatMap((item) => (item.hash ? [item.hash] : [])), [base])
  useEffect(() => {
    if (!withBar) return
    const sections = sectionHashes
      .map((hash) => document.querySelector<HTMLElement>(hash))
      .filter((el): el is HTMLElement => el !== null)
    if (!sections.length) return
    const seen = new Set<string>()
    const observer = new IntersectionObserver((entries) => {
      // The first report arrives for every section at once.
      setPresent(sections.map((el) => `#${el.id}`))
      for (const entry of entries) {
        if (entry.isIntersecting) seen.add(entry.target.id)
        else seen.delete(entry.target.id)
      }
      // Above every section (the hero) there is no current one.
      const current = sectionHashes.find((hash) => seen.has(hash.slice(1)))
      if (current) setHere(current)
      else if (sections[0].getBoundingClientRect().top > 0) setHere(null)
    }, { rootMargin: '-50% 0px -50% 0px' })
    sections.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [sectionHashes, withBar])

  const nextItem = useMemo(() => {
    if (!hasSections) return undefined
    const sections = base.filter((item) => item.hash && present.includes(item.hash))
    const at = here ? sections.findIndex((item) => item.hash === here) : -1
    return sections[at + 1]
  }, [base, hasSections, here, present])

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
      <div
        ref={barRef}
        className="n-cmd"
        dir={dictionary.direction}
        lang={locale}
        role="search"
        data-docked={docked ? 'true' : 'false'}
      >
        <button
          type="button"
          className="n-cmd__logo"
          aria-label={hasSections ? copy.home : (isAr ? `${name}، الرئيسية` : `${name}, home`)}
          onClick={() => {
            if (hasSections) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
            else router.push(home)
          }}
        >
          <NousLogo width={72} height={29} mint="#A3E635" dark="currentColor" />
          <span className="n-cmd__word" dir="ltr">{name}</span>
        </button>
        {docked && nextItem && (
          <button
            key={nextItem.id}
            type="button"
            className="n-cmd__next"
            aria-label={`${copy.next} ${nextItem.label}`}
            onClick={() => run(nextItem)}
          >
            <small aria-hidden="true">{copy.next}</small>
            <span aria-hidden="true">{nextItem.label}</span>
            <ArrowDown size={14} weight="bold" aria-hidden="true" />
          </button>
        )}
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
        <div className="n-cmd__pop" hidden={!open}>
        {!value.trim() && (
          <div className="n-cmd__ideas" role="group" aria-label={copy.ideas}>
            {copy.examples.map((idea) => (
              <button
                key={idea}
                type="button"
                className="n-cmd__idea"
                tabIndex={-1}
                onMouseDown={(event) => {
                  event.preventDefault()
                  setValue(copy.examplePrefix + idea)
                  setActive(0)
                  inputRef.current?.focus()
                }}
              >
                {idea}
              </button>
            ))}
          </div>
        )}
        <ul id={listId} className="n-cmd__list" role="listbox" aria-label={copy.suggestions}>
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
        .n-cmdtop__brand { display: inline-flex; align-items: center; gap: 12px; min-height: 44px; color: var(--n-ink); }
        .n-cmdtop__brand svg { width: 72px; height: 29px; flex: none; }
        .n-cmdtop__tools { display: flex; align-items: center; gap: 8px; }
        .n-cmdtop__brand span { font-family: var(--font-display); font-size: 30px; line-height: 1; font-weight: 600; letter-spacing: -.03em; }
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
          right: auto; bottom: auto; margin: 0;
          --b: 0; --fg: 0; --in: 0; --wm: 1; --big: 1;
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
        /* The bar starts as the large NOUS lockup (placed from script), then shrinks and stretches out. */
        .n-cmd .n-cmd__form { opacity: var(--in); }
        .n-cmd:not([data-field="on"]) .n-cmd__form { display: none; }
        .n-cmd .n-cmd__logo { display: inline-flex; align-items: center; width: auto; gap: calc(10px + 2px * var(--big)); padding-inline: 4px; color: inherit; }
        .n-cmd__logo svg { width: calc(44px + 28px * var(--big)); height: auto; aspect-ratio: 5 / 2; flex: none; }
        /* The mark is violet on the light page and turns lime as the indigo bar fills in behind it. */
        .n-cmd__logo svg [fill="#A3E635"] { fill: color-mix(in srgb, #A3E635 calc(var(--b, 1) * 100%), var(--n-mark)); }
        .n-cmd__word { font-family: var(--font-display); font-size: calc(20px + 10px * var(--big)); line-height: 1; font-weight: 600; letter-spacing: calc(-.01em - .02em * var(--big)); opacity: var(--wm, 0); }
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
        .n-cmd__next {
          display: inline-flex; align-items: center; gap: 6px; flex: none;
          height: 40px; padding-inline: 14px 12px; border-radius: 999px;
          border: 1px solid rgba(244, 243, 250, .18); background: rgba(244, 243, 250, .08);
          color: #F4F3FA; font: inherit; font-size: 14px; font-weight: 500; cursor: pointer; white-space: nowrap;
          transition: background-color .2s var(--ease-out), border-color .2s var(--ease-out), transform .15s var(--ease-out);
        }
        .n-cmd__next small { font-size: 12px; font-weight: 400; color: rgba(244, 243, 250, .62); }
        .n-cmd__next svg { color: #A3E635; }
        .n-cmd__next:active { transform: scale(.97); }
        .n-cmd .n-cmd__next:focus-visible { outline: 2px solid #A3E635; outline-offset: 2px; }
        @media (hover: hover) and (pointer: fine) {
          .n-cmd__next:hover { background: rgba(244, 243, 250, .14); border-color: rgba(244, 243, 250, .32); }
        }
        @media (prefers-reduced-motion: no-preference) {
          .n-cmd__next { animation: n-cmd-next .32s var(--ease-out); }
          @keyframes n-cmd-next { from { opacity: 0; transform: translateY(4px); } }
        }
        .n-cmd__pop {
          position: absolute; left: 0; right: 0; top: calc(100% + 8px);
          padding: 8px;
          background: var(--n-card); color: var(--n-ink);
          border: 1px solid var(--n-line); border-radius: 20px;
          box-shadow: 0 20px 50px -12px rgba(10, 8, 34, .3);
        }
        .n-cmd__pop[hidden] { display: none; }
        .n-cmd__ideas { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px 6px 10px; border-bottom: 1px solid var(--n-line); margin-bottom: 6px; }
        .n-cmd__idea {
          min-height: 34px; padding: 0 12px; border-radius: 999px;
          border: 1px solid var(--n-line-strong); background: transparent; color: var(--n-ink);
          font: inherit; font-size: 13px; cursor: pointer;
          transition: background-color .2s var(--ease-out), border-color .2s var(--ease-out);
        }
        .n-cmd__idea:hover { background: var(--n-tint); border-color: var(--n-ink); }
        .n-cmd__list { margin: 0; padding: 0; list-style: none; }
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
          .n-cmdtop__brand { gap: 10px; }
          .n-cmdtop__brand svg { width: 60px; height: 24px; }
          .n-cmdtop__brand span { font-size: 25px; }
          .n-cmd__logo svg { width: calc(40px + 20px * var(--big)); }
          .n-cmd__word { font-size: calc(20px + 5px * var(--big)); }
          .n-cmd { gap: 6px; }
          .n-cmd__next { height: 36px; padding-inline: 10px 8px; font-size: 13px; }
          .n-cmd__next small { display: none; }
          /* While typing, the field gets the room. */
          .n-cmd:focus-within .n-cmd__next { display: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .n-cmd { transition: opacity .01ms; }
        }
      `}</style>
    </>
  )
}
