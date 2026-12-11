'use client'

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowLeft, ArrowRight, DeviceMobile, X } from '@phosphor-icons/react'
import { useReducedMotion } from 'motion/react'
import NameMorph, { type FieldMotionMode, type TiltVector } from './NameMorph'

export interface HeroStageLabels {
  nameLabel: string
  namePlaceholder: string
  nameClear: string
  nameSubmit: string
  tiltHint: string
  /** Shown once, the first time the visitor actually tilts. */
  tiltTitle: string
  tiltSub: string
}

interface HeroStageProps {
  mode: FieldMotionMode
  labels: HeroStageLabels
  /** Right-to-left page: flips the submit arrow. */
  rtl?: boolean
}

/** What this device can do: no tilt, tilt after a tap (iOS), or tilt straight away. */
type TiltSupport = 'none' | 'permission' | 'direct'

const MAX_NAME = 20
/** Degrees of tilt that count as "fully tilted". */
const TILT_RANGE = 32

interface OrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

const clamp = (value: number) => Math.max(-1, Math.min(1, value))

/** Wrap each word so the reply can appear word by word. */
function splitWords(text: string, offset: number) {
  return text.split(' ').map((word, i) => (
    <span key={i} className="n-tilt__word" style={{ '--i': i + offset } as React.CSSProperties}>
      {word}{' '}
    </span>
  ))
}

const NAME_KEY = 'nous-hero-name'

const subscribeNever = () => () => {}
function readTiltSupport(): TiltSupport {
  if (!('DeviceOrientationEvent' in window)) return 'none'
  if (!window.matchMedia('(pointer: coarse)').matches) return 'none'
  const request = (DeviceOrientationEvent as unknown as OrientationEventWithPermission).requestPermission
  return typeof request === 'function' ? 'permission' : 'direct'
}

/**
 * The interactive half of the hero: the particle stage, a field that writes
 * the visitor's name into it, and phone tilt that slides the particles like
 * sand. Tilt follows a slowly drifting baseline, so however the phone is
 * held, that pose becomes "level" and the word settles back.
 */
