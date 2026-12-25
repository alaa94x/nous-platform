'use client'

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useCloseOnScroll } from '@/hooks/useCloseOnScroll'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, X } from '@phosphor-icons/react'
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import LanguageSwitch from '@/components/language/LanguageSwitch'
import NousLogo from '@/components/nav/NousLogo'
import ThemeToggle from '@/components/nav/ThemeToggle'
import MotionToggle from '@/components/nav/MotionToggle'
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

/** The round buttons that stand outside the bar's end: the theme switch always, the close button before it when folded. */
const SIDE = 44 + 8

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/**
 * The site's navigation. At the top of the page there is a large NOUS lockup
 * and the language switch. As the visitor scrolls, the lockup shrinks and
 * stretches into a floating command bar: type what you want to build, or jump
 * to a section. Inside a section the bar folds into a small card naming where
 * the visitor is; the name rolls up or down with the scroll.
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
  /** The section crossing the middle of the screen, and which way the page was scrolling when it changed. */
  const [here, setHere] = useState<{ hash: string | null; dir: 1 | -1 }>({ hash: null, dir: 1 })
  /** The visitor unfolded the card back into the full bar. */
  const [expanded, setExpanded] = useState(false)
  const lastY = useRef(0)
  const scrollDir = useRef<1 | -1>(1)
  const compactWidth = useRef(0)
  const logoBtnRef = useRef<HTMLButtonElement>(null)
  const hereRef = useRef<HTMLButtonElement>(null)
  /** Which of the shortcut sections this page actually has. */
  const [present, setPresent] = useState<string[]>([])
  const hasSections = present.length > 0

  const base = useMemo<Item[]>(() => [
    { id: 'services', label: dictionary.nav.capabilities, sub: copy.servicesSub, hash: '#capabilities',
      keys: 'ai app apps platform website web service services build bot chatbot ذكاء تطبيق تطبيقات منصة موقع خدمات' },
    { id: 'story', label: copy.storyLabel, sub: copy.storySub, hash: '#story',
      keys: 'story europe amman doha norway germany sweden france history قصة أوروبا عمان الدوحة تاريخ' },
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

  /** Where the docked bar stands: it and the round buttons outside it are centred together. */
  const berth = useCallback(() => {
    const W = window.innerWidth
    const side = compactWidth.current ? SIDE * 2 : SIDE
    const full = Math.min(640, W - 24 - side)
    const ew = compactWidth.current ? Math.min(compactWidth.current, full) : full
    return { ew, ex: (W - ew) / 2 - ((dictionary.direction === 'rtl' ? -1 : 1) * side) / 2 }
  }, [dictionary.direction])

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
    const { ew, ex } = berth()
    if (mobile) {
      // On phones the bar lives at the bottom, within thumb reach. The lockup stays in the
      // header and fades with it, while the bar rises from below the screen edge.
      const vv = window.visualViewport
      const H = vv ? vv.height + vv.offsetTop : window.innerHeight
      const eh = 54
      const rise = reduceMotion ? (t > 0.5 ? 1 : 0) : easeInOut(clamp01((t - 0.2) / 0.7))
      const from = H + 12
      const to = H - eh - 12
      bar.style.left = `${ex}px`
      bar.style.width = `${ew}px`
      bar.style.height = `${eh}px`
      bar.style.top = `${from + (to - from) * rise}px`
      bar.style.setProperty('--big', '0')
      bar.style.setProperty('--b', '1')
      bar.style.setProperty('--fg', '1')
      bar.style.setProperty('--in', String(rise))
      bar.style.setProperty('--wm', '0')
      bar.dataset.field = rise > 0.02 ? 'on' : 'off'
      bar.dataset.word = 'off'
      bar.dataset.edge = 'bottom'
      bar.toggleAttribute('inert', rise < 0.05)
      const dock = rise > 0.92
      setDocked(dock)
      if (!dock) {
        setOpen(false)
        if (document.activeElement === inputRef.current) inputRef.current?.blur()
      }
      return
    }
    bar.dataset.edge = 'top'
    bar.removeAttribute('inert')
    const ey = 16
    const eh = 56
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
  }, [berth, dictionary.direction, reduceMotion])

  const apply = useCallback((y: number) => {
    if (y !== lastY.current) scrollDir.current = y > lastY.current ? 1 : -1
    lastY.current = y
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
    // On phones the keyboard shrinks the visual viewport: keep the bottom bar above it.
    const vv = window.visualViewport
    vv?.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(first)
      window.removeEventListener('resize', onResize)
      vv?.removeEventListener('resize', onResize)
    }
  }, [apply])

  // Follow which section crosses the middle of the screen, so the bar can say where the visitor is.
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
        const id = entry.target.closest('section')?.id ?? entry.target.id
        if (entry.isIntersecting) seen.add(id)
        else seen.delete(id)
      }
      // Above every section (the hero) there is no current one.
      const current = sectionHashes.find((hash) => seen.has(hash.slice(1)))
      const next = current ?? (sections[0].getBoundingClientRect().top > 0 ? null : undefined)
      if (next === undefined) return
      setHere((prev) => (prev.hash === next ? prev : { hash: next, dir: scrollDir.current }))
      // A new section folds the bar back into its card.
      setExpanded(false)
    }, { rootMargin: '-50% 0px -50% 0px' })
    // A section that takes over from a pinned one marks where it really begins.
    sections.forEach((el) => observer.observe(el.querySelector('[data-section-span]') ?? el))
    return () => observer.disconnect()
  }, [sectionHashes, withBar])

  const hereItem = useMemo(
    () => (here.hash && present.includes(here.hash) ? base.find((item) => item.hash === here.hash) : undefined),
    [base, here.hash, present],
  )
  const sectionLabels = useMemo(() => base.filter((item) => item.hash && present.includes(item.hash)).map((item) => item.label), [base, present])
  const compact = docked && !!hereItem && !expanded && !open

  // The folded card is as wide as its widest section name, so the bar keeps one size while names change.
  useLayoutEffect(() => {
    if (compact && logoBtnRef.current && hereRef.current) {
      const gap = barRef.current ? parseFloat(getComputedStyle(barRef.current).columnGap) || 14 : 14
      compactWidth.current = 14 + logoBtnRef.current.offsetWidth + gap + hereRef.current.offsetWidth + 7
    } else {
      compactWidth.current = 0
    }
    // Docked, the bar sits at its end place: set the new width straight away.
    const bar = barRef.current
    if (bar && docked) {
      const { ew, ex } = berth()
      bar.style.left = `${ex}px`
      bar.style.width = `${ew}px`
    }
  }, [berth, compact, docked, sectionLabels])

  const unfold = () => {
    setExpanded(true)
    // On touch screens the keyboard would cover half the page: the visitor taps the field when ready.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }

  // The full bar folds back into the card once the visitor scrolls on, so it never blocks the page.
  useCloseOnScroll(expanded && !open, () => setExpanded(false))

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
      // Through the home page's world it is a cut: a smooth scroll would race past every station on the way.
      const cut = reduceMotion || document.documentElement.dataset['world'] === 'on'
      if (target) target.scrollIntoView({ behavior: cut ? 'instant' : 'smooth', block: 'start' })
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
            <MotionToggle locale={locale} />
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
        data-compact={compact ? 'true' : 'false'}
      >
        <button
          ref={logoBtnRef}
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
        {hereItem && (
          <>
            <button
              ref={hereRef}
              type="button"
              className="n-cmd__here"
              hidden={!compact}
              aria-label={`${copy.here} ${hereItem.label}. ${copy.unfold}`}
              onClick={unfold}
            >
              <small aria-hidden="true">{copy.here}</small>
              <span className="n-cmd__here-name" aria-hidden="true">
                {/* Every name sits in the same cell, hidden, so the card is as wide as the longest. */}
                {sectionLabels.map((label) => <span key={label} className="n-cmd__here-size">{label}</span>)}
                <AnimatePresence initial={false} custom={here.dir}>
                  <motion.span
                    key={hereItem.id}
                    className="n-cmd__here-roll"
                    custom={here.dir}
                    variants={{
                      enter: (dir: number) => ({ y: reduceMotion ? 0 : `${dir * 110}%`, opacity: 0 }),
                      center: { y: 0, opacity: 1 },
                      exit: (dir: number) => ({ y: reduceMotion ? 0 : `${dir * -110}%`, opacity: 0 }),
                    }}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: reduceMotion ? 0 : 0.42, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {hereItem.label}
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>
            <button
              type="button"
              className="n-cmd__unfold"
              hidden={!compact}
              aria-label={copy.unfold}
              onClick={unfold}
            >
              <X size={15} weight="bold" aria-hidden="true" />
            </button>
          </>
        )}
        {/* The header's switch leaves with the header; this one takes its place outside the bar. */}
        <ThemeToggle locale={locale} className="n-theme--dot n-cmd__theme" />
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
        /* Narrow phones: three controls and the lockup have to share one row. */
        @media (max-width: 400px) {
          .n-cmdtop .n-cmdtop__row { gap: 8px; }
          .n-cmdtop .n-cmdtop__brand { gap: 8px; }
          .n-cmdtop .n-cmdtop__brand svg { width: 48px; height: 19px; }
          .n-cmdtop .n-cmdtop__brand span { font-size: 21px; }
          .n-cmdtop .n-cmdtop__tools { gap: 6px; }
          .n-cmdtop .n-theme { --travel: 0px; width: 44px; height: 44px; }
          .n-cmdtop .n-theme__knob { top: 7px; inset-inline-start: 7px; width: 28px; height: 28px; }
          .n-cmdtop .n-theme__clouds { display: none; }
        }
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
          border-radius: 26px;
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
          /* Frosted indigo: the page shows faintly through, so the bar floats rather than sits. */
          background: color-mix(in oklab, var(--n-bar) 84%, transparent);
          -webkit-backdrop-filter: blur(18px) saturate(150%);
          backdrop-filter: blur(18px) saturate(150%);
          box-shadow: var(--n-bar-shadow), 0 12px 32px -16px rgba(163, 230, 53, .38), inset 0 1px 0 rgba(255, 255, 255, .08);
          opacity: var(--b, 1);
        }
        /* A hairline edge, light at the top and a trace of lime at the bottom, so the shape reads at any background. */
        .n-cmd::after {
          content: '';
          position: absolute;
          inset: 0;
          z-index: -1;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(180deg, rgba(255, 255, 255, .22), rgba(163, 230, 53, .14) 50%, rgba(163, 230, 53, .6));
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor;
          mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
          opacity: var(--b, 1);
          pointer-events: none;
        }
        @media (prefers-reduced-transparency: reduce) {
          .n-cmd::before, .n-cmd__unfold { background: var(--n-bar); -webkit-backdrop-filter: none; backdrop-filter: none; }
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
        .n-cmd[data-docked="true"]:has(input:focus)::before { box-shadow: 0 0 0 3px rgba(163, 230, 53, .4), 0 14px 34px -10px rgba(10, 8, 34, .45); }
        .n-cmd__logo {
          position: relative; display: grid; place-items: center; flex: none; width: 52px; height: 40px;
          border: 0; border-radius: 999px; background: transparent; cursor: pointer;
        }
        /* Docked, a hairline sets the brand apart from what the bar is doing. */
        .n-cmd[data-docked="true"] .n-cmd__logo::after {
          content: ''; position: absolute; inset-inline-end: -7px; top: 9px; bottom: 9px; width: 1px;
          background: linear-gradient(transparent, rgba(163, 230, 53, .55), transparent);
        }
        .n-cmd .n-cmd__logo:focus-visible, .n-cmd .n-cmd__go:focus-visible { outline: 2px solid #A3E635; outline-offset: 2px; }
        .n-cmd .n-cmd__logo:focus:not(:focus-visible), .n-cmd .n-cmd__go:focus:not(:focus-visible) { outline: none; }
        .n-cmd__form { flex: 1 1 auto; min-width: 0; height: 100%; display: flex; align-items: center; gap: 8px; }
        .n-cmd__form input {
          flex: 1 1 auto; min-width: 0; height: 100%;
          border: 0; background: transparent; color: #F4F3FA; caret-color: #A3E635;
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
        /* Docked, the bar eases between its full width and the folded card. */
        .n-cmd[data-docked="true"] { transition: width .5s cubic-bezier(.16, 1, .3, 1), left .5s cubic-bezier(.16, 1, .3, 1); }
        .n-cmd[data-docked="true"] { gap: 14px; }
        .n-cmd[dir="rtl"] { --dir: -1; }
        .n-cmd[data-compact="true"] { padding-inline: 14px 7px; }
        .n-cmd[data-compact="true"] .n-cmd__form { display: none; }
        .n-cmd__here {
          display: inline-flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 1px;
          flex: none; height: 42px; padding-inline: 12px 16px; border: 0; border-radius: 999px;
          background: transparent; color: #F4F3FA; font: inherit; text-align: start; cursor: pointer;
          transition: background-color .2s var(--ease-out), transform .15s var(--ease-out);
        }
        .n-cmd__here[hidden], .n-cmd__unfold[hidden] { display: none; }
        .n-cmd__here small { font-size: 11px; line-height: 1.2; color: #A3E635; opacity: .85; }
        .n-cmd__here-name { display: grid; overflow: hidden; font-size: 15px; line-height: 1.35; font-weight: 600; white-space: nowrap; }
        .n-cmd__here-name > span { grid-area: 1 / 1; }
        .n-cmd__here-size { visibility: hidden; }
        /* The close button floats just outside the folded card, in the same frosted material. */
        .n-cmd__unfold {
          position: absolute; top: 50%; inset-inline-start: calc(100% + 8px);
          display: grid; place-items: center; width: 44px; height: 44px;
          border: 1px solid rgba(163, 230, 53, .45); border-radius: 999px;
          background: color-mix(in oklab, var(--n-bar) 84%, transparent);
          -webkit-backdrop-filter: blur(18px) saturate(150%);
          backdrop-filter: blur(18px) saturate(150%);
          box-shadow: var(--n-bar-shadow);
          color: #A3E635; cursor: pointer;
          transform: translateY(-50%);
          transition: border-color .2s var(--ease-out), background-color .2s var(--ease-out), color .2s var(--ease-out), transform .15s var(--ease-out);
        }
        /* The theme switch stands outside the bar's end, and steps aside for the close button when the bar folds. */
        .n-cmd .n-cmd__theme {
          position: absolute; top: calc(50% - 22px); inset-inline-start: calc(100% + 8px);
          opacity: 0; visibility: hidden; transform: scale(.6);
          transition: transform .5s cubic-bezier(.16, 1, .3, 1), opacity .25s ease, visibility 0s linear .25s, border-color .3s ease;
        }
        .n-cmd[data-docked="true"] .n-cmd__theme { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
        .n-cmd[data-docked="true"][data-compact="true"] .n-cmd__theme { transform: translateX(calc(var(--dir, 1) * ${SIDE}px)); }
        .n-cmd__unfold svg { transition: transform .35s cubic-bezier(.16, 1, .3, 1); }
        .n-cmd__unfold:active { transform: translateY(-50%) scale(.94); }
        .n-cmd__here:active { transform: scale(.98); }
        .n-cmd .n-cmd__here:focus-visible, .n-cmd .n-cmd__unfold:focus-visible { outline: 2px solid #A3E635; outline-offset: 2px; }
        @media (hover: hover) and (pointer: fine) {
          .n-cmd__unfold:hover { border-color: #A3E635; background: #A3E635; color: #1E1B4B; }
          .n-cmd__unfold:hover svg { transform: rotate(90deg); }
          .n-cmd__here:hover { background: rgba(244, 243, 250, .07); }
          .n-cmd__here:hover small { opacity: 1; }
        }
        @media (prefers-reduced-motion: no-preference) {
          .n-cmd[data-compact="true"] .n-cmd__here { animation: n-cmd-fold .36s cubic-bezier(.16, 1, .3, 1); }
          /* The close button slips out from behind the card once it has folded. */
          .n-cmd[data-compact="true"] .n-cmd__unfold { animation: n-cmd-pop .44s cubic-bezier(.34, 1.4, .64, 1) .14s backwards; }
          @keyframes n-cmd-pop { from { opacity: 0; transform: translate(calc(var(--dir, 1) * -24px), -50%) scale(.6); } }
          .n-cmd[data-docked="true"][data-compact="false"] .n-cmd__form { animation: n-cmd-fold .36s cubic-bezier(.16, 1, .3, 1); }
          @keyframes n-cmd-fold { from { opacity: 0; } }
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
          .n-cmd, .n-cmd[data-docked="true"] { gap: 10px; border-radius: 26px; }
          .n-cmd[data-docked="true"] .n-cmd__logo::after { inset-inline-end: -5px; }
          /* The bar sits at the bottom here: the header keeps the lockup, and suggestions open upward. */
          .n-cmdtop__brand[aria-hidden="true"] { visibility: visible; }
          .n-cmd[data-edge="bottom"] { margin-top: calc(-1 * env(safe-area-inset-bottom, 0px)); }
          .n-cmd[data-edge="bottom"] .n-cmd__pop {
            top: auto; bottom: calc(100% + 8px);
            max-height: min(60dvh, 420px); overflow-y: auto;
          }
          ${withBar ? 'body { padding-bottom: calc(80px + env(safe-area-inset-bottom, 0px)); }' : ''}
        }
        /* The narrowest phones: the folded card gives up some air so all three fit. */
        @media (max-width: 350px) {
          .n-cmd[data-compact="true"] { gap: 6px; padding-inline-start: 8px; }
          .n-cmd[data-compact="true"] .n-cmd__logo { padding-inline: 0; }
          .n-cmd[data-compact="true"] .n-cmd__logo svg { width: 32px; }
          .n-cmd[data-compact="true"] .n-cmd__here { padding-inline: 8px 6px; }
          .n-cmd__here-name { font-size: 14px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .n-cmd, .n-cmd[data-docked="true"], .n-cmd .n-cmd__theme { transition: none; }
        }
      `}</style>
    </>
  )
}
