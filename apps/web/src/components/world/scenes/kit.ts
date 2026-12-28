import {
  BoxGeometry, CatmullRomCurve3, Color, CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, SphereGeometry, TubeGeometry, Vector3,
  type Material, type Object3D,
} from 'three'
import { parts, screen, slab, type Built, type SceneSetup } from './stage'

/**
 * What the services' scenes share, so that the six read as one set: the same
 * graphite, glass and violet, the same screens, and the same way of opening.
 * The accent is for what is live in a scene, never for whole objects.
 */

export type At = [x: number, y: number, z: number]
export const smooth = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k) }

const FOLDED = 0.55

export function materials() {
  const metal = (metalness: number, roughness: number, ink: number) => {
    const m = new MeshPhysicalMaterial({ metalness, roughness, clearcoat: 0.35, clearcoatRoughness: 0.35 })
    m.userData['ink'] = ink
    return m
  }
  const plate = metal(0.6, 0.4, 5)
  const dark = metal(0.5, 0.24, 1)
  const violet = metal(0.4, 0.34, 0)
  const steel = metal(1, 0.2, 2)
  steel.color.set('#cfc8ee')
  const pale = metal(0.15, 0.5, 2)
  const mark = metal(0.1, 0.4, 2)
  const accent = new MeshStandardMaterial({ roughness: 0.4 })
  accent.userData['ink'] = 3
  const glass = new MeshPhysicalMaterial({ color: '#b9aeff', roughness: 0.06, metalness: 0, opacity: 0.14, depthWrite: false, clearcoat: 1 })
  const lime = new Color('#bef668'), brand = new Color('#7c3aed')
  return {
    plate, dark, violet, steel, pale, mark, accent, glass,
    theme(light: boolean) {
      plate.color.set(light ? '#a19bc4' : '#625d80')
      dark.color.set(light ? '#332c55' : '#221d38')
      violet.color.set(light ? '#7460e6' : '#7a6ce0')
      pale.color.set(light ? '#f1eefc' : '#cbc4ea')
      // The logo's own two: light strands on dark, dark ones on light.
      mark.color.set(light ? '#1e1b4b' : '#f1eefc')
      accent.color.copy(light ? brand : lime)
      accent.emissive.copy(light ? brand : lime).multiplyScalar(light ? 0.25 : 0.4)
    },
  }
}