export default function HeroStage({ mode, labels, rtl = false }: HeroStageProps) {
  const inputId = useId()
  const reduceMotion = useReducedMotion()
  const [value, setValue] = useState('')
  const [name, setName] = useState('')
  const [permission, setPermission] = useState<'unasked' | 'granted' | 'denied'>('unasked')
  const tiltRef = useRef<TiltVector>({ x: 0, y: 0 })
  const inputRef = useRef<HTMLInputElement>(null)
  // Tilt reply: shown once the visitor really tilts, kept while they keep at it.
  const [tiltSpoke, setTiltSpoke] = useState(false)
  const [tiltActive, setTiltActive] = useState(false)
  const [replyRun, setReplyRun] = useState(0)
  const Arrow = rtl ? ArrowLeft : ArrowRight

  // Bring back a name written earlier in this visit (other page, language switch).
  useEffect(() => {
    let saved = ''
    try {
      saved = sessionStorage.getItem(NAME_KEY) ?? ''
    } catch {}
    if (saved) queueMicrotask(() => setValue(saved))
  }, [])

  // Write the name into the stage once the visitor pauses typing,
  // and keep it for the rest of the visit.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = value.trim()
      setName(next)
      try {
        if (next) sessionStorage.setItem(NAME_KEY, next)
        else sessionStorage.removeItem(NAME_KEY)
      } catch {}
    }, 320)
    return () => window.clearTimeout(timer)
  }, [value])

  // A written name stays on stage; with no name, Nous alternates its two names.
  const words = useMemo(() => (name ? [name] : ['نوس', 'NOUS']), [name])

  const motionAllowed = mode !== 'off' && reduceMotion !== true

  // Tilt only on touch devices with orientation; the server always says none.
  const support = useSyncExternalStore(subscribeNever, readTiltSupport, () => 'none' as TiltSupport)
  const tiltOn = motionAllowed && (support === 'direct' || (support === 'permission' && permission === 'granted'))
  const tiltAvailable = motionAllowed && support !== 'none' && permission !== 'denied'
  const needsTap = support === 'permission' && permission === 'unasked'

  // Listen to the device while tilt is on.
  useEffect(() => {
    if (!tiltOn) return
    const base = { beta: NaN, gamma: NaN }
    let active = false
    let lastActive = 0

    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta == null || event.gamma == null) return
      if (Number.isNaN(base.beta)) {
        base.beta = event.beta
        base.gamma = event.gamma
      }
      // Drift the baseline slowly so a resting pose becomes the new level.
      // Only small angles drift; a deliberate tilt never becomes "level".
      const dBeta = event.beta - base.beta
      const dGamma = event.gamma - base.gamma
      if (Math.abs(dBeta) < 8 && Math.abs(dGamma) < 8) {
        base.beta += dBeta * 0.01
        base.gamma += dGamma * 0.01
      }

      const x = clamp((event.gamma - base.gamma) / TILT_RANGE)
      const y = clamp((event.beta - base.beta) / TILT_RANGE)
      const angle = screen.orientation?.angle ?? 0
      // Map device axes onto the screen as it is currently rotated.
      if (angle === 90) tiltRef.current = { x: y, y: -x }
      else if (angle === 270 || angle === -90) tiltRef.current = { x: -y, y: x }
      else if (angle === 180) tiltRef.current = { x: -x, y: -y }
      else tiltRef.current = { x, y }

      // A real tilt (re)starts the reply from Nous.
      if (Math.hypot(x, y) > 0.2) {
        lastActive = performance.now()
        if (!active) {
          active = true
          setTiltSpoke(true)
          setTiltActive(true)
          setReplyRun((run) => run + 1)
        }
      }
    }

    // Two seconds after the visitor stops tilting, the reply fades out.
    const idleCheck = window.setInterval(() => {
      if (active && performance.now() - lastActive > 2000) {
        active = false
        setTiltActive(false)
      }
    }, 400)

    window.addEventListener('deviceorientation', onOrientation)
    return () => {
      window.removeEventListener('deviceorientation', onOrientation)
      window.clearInterval(idleCheck)
      tiltRef.current = { x: 0, y: 0 }
    }
  }, [tiltOn])

  const enableTilt = async () => {
    const request = (DeviceOrientationEvent as unknown as OrientationEventWithPermission).requestPermission
    try {
      const result = request ? await request() : 'granted'
      setPermission(result === 'granted' ? 'granted' : 'denied')
    } catch {
      setPermission('denied')
    }
  }

  const writeNow = () => {
    setName(value.trim())
    inputRef.current?.blur()
  }

  return (
    <div className="n-hero__visual">
      {/* A tap anywhere on the stage starts typing; the field below is the real control. */}
      <div className="n-hero__canvas" aria-hidden="true" onClick={() => inputRef.current?.focus()}>
        <NameMorph mode={mode} words={words} tiltRef={tiltRef} />
      </div>

      {tiltAvailable && (
        <div className="n-tilt">
          {!tiltSpoke ? (
            needsTap ? (
              <button type="button" className="n-tilt__chip" onClick={enableTilt}>
                <DeviceMobile size={16} weight="regular" aria-hidden="true" className="n-tilt__phone" />
                {labels.tiltHint}
              </button>
            ) : (
              <span className="n-tilt__chip">
                <DeviceMobile size={16} weight="regular" aria-hidden="true" className="n-tilt__phone" />
                {labels.tiltHint}
              </span>
            )
          ) : (
            <p className={`n-tilt__reply${tiltActive ? ' is-active' : ''}`} role="status" key={replyRun}>
              <strong>{splitWords(labels.tiltTitle, 0)}</strong>
              <span>{splitWords(labels.tiltSub, labels.tiltTitle.split(' ').length)}</span>
            </p>
          )}
        </div>
      )}

      <form
        className="n-hero__prompt"
        onSubmit={(event) => {
          event.preventDefault()
          writeNow()
        }}
      >
        <label htmlFor={inputId} className="n-hero__prompt-label">
          {labels.nameLabel}
        </label>
        <div className="n-hero__bar">
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            value={value}
            maxLength={MAX_NAME}
            // Empty: follow the page, so the placeholder sits on the right in Arabic.
            // Typing: follow the name itself, Arabic or Latin.
            dir={value ? 'auto' : rtl ? 'rtl' : 'ltr'}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="done"
            placeholder={labels.namePlaceholder}
            onChange={(event) => setValue(event.target.value.replace(/[\u0000-\u001f]/g, ''))}
          />
          {value && (
            <button type="button" className="n-hero__icon" aria-label={labels.nameClear} onClick={() => setValue('')}>
              <X size={16} weight="regular" aria-hidden="true" />
            </button>
          )}
          <button type="submit" className="n-hero__send" aria-label={labels.nameSubmit}>
            <Arrow size={16} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  )
}
