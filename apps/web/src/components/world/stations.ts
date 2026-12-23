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
/** Share of a step's stretch in which the picture changes; the rest of it stands. */
export const CHANGE = 0.66

export type ShapeName = 'brain' | 'chat' | 'laptop' | 'phone' | 'shop' | 'cloud' | 'design'

/** How many screens a station stays pinned. `hands` when another station follows it directly. */
export const travelOf = (steps: number, hands: boolean) =>
  PACE.arrive + (steps - 0.5) * PACE.step + PACE.hold + (hands ? PACE.leave : 0)

export interface Station {
  /** Page position where it pins, and how far it stays pinned, px. */
  start: number
  travel: number
  steps: number
  hands: boolean
}

/** Page positions and the beat reached there. Beat 0 is the hero, then one per step of every station. */
export type Track = Array<{ y: number; beat: number }>

export function buildTrack(stations: Station[]): Track {
  const track: Track = [{ y: 40, beat: 0 }]
  let beat = 1
  for (const s of stations) {
    const screen = s.travel / travelOf(s.steps, s.hands)
    // The first is reached through the hero, and stands by the time it pins.
    let y = s.start + (beat === 1 ? 0 : PACE.arrive * screen)
    track.push({ y, beat })
    // The first step only stands: arriving was its change.
    y = s.start + (PACE.arrive + PACE.step * 0.5) * screen
    track.push({ y, beat })
    for (let i = 1; i < s.steps; i++) {
      track.push({ y: y + PACE.step * CHANGE * screen, beat: beat + i })
      y += PACE.step * screen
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

/** Where to scroll so that a beat stands: the middle of its still stretch. */
export function restOf(track: Track, beat: number) {
  const still = track.filter(k => k.beat === beat)
  return still.length ? (still[0]!.y + still[still.length - 1]!.y) / 2 : 0
}
