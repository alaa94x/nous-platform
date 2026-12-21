// Server component: content remains complete without JavaScript or animation.
import { ChatCircleText, ClipboardText, Code, RocketLaunch } from '@phosphor-icons/react/dist/ssr'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'

interface HowWeWorkProps {
  locale?: Locale
  title?: string
  subtitle?: string
  engagementTitle?: string
  engagementIntro?: string
  /** Overrides for the four steps and three ways of working, by position. */
  steps?: Array<{ label?: string; heading?: string; body?: string }>
  engagements?: Array<{ type?: string; description?: string }>
  /** Turns off the scroll-filled path; it shows complete. */
  still?: boolean
}

const STEP_ICONS = [ChatCircleText, ClipboardText, Code, RocketLaunch]

export default function HowWeWork({ locale = 'en', title, subtitle, engagementTitle, engagementIntro, steps: stepOverrides, engagements: engagementOverrides, still }: HowWeWorkProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'
  const steps = dictionary.process.steps.map((step, i) => ({
    label: stepOverrides?.[i]?.label || step.label,
    heading: stepOverrides?.[i]?.heading || step.heading,
    body: stepOverrides?.[i]?.body || step.body,
  }))
  const engagements = dictionary.process.engagements.map((item, i) => ({
    type: engagementOverrides?.[i]?.type || item.type,
    description: engagementOverrides?.[i]?.description || item.description,
  }))

  return (
    <section id="how-we-work" className="n-section n-process" data-still={still || undefined} lang={locale} dir={dictionary.direction} aria-labelledby="process-title">
      <div className="n-container">
        <header className="n-head" data-reveal="copy">
          <h2 id="process-title" className="n-h2" data-arrive="depth">{title ?? dictionary.process.title}</h2>
          <p className="n-lead">{subtitle ?? dictionary.process.subtitle}</p>
        </header>

        <ol className="n-steps">
          {steps.map((step, index) => {
            const Icon = STEP_ICONS[index] ?? Code
            return (
              <li key={step.label} data-reveal="grid" style={{ '--reveal-delay': `${index * 80}ms`, '--i': index } as React.CSSProperties}>
                <span className="n-steps__marker"><Icon size={22} weight="regular" aria-hidden="true" /></span>
                <span className="n-chip">{step.label}</span>
                <h3 className="n-h3">{step.heading}</h3>
                <p className="n-body">{step.body}</p>
              </li>
            )
          })}
        </ol>

        <div className="n-card n-engage" data-reveal="copy">
          <div className="n-engage__intro">
            <h3 className="n-h3 n-h3--lg">{engagementTitle ?? dictionary.process.engagementTitle}</h3>
            <p className="n-body">{engagementIntro ?? (isAr ? 'نختار شكل التعاون بحسب ما يحتاجه المشروع، لا بحسب قالب جاهز.' : 'The way we work follows what the project needs, not a preset package.')}</p>
          </div>
          <ul className="n-engage__list">
            {engagements.map(engagement => (
              <li key={engagement.type}>
                <p className="n-h3">{engagement.type}</p>
                <p className="n-small">{engagement.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <style>{`
        .n-steps {
          position: relative;
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 32px;
          margin: 0 0 48px;
          padding: 0;
          list-style: none;
          isolation: isolate;
        }
        /* The path runs from the centre of the first marker to the centre of
           the last one (the last column's width minus half a marker), and sits
           under the markers. */
        .n-steps::before {
          content: '';
          position: absolute;
          z-index: 0;
          top: 24px;
          inset-inline: 24px calc((100% - 96px) / 4 - 24px);
          height: 1px;
          background: var(--n-line-strong);
        }
        /* The path through the steps: a lime line fills it as you scroll, and
           each marker lights up as the line reaches it. */
        .n-steps::after {
          content: '';
          position: absolute;
          z-index: 0;
          top: 23px;
          inset-inline: 24px calc((100% - 96px) / 4 - 24px);
          height: 3px;
          border-radius: 3px;
          background: var(--lime-300);
          transform: scaleX(0);
          transform-origin: left center;
        }
        [dir="rtl"] .n-steps::after { transform-origin: right center; }
        .n-steps li { position: relative; z-index: 1; display: grid; align-content: start; justify-items: start; gap: 12px; }
        .n-steps__marker {
          display: inline-flex; align-items: center; justify-content: center;
          width: 48px; height: 48px; margin-bottom: 8px; border-radius: 999px;
          background: var(--n-card); border: 1px solid var(--n-line-strong); color: var(--n-accent);
        }
        .n-steps .n-h3 { margin-top: 4px; }
        .n-steps__marker { position: relative; z-index: 1; transition: background .3s var(--ease-out), color .3s var(--ease-out), border-color .3s var(--ease-out); }
        @supports (animation-timeline: view()) {
          .n-steps { view-timeline: --n-steps block; }
          .n-steps::after {
            animation: n-steps-fill linear both;
            animation-timeline: --n-steps;
            animation-range: cover 22% cover 52%;
          }
          .n-steps__marker {
            animation: n-steps-lit linear both;
            animation-timeline: --n-steps;
            animation-range: cover calc(20% + var(--i) * 10%) cover calc(22% + var(--i) * 10%);
          }
        }
        /* Without scroll timelines the path is simply drawn. */
        @supports not (animation-timeline: view()) {
          .n-steps::after { transform: none; }
        }
        @keyframes n-steps-fill { to { transform: none; } }
        @keyframes n-steps-fill-y { from { transform: scaleY(0); } to { transform: none; } }
        .n-process[data-still] .n-steps::after, .n-process[data-still] .n-steps li::after { animation: none !important; transform: none !important; }
        .n-process[data-still] .n-steps__marker { animation: none !important; background: var(--n-strong); border-color: var(--n-strong); color: var(--lime-300); }
        @media (prefers-reduced-motion: reduce) {
          .n-steps::after, .n-steps li::after { animation: none !important; transform: none !important; }
          .n-steps__marker { animation: none !important; }
        }
        @keyframes n-steps-lit {
          to { background: var(--n-strong); border-color: var(--n-strong); color: var(--lime-300); }
        }

        .n-engage {
          display: grid;
          grid-template-columns: minmax(0, .9fr) minmax(0, 2.1fr);
          gap: 40px;
          padding: 32px;
        }
        .n-engage__intro { display: grid; align-content: start; gap: 12px; }
        .n-engage__list {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          margin: 0; padding: 0; list-style: none;
        }
        .n-engage__list li { display: grid; align-content: start; gap: 8px; padding-inline: 24px; }
        .n-engage__list li + li { border-inline-start: 1px solid var(--n-line); }
        .n-engage__list .n-h3 { margin: 0; }
        .n-engage__list .n-small { margin: 0; }

        @media (max-width: 960px) {
          .n-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 40px; }
          .n-steps::before, .n-steps::after { display: none; }
          .n-engage { grid-template-columns: 1fr; gap: 24px; }
        }
        @media (max-width: 640px) {
          .n-steps { grid-template-columns: 1fr; gap: 0; }
          .n-steps li { grid-template-columns: 48px minmax(0, 1fr); column-gap: 16px; row-gap: 8px; padding-bottom: 32px; }
          .n-steps li > :not(.n-steps__marker) { grid-column: 2; }
          .n-steps__marker { grid-row: 1 / span 3; margin: 0; }
          /* On phones the path is drawn per step, from each marker's centre to
             the next one's, so it starts and ends exactly on the markers. */
          .n-steps::before, .n-steps::after { display: none; }
          .n-steps li:not(:last-child)::before,
          .n-steps li:not(:last-child)::after {
            content: ''; position: absolute; z-index: 0;
            top: 24px; bottom: -24px; inset-inline-start: 24px;
          }
          .n-steps li:not(:last-child)::before { width: 1px; background: var(--n-line-strong); }
          .n-steps li:not(:last-child)::after {
            width: 3px; margin-inline-start: -1px; border-radius: 3px;
            background: var(--lime-300);
            transform-origin: center top;
          }
          @supports (animation-timeline: view()) {
            .n-steps li:not(:last-child)::after {
              animation: n-steps-fill-y linear both;
              animation-timeline: --n-steps;
              animation-range: cover calc(16% + var(--i) * 14%) cover calc(30% + var(--i) * 14%);
            }
            .n-steps__marker { animation-range: cover calc(16% + var(--i) * 14%) cover calc(18% + var(--i) * 14%); }
          }
          .n-engage { padding: 24px 20px; }
          .n-engage__list { grid-template-columns: 1fr; }
          .n-engage__list li { padding: 16px 0; }
          .n-engage__list li + li { border-inline-start: 0; border-top: 1px solid var(--n-line); }
        }
      `}</style>
    </section>
  )
}
