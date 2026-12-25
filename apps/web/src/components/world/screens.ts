import type { ShapeName } from './stations'
import type { Screens } from './scenes/stage'

/**
 * What stands on the screens of the scenes. Drawn on the page, because the
 * site's faces are loaded here and not in the worker, and sent over as
 * pictures. No numbers and no names: a shape of the work, not a claim about it.
 */

const INK = { back: '#17122f', panel: '#241d47', line: '#3a3168', soft: '#8f84c9', text: '#ece8ff', violet: '#7a6ae6', lime: '#bef668' }

type Draw = (x: CanvasRenderingContext2D, w: number, h: number, kit: Kit) => void
interface Kit {
  /** A box, given from the side where reading starts. */
  box(at: number, y: number, w: number, h: number, r: number, color: string): void
  /** One line of text; `at` from the side where reading starts, or the middle. */
  text(s: string, at: number, y: number, size: number, color: string, weight?: number, middle?: boolean): void
  t(en: string, ar: string): string
  /** A line through points, each given from the side where reading starts. */
  line(points: Array<[number, number]>, color: string, width: number, fill?: string): void
  /** A check mark about a point. It is written the same way in both languages. */
  tick(x: number, y: number, size: number, color: string): void
}

const role = (en: string, ar: string, main = false): [number, number, Draw] => [0.41, 0.26, (_, w, h, { box, text, t }) => {
  box(0, 0, w, h, 0, main ? '#6b5dd6' : INK.panel)
  box(0.035, 0.05, 0.1, 0.1, 0.05, main ? '#ffffff' : INK.soft)
  text(t(en, ar), 0.165, 0.1, 0.066, INK.text, 600)
  box(0.035, 0.19, main ? 0.32 : 0.2, 0.026, 0.013, main ? INK.lime : INK.line)
}]
const system = (en: string, ar: string, main = false): [number, number, Draw] => [0.46, 0.22, (_, w, h, { box, text, t }) => {
  box(0, 0, w, h, 0, main ? '#6b5dd6' : INK.back)
  text(t(en, ar), w / 2, h / 2, 0.095, INK.text, 600, true)
}]

/** A paper: some lines of writing. */
const paper = (widths: number[]): [number, number, Draw] => [0.36, 0.48, (_, w, h, { box }) => {
  box(0, 0, w, h, 0, '#e9e5fb')
  box(0.04, 0.05, 0.13, 0.03, 0.01, '#6b5dd6')
  widths.forEach((l, i) => box(0.04, 0.13 + i * 0.058, l, 0.018, 0.009, '#a79dd3'))
}]

/** Small signs of what an app can hold: talk, places, pictures, people, music, figures. */
const SIGNS: Array<(k: Kit, x: number, y: number, s: number, color: string) => void> = [
  ({ box, line }, x, y, s, c) => { box(x, y, s, s * 0.74, s * 0.24, c); line([[x + s * 0.2, y + s * 0.6], [x + s * 0.2, y + s], [x + s * 0.55, y + s * 0.6]], c, 0, c) },
  ({ box, line }, x, y, s, c) => { box(x + s * 0.12, y, s * 0.76, s * 0.76, s * 0.38, c); line([[x + s * 0.2, y + s * 0.58], [x + s * 0.5, y + s], [x + s * 0.8, y + s * 0.58]], c, 0, c); box(x + s * 0.36, y + s * 0.24, s * 0.28, s * 0.28, s * 0.14, INK.panel) },
  ({ box, line }, x, y, s, c) => { box(x, y + s * 0.08, s, s * 0.84, s * 0.18, c); line([[x + s * 0.14, y + s * 0.76], [x + s * 0.42, y + s * 0.38], [x + s * 0.6, y + s * 0.58], [x + s * 0.7, y + s * 0.48], [x + s * 0.88, y + s * 0.76]], c, 0, INK.panel) },
  ({ box }, x, y, s, c) => { box(x + s * 0.27, y, s * 0.46, s * 0.46, s * 0.23, c); box(x + s * 0.06, y + s * 0.56, s * 0.88, s * 0.44, s * 0.22, c) },
  ({ line }, x, y, s, c) => line([[x + s * 0.18, y + s * 0.06], [x + s * 0.95, y + s * 0.5], [x + s * 0.18, y + s * 0.94]], c, 0, c),
  ({ box }, x, y, s, c) => { box(x, y + s * 0.5, s * 0.25, s * 0.5, s * 0.08, c); box(x + s * 0.37, y + s * 0.2, s * 0.25, s * 0.8, s * 0.08, c); box(x + s * 0.74, y, s * 0.25, s, s * 0.08, c) },
]

