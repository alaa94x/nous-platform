'use client'

import { useEffect, useRef } from 'react'

// The hero's symbols, behind the brief: al-Khwarizmi's numerals and algebra
// mixed with code. `noise` is how unfinished the brief is (1 empty, 0 done):
// the field thins out and slows down as the visitor answers, so the panel
// visibly settles into the spec in front of it.

const SETS = ['٠١٢٣٤٥٦٧٨٩x²√=+−٣٧x', 'x=()+−<>01x=', '{}<>/;=01[]&|01']
const CW = 14
const CH = 22

const hash = (i: number, j: number) => {
  const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return n - Math.floor(n)
}

export default function GlyphField({ noise }: { noise: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const level = useRef(noise)

  useEffect(() => { level.current = noise }, [noise])

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ar = getComputedStyle(document.documentElement).getPropertyValue('--font-ibm-arabic').trim()
    const mono = getComputedStyle(document.documentElement).getPropertyValue('--font-space-mono').trim()
    let w = 0, h = 0, raf = 0, last = 0, shown = level.current
    let visible = true

    const size = () => {
      const box = el.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = box.width; h = box.height
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const cols = Math.ceil(w / CW), rows = Math.ceil(h / CH)
      // Always a trace of symbols, so the finished brief still belongs to the hero.
      const density = 0.06 + shown * 0.42
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const r = hash(i, j)
          if (r > density) continue
          const set = SETS[Math.floor(hash(i + 7, j + 3) * SETS.length)]
          const step = reduce ? 0 : Math.floor(t * (0.6 + shown * 2.4) * (0.4 + r))
          const ch = set[Math.floor(r * 97 + step) % set.length]
          const arabic = ch >= '٠' && ch <= '٩'
          ctx.font = arabic ? `500 15px ${ar || 'sans-serif'}, sans-serif` : `13px ${mono || 'monospace'}, monospace`
          const lime = hash(i + 31, j + 17) < 0.35
          const a = 0.1 + (1 - r / density) * 0.22
          ctx.fillStyle = lime ? `rgba(163, 230, 53, ${a})` : `rgba(244, 243, 248, ${a * 0.8})`
          ctx.fillText(ch, i * CW + CW / 2, j * CH + CH / 2)
        }
      }
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (!visible || now - last < 90) return
      last = now
      shown = reduce ? level.current : shown + (level.current - shown) * 0.12
      draw(now / 1000)
    }

    size()
    draw(0)
    const ro = new ResizeObserver(() => { size(); draw(last / 1000) })
    ro.observe(el)
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    io.observe(el)
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [])

  return <canvas ref={canvas} className="n-glyphs" aria-hidden="true" />
}
