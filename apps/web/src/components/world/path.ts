import type { ShapeName } from './stations'

/**
 * The way through the world. Nothing stands in a row: every stop has its own
 * place in space, off to a side, higher or lower, nearer or further, and the
 * camera leaves one past its edge, turns, and comes round to face the next.
 * The scene and the copy on the page both take their movement from here.
 */

export type Vec = [number, number, number]
/** Columns: right, up, back. */
export type Turn = [number, number, number, number, number, number, number, number, number]
export interface Pose { r: Turn; p: Vec }

export const FOV = (34 * Math.PI) / 180
/** How far off a thing stands when it is looked at. */
export const DISTANCE = 6
/** Height of the window at that distance, in world units. */
export const TALL = 2 * DISTANCE * Math.tan(FOV / 2)
const RAD = Math.PI / 180

/** What stands on the page at one beat, and where: centre and height as fractions of the window. */
export interface Place { x: number; y: number; size: number }
/** `next`: where on the page the thing after this one waits, when the page keeps a place for it. */
export interface BeatPlan { shape: ShapeName; station: number; place: Place; next?: { x: number; y: number } | undefined }

/**
 * The way from each beat to the next. Where the next thing is seen from here
 * (x towards the picture's side of the page, y up, 1 the window's edge), how
 * far it is, and how much the visitor turns on the way, degrees.
 */
const LEGS: Array<{ x: number; y: number; far: number; yaw: number; pitch: number }> = [
  { x: 0.1, y: 0.16, far: 22, yaw: 6, pitch: 0 },      // the hero to the mind
  { x: 0, y: 0, far: 0, yaw: -9, pitch: 3 },           // round the mind
  { x: -0.06, y: 0.62, far: 25, yaw: -15, pitch: 5 },
  { x: 0.92, y: 0.6, far: 23, yaw: 18, pitch: -3 },
  { x: 0.02, y: 0.66, far: 28, yaw: -13, pitch: 6 },
  { x: 0.93, y: -0.22, far: 22, yaw: 17, pitch: -6 },
  { x: 0.12, y: 0.7, far: 26, yaw: -17, pitch: 4 },
  { x: 0.94, y: 0.44, far: 24, yaw: 14, pitch: -4 },
  { x: 0.04, y: 0.6, far: 31, yaw: -11, pitch: 3 },
]
const legOf = (leg: number) => LEGS[leg < LEGS.length ? leg : 2 + ((leg - 2) % (LEGS.length - 2))]!
/** A narrow screen shows less of the world, so it turns less. */
const turns = (phone: boolean) => (phone ? 0.5 : 1)

/** How far the view swings on the way out of a beat: right and up, as a share of a half-turned window. */
export function swingOf(leg: number, phone: boolean, rtl: boolean) {
  const l = legOf(leg)
  return { x: (l.yaw / 18) * turns(phone) * (rtl ? -1 : 1), y: (l.pitch / 18) * turns(phone) }
}

// ── Small maths ─────────────────────────────────────────────────────────
export const mul = (a: Turn, b: Turn): Turn => {
  const out = [] as unknown as Turn
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) out[c * 3 + r] = a[r]! * b[c * 3]! + a[3 + r]! * b[c * 3 + 1]! + a[6 + r]! * b[c * 3 + 2]!
  return out
}
const flip = (a: Turn): Turn => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]]
const by = (a: Turn, v: Vec): Vec => [a[0] * v[0] + a[3] * v[1] + a[6] * v[2], a[1] * v[0] + a[4] * v[1] + a[7] * v[2], a[2] * v[0] + a[5] * v[1] + a[8] * v[2]]
const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const gap = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export const aboutX = (t: number): Turn => [1, 0, 0, 0, Math.cos(t), Math.sin(t), 0, -Math.sin(t), Math.cos(t)]
export const aboutY = (t: number): Turn => [Math.cos(t), 0, -Math.sin(t), 0, 1, 0, Math.sin(t), 0, Math.cos(t)]
const aboutZ = (t: number): Turn => [Math.cos(t), Math.sin(t), 0, -Math.sin(t), Math.cos(t), 0, 0, 0, 1]
/** A thing in the world as the camera sees it. */
export const seen = (camera: Pose, thing: Pose): Pose => ({ r: mul(flip(camera.r), thing.r), p: by(flip(camera.r), add(thing.p, camera.p, -1)) })
export const glance = (camera: Pose, p: Vec) => by(flip(camera.r), add(p, camera.p, -1))
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const ease = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// ── The globe: flown over, low, from one city to the next ───────────────
/** Where the team started, then one city per chapter. Latitude, longitude. */
export const CITIES = [
  [31.95, 35.93], // Amman
  [59.91, 10.75], // Oslo
  [52.52, 13.4], // Berlin
  [59.33, 18.07], // Stockholm
  [48.86, 2.35], // Paris
  [25.29, 51.53], // Doha
] as const
/** At the last the visitor draws back and sees the whole road. */
const OVERVIEW = [42, 26] as const
export const globeSize = (phone: boolean) => (phone ? 1.75 : 2.9)