/** The one app the devices share. It is no trade in particular, and laid out again for each screen. */
const app = (w: number, h: number, kind: 'phone' | 'tablet' | 'web'): [number, number, Draw] => [w, h, (_, aw, ah, kit) => {
  const { box, text, t, line } = kit
  const web = kind === 'web', phone = kind === 'phone'
  const m = phone ? 0.04 : 0.055
  const x0 = web ? 0.4 : m, wide = aw - x0 - m
  let y = web ? 0.17 : phone ? 0.115 : 0.07
  box(0, 0, aw, ah, 0, INK.back)

  // Who it belongs to, and a face.
  box(web ? 0.05 : m, y, 0.075, 0.075, 0.024, INK.lime)
  text(t('Your app', 'تطبيقك'), (web ? 0.05 : m) + 0.1, y + 0.04, phone || web ? 0.058 : 0.07, INK.text, 600)
  box(aw - m - 0.07, y, 0.07, 0.07, 0.035, INK.violet)
  if (web) {
    for (let i = 0; i < 5; i++) {
      const at = 0.32 + i * 0.12
      if (i === 0) box(0.035, at - 0.03, 0.31, 0.095, 0.03, INK.panel)
      SIGNS[i]!(kit, 0.06, at, 0.036, i === 0 ? INK.lime : INK.soft)
      box(0.125, at + 0.008, [0.15, 0.12, 0.17, 0.11, 0.14][i]!, 0.02, 0.01, i === 0 ? INK.text : INK.line)
    }
    box(x0 + 0.04, y + 0.005, 0.62, 0.065, 0.032, INK.panel)
  }
  y += phone ? 0.11 : 0.12

  // The cover: a view, and one thing to press.
  const tall = phone ? 0.25 : 0.33
  box(x0, y, wide, tall, 0.04, INK.violet)
  box(x0 + wide * 0.7, y + 0.045, 0.075, 0.075, 0.038, INK.lime)
  line([[x0 + wide * 0.4, y + tall], [x0 + wide * 0.62, y + tall * 0.5], [x0 + wide * 0.76, y + tall * 0.76], [x0 + wide * 0.86, y + tall * 0.6], [x0 + wide - 0.04, y + tall * 0.88], [x0 + wide - 0.04, y + tall]], INK.violet, 0, '#4d3fb5')
  box(x0 + 0.035, y + 0.045, wide * 0.42, 0.028, 0.014, '#ffffff')
  box(x0 + 0.035, y + 0.09, wide * 0.3, 0.02, 0.01, '#c9c1ff')
  box(x0 + 0.035, y + tall - 0.105, 0.17, 0.07, 0.035, '#ffffff')
  text(t('Start', 'ابدأ'), x0 + 0.12, y + tall - 0.069, 0.042, '#1d1838', 600, true)
  y += tall + 0.035

  // What it does, a sign for each.
  const n = phone ? 4 : 6, gap = phone ? 0.02 : 0.03
  const cell = (wide - (n - 1) * gap) / n, high = phone ? cell : 0.13
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (cell + gap), size = high * 0.42
    box(x, y, cell, high, 0.028, INK.panel)
    SIGNS[i]!(kit, x + (cell - size) / 2, y + (high - size) / 2, size, i === 0 ? INK.lime : '#a99cff')
  }
  y += high + 0.035

  // What is in it, as far as the screen goes.
  const end = web ? ah - 0.04 : ah - (phone ? 0.135 : 0.155)
  const columns = phone ? 1 : web ? 3 : 2, row = 0.125
  const cw = (wide - (columns - 1) * gap) / columns
  for (let r = 0; y + r * (row + 0.02) + row <= end; r++) for (let c = 0; c < columns; c++) {
    const x = x0 + c * (cw + gap), at = y + r * (row + 0.02), i = r * columns + c
    box(x, at, cw, row, 0.03, INK.panel)
    box(x + 0.02, at + 0.02, 0.085, 0.085, 0.022, ['#8f7dff', '#4d3fb5', '#b9aeff'][i % 3]!)
    box(x + 0.13, at + 0.037, (cw - 0.17) * [0.9, 0.7, 0.8][i % 3]!, 0.02, 0.01, INK.text)
    box(x + 0.13, at + 0.073, (cw - 0.17) * [0.55, 0.65, 0.45][i % 3]!, 0.016, 0.008, INK.soft)
  }
  if (web) return

  // The way around it.
  const bar = ah - (phone ? 0.115 : 0.13)
  box(m, bar, aw - 2 * m, 0.09, 0.045, '#2c2450')
  for (let i = 0; i < 4; i++) {
    const x = m + (aw - 2 * m) * ((i + 0.5) / 4)
    if (i === 0) box(x - 0.045, bar + 0.012, 0.09, 0.066, 0.033, INK.lime)
    SIGNS[[2, 0, 1, 3][i]!]!(kit, x - 0.017, bar + 0.028, 0.034, i === 0 ? INK.back : INK.soft)
  }
}]
const over = (base: [number, number, Draw], more: Draw): [number, number, Draw] => [base[0], base[1], (x, w, h, kit) => { base[2](x, w, h, kit); more(x, w, h, kit) }]

