/**
 * The one source for how long each station of the world lasts and what happens
 * where. The sections take their height from `travelOf`, and the scene takes
 * its progress from `buildTrack`, so the two can never disagree: a station
 * holds still until its last step has been seen, and lets go right after.
 *
 * A station's scroll, in screens:
 *   arrive   its first picture finishes forming and its copy settles
 *   steps    one stretch each: the picture changes, then stands
 *   hold     the last step stands complete, nothing new moves
 *   leave    it hands over to the next station
 */
export const PACE = { arrive: 0.35, step: 0.56, hold: 0.25, leave: 0.4 }
/** The way into the hero, in screens: it stays put and the visitor goes in. */
export const ENTER = 1
/** The part of a step in which the picture changes, screens; the rest of it stands. */
const changeOf = (step: number) => Math.min(0.35, step * 0.62)
/** The first step only stands: arriving was its change. */
const firstOf = (step: number) => Math.max(step * 0.5, step - changeOf(step))
/** A service stands a little longer: it is read whole, in one place. */
const SERVICE = 0.8

export type ShapeName = 'brain' | 'chat' | 'laptop' | 'phone' | 'shop' | 'cloud' | 'design' | 'globe'

/** A step on the globe is a flight already under way, so it needs less. */
export const stepOf = (shape: ShapeName | undefined) => (shape === 'globe' ? 0.5 : shape === 'brain' ? PACE.step : SERVICE)

/** How many screens a station stays pinned. `hands` when another station follows it directly. */
export const travelOf = (steps: number, hands: boolean, step: number) =>
  PACE.arrive + firstOf(step) + (steps - 1) * step + PACE.hold + (hands ? PACE.leave : 0)

export interface Station {
  /** Page position where it pins, and how far it stays pinned, px. */
  start: number
  travel: number
  steps: number
  hands: boolean
  /** Screens of scroll for each step (stepOf). */
  step: number
}

/** Page positions and the beat reached there. Beat 0 is the hero, then one per step of every station. */
export type Track = Array<{ y: number; beat: number }>

export function buildTrack(stations: Station[]): Track {
  const track: Track = [{ y: 40, beat: 0 }]
  let beat = 1
  for (const s of stations) {
    const screen = s.travel / travelOf(s.steps, s.hands, s.step)
    // The first is reached through the hero, and stands by the time it pins.
    let y = s.start + (beat === 1 ? 0 : PACE.arrive * screen)
    track.push({ y, beat })
    y = s.start + (PACE.arrive + firstOf(s.step)) * screen
    track.push({ y, beat })
    for (let i = 1; i < s.steps; i++) {
      track.push({ y: y + changeOf(s.step) * screen, beat: beat + i })
      y += s.step * screen
      track.push({ y, beat: beat + i })
    }
    beat += s.steps
    // Where the hold ends; what follows is the way to the next station.
    track.push({ y: y + PACE.hold * screen, beat: beat - 1 })
  }
  return track
}

/** The beat at a page position: whole numbers stand, anything between is on the way. */
export function beatAt(track: Track, y: number) {
  let last = track[0]!
  if (y <= last.y) return last.beat
  for (const next of track) {
    if (y <= next.y) return next.y === last.y ? next.beat : last.beat + ((next.beat - last.beat) * (y - last.y)) / (next.y - last.y)
    last = next
  }
  return last.beat
}

/** The stretch of the page over which a beat stands. */
export function spanOf(track: Track, beat: number) {
  const still = track.filter(k => k.beat === beat)
  return { from: still[0]?.y ?? 0, to: still[still.length - 1]?.y ?? 0 }
}

/** Where to scroll so that a beat stands: the middle of its still stretch. */
export function restOf(track: Track, beat: number) {
  const { from, to } = spanOf(track, beat)
  return (from + to) / 2
}
