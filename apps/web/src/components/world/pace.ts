/**
 * How the scene and the copy keep up with the scroll. Both are tied to it
 * directly: where it stops they stop, and where it turns they turn. Only the
 * steps of a mouse wheel are smoothed, by a spring that never swings past.
 */

/** They trail a steady scroll by this much (s). */
const TRAIL = 0.14
/** More beats than this at once is a jump across the page, not a scroll. */
export const JUMP = 1.7

export interface Pace { at: number; speed: number }

/** Moves on towards `goal` for `dt` seconds: only ever towards it, and never beyond. */
export function chase(p: Pace, goal: number, dt: number) {
  const stiff = 2 / TRAIL
  const off = p.at - goal
  if (Math.abs(off) < 0.0006) { p.at = goal; p.speed = 0; return }
  // Speed left over from the other way is dropped; as much as would carry it past is held back.
  const most = -off * stiff
  const speed = most > 0 ? Math.min(most, Math.max(0, p.speed)) : Math.max(most, Math.min(0, p.speed))
  const pull = speed + stiff * off
  const fade = Math.exp(-stiff * dt)
  p.at = goal + (off + pull * dt) * fade
  p.speed = (speed - stiff * pull * dt) * fade
}

/** The beat whose copy shows. It changes as the next picture takes shape, and a little further back on the way back. */
export const spoken = (shown: number, at: number) => (at > shown + 0.45 || at < shown - 0.65 ? Math.floor(at + 0.6) : shown)
