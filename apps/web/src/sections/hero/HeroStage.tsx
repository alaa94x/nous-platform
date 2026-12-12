'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Cursor, DeviceMobile } from '@phosphor-icons/react'
import { useReducedMotion } from 'motion/react'
import NameMorph, { type FieldMotionMode, type TiltVector } from './NameMorph'

export interface HeroStageLabels {
  /** What the stage spells, in order, with a short line under each word. */
  words: { word: string; caption: string }[]
  pointerHint: string
  tiltHint: string
  /** Shown once, the first time the visitor actually tilts. */
  tiltTitle: string
  tiltSub: string
}

interface HeroStageProps {
  mode: FieldMotionMode
  labels: HeroStageLabels
}

/** What this device can do: no tilt, tilt after a tap (iOS), or tilt straight away. */
type TiltSupport = 'none' | 'permission' | 'direct'

/** Seconds each word holds on the stage. */
const HOLD_SECONDS = 3.4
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

const subscribeNever = () => () => {}
function readTiltSupport(): TiltSupport {
  if (!('DeviceOrientationEvent' in window)) return 'none'
  if (!window.matchMedia('(pointer: coarse)').matches) return 'none'
  const request = (DeviceOrientationEvent as unknown as OrientationEventWithPermission).requestPermission
  return typeof request === 'function' ? 'permission' : 'direct'
}
const readFinePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

/**
 * The visual half of the hero: a particle stage that spells what Nous builds,
 * one short word at a time with a line under it, reacts to the pointer, and
 * slides like sand when the phone tilts. Tilt follows a slowly drifting
 * baseline, so however the phone is held, that pose becomes "level".
 */
export default function HeroStage({ mode, labels }: HeroStageProps) {
  const reduceMotion = useReducedMotion()
  const [wordIndex, setWordIndex] = useState(0)
  const [pointed, setPointed] = useState(false)
  const [permission, setPermission] = useState<'unasked' | 'granted' | 'denied'>('unasked')
  const tiltRef = useRef<TiltVector>({ x: 0, y: 0 })
  // Tilt reply: shown once the visitor really tilts, kept while they keep at it.
  const [tiltSpoke, setTiltSpoke] = useState(false)
  const [tiltActive, setTiltActive] = useState(false)
  const [replyRun, setReplyRun] = useState(0)

  const wordsKey = labels.words.map((item) => item.word).join('|')
  const words = useMemo(() => wordsKey.split('|'), [wordsKey])
  const caption = labels.words[wordIndex]?.caption ?? ''
  const onWordChange = useCallback((index: number) => setWordIndex(index), [])

  const motionAllowed = mode !== 'off' && reduceMotion !== true

  // Tilt only on touch devices with orientation; the server always says none.
  const support = useSyncExternalStore(subscribeNever, readTiltSupport, () => 'none' as TiltSupport)
  const tiltOn = motionAllowed && (support === 'direct' || (support === 'permission' && permission === 'granted'))
  const tiltAvailable = motionAllowed && support !== 'none' && permission !== 'denied'
  const needsTap = support === 'permission' && permission === 'unasked'
  // Mouse users get their own invitation, until they take it up.
  const finePointer = useSyncExternalStore(subscribeNever, readFinePointer, () => false)
  const pointerHint = motionAllowed && finePointer && support === 'none' && !pointed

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

  return (
    <div className="n-hero__visual">
      <div className="n-hero__canvas" aria-hidden="true" onPointerMove={() => { if (!pointed) setPointed(true) }}>
        <NameMorph mode={mode} words={words} tiltRef={tiltRef} hold={HOLD_SECONDS} onWordChange={onWordChange} />
      </div>
      <p className="n-hero__caption" aria-hidden="true">
        <span key={wordIndex}>{caption}</span>
      </p>

      {pointerHint && (
        <div className="n-tilt" aria-hidden="true">
          <span className="n-tilt__chip">
            <Cursor size={16} weight="regular" aria-hidden="true" />
            {labels.pointerHint}
          </span>
        </div>
      )}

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
    </div>
  )
}
