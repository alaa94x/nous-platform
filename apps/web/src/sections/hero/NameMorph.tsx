'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { useReducedMotion } from 'motion/react'
import { heroField } from './heroField'

export type FieldMotionMode = 'standard' | 'calm' | 'off'

/** Tilt of the device, each axis normalised to -1..1 (0 = resting). */
export interface TiltVector {
  x: number
  y: number
}

interface NameMorphProps {
  mode?: FieldMotionMode
  /** Words the particles cycle through, in order. Changing it morphs live. */
  words?: string[]
  /** Live device tilt; reveals the word's depth and sweeps a light across it. */
  tiltRef?: RefObject<TiltVector>
  /** Seconds each word holds before the next one forms. */
  hold?: number
  /** Called with the index of the word now forming. */
  onWordChange?: (index: number) => void
  /**
   * Hand the grains to the command bar (the homepage hero). Off for other
   * stages, which also skip the spark intro.
   */
  shared?: boolean
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  phase: number
  bright: boolean
  /** Layer from back (0) to front (1); tilt parallax reveals the word's depth. */
  depth: number
}

type Point = [number, number]

const TARGET_PARTICLES = 2200
const COLOR_SOFT = 'rgba(184, 224, 122, 0.55)'
const COLOR_BRIGHT = 'rgba(214, 240, 170, 0.95)'
/** Back layer while tilted, and three steps of the moving light. */
const COLOR_DIM = 'rgba(184, 224, 122, 0.28)'
const LIGHT_STEPS: [string, number][] = [
  ['rgba(205, 236, 160, 0.85)', 1.8],
  ['rgba(226, 246, 190, 0.95)', 2.1],
  ['rgba(246, 253, 230, 1)', 2.4],
]
const INTRO_KEY = 'nous-hero-intro'
/** How long the spark gathers before it bursts, in ms. */
const SPARK_MS = 420
const DEFAULT_WORDS = ['نوس', 'NOUS']

function introAlreadyPlayed() {
  try {
    return sessionStorage.getItem(INTRO_KEY) === '1'
  } catch {
    return false
  }
}
function markIntroPlayed() {
  try {
    sessionStorage.setItem(INTRO_KEY, '1')
  } catch {
    // Private mode or storage disabled: the intro simply plays again.
  }
}

/** Rasterise a word offscreen and return evenly spaced points inside its glyphs. */
function sampleWord(word: string, family: string, w: number, h: number): Point[] {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []

  const isArabic = /[؀-ۿ]/.test(word)
  ctx.direction = isArabic ? 'rtl' : 'ltr'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `600 100px ${family}`
  const probe = ctx.measureText(word)
  const scale = Math.min((w * 0.78) / Math.max(probe.width, 1), (h * 0.5) / 100)
  ctx.font = `600 ${Math.round(100 * scale)}px ${family}`
  const m = ctx.measureText(word)
  const y = h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
  ctx.fillStyle = '#fff'
  ctx.fillText(word, w / 2, y)

  const data = ctx.getImageData(0, 0, w, h).data
  let filled = 0
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) filled++
  const step = Math.max(2, Math.round(Math.sqrt(filled / TARGET_PARTICLES)))

  const points: Point[] = []
  for (let py = 0; py < h; py += step) {
    for (let px = 0; px < w; px += step) {
      if (data[(py * w + px) * 4 + 3] > 128) points.push([px, py])
    }
  }
  // Shuffle so particles cross the panel when the word changes.
  for (let i = points.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[points[i], points[j]] = [points[j], points[i]]
  }
  return points
}

function newParticle(x: number, y: number): Particle {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    phase: Math.random() * Math.PI * 2,
    bright: Math.random() < 0.18,
    depth: Math.random(),
  }
}

/**
 * The hero's signature moment: a particle field that writes the studio's
 * name in Arabic, then reforms it through a list of words. It opens with a spark
 * burst (once per visit, on the homepage), and shows its depth
 * and a sweeping light when the phone tilts. The pointer pushes particles aside. Pauses offscreen, and draws one
 * still frame under reduced motion.
 */