/** The store, the same page in whichever language it is asked for. */
const store: [number, number, Draw] = [1.06, 1.3, (x, w, h, { box, text, t }) => {
  box(0, 0, w, h, 0, '#f3f0ff')
  text(t('Shop', 'المتجر'), 0.06, 0.09, 0.085, '#1d1838', 600)
  box(w - 0.13, 0.055, 0.07, 0.07, 0.02, '#6b5dd6')
  box(0.05, 0.17, w - 0.1, 0.44, 0.04, '#d9d2fb')
  text(t('New in', 'وصل حديثًا'), 0.1, 0.27, 0.09, '#1d1838', 600)
  box(0.1, 0.34, 0.26, 0.026, 0.013, '#a79dd3')
  box(0.1, 0.45, 0.3, 0.1, 0.04, '#6b5dd6')
  text(t('View', 'تصفّح'), 0.25, 0.5, 0.052, '#ffffff', 600, true)
  // A chair, and three things below it.
  box(0.66, 0.24, 0.2, 0.2, 0.05, '#6b5dd6')
  box(0.62, 0.42, 0.28, 0.06, 0.03, '#4d3fb5')
  box(0.65, 0.47, 0.022, 0.1, 0.01, '#1d1838')
  box(0.848, 0.47, 0.022, 0.1, 0.01, '#1d1838')
  for (let i = 0; i < 3; i++) {
    const at = 0.05 + i * 0.326
    box(at, 0.65, 0.305, 0.34, 0.035, '#e4defb')
    if (i === 0) { box(at + 0.11, 0.74, 0.085, 0.17, 0.035, '#4d3fb5'); box(at + 0.13, 0.7, 0.045, 0.06, 0.01, '#4d3fb5') }
    if (i === 1) { box(at + 0.075, 0.72, 0.155, 0.1, 0.05, '#8f7dff'); box(at + 0.146, 0.8, 0.014, 0.1, 0.005, '#1d1838'); box(at + 0.105, 0.895, 0.095, 0.018, 0.009, '#1d1838') }
    if (i === 2) { box(at + 0.08, 0.76, 0.12, 0.14, 0.03, '#6b5dd6'); box(at + 0.19, 0.79, 0.045, 0.07, 0.022, '#b9aeff') }
    box(at, 1.01, 0.18, 0.026, 0.013, '#7c70b8')
  }
  box(0.05, 1.11, w - 0.1, 0.13, 0.045, '#1d1838')
  text(t('Add to bag', 'أضف إلى السلة'), w / 2, 1.177, 0.058, '#ffffff', 600, true)
}]

