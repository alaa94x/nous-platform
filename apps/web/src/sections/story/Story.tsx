import Link from 'next/link'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import type { Locale } from '@/i18n/config'

// "Our story": the team started in Amman, built for companies in Europe, and
// opened Nous in Doha in 2026. Each chapter raises the stakes and links to its
// case study, so the section leads straight into the Works wheel below it.
// The Jordan company is deliberately not named: this is the team's story.

type State = 'past' | 'now' | 'next'

interface Chapter {
  state: State
  when: string
  where: string
  sector?: string
  stake: string
  line?: string
  slug?: string
}

const CONTENT: Record<Locale, { title: string; intro: string; cta: string; chapters: Chapter[] }> = {
  en: {
    title: 'From Amman, building for Europe.',
    intro: 'Before Doha, our team built software from Amman for companies in Norway, Germany, Sweden and France. Each project raised the bar.',
    cta: 'View case study',
    chapters: [
      { state: 'past', when: '2020', where: 'Norway', sector: 'Digital health', slug: 'stepler',
        stake: 'Millions of steps a day, and every one has to count.',
        line: 'Stepler turns walking into rewards. We learned that users never forgive an app that miscounts.' },
      { state: 'past', when: '2021', where: 'Germany', sector: 'Medical AI', slug: 'curecurve',
        stake: 'Software a heart patient and their doctor can trust.',
        line: 'With CureCurve, clarity stopped being a design detail and became part of the engineering.' },
      { state: 'past', when: '2022', where: 'Sweden', sector: '3D commerce', slug: 'fibbl',
        stake: 'Letting shoppers turn the shoe before they buy it.',
        line: 'For Fibbl, one 3D model feeds product pages, try-on and ads, fast on every device.' },
      { state: 'past', when: '2024-2026', where: 'France', sector: 'Nuclear energy', slug: 'technetics',
        stake: 'Calculations for nuclear reactor parts. No margin for error.',
        line: 'For Technetics, systems that generate, review and sign engineering documents, and calculate parts.' },
      { state: 'now', when: '2026', where: 'Doha',
        stake: 'Then we brought the same standard to the Gulf.',
        line: 'We opened Nous in Doha to build for clients in Qatar with the precision we learned in Europe.' },
      { state: 'next', when: 'Next', where: 'The region',
        stake: 'Next: the rest of the region.' },
    ],
  },
  ar: {
    title: 'من عمّان، نبني لأوروبا.',
    intro: 'قبل الدوحة، بنى فريقنا من عمّان برمجيات لشركات في النرويج وألمانيا والسويد وفرنسا. وكل مشروع رفع المعيار أكثر من الذي قبله.',
    cta: 'اقرأ دراسة الحالة',
    chapters: [
      { state: 'past', when: '2020', where: 'النرويج', sector: 'الصحة الرقمية', slug: 'stepler',
        stake: 'ملايين الخطوات كل يوم، وكل خطوة يجب أن تُحسب.',
        line: 'ستيبلر يحوّل المشي إلى مكافآت. تعلّمنا هنا أن المستخدم لا يسامح تطبيقاً يخطئ في العد.' },
      { state: 'past', when: '2021', where: 'ألمانيا', sector: 'الذكاء الاصطناعي الطبي', slug: 'curecurve',
        stake: 'برمجيات يثق بها مريض القلب وطبيبه.',
        line: 'مع كيوركيرف صار الوضوح جزءاً من الهندسة، لا تفصيلاً في التصميم.' },
      { state: 'past', when: '2022', where: 'السويد', sector: 'التجارة ثلاثية الأبعاد', slug: 'fibbl',
        stake: 'أن يقلّب المتسوق الحذاء قبل أن يشتريه.',
        line: 'لفيبل، نموذج ثلاثي الأبعاد واحد يغذّي صفحات المنتجات والتجربة الافتراضية والإعلانات، بسرعة على كل جهاز.' },
      { state: 'past', when: '2024-2026', where: 'فرنسا', sector: 'الطاقة النووية', slug: 'technetics',
        stake: 'حسابات لقطع المفاعلات النووية. لا هامش للخطأ.',
        line: 'لتكنيتكس، أنظمة تُنشئ الوثائق الهندسية وتراجعها وتوقّعها، وتحسب القطع.' },
      { state: 'now', when: '2026', where: 'الدوحة',
        stake: 'ثم جئنا بالمعيار نفسه إلى الخليج.',
        line: 'افتتحنا نوس في الدوحة لنبني لعملائنا في قطر بالدقة التي تعلّمناها في أوروبا.' },
      { state: 'next', when: 'التالي', where: 'المنطقة',
        stake: 'التالي: بقية المنطقة.' },
    ],
  },
}

