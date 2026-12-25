/**
 * Checks that the home world answers the scroll as it should: never against it,
 * never past it, and always while a change is under way.
 *   node --test apps/web/scripts/scroll-check.mjs
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { chase, spoken } from '../src/components/world/pace.ts'
import { beatAt, buildTrack, stepOf, travelOf } from '../src/components/world/stations.ts'

const SCREEN = 900
const FRAME = 1 / 60
const STATIONS = [['brain', 2], ['chat', 6], ['globe', 5]]

let top = SCREEN
const track = buildTrack(STATIONS.map(([shape, steps], i) => {
  const hands = i < STATIONS.length - 1
  const travel = travelOf(steps, hands, stepOf(shape)) * SCREEN
  const station = { start: top, travel, steps, hands, step: stepOf(shape) }
  top += travel
  return station
}))

/** A mouse wheel: `px` every `every` ms from one end to the other. */
function scroll(px, every, way) {
  let y = way > 0 ? 0 : top
  const pace = { at: beatAt(track, y), speed: 0 }
  let shown = Math.round(pace.at)
  const seen = { against: 0, past: 0, unanswered: 0, turns: 0 }
  for (let ms = 0, next = 0; ms < next + 1500; ms += FRAME * 1000) {
    if (ms >= next && (way > 0 ? y < top : y > 0)) {
      next = ms + every
      const before = beatAt(track, y)
      y += px * way
      if (before % 1 && beatAt(track, y) === before) seen.unanswered += px
    }
    const goal = beatAt(track, y)
    const last = pace.at
    chase(pace, goal, FRAME)
    seen.against += Math.max(0, (last - pace.at) * way)
    seen.past += Math.max(0, (pace.at - goal) * way)
    const now = spoken(shown, pace.at)
    if ((now - shown) * way < 0) seen.turns++
    shown = now
  }
  assert.equal(pace.at, beatAt(track, y), 'comes to rest where the scroll is')
  return seen
}

for (const way of [1, -1]) for (const px of [20, 40, 60, 100]) for (const every of [100, 200, 350, 400]) {
  test(`${way > 0 ? 'down' : 'up'}, ${px}px every ${every}ms`, () => {
    const seen = scroll(px, every, way)
    assert.ok(seen.against < 1e-6, `moved ${seen.against} beats against the scroll`)
    assert.ok(seen.past < 1e-6, `went ${seen.past} beats past the scroll`)
    assert.equal(seen.unanswered, 0)
    assert.equal(seen.turns, 0)
  })
}

test('turning round turns at once', () => {
  const pace = { at: 0, speed: 0 }
  for (let i = 0; i < 12; i++) chase(pace, 1, FRAME)
  assert.ok(pace.speed > 0)
  const at = pace.at
  chase(pace, at - 0.2, FRAME)
  assert.ok(pace.at < at)
})

test('copy does not flicker around the middle of the way', () => {
  let shown = 1, changes = 0
  for (const at of [1.4, 1.46, 1.4, 1.37, 1.42, 1.46, 1.36]) { const now = spoken(shown, at); if (now !== shown) changes++; shown = now }
  assert.equal(changes, 1)
})
