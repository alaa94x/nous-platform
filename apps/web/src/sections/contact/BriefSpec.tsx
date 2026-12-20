'use client'

import { useEffect, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import type { Locale } from '@/i18n/config'
import GlyphField from './GlyphField'

// The visitor's answers, written as a small program while they type: the
// hero turns al-Khwarizmi's algebra into code, and the contact page turns the
// visitor's request into an algorithm. Each service they pick adds its own
// steps to build(), and a lime marker walks through those steps on a loop, so
// the brief reads as a plan that already runs. Arabic gets Arabic code.

type Slug = 'ai' | 'full-stack' | 'mobile' | 'ecommerce' | 'cloud' | 'design' | 'not-sure'

export interface BriefNeed { label: string; slug: string }
export interface BriefValues {
  name: string
  email: string
  phone: string
  needs: BriefNeed[]
  idea: string
}

// [function, arguments] per service: what we would actually do first.
const STEPS: Record<Locale, Record<Slug, Array<[string, string]>>> = {
  en: {
    ai: [['connect', 'data'], ['train', 'model']],
    'full-stack': [['build', 'web, api']],
    mobile: [['ship', '"iOS", "Android"']],
    ecommerce: [['launch', 'store, payments']],
    cloud: [['deploy', 'cloud'], ['scale', 'traffic']],
    design: [['design', 'brand, ui']],
    'not-sure': [['discover', 'goal'], ['suggest', 'path']],
  },
  ar: {
    ai: [['اربط', 'البيانات'], ['درّب', 'النموذج']],
    'full-stack': [['ابنِ', 'الموقع، الواجهة_البرمجية']],
    mobile: [['أطلق', '"iOS"، "Android"']],
    ecommerce: [['افتح', 'المتجر، الدفع']],
    cloud: [['انشر', 'السحابة'], ['وسّع', 'الزيارات']],
    design: [['صمّم', 'الهوية، الواجهة']],
    'not-sure': [['اكتشف', 'الهدف'], ['اقترح', 'الطريق']],
  },
}

const COPY = {
  en: {
    head: '// your brief, written as you go',
    constant: 'const', client: 'client', idea: 'idea',
    fn: 'function', build: 'build', needs: 'needs', ret: 'return', launch: 'launch',
    reply: 'reply', within: 'within', hours: '"24h"', status: 'status', received: '"received"',
    emptyName: '// your name', emptyIdea: '// a line about your idea', emptyNeeds: '// pick what you need', emptyReply: 'your_email',
  },
  ar: {
    head: '\u200F// موجزك، يُكتب وأنت تجيب',
    constant: 'ثابت', client: 'العميل', idea: 'الفكرة',
    fn: 'دالة', build: 'ابنِ', needs: 'الاحتياجات', ret: 'أعِد', launch: 'أطلق',
    reply: 'رُدّ', within: 'خلال', hours: '"24 ساعة"', status: 'الحالة', received: '"وصل"',
    emptyName: '\u200F// اسمك', emptyIdea: '\u200F// سطر عن فكرتك', emptyNeeds: '\u200F// اختر ما تحتاجه', emptyReply: 'بريدك',
  },
} as const

const STEP_MS = 1300

export default function BriefSpec({ locale, values, received = false, variant = 'panel', done = 0 }: {
  locale: Locale
  values: BriefValues
  /** After sending: the program has run, and says so. */
  received?: boolean
  /** panel: the side panel and the confirmation. strip: under the questions on phones. */
  variant?: 'panel' | 'strip'
  /** How many of the four answers are in, for the symbols behind it. */
  done?: number
}) {
  const t = COPY[locale]
  const reduce = useReducedMotion()
  const sep = locale === 'ar' ? '، ' : ', '
  const idea = values.idea.trim().length > 90 ? `${values.idea.trim().slice(0, 90)}…` : values.idea.trim()

  // The steps build() runs, in the order the visitor picked the services.
  // A service picked twice (say in English, then in Arabic) runs its steps once.
  const unique = values.needs.filter((need, i, all) => !need.slug || all.findIndex(n => n.slug === need.slug) === i)
  const steps = unique.flatMap(need => STEPS[locale][need.slug as Slug] ?? [[t.build, `"${need.label}"`]])
  const count = steps.length + 1 // the return line runs too

  // The lime marker walks the steps on a loop while the brief is being written.
  const [run, setRun] = useState(0)
  const running = !reduce && !received && steps.length > 0
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setRun(i => (i + 1) % count), STEP_MS)
    return () => window.clearInterval(timer)
  }, [running, count])
  const at = running ? run % count : -1

  const str = (v: string, ltr?: boolean) => <span className="n-spec__str" key={v}>&quot;<bdi dir={ltr ? 'ltr' : undefined}>{v}</bdi>&quot;</span>
  const muted = (v: string) => <span className="n-spec__muted">{v}</span>
  const kw = (v: string) => <span className="n-spec__kw">{v}</span>
  const call = (name: string, args: React.ReactNode) => <><span className="n-spec__fn">{name}</span>({args})</>

  type Line = { key: string; body: React.ReactNode; filled: boolean; indent?: boolean; step?: number; gap?: boolean }
  const lines: Line[] = [
    { key: 'head', body: muted(t.head), filled: true },
    { key: 'client', filled: !!values.name, body: <>{kw(t.constant)} {t.client} = {values.name ? str(values.name) : muted(t.emptyName)}</> },
    { key: 'idea', filled: !!idea, body: <>{kw(t.constant)} {t.idea} = {idea ? str(idea) : muted(t.emptyIdea)}</> },
    {
      key: 'fn', gap: true, filled: values.needs.length > 0,
      body: <>{kw(t.fn)} <span className="n-spec__fn">{t.build}</span>({t.needs} = [{values.needs.map((n, i) => <span key={n.label}>{i > 0 && sep}{str(n.label)}</span>)}]) {'{'}</>,
    },
    ...(steps.length
      ? steps.map(([name, args], i): Line => ({ key: `s${i}${name}`, indent: true, step: i, filled: true, body: call(name, args) }))
      : [{ key: 'none', indent: true, filled: false, body: muted(t.emptyNeeds) }]),
    { key: 'ret', indent: true, step: steps.length, filled: values.needs.length > 0, body: <>{kw(t.ret)} {call(t.launch, t.idea)}</> },
    { key: 'close', filled: values.needs.length > 0, body: '}' },
    {
      key: 'reply', gap: true, filled: !!values.email,
      body: call(t.reply, <>{values.email ? str(values.email, true) : muted(t.emptyReply)}{values.phone && <>{sep}{str(values.phone, true)}</>}{sep}{'{ '}{t.within}: <span className="n-spec__str">{t.hours}</span>{' }'}</>),
    },
    ...(received ? [{ key: 'status', filled: true, body: <>{t.status} = <span className="n-spec__ok">{t.received}</span></> }] : []),
  ]
  // On phones, only what is already answered, so the strip stays short.
  const shown = variant === 'strip' ? lines.filter(l => l.filled) : lines
  if (variant === 'strip' && shown.length <= 1) return null

  return (
    <div className={`n-spec n-spec--${variant}`} data-received={received || undefined} aria-hidden={variant === 'strip' ? true : undefined}>
      <GlyphField noise={received ? 0 : 1 - done / 4} />
      <pre className="n-spec__code">
        {shown.map(l => (
          <span
            key={l.key}
            className="n-spec__line"
            data-indent={l.indent || undefined}
            data-gap={l.gap || undefined}
            data-run={l.step !== undefined && l.step === at ? true : undefined}
          >{l.body}{'\n'}</span>
        ))}
      </pre>
      <style>{`
        /* Always the dark panel, like the hero, in both themes. */
        .n-spec {
          position: relative; isolation: isolate; overflow: hidden;
          border-radius: var(--n-r-md); background: #110C2B; color: #F4F3F8;
          border: 1px solid rgb(163 230 53 / .28);
        }
        .n-glyphs {
          position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%;
          -webkit-mask-image: linear-gradient(180deg, #000, rgb(0 0 0 / .35) 70%, rgb(0 0 0 / .15));
          mask-image: linear-gradient(180deg, #000, rgb(0 0 0 / .35) 70%, rgb(0 0 0 / .15));
        }
        .n-spec__code {
          display: grid; margin: 0; padding: 18px 0 20px; white-space: pre-wrap; overflow-wrap: anywhere;
          font-family: var(--font-mono); font-size: 13.5px; line-height: 1.75; color: rgb(244 243 248 / .88);
        }
        [dir="rtl"] .n-spec__code { font-family: var(--font-mono), var(--font-arabic); line-height: 1.95; }
        .n-spec__line { position: relative; display: block; padding-inline: 20px; }
        .n-spec__line[data-indent] { padding-inline-start: 40px; }
        .n-spec__line[data-gap] { margin-top: 10px; }
        /* The step being run: a lime bar and a faint lime band. */
        .n-spec__line::before {
          content: ""; position: absolute; inset-block: 2px; inset-inline-start: 0; width: 3px;
          border-radius: 0 3px 3px 0; background: var(--lime-300); opacity: 0; transition: opacity .25s ease;
        }
        [dir="rtl"] .n-spec__line::before { border-radius: 3px 0 0 3px; }
        .n-spec__line[data-run] { background: rgb(163 230 53 / .09); }
        .n-spec__line[data-run]::before { opacity: 1; }
        .n-spec__kw { color: #C9C2F5; }
        .n-spec__fn { color: #F4F3F8; font-weight: 700; }
        .n-spec__line[data-run] .n-spec__fn { color: var(--lime-300); }
        .n-spec__muted { color: rgb(244 243 248 / .5); }
        .n-spec__str, .n-spec__ok { color: var(--lime-300); }
        .n-spec__ok { font-weight: 700; }
        .n-spec--strip { margin-top: 4px; }
        .n-spec--strip .n-spec__code { padding: 12px 0 14px; font-size: 12.5px; }
        .n-spec--strip .n-spec__line { padding-inline: 14px; }
        .n-spec--strip .n-spec__line[data-indent] { padding-inline-start: 28px; }
        @media (prefers-reduced-motion: no-preference) {
          /* A value just written flashes, then settles. */
          .n-spec__str { animation: n-spec-in .5s var(--ease-out) both; }
          .n-spec__line { transition: background-color .25s ease; }
        }
        @keyframes n-spec-in { from { opacity: .35; } to { opacity: 1; } }
      `}</style>
    </div>
  )
}