export default function NameMorph({ mode = 'standard', words = DEFAULT_WORDS, tiltRef, hold, onWordChange, shared = true }: NameMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onWordRef = useRef(onWordChange)
  useEffect(() => { onWordRef.current = onWordChange }, [onWordChange])
  const reduceMotion = useReducedMotion()
  const wordsKey = words.join('|')
  const wordsRef = useRef<string[]>(words)
  const setWordsRef = useRef<((list: string[]) => void) | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const isStatic = mode === 'off' || reduceMotion === true
    const holdSeconds = hold ?? (mode === 'calm' ? 6.5 : 4.2)
    const spring = mode === 'calm' ? 0.008 : 0.012

    let list = wordsRef.current
    let width = 0
    let height = 0
    let targets: Point[][] = []
    let particles: Particle[] = []
    let frame = 0
    let running = false
    let visible = true
    let wordIndex = 0
    let lastSwap = performance.now()
    let built = false
    // The moment the spark bursts; 0 means no intro is playing.
    let burstAt = 0
    // Smoothed tilt, so depth and light glide instead of jittering.
    let tiltX = 0
    let tiltY = 0
    const pointer = { x: 0, y: 0, active: false }

    const family =
      getComputedStyle(document.documentElement).getPropertyValue('--font-alexandria').trim() ||
      'system-ui, sans-serif'

    const drawSpark = (time: number) => {
      // A frame stamped a little before the spark was set can land early: clamp at 0.
      const gather = Math.max(0, Math.min(1, 1 - (burstAt - time) / SPARK_MS))
      const fade = time > burstAt ? Math.max(0, 1 - (time - burstAt) / 260) : 1
      const radius = 3 + gather * 22 + (time > burstAt ? (time - burstAt) * 0.12 : 0)
      const glow = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, radius)
      glow.addColorStop(0, `rgba(236, 250, 210, ${0.95 * fade})`)
      glow.addColorStop(0.25, `rgba(184, 224, 122, ${0.55 * fade})`)
      glow.addColorStop(1, 'rgba(184, 224, 122, 0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(width / 2, height / 2, radius, 0, Math.PI * 2)
      ctx.fill()
    }

    const draw = (time: number) => {
      // Share the live grains with the command bar, which lifts them out on scroll.
      if (shared) {
        heroField.canvas = canvas
        heroField.particles = particles
      }
      ctx.clearRect(0, 0, width, height)
      if (burstAt && time < burstAt + 260) drawSpark(time)
      if (burstAt && time < burstAt) return
      const soft = new Path2D()
      const bright = new Path2D()
      const dim = new Path2D()
      const lit = LIGHT_STEPS.map(() => new Path2D())

      // Tilt turns on a light that follows the tilt and sweeps the word,
      // like the sheen on a holographic card; level, it switches off.
      const strength = Math.min(1, Math.hypot(tiltX, tiltY) * 2.2)
      const lightX = width / 2 + tiltX * width * 0.6
      const lightY = height / 2 + tiltY * height * 0.6
      const spread = (width * 0.16) ** 2 * 2

      for (const p of particles) {
        const twinkle = Math.sin(time * 0.002 + p.phase) * 0.35
        const x = p.x + twinkle
        const y = p.y - twinkle
        if (strength > 0.02) {
          const dx = p.x - lightX
          const dy = p.y - lightY
          const glow = strength * Math.exp(-(dx * dx * 0.6 + dy * dy) / spread) + strength * (p.depth - 0.5) * 0.3
          if (glow > 0.15) {
            const index = Math.min(LIGHT_STEPS.length - 1, Math.floor((glow - 0.15) / 0.28))
            const size = LIGHT_STEPS[index][1]
            lit[index].rect(x, y, size, size)
            continue
          }
          if (p.depth < 0.3 && strength > 0.3) {
            dim.rect(x, y, 1.3, 1.3)
            continue
          }
        }
        const size = p.bright ? 1.9 : 1.5
        ;(p.bright ? bright : soft).rect(x, y, size, size)
      }
      ctx.fillStyle = COLOR_DIM
      ctx.fill(dim)
      ctx.fillStyle = COLOR_SOFT
      ctx.fill(soft)
      ctx.fillStyle = COLOR_BRIGHT
      ctx.fill(bright)
      LIGHT_STEPS.forEach(([color], i) => {
        ctx.fillStyle = color
        ctx.fill(lit[i])
      })
    }

    const step = (time: number) => {
      // While the command bar carries the grains away, hold the current word,
      // so they leave from a still, readable shape.
      if (shared && heroField.frozen) lastSwap = time
      if (targets.length > 1 && time - lastSwap > holdSeconds * 1000) {
        wordIndex = (wordIndex + 1) % targets.length
        lastSwap = time
        onWordRef.current?.(wordIndex)
      }
      const goal = targets[wordIndex]
      if (!goal?.length) return
      // Hold every particle inside the spark until it bursts.
      if (burstAt && time < burstAt) return

      tiltX += ((tiltRef?.current?.x ?? 0) - tiltX) * 0.12
      tiltY += ((tiltRef?.current?.y ?? 0) - tiltY) * 0.12
      // Parallax: front layers shift with the tilt, back layers against it.
      const depthX = tiltX * width * 0.12
      const depthY = tiltY * height * 0.1

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        const [gx, gy] = goal[i % goal.length]
        const layer = p.depth - 0.5
        const dx = gx + depthX * layer - p.x
        const dy = gy + depthY * layer - p.y
        // Spring toward the glyph on this grain's layer, plus a gentle swirl.
        p.vx += dx * spring - dy * 0.0016
        p.vy += dy * spring + dx * 0.0016

        if (pointer.active) {
          const ox = p.x - pointer.x
          const oy = p.y - pointer.y
          const d2 = ox * ox + oy * oy
          if (d2 < 3600) {
            const d = Math.sqrt(d2) || 1
            const force = ((3600 - d2) / 3600) * 2.6
            p.vx += (ox / d) * force
            p.vy += (oy / d) * force
          }
        }

        p.vx *= 0.86
        p.vy *= 0.86
        p.x += p.vx
        p.y += p.vy
      }
    }

    // Fixed 60 Hz physics so the morph runs at the same speed on 30, 60
    // and 120 Hz screens; slow devices catch up with a few extra steps.
    const TICK = 1000 / 60
    let lastTime = 0
    let backlog = 0
    const loop = (time: number) => {
      backlog += lastTime ? Math.min(time - lastTime, 100) : TICK
      lastTime = time
      while (backlog >= TICK) {
        step(time)
        backlog -= TICK
      }
      draw(time)
      frame = requestAnimationFrame(loop)
    }

    const start = () => {
      if (running || isStatic || !visible || document.hidden) return
      running = true
      lastTime = 0
      frame = requestAnimationFrame(loop)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(frame)
    }

    const drawStatic = () => {
      particles = (targets[0] ?? []).map(([x, y], i) => ({ ...newParticle(x, y), bright: i % 5 === 0 }))
      draw(0)
    }

    /** Make sure there is one particle for every point of the busiest word. */
    const fillParticles = () => {
      const count = Math.max(...targets.map((t) => t.length), 0)
      if (particles.length > count) particles.length = count
      while (particles.length < count) {
        const source = particles[Math.floor(Math.random() * particles.length)]
        particles.push(newParticle(source?.x ?? width / 2, source?.y ?? height / 2))
      }
    }

    const build = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      targets = list.map((word) => sampleWord(word, family, width, height))
      if (isStatic) {
        drawStatic()
        return
      }

      const now = performance.now()
      if (!built) {
        built = true
        const playIntro = shared && !introAlreadyPlayed()
        if (playIntro) {
          burstAt = now + SPARK_MS
          markIntroPlayed()
        }
        const first = targets[0] ?? []
        const count = Math.max(...targets.map((t) => t.length), 0)
        particles = Array.from({ length: count }, (_, i) => {
          if (!playIntro) {
            // Returning in the same visit: show the finished word at once.
            const [tx, ty] = first[i % Math.max(first.length, 1)] ?? [width / 2, height / 2]
            return newParticle(tx, ty)
          }
          // Spark burst: every particle leaves the centre on its own heading.
          const angle = Math.random() * Math.PI * 2
          const speed = 4 + Math.random() * 8
          const p = newParticle(width / 2, height / 2)
          p.vx = Math.cos(angle) * speed
          p.vy = Math.sin(angle) * speed
          return p
        })
      } else {
        fillParticles()
      }
      wordIndex = 0
      lastSwap = Math.max(now, burstAt)
      onWordRef.current?.(0)
    }

    // Lets the component swap words (a typed name) without restarting.
    setWordsRef.current = (next) => {
      list = next
      // Not measured yet: build() will pick up the new list.
      if (!width || (!built && !isStatic)) return
      targets = list.map((word) => sampleWord(word, family, width, height))
      if (isStatic) {
        drawStatic()
        return
      }
      fillParticles()
      wordIndex = 0
      lastSwap = performance.now()
      onWordRef.current?.(0)
    }

    const toLocal = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.active = true
    }
    const leave = () => { pointer.active = false }

    let resizeTimer = 0
    const resizeObserver = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(build, 120)
    })
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) start()
      else stop()
    })
    const onVisibilityChange = () => (document.hidden ? stop() : start())

    let cancelled = false
    document.fonts.load(`600 100px ${family}`, 'نوسNOUS').finally(() => {
      if (cancelled) return
      build()
      resizeObserver.observe(canvas)
      visibility.observe(canvas)
      start()
    })

    if (!isStatic) {
      canvas.addEventListener('pointermove', toLocal)
      canvas.addEventListener('pointerdown', toLocal)
      canvas.addEventListener('pointerleave', leave)
      canvas.addEventListener('pointerup', leave)
      document.addEventListener('visibilitychange', onVisibilityChange)
    }

    return () => {
      cancelled = true
      setWordsRef.current = null
      if (heroField.canvas === canvas) {
        heroField.canvas = null
        heroField.particles = []
        heroField.frozen = false
      }
      stop()
      window.clearTimeout(resizeTimer)
      resizeObserver.disconnect()
      visibility.disconnect()
      canvas.removeEventListener('pointermove', toLocal)
      canvas.removeEventListener('pointerdown', toLocal)
      canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('pointerup', leave)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [mode, reduceMotion, tiltRef, hold, shared])

  // Words change (the visitor typed a name): morph to them in place.
  useEffect(() => {
    const next = wordsKey.split('|')
    wordsRef.current = next
    setWordsRef.current?.(next)
  }, [wordsKey])

  return <canvas ref={canvasRef} className="n-name-morph" />
}