/** The globe as seen `at` chapters in (0 the first). It turns and tips so that its city stands where the picture belongs. */
function overGlobe(at: number, chapters: number, place: Place, wide: number, phone: boolean, rtl: boolean): Pose {
  const size = globeSize(phone)
  const stand = (n: number) => {
    const last = n >= chapters - 1
    const [lat, lon] = last ? OVERVIEW : CITIES[Math.min(n + 1, CITIES.length - 1)]!
    // Low over a city its horizon curves above; from afar it is looked at straight on.
    const tip = last ? 0 : phone ? 34 : 38
    const off = last ? (phone ? 13 : 11.6) : phone ? 5.6 : 5.3
    const lean = last ? 0 : phone ? 0 : (rtl ? 1 : -1) * 6
    return { lat, lon, tip, off, lean, x: ((place.x - 0.5) * wide * off) / DISTANCE, y: ((0.5 - place.y) * TALL * off) / DISTANCE, sink: last ? 0 : 1 }
  }
  const n = Math.min(Math.floor(at), chapters - 1)
  const a = stand(n), b = stand(Math.min(n + 1, chapters - 1))
  const k = ease(clamp(at - n))
  const m = (key: keyof typeof a) => mix(a[key], b[key], k)
  const tip = m('tip') * RAD
  const off = m('off') + Math.sin(Math.PI * k) * 0.7
  const lean = m('lean') * RAD
  const r = mul(aboutX(m('lat') * RAD - tip), aboutY(-m('lon') * RAD + lean))
  return { r, p: [m('x'), m('y') - size * Math.sin(tip) * m('sink'), -off - size * Math.cos(tip) * m('sink')] }
}

// ── The whole way ───────────────────────────────────────────────────────
export interface Path {
  /** Where the visitor is at a beat, and which way they look. */
  camera(beat: number): Pose
  /** Where a beat's thing stands. */
  thing(beat: number): Pose
  /** How far along the way a beat is, and the place that far along; it runs straight on past both ends. */
  along(beat: number): number
  way(s: number): Vec
  /** The first beat on the globe, Infinity without one. */
  globe: number
}

