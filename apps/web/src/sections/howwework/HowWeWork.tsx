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
}

const STEP_ICONS = [ChatCircleText, ClipboardText, Code, RocketLaunch]

export default function HowWeWork({ locale = 'en', title, subtitle, engagementTitle, engagementIntro }: HowWeWorkProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'

  return (
    <section id="how-we-work" className="n-section" lang={locale} dir={dictionary.direction} aria-labelledby="process-title">
      <div className="n-container">
        <header className="n-head" data-reveal="copy">
          <h2 id="process-title" className="n-h2">{title ?? dictionary.process.title}</h2>
          <p className="n-lead">{subtitle ?? dictionary.process.subtitle}</p>
        </header>

        <ol className="n-steps">
          {dictionary.process.steps.map((step, index) => {
            const Icon = STEP_ICONS[index] ?? Code
            return (
              <li key={step.label} data-reveal="grid" style={{ '--reveal-delay': `${index * 80}ms` } as React.CSSProperties}>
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
            {dictionary.process.engagements.map(engagement => (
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
        }
        .n-steps::before {
          content: '';
          position: absolute;
          top: 24px;
          inset-inline: 24px;
          height: 1px;
          background: var(--n-line-strong);
        }
        .n-steps li { position: relative; display: grid; align-content: start; justify-items: start; gap: 12px; }
        .n-steps__marker {
          display: inline-flex; align-items: center; justify-content: center;
          width: 48px; height: 48px; margin-bottom: 8px; border-radius: 999px;
          background: var(--n-card); border: 1px solid var(--n-line-strong); color: var(--n-accent);
        }
        .n-steps .n-h3 { margin-top: 4px; }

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
        .n-engage__list .n-h3 { margin: 0; font-size: 18px; }
        .n-engage__list .n-small { margin: 0; }

        @media (max-width: 960px) {
          .n-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 40px; }
          .n-steps::before { display: none; }
          .n-engage { grid-template-columns: 1fr; gap: 24px; }
        }
        @media (max-width: 640px) {
          .n-steps { grid-template-columns: 1fr; gap: 0; }
          .n-steps li { grid-template-columns: 48px minmax(0, 1fr); column-gap: 16px; row-gap: 8px; padding-bottom: 32px; }
          .n-steps li > :not(.n-steps__marker) { grid-column: 2; }
          .n-steps__marker { grid-row: 1 / span 3; margin: 0; }
          .n-steps li:not(:last-child)::after {
            content: ''; position: absolute; top: 52px; bottom: 4px; inset-inline-start: 24px;
            width: 1px; background: var(--n-line-strong);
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