/** Size in the scene's own units, what is on it, and its language where that is not the page's own. */
const PICTURES: Partial<Record<ShapeName, Record<string, [number, number, Draw, 'other'?]>>> = {
  chat: {
    paper0: paper([0.28, 0.24, 0.28, 0.2, 0.26, 0.14]),
    paper1: paper([0.24, 0.28, 0.18, 0.28, 0.22]),
    chat: [0.96, 0.72, (_, w, h, { box, text, t, tick }) => {
      box(0, 0, w, h, 0, INK.back)
      box(0.26, 0.06, 0.64, 0.15, 0.05, INK.violet)
      text(t('Sort today\u2019s requests', 'رتّب طلبات اليوم'), 0.3, 0.137, 0.056, '#ffffff', 500)
      ;[['Read them', 'قرأ الطلبات'], ['Sorted them', 'رتّبها'], ['Sent a summary', 'أرسل الملخّص']].forEach(([en, ar], i) => {
        const y = 0.3 + i * 0.14
        box(0.06, y, 0.085, 0.085, 0.025, INK.lime)
        tick(0.1025, y + 0.043, 0.043, INK.back)
        text(t(en!, ar!), 0.185, y + 0.045, 0.06, INK.text, 500)
      })
    }],
    vision: [0.9, 0.56, (_, w, h, { box, line }) => {
      box(0, 0, w, h, 0, '#2d2556')
      box(0, 0.4, w, 0.16, 0, '#241d47')
      box(0.1, 0.22, 0.2, 0.24, 0.02, '#8f84c9')
      box(0.38, 0.14, 0.15, 0.32, 0.02, INK.violet)
      box(0.62, 0.28, 0.19, 0.18, 0.02, '#b9aeff')
      const frame = (x: number, y: number, a: number, b: number, c: string) => { for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + a, y, -1, 1], [x, y + b, 1, -1], [x + a, y + b, -1, -1]] as const) line([[px + sx * 0.05, py], [px, py], [px, py + sy * 0.05]], c, 0.012) }
      frame(0.07, 0.19, 0.26, 0.3, '#ffffff')
      frame(0.35, 0.11, 0.21, 0.38, INK.lime)
      frame(0.59, 0.25, 0.25, 0.24, '#ffffff')
    }],
    app: [0.96, 0.6, (_, w, h, { box, text, t }) => {
      box(0, 0, w, h, 0, INK.back)
      box(0, 0, w, 0.12, 0, INK.panel)
      text(t('Your app', 'تطبيقك'), 0.05, 0.063, 0.056, INK.text, 600)
      ;[0.42, 0.34, 0.38].forEach((l, i) => { box(0.05, 0.18 + i * 0.13, 0.5, 0.1, 0.025, INK.panel); box(0.08, 0.215 + i * 0.13, l, 0.026, 0.013, i === 0 ? INK.lime : INK.soft) })
      box(0.6, 0.18, 0.31, 0.36, 0.03, INK.panel)
    }],
  },
  phone: {
    iphone: over(app(0.48, 1.04, 'phone'), (_, w, _h, { box }) => box(w / 2 - 0.075, 0.03, 0.15, 0.045, 0.022, '#05030d')),
    android: over(app(0.48, 1.06, 'phone'), (_, w, _h, { box }) => box(w / 2 - 0.02, 0.03, 0.04, 0.04, 0.02, '#05030d')),
    tablet: app(0.88, 1.16, 'tablet'),
    web: over(app(1.8, 1.18, 'web'), (_, w, _h, { box }) => {
      box(0, 0, w, 0.13, 0, '#2c2450')
      for (let i = 0; i < 3; i++) box(0.05 + i * 0.055, 0.047, 0.036, 0.036, 0.018, INK.soft)
      box(0.3, 0.035, 0.9, 0.06, 0.03, INK.back)
    }),
  },
  shop: {
    storeHere: store,
    storeThere: [...store, 'other'],
    paid: [0.36, 0.26, (_, w, h, { box, text, t, tick }) => {
      box(0, 0, w, h, 0, INK.lime)
      tick(w / 2, 0.085, 0.095, INK.back)
      text(t('Paid', 'تم الدفع'), w / 2, 0.19, 0.07, INK.back, 600, true)
    }],
  },
  cloud: {
    watch: [1.06, 0.72, (_, w, h, { box, text, t, line }) => {
      box(0, 0, w, h, 0, INK.back)
      text(t('Monitoring', 'المراقبة'), 0.06, 0.1, 0.072, INK.text, 600)
      box(w - 0.36, 0.055, 0.3, 0.09, 0.045, '#33402a')
      text(t('All good', 'سليم'), w - 0.21, 0.102, 0.048, INK.lime, 600, true)
      box(0.05, 0.19, w - 0.1, 0.33, 0.035, INK.panel)
      const wave: Array<[number, number]> = [0.42, 0.39, 0.41, 0.34, 0.36, 0.27, 0.31, 0.25, 0.28].map((y, i) => [0.09 + i * 0.11, y])
      line([[0.09, 0.5], ...wave, [0.97, 0.5]], 'transparent', 0, '#3d3280')
      line(wave, INK.violet, 0.018)
      box(0.955, 0.265, 0.034, 0.034, 0.017, INK.lime)
      for (let i = 0; i < 3; i++) { box(0.05 + i * 0.326, 0.56, 0.307, 0.11, 0.03, INK.panel); box(0.08 + i * 0.326, 0.602, [0.18, 0.13, 0.2][i]!, 0.026, 0.013, i === 1 ? INK.lime : INK.soft) }
    }],
  },
  design: {
    plan: [1.3, 0.94, (_, w, h, { box, line }) => {
      box(0, 0, w, h, 0, '#1b1636')
      const frame = (x: number, y: number, a: number, b: number) => line([[x, y], [x + a, y], [x + a, y + b], [x, y + b], [x, y]], INK.soft, 0.01)
      frame(0.06, 0.06, 1.18, 0.1)
      frame(0.06, 0.21, 0.56, 0.4)
      line([[0.06, 0.21], [0.62, 0.61]], INK.line, 0.008)
      line([[0.62, 0.21], [0.06, 0.61]], INK.line, 0.008)
      for (let i = 0; i < 3; i++) box(0.7, 0.25 + i * 0.09, [0.5, 0.42, 0.3][i]!, 0.02, 0.01, INK.soft)
      frame(0.7, 0.52, 0.26, 0.09)
      for (let i = 0; i < 3; i++) frame(0.06 + i * 0.4, 0.67, 0.38, 0.21)
    }],
    made: [1.3, 0.94, (_, w, h, { box, text, t }) => {
      box(0, 0, w, h, 0, '#f3f0ff')
      box(0.06, 0.06, 0.09, 0.09, 0.03, '#6b5dd6')
      for (let i = 0; i < 3; i++) box(0.74 + i * 0.17, 0.092, 0.12, 0.024, 0.012, '#a79dd3')
      text(t('Clear at', 'واضحة'), 0.06, 0.29, 0.13, '#1d1838', 600)
      text(t('first glance', 'من أول نظرة'), 0.06, 0.43, 0.13, '#1d1838', 600)
      box(0.06, 0.53, 0.3, 0.1, 0.05, '#6b5dd6')
      text(t('Start', 'ابدأ'), 0.21, 0.582, 0.052, '#ffffff', 600, true)
      box(0.84, 0.21, 0.4, 0.42, 0.05, '#8f7dff')
      box(0.93, 0.31, 0.22, 0.22, 0.11, INK.lime)
      for (let i = 0; i < 3; i++) { box(0.06 + i * 0.4, 0.68, 0.38, 0.2, 0.035, '#e0d9fb'); box(0.1 + i * 0.4, 0.73, 0.07, 0.07, 0.02, '#6b5dd6'); box(0.1 + i * 0.4, 0.83, 0.2, 0.02, 0.01, '#7c70b8') }
    }],
    letters: [0.34, 0.34, (_, w, h, { box, text, t }) => {
      box(0, 0, w, h, 0, '#ece8ff')
      text(t('Aa', 'أب'), w / 2, h / 2, 0.19, '#1d1838', 600, true)
    }],
  },
  laptop: {
    dashboard: [1.9, 1.08, (x, w, h, { box, text, t }) => {
      box(0, 0, w, h, 0, INK.back)
      // The way round it.
      box(0, 0, 0.42, h, 0, '#1e1839')
      box(0.06, 0.07, 0.09, 0.09, 0.03, INK.violet)
      ;[['Overview', 'نظرة عامة'], ['Requests', 'الطلبات'], ['Team', 'الفريق'], ['Reports', 'التقارير']].forEach(([en, ar], i) => {
        const y = 0.3 + i * 0.13
        if (!i) box(0.035, y - 0.05, 0.35, 0.1, 0.03, '#352b66')
        text(t(en!, ar!), 0.07, y, 0.052, i ? INK.soft : INK.text, 500)
      })
      text(t('Overview', 'نظرة عامة'), 0.49, 0.115, 0.08, INK.text, 600)
      box(1.56, 0.075, 0.27, 0.085, 0.042, INK.violet)
      text(t('New', 'جديد'), 1.695, 0.118, 0.048, '#ffffff', 600, true)
      ;[['Requests', 'الطلبات'], ['Projects', 'المشاريع'], ['Clients', 'العملاء']].forEach(([en, ar], i) => {
        const at = 0.49 + i * 0.455
        box(at, 0.215, 0.43, 0.23, 0.04, INK.panel)
        text(t(en!, ar!), at + 0.04, 0.275, 0.048, INK.soft, 500)
        box(at + 0.04, 0.345, [0.24, 0.17, 0.2][i]!, 0.05, 0.02, i === 0 ? INK.lime : INK.text)
      })
      box(0.49, 0.475, 0.885, 0.54, 0.04, INK.panel)
      ;[0.35, 0.5, 0.42, 0.62, 0.56, 0.78, 0.95].forEach((v, i) => box(0.545 + i * 0.115, 0.965 - v * 0.42, 0.07, v * 0.42, 0.02, i === 6 ? INK.lime : INK.violet))
      box(1.4, 0.475, 0.43, 0.54, 0.04, INK.panel)
      for (let i = 0; i < 4; i++) {
        box(1.435, 0.53 + i * 0.118, 0.07, 0.07, 0.035, i === 1 ? INK.violet : INK.line)
        box(1.53, 0.548 + i * 0.118, [0.24, 0.18, 0.22, 0.15][i]!, 0.034, 0.017, INK.soft)
      }
    }],
    note: [0.82, 0.26, (_, w, h, { box, text, t }) => {
      box(0, 0, w, h, 0, '#6b5dd6')
      box(0.05, 0.075, 0.11, 0.11, 0.035, INK.lime)
      text(t('New request', 'طلب جديد'), 0.21, 0.1, 0.082, '#ffffff', 600)
      box(0.21, 0.172, 0.36, 0.03, 0.015, '#b9aeff')
    }],
    erp: system('ERP', 'ERP'),
    crm: system('CRM', 'CRM', true),
    pay: system('Pay', 'الدفع'),
    admin: role('Admin', 'مدير', true),
    team: role('Team', 'فريق'),
    client: role('Client', 'عميل'),
  },
}