/** One scene in the making. `x` and turns about y are given for left to right, and mirrored for Arabic. */
export function kit({ rtl, phone, screens }: SceneSetup, look: { pitch: number; yaw: number; y?: number; size?: number }) {
  const ink = materials()
  const side = rtl ? -1 : 1
  const round = phone ? 24 : 48
  const root = new Group()
  const body = new Group()
  root.rotation.set(look.pitch, look.yaw * side, 0, 'XYZ')
  // A narrow screen has its title right above.
  root.scale.setScalar((look.size ?? 1) * (phone ? 0.88 : 1))
  root.position.y = (look.y ?? 0) - (phone ? 0.1 : 0)
  root.add(body)

  const moves: Array<{ o: Object3D; to: Vector3; from: Vector3; late: number; small: number }> = []
  const lives: Array<(time: number, open: number) => void> = []
  const grows: Array<(k: number) => void> = []

  const place = <T extends Object3D>(o: T, [x, y, z]: At, turn = 0, tip = 0) => {
    o.position.set(x * side, y, z)
    o.rotation.set(tip, turn * side, 0, 'YXZ')
    body.add(o)
    return o
  }

  return {
    ink, side, round, root, body, place,
    /** It comes from `from` (relative to where it ends up) as the scene opens; a larger `late` comes later, up to 1. */
    rise<T extends Object3D>(o: T, from: At, late = 0, small = 0.5) {
      moves.push({ o, to: o.position.clone(), from: new Vector3(from[0] * side, from[1], from[2]), late, small })
      return o
    },
    /** A thin screen in its frame. `name` is a picture in screens.ts. */
    panel(name: string, w: number, h: number, frame: Material = ink.plate, r = 0.05, d = 0.045) {
      const p = parts()
      p.add(slab(w, h, d, r), frame)
      const g = p.done()
      const face = screen(screens[name], w - 0.06, h - 0.06, Math.max(0.01, r - 0.025))
      face.position.z = d / 2 + 0.002
      g.add(face)
      return g
    },
    /** A flat plate lying down, with a line of light along its front. */
    ground(w: number, deep: number, thick = 0.06) {
      const p = parts()
      p.add(slab(w, deep, thick, 0.1), ink.plate, 0, 0, 0, [-Math.PI / 2, 0, 0])
      p.add(slab(w - 0.3, 0.012, 0.012, 0.005), ink.violet, 0, 0, deep / 2)
      return p.done()
    },
    /** A pane of glass with a fine metal rim. */
    pane(w: number, h: number) {
      const p = parts()
      p.add(slab(w, h, 0.016, 0.03), ink.glass)
      for (const s of [-1, 1]) {
        p.add(new CylinderGeometry(0.007, 0.007, w - 0.04, 8), ink.steel, 0, (s * h) / 2, 0, [0, 0, Math.PI / 2])
        p.add(new CylinderGeometry(0.007, 0.007, h - 0.04, 8), ink.steel, (s * w) / 2, 0, 0)
      }
      return p.done(ink.glass)
    },
    /** A box of glass, its edges in metal. */
    case(w: number, h: number, d: number) {
      const p = parts()
      p.add(new BoxGeometry(w, h, d), ink.glass)
      const rod = (l: number, x: number, y: number, z: number, turn?: [number, number, number]) => p.add(new CylinderGeometry(0.009, 0.009, l, 8), ink.steel, x, y, z, turn)
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        rod(h, (a * w) / 2, 0, (b * d) / 2)
        rod(w, 0, (a * h) / 2, (b * d) / 2, [0, 0, Math.PI / 2])
        rod(d, (a * w) / 2, (b * h) / 2, 0, [Math.PI / 2, 0, 0])
      }
      return p.done(ink.glass)
    },
    /** A line from one thing to another, and what goes along it. It is drawn last, once both ends are there. */
    thread(points: At[], late = 0) {
      const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x * side, y, z)))
      const steps = phone ? 24 : 48
      const line = new Mesh(new TubeGeometry(curve, steps, 0.012, 8), ink.steel)
      const bead = new Mesh(new SphereGeometry(0.03, 16, 12), ink.accent)
      line.userData['bare'] = bead.userData['bare'] = true
      body.add(line, bead)
      const all = line.geometry.index!.count
      grows.push(k => line.geometry.setDrawRange(0, Math.round(steps * smooth(k * 4 - 3)) * (all / steps)))
      const at = new Vector3()
      lives.push((time, open) => {
        const t = (time * 0.2 + Math.abs(late)) % 1
        bead.position.copy(curve.getPoint(t, at))
        bead.scale.setScalar(Math.max(0.001, Math.min(1, Math.sin(Math.PI * t) * 2) * smooth(open * 4 - 3)))
      })
    },
    /** Moves on its own, all the time. Nothing that throws a shadow far. */
    live(f: (time: number, open: number) => void) { lives.push(f) },
    built(): Built {
      let was = -1
      return {
        root,
        theme: ink.theme,
        pose(open, time) {
          for (const f of lives) f(time, open)
          if (open === was) return false
          was = open
          for (const { o, to, from, late, small } of moves) {
            // Waiting far off it is drawn together, but still reads as itself.
            const k = FOLDED + (1 - FOLDED) * smooth(open * 1.7 - late * 0.7)
            o.position.copy(from).multiplyScalar(1 - k).add(to)
            o.scale.setScalar(small + (1 - small) * k)
          }
          for (const f of grows) f(open)
          return true
        },
      }
    },
  }
}