export function buildPath(beats: BeatPlan[], width: number, height: number, phone: boolean, rtl: boolean): Path {
  const aspect = width / height
  const wide = TALL * aspect
  const side = rtl ? -1 : 1
  const half = Math.tan(FOV / 2)
  const found = beats.findIndex(b => b.shape === 'globe')
  const globe = found < 0 ? Infinity : found + 1
  const chapters = beats.filter(b => b.shape === 'globe').length

  interface Stop { yaw: number; pitch: number; camera: Pose; thing: Pose; rest: Vec }
  const face = (yaw: number, pitch: number) => mul(aboutY(yaw), aboutX(pitch))
  const stops: Stop[] = [{ yaw: 0, pitch: 0, camera: { r: face(0, 0), p: [0, 0, 0] }, thing: { r: face(0, 0), p: [0, 0, -DISTANCE] }, rest: [0, 0, -DISTANCE] }]
  const end = Math.min(beats.length, globe)
  for (let i = 1; i <= end; i++) {
    const last = stops[i - 1]!
    const plan = beats[i - 1]!
    const twin = i > 1 && beats[i - 2]!.shape === plan.shape
    const own = legOf(i - 1)
    // The turn round the mind goes nowhere: with the mind hidden, another way is taken.
    const way = own.far || twin ? own : LEGS[3]!
    const slot = i > 1 ? beats[i - 2]!.next : undefined
    const leg = slot ? { ...way, x: (slot.x * 2 - 1) * side, y: 1 - slot.y * 2 } : way
    const yaw = last.yaw - leg.yaw * turns(phone) * side * RAD
    const pitch = leg.pitch * turns(phone) * RAD
    const r = face(yaw, pitch)
    // The same thing looked at again is looked at from closer by.
    const off = twin ? (DISTANCE * beats[i - 2]!.place.size) / plan.place.size : DISTANCE
    const rest: Vec = i === globe
      ? overGlobe(0, chapters, plan.place, wide, phone, rtl).p
      : [((plan.place.x - 0.5) * wide * off) / DISTANCE, ((0.5 - plan.place.y) * TALL * off) / DISTANCE, -off]
    const at = twin ? last.thing.p : add(last.camera.p, by(last.camera.r, [leg.x * side * half * aspect * leg.far, leg.y * half * leg.far, -leg.far]))
    stops.push({ yaw, pitch, camera: { r, p: add(at, by(r, rest), -1) }, thing: twin ? last.thing : { r, p: at }, rest })
  }

  /** From stop `a` towards the next: out past its thing, round, and up to the next one's front. */
  const leg = (a: number, t: number): Vec => {
    const from = stops[a]!, to = stops[a + 1]!
    const p0 = from.camera.p, p3 = to.camera.p
    const size = gap(p0, p3)
    const p1 = add(p0, by(from.camera.r, [0, 0, -size * 0.4]))
    const p2 = add(p3, by(to.camera.r, [0, 0, size * 0.36]))
    const curve = (t: number): Vec => {
      const u = 1 - t
      const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
      return [0, 1, 2].map(k => p0[k]! * w[0]! + p1[k]! * w[1]! + p2[k]! * w[2]! + p3[k]! * w[3]!) as Vec
    }
    const here = curve(t)
    if (a === 0 || from.thing === to.thing) return here
    // Where the way goes by the thing it leaves: through the mind, beside anything else.
    const mind = beats[a - 1]!.shape === 'brain'
    const by0 = clamp((DISTANCE * 0.86) / size, 0.12, 0.45)
    if (t >= by0 * 2) return here
    const room = phone ? 1.5 : 1.95
    const which = phone ? (a % 2 ? 1 : -1) : side
    const past: Vec = mind ? from.rest : [from.rest[0] - which * room, from.rest[1] * 0.3, from.rest[2]]
    const pull = Math.sin((Math.PI * t) / (2 * by0)) ** 2
    const local = by(flip(from.camera.r), add(curve(by0), p0, -1))
    return add(here, by(from.camera.r, [past[0] - local[0], past[1] - local[1], 0]), pull)
  }

  // The way measured out in even lengths, so that what lies along it is spread evenly.
  const FINE = 40
  const marks: Vec[] = []
  const lengths: number[] = []
  for (let a = 0; a < end; a++) for (let k = a ? 1 : 0; k <= FINE; k++) {
    const p = leg(a, k / FINE)
    lengths.push(marks.length ? lengths[lengths.length - 1]! + gap(marks[marks.length - 1]!, p) : 0)
    marks.push(p)
  }
  const total = lengths[lengths.length - 1] ?? 0
  const away = (stop: Stop): Vec => by(stop.camera.r, [0, 0, -1])

  const way = (s: number): Vec => {
    if (!marks.length || s <= 0) return add(stops[0]!.camera.p, away(stops[0]!), s)
    if (s >= total) return add(stops[end]!.camera.p, away(stops[end]!), s - total)
    let lo = 0, hi = lengths.length - 1
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (lengths[m]! <= s) lo = m; else hi = m }
    const t = (s - lengths[lo]!) / Math.max(1e-6, lengths[hi]! - lengths[lo]!)
    return [0, 1, 2].map(k => mix(marks[lo]![k]!, marks[hi]![k]!, t)) as Vec
  }

  const first = globe <= beats.length ? overGlobe(0, chapters, beats[globe - 1]!.place, wide, phone, rtl) : null
  /** The globe itself, standing in the world as it is first seen. */
  const ball: Pose | null = first && { r: mul(stops[globe]!.camera.r, first.r), p: stops[globe]!.thing.p }

  return {
    globe,
    way,
    camera(beat) {
      if (ball && beat >= globe) {
        const now = overGlobe(beat - globe, chapters, beats[globe - 1]!.place, wide, phone, rtl)
        const r = mul(ball.r, flip(now.r))
        return { r, p: add(ball.p, by(r, now.p), -1) }
      }
      const a = clamp(Math.floor(beat), 0, Math.max(0, end - 1))
      if (!end) return stops[0]!.camera
      const t = ease(clamp(beat - a))
      const from = stops[a]!, to = stops[a + 1]!
      const bank = clamp((to.yaw - from.yaw) * 0.22, -4 * RAD, 4 * RAD) * Math.sin(Math.PI * t)
      const p = leg(a, t)
      // The eyes go first: on the way they are on the next thing, and come back to face it on arrival.
      const d = add(to.thing.p, p, -1)
      const look = Math.sin(Math.PI * clamp(t * 1.05)) ** 1.5 * (from.thing === to.thing ? 0 : 0.8)
      const most = 18 * RAD
      const yaw = clamp(mix(mix(from.yaw, to.yaw, t), Math.atan2(-d[0], -d[2]), look), from.yaw - most, from.yaw + most)
      const pitch = clamp(mix(mix(from.pitch, to.pitch, t), Math.atan2(d[1], Math.hypot(d[0], d[2])), look), from.pitch - most, from.pitch + most)
      return { r: mul(face(yaw, pitch), aboutZ(bank)), p }
    },
    thing: beat => (ball && beat >= globe ? ball : stops[clamp(beat, 0, end)]!.thing),
    along(beat) {
      if (!marks.length) return 0
      const at = clamp(beat, 0, end)
      const a = Math.min(Math.floor(at), end - 1)
      const k = (a + ease(at - a)) * FINE
      const i = Math.min(Math.floor(k), lengths.length - 2)
      return mix(lengths[i]!, lengths[i + 1]!, k - i)
    },
  }
}