export default function Story({ locale = 'en' }: { locale?: Locale }) {
  const isAr = locale === 'ar'
  const content = CONTENT[locale]
  const prefix = isAr ? '/ar' : ''
  const Forward = isAr ? ArrowLeft : ArrowRight

  return (
    <section id="story" className="n-section n-story" lang={locale} dir={isAr ? 'rtl' : 'ltr'} aria-labelledby="story-title">
      <div className="n-container n-story__grid">
        <header className="n-story__head" data-reveal="copy">
          <h2 id="story-title" className="n-h2">{content.title}</h2>
          <p className="n-lead">{content.intro}</p>
        </header>

        <ol className="n-story__list">
          {content.chapters.map((chapter, index) => (
            <li key={chapter.when + chapter.where} className="n-story__item" data-state={chapter.state}>
              <span className="n-story__dot" aria-hidden="true" />
              {/* The reveal clips to its own box, so it wraps the copy, not the dot. */}
              <div className="n-story__copy" data-reveal="copy" style={{ ['--reveal-delay' as string]: `${Math.min(index, 2) * 60}ms` }}>
              <p className="n-story__meta">
                <span className="n-story__when">{chapter.state === 'next' ? chapter.when : `${chapter.when}${isAr ? '، ' : ', '}${chapter.where}`}</span>
                {chapter.sector && <span>{chapter.sector}</span>}
              </p>
              <h3 className="n-h3 n-story__stake">{chapter.stake}</h3>
              {chapter.line && <p className="n-body">{chapter.line}</p>}
              {chapter.slug && (
                <Link href={`${prefix}/work/${chapter.slug}`} className="n-story__link pressable">
                  {content.cta}<Forward size={16} weight="regular" aria-hidden="true" />
                </Link>
              )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      <style>{`
        .n-story__grid {
          display: grid;
          grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr);
          gap: 64px;
          align-items: start;
        }
        .n-story__head { display: grid; gap: 16px; position: sticky; top: 108px; }
        .n-story__head .n-h2 { max-width: 14ch; text-wrap: balance; }
        .n-story__head .n-lead { max-width: 42ch; }

        /* The track runs down the start edge; the fill follows the scroll. */
        .n-story__list {
          --dot: 13px;
          position: relative;
          display: grid;
          gap: 48px;
          margin: 0;
          padding: 0;
          padding-inline-start: 40px;
          list-style: none;
        }
        .n-story__list::before,
        .n-story__list::after {
          content: "";
          position: absolute;
          inset-inline-start: calc(var(--dot) / 2 - 1px);
          top: 8px;
          bottom: 8px;
          width: 2px;
          border-radius: 2px;
        }
        .n-story__list::before { background: var(--n-line-strong); }
        .n-story__list::after { background: var(--n-mark); transform-origin: top; transform: scaleY(1); }

        .n-story__item { position: relative; }
        .n-story__copy { display: grid; gap: 10px; justify-items: start; }
        .n-story__dot {
          position: absolute;
          inset-inline-start: -40px;
          top: 5px;
          width: var(--dot);
          height: var(--dot);
          border-radius: 50%;
          background: var(--n-page);
          border: 2px solid var(--n-mark);
          box-sizing: border-box;
        }
        .n-story__meta {
          display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0;
          font-size: 14px; line-height: 1.4; color: var(--n-muted);
        }
        .n-story__when { font-weight: 600; color: var(--n-ink); font-variant-numeric: tabular-nums; }
        .n-story__stake { margin: 0; max-width: 28ch; text-wrap: balance; }
        .n-story__item .n-body { margin: 0; max-width: 52ch; }
        .n-story__link {
          display: inline-flex; align-items: center; gap: 8px; margin-top: 4px;
          font-size: 15px; font-weight: 500; color: var(--n-ink);
          text-decoration: underline; text-decoration-color: var(--n-line-strong); text-underline-offset: 4px;
          transition: text-decoration-color var(--motion-ui) ease;
        }
        .n-story__link svg { color: var(--n-accent); transition: transform var(--motion-ui) var(--ease-out); }

        /* Doha: where we are now. Filled dot, a step more presence. */
        .n-story__item[data-state="now"] .n-story__dot { background: var(--n-mark); }
        .n-story__item[data-state="now"] .n-story__when { color: var(--n-mark); }
        /* Next: a plan, not a fact. Dashed dot, quieter type. */
        .n-story__item[data-state="next"] .n-story__dot { border-style: dashed; border-color: var(--n-muted); }
        .n-story__item[data-state="next"] .n-story__stake { color: var(--n-muted); }
        .n-story__item[data-state="next"] .n-story__when { color: var(--n-muted); }

        @media (hover: hover) and (pointer: fine) {
          .n-story__link:hover { text-decoration-color: currentColor; }
          .n-story__link:hover svg { transform: translateX(3px); }
          [dir="rtl"] .n-story__link:hover svg { transform: translateX(-3px); }
        }

        /* Where supported, the line fills as the chapters scroll past, so the
           reader sees how far the story has come. */
        @media (prefers-reduced-motion: no-preference) {
          @supports (animation-timeline: view()) {
            .n-story__list { view-timeline: --n-story block; }
            .n-story__list::after {
              animation: n-story-fill linear both;
              animation-timeline: --n-story;
              animation-range: cover 15% cover 70%;
            }
          }
        }
        @keyframes n-story-fill { from { transform: scaleY(0); } to { transform: scaleY(1); } }

        @media (max-width: 860px) {
          .n-story__grid { grid-template-columns: 1fr; gap: 40px; }
          .n-story__head { position: static; }
          .n-story__list { gap: 36px; padding-inline-start: 32px; }
          .n-story__dot { inset-inline-start: -32px; }
        }
      `}</style>
    </section>
  )
}
