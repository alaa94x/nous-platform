'use client'

import { useEffect, useRef } from 'react'
import type { FieldMotionMode } from '@/sections/hero/NameMorph'

interface GlyphStageProps {
  mode: FieldMotionMode
  rtl: boolean
}

/** Desktop carries more symbols at a sharper resolution; phones fewer, softer. */
const DESKTOP = { capacity: 1100, dpr: 2 }
const PHONE = { capacity: 450, dpr: 1.5 }

/**
 * The glyph stage: one fixed WebGL canvas over the home page that carries
 * al-Khwarizmi's symbols from section to section. Nothing loads with the
 * page: three.js, GSAP and the moments arrive after load, when the browser is
 * idle, so the hero paints exactly as before. Runs only in the standard
 * motion mode, with WebGL, on a device with some headroom, and never under
 * reduced motion; otherwise the sections keep their own CSS motion.
 */
export default function GlyphStage({ mode, rtl }: GlyphStageProps) {
  const ref = useRef<HTMLCanvasElement>(null)

  // The admin's motion mode also governs page transitions (globals.css). It stays on
  // <html> after leaving the home page, so the next page changes honour it too.
  useEffect(() => { document.documentElement.dataset['motion'] = mode }, [mode])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || mode !== 'standard') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const probe = document.createElement('canvas')
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return
    const nav = navigator as Navigator & { deviceMemory?: number }
    if ((nav.hardwareConcurrency ?? 8) < 4 || (nav.deviceMemory ?? 8) < 4) return

    let cancelled = false
    let cleanup: (() => void) | null = null

    const start = async () => {
      const [{ createEngine }, { heroToManifesto, capabilitiesToStory, storyToWorks, intoContact }, gsapModule, stModule] = await Promise.all([
        import('./engine'),
        import('./moments'),
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ])
      await document.fonts?.ready
      if (cancelled) return
      const { gsap } = gsapModule
      const { ScrollTrigger } = stModule
      gsap.registerPlugin(ScrollTrigger)

      const mobile = window.matchMedia('(max-width: 900px)').matches
      const tier = mobile ? PHONE : DESKTOP
      const engine = createEngine(canvas, tier.capacity, tier.dpr)
      const isDark = () => document.documentElement.dataset['theme'] !== 'light'
      engine.setTheme(isDark())
      const show = (on: boolean) => {
        if (on) canvas.dataset['on'] = ''
        else delete canvas.dataset['on']
      }

      const ctx = { engine, gsap, ScrollTrigger, rtl, mobile, show }
      const t1 = heroToManifesto(ctx)
      // The frame grid and the drum's columns are too fine for a phone's symbol budget.
      const t3 = mobile ? null : capabilitiesToStory(ctx)
      const t4 = mobile ? null : storyToWorks(ctx)
      const t8 = intoContact(ctx)

      const onResize = () => engine.resize()
      window.addEventListener('resize', onResize)
      const themeWatch = new MutationObserver(() => engine.setTheme(isDark()))
      themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

      if (new URLSearchParams(window.location.search).get('stage') === 'debug') {
        ;(window as unknown as { __nousStage?: unknown }).__nousStage = { t1, t3, t4, t8, capacity: tier.capacity }
      }

      cleanup = () => {
        t1.dispose()
        t3?.dispose()
        t4?.dispose()
        t8.dispose()
        window.removeEventListener('resize', onResize)
        themeWatch.disconnect()
        engine.dispose()
      }
    }

    const idle = () => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(() => { void start() }, { timeout: 2000 })
      else setTimeout(() => { void start() }, 600)
    }
    if (document.readyState === 'complete') idle()
    else window.addEventListener('load', idle, { once: true })

    return () => {
      cancelled = true
      window.removeEventListener('load', idle)
      cleanup?.()
    }
  }, [mode, rtl])

  return <canvas ref={ref} className="n-stage" aria-hidden="true" />
}