/** The pictures one scene asks for, sharp enough for the size they are seen at. */
export async function drawScreens(shape: ShapeName, rtl: boolean, phone: boolean): Promise<Screens> {
  const css = getComputedStyle(document.documentElement)
  const faceOf = (ar: boolean) => css.getPropertyValue(ar ? '--font-ibm-arabic' : '--font-instrument-sans').trim() || 'sans-serif'
  const px = phone ? 360 : 640
  const out: Screens = {}
  const wanted = Object.entries(PICTURES[shape] ?? {})
  const tongues = wanted.some(([, p]) => p[3]) ? [rtl, !rtl] : [rtl]
  await Promise.all(tongues.flatMap(ar => [500, 600].map(weight => document.fonts?.load(`${weight} 40px ${faceOf(ar)}`, ar ? 'طلب' : 'Aa'))))
  for (const [name, [w, h, draw, other]] of wanted) {
    const ar = other ? !rtl : rtl
    const face = faceOf(ar)
    const canvas = document.createElement('canvas')
    // Small things carry more to the unit, so that their words stay sharp.
    const scale = w < 1 ? px * 1.2 : px
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    const x = canvas.getContext('2d')!
    x.scale(scale, scale)
    x.textBaseline = 'middle'
    x.direction = ar ? 'rtl' : 'ltr'
    draw(x, w, h, {
      box(at, y, bw, bh, r, color) {
        x.fillStyle = color
        x.beginPath()
        x.roundRect(ar ? w - at - bw : at, y, bw, bh, r)
        x.fill()
      },
      text(s, at, y, size, color, weight = 500, middle = false) {
        x.font = `${weight} ${size}px ${face}, sans-serif`
        x.fillStyle = color
        x.textAlign = middle ? 'center' : 'start'
        x.fillText(s, ar ? w - at : at, y)
      },
      t: (en, arabic) => (ar ? arabic : en),
      tick(cx, cy, size, color) {
        const at = ar ? w - cx : cx
        x.beginPath()
        x.moveTo(at - size * 0.48, cy + size * 0.04)
        x.lineTo(at - size * 0.12, cy + size * 0.36)
        x.lineTo(at + size * 0.5, cy - size * 0.36)
        x.strokeStyle = color
        x.lineWidth = size * 0.24
        x.lineCap = x.lineJoin = 'round'
        x.stroke()
      },
      line(points, color, width, fill) {
        x.beginPath()
        points.forEach(([px, py], i) => { if (i) x.lineTo(ar ? w - px : px, py); else x.moveTo(ar ? w - px : px, py) })
        if (fill) { x.fillStyle = fill; x.fill() }
        if (!width) return
        x.strokeStyle = color
        x.lineWidth = width
        x.lineCap = x.lineJoin = 'round'
        x.stroke()
      },
    })
    out[name] = canvas
  }
  return out
}
