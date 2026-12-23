import type { gsap as GSAP } from 'gsap'
import type { ScrollTrigger as ST } from 'gsap/ScrollTrigger'

export interface MomentState {
  /** Progress, 0..1. */
  mix: number
  /** Opacity to draw the symbols with, on top of the moment's own. */
  veil: number
  /** Finishing by itself, the scroll at rest. */
  settling: boolean
}

/** Scroll quiet for this long counts as a stop (s). */
const IDLE = 0.14
/** How closely the moment trails the scroll, and how long it takes to finish by itself (s). */
const FOLLOW = 0.6
const SETTLE = 1.5

interface SettleOptions {
  gsap: typeof GSAP
  ScrollTrigger: typeof ST
  trigger: { trigger: Element; start: string; end: () => number }
  /** Takes the state, since ScrollTrigger may refresh before settleable() returns. */
  draw: (state: MomentState) => void
  /** Drop measured positions: the page's layout changed. */
  onRefresh: () => void
  /** Which end to finish at when the visitor stops part way. Forward unless told otherwise. */
  goal?: () => 0 | 1
  /** Asked once, when the page is already part way down as the stage arrives: play the move by itself rather than show its end. */
  play?: () => boolean
  /** Opacity the symbols drop to while finishing, so copy under them stays readable. */
  rest: number
}

/**
 * Ties a moment's progress to the scroll, but never leaves it hanging: when
 * the visitor stops part way, it finishes by itself, so no symbols are left
 * standing over text someone is trying to read. When they scroll on, progress
 * continues from where it settled (the anchor) and still reaches 0 and 1 at
 * the trigger's own start and end, so nothing jumps.
 */
export function settleable({ gsap, ScrollTrigger, trigger, draw, onRefresh, goal = () => 1, play, rest }: SettleOptions) {
  const state: MomentState = { mix: 0, veil: 1, settling: false }
  const veil = { value: 1 }
  let last = 0
  let anchor = { p: 0, m: 0 }
  /** True from the moment it starts finishing by itself until the next scroll. */
  let parked = false
  let fresh = true
  /** Playing by itself from the start; a new layout does not cut it short. */
  let playing = false

  const target = (p: number) => {
    if (p <= 0) return 0
    if (p >= 1) return 1
    return p >= anchor.p
      ? anchor.m + ((1 - anchor.m) * (p - anchor.p)) / (1 - anchor.p)
      : (anchor.m * p) / anchor.p
  }

  const run = (mix: number, duration: number, ease: string) =>
    gsap.to(state, { mix, duration, ease, overwrite: true, onUpdate: () => draw(state), onComplete: () => { state.settling = false } })
  const setVeil = (value: number) =>
    gsap.to(veil, { value, duration: 0.25, ease: 'power2.out', overwrite: true, onUpdate: () => { state.veil = veil.value } })

  const idle = gsap.delayedCall(IDLE, () => {
    const t = target(last)
    if (t <= 0 || t >= 1) return
    const to = goal()
    parked = true
    state.settling = true
    // Going back, the symbols return to the layer they came from: keep them visible.
    if (to === 1) setVeil(rest)
    run(to, SETTLE, 'sine.out')
  }).pause()

  const st = ScrollTrigger.create({
    ...trigger,
    invalidateOnRefresh: true,
    onUpdate: self => {
      playing = false
      if (parked) {
        anchor = { p: last, m: state.mix }
        parked = false
        state.settling = false
        setVeil(1)
      }
      last = self.progress
      const t = target(last)
      if (last <= 0 || last >= 1) anchor = { p: 0, m: 0 }
      run(t, FOLLOW, 'power3')
      idle.restart(true)
    },
    onRefresh: self => {
      onRefresh()
      if (playing && self.progress > 0) { last = self.progress; return }
      playing = false
      idle.pause()
      gsap.killTweensOf([state, veil])
      state.veil = veil.value = 1
      state.settling = false
      last = self.progress
      if (fresh && last > 0 && play?.()) {
        fresh = false
        playing = parked = state.settling = true
        anchor = { p: 0, m: 0 }
        state.mix = 0
        run(1, SETTLE * 1.4, 'sine.inOut').eventCallback('onComplete', () => { playing = state.settling = false })
        return
      }
      fresh = false
      // Laid out anew part way through: show the finished state, without a move.
      state.mix = last <= 0 ? 0 : last >= 1 ? 1 : goal()
      anchor = { p: 0, m: 0 }
      parked = last > 0 && last < 1
      draw(state)
    },
  })

  const stop = () => {
    idle.pause()
    gsap.killTweensOf([state, veil])
    state.veil = veil.value = 1
    state.settling = false
  }

  return {
    state,
    dispose: () => { stop(); idle.kill(); st.kill() },
    /** Debug only: hold the moment at a given progress. */
    hold: (v: number) => { st.disable(false); stop(); state.mix = Math.min(1, Math.max(0, v)); draw(state) },
  }
}
