import type { Locale } from '@/i18n/config'
import StoryStage, { type StoryChapter } from './StoryStage'

// "Built for Europe": the team started in Amman, built for companies in Europe,
// and opened Nous in Doha in 2026. A project index sits beside a picture stage
// (on phones the stage sits above it). Each project opens its case study, and
// Doha closes the list on the lime panel.
// The Jordan company is deliberately not named: this is the team's story.

const CONTENT: Record<Locale, { title: string; intro: string; cta: string; chapters: StoryChapter[] }> = {
  en: {
    title: 'Built for Europe.',
    intro: 'Before Doha, our team built software from Amman for companies in Norway, Germany, Sweden and France. Each project raised the bar.',
    cta: 'Interested? Explore more',
    chapters: [
      { state: 'past', name: 'Stepler', when: '2020', where: 'Norway', sector: 'Digital health', slug: 'stepler', image: '/work/stepler.jpg',
        imageAlt: 'Stepler app showing daily steps converted into rewards',
        stake: 'Millions of steps a day, and every one has to count.',
        line: 'Stepler turns walking into rewards. We learned that users never forgive an app that miscounts.' },
      { state: 'past', name: 'CureCurve', when: '2021', where: 'Germany', sector: 'Medical AI', slug: 'curecurve', image: '/work/curecurve.jpg',
        imageAlt: 'CureCurve Medical AI website home page',
        stake: 'Software a heart patient and their doctor can trust.',
        line: 'With CureCurve, clarity stopped being a design detail and became part of the engineering.' },
      { state: 'past', name: 'Fibbl', when: '2022', where: 'Sweden', sector: '3D commerce', slug: 'fibbl', image: '/work/fibbl.jpg',
        imageAlt: 'Fibbl website home page for 3D product content',
        stake: 'Letting shoppers turn the shoe before they buy it.',
        line: 'For Fibbl, one 3D model feeds product pages, try-on and ads, fast on every device.' },
      { state: 'past', name: 'Technetics', when: '2024-2026', where: 'France', sector: 'Nuclear energy', slug: 'technetics', image: '/work/technetics-night.jpg',
        imageAlt: 'Technetics Group logo',
        stake: 'Calculations for nuclear reactor parts. No margin for error.',
        line: 'For Technetics, systems that generate, review and sign engineering documents, and calculate parts.' },
      { state: 'now', name: 'Doha', when: '2026', where: 'Doha',
        stake: 'Based in Doha. Building for the world.',
        summary: 'Six years. Four countries. One standard, now in Doha.',
        route: ['Amman', 'Norway', 'Germany', 'Sweden', 'France', 'Doha'],
        line: 'We opened Nous in Doha to build for clients in Qatar and far beyond it, with the precision we learned in Europe.',
        nextLine: 'Next: wherever the work is.' },
    ],
  },
  ar: {
    title: 'بنيناها لأوروبا.',
    intro: 'قبل الدوحة، بنى فريقنا من عمّان برمجيات لشركات في النرويج وألمانيا والسويد وفرنسا. وكل مشروع رفع المعيار أكثر من الذي قبله.',
    cta: 'أعجبك؟ اقرأ المزيد',
    chapters: [
      { state: 'past', name: 'ستيبلر', when: '2020', where: 'النرويج', sector: 'الصحة الرقمية', slug: 'stepler', image: '/work/stepler.jpg',
        imageAlt: 'تطبيق ستيبلر يعرض الخطوات اليومية وتحويلها إلى مكافآت',
        stake: 'ملايين الخطوات كل يوم، وكل خطوة يجب أن تُحسب.',
        line: 'ستيبلر يحوّل المشي إلى مكافآت. تعلّمنا هنا أن المستخدم لا يسامح تطبيقاً يخطئ في العد.' },
      { state: 'past', name: 'كيوركيرف', when: '2021', where: 'ألمانيا', sector: 'الذكاء الاصطناعي الطبي', slug: 'curecurve', image: '/work/curecurve.jpg',
        imageAlt: 'الصفحة الرئيسية لموقع كيوركيرف للذكاء الاصطناعي الطبي',
        stake: 'برمجيات يثق بها مريض القلب وطبيبه.',
        line: 'مع كيوركيرف صار الوضوح جزءاً من الهندسة، لا تفصيلاً في التصميم.' },
      { state: 'past', name: 'فيبل', when: '2022', where: 'السويد', sector: 'التجارة ثلاثية الأبعاد', slug: 'fibbl', image: '/work/fibbl.jpg',
        imageAlt: 'الصفحة الرئيسية لموقع فيبل لمحتوى المنتجات ثلاثي الأبعاد',
        stake: 'أن يقلّب المتسوق الحذاء قبل أن يشتريه.',
        line: 'لفيبل، نموذج ثلاثي الأبعاد واحد يغذّي صفحات المنتجات والتجربة الافتراضية والإعلانات، بسرعة على كل جهاز.' },
      { state: 'past', name: 'تكنيتكس', when: '2024-2026', where: 'فرنسا', sector: 'الطاقة النووية', slug: 'technetics', image: '/work/technetics-night.jpg',
        imageAlt: 'شعار مجموعة تكنيتكس',
        stake: 'حسابات لقطع المفاعلات النووية. لا هامش للخطأ.',
        line: 'لتكنيتكس، أنظمة تُنشئ الوثائق الهندسية وتراجعها وتوقّعها، وتحسب القطع.' },
      { state: 'now', name: 'الدوحة', when: '2026', where: 'الدوحة',
        stake: 'من الدوحة، نبني للعالم.',
        summary: 'ست سنوات. أربع دول. معيار واحد، والآن في الدوحة.',
        route: ['عمّان', 'النرويج', 'ألمانيا', 'السويد', 'فرنسا', 'الدوحة'],
        line: 'افتتحنا نوس في الدوحة لنبني لعملائنا في قطر وخارجها، بالدقة التي تعلّمناها في أوروبا.',
        nextLine: 'التالي: حيثما يكون العمل.' },
    ],
  },
}

/** Reads an admin setting for this locale, falling back to the built-in text. */
type Setting = (base: string, fallback: string) => string

// Every visible string can be replaced from the admin (Content, "Built for Europe").
// Keys: story_title, story_intro, story_cta, story_<n>_when|where|sector|stake|line
// for chapters 1 to 5, and story_summary, story_route, story_next for Doha.
// Images and case-study links stay tied to the projects.
function withSettings(base: (typeof CONTENT)[Locale], setting: Setting) {
  const chapters = base.chapters.map((c, i) => {
    const key = (field: string) => `story_${i + 1}_${field}`
    const chapter: StoryChapter = {
      ...c,
      when: setting(key('when'), c.when),
      where: setting(key('where'), c.where),
      stake: setting(key('stake'), c.stake),
      line: setting(key('line'), c.line ?? ''),
    }
    if (c.sector !== undefined) chapter.sector = setting(key('sector'), c.sector)
    if (c.state === 'now') {
      chapter.summary = setting('story_summary', c.summary ?? '')
      chapter.nextLine = setting('story_next', c.nextLine ?? '')
      chapter.route = setting('story_route', (c.route ?? []).join(', '))
        .split(/[,،]/).map(stop => stop.trim()).filter(Boolean)
    }
    return chapter
  })
  return {
    ...base,
    title: setting('story_title', base.title),
    intro: setting('story_intro', base.intro),
    cta: setting('story_cta', base.cta),
    chapters,
  }
}

export default function Story({ locale = 'en', contactLabel, setting = (_, fallback) => fallback }: {
  locale?: Locale
  contactLabel: string
  setting?: Setting
}) {
  const isAr = locale === 'ar'
  const content = withSettings(CONTENT[locale], setting)

  return (
    <section id="story" className="n-section n-story" lang={locale} dir={isAr ? 'rtl' : 'ltr'} aria-labelledby="story-title">
      <div className="n-container">
        <header className="n-story__head" data-reveal="copy">
          <h2 id="story-title" className="n-h2">{content.title}</h2>
          <p className="n-lead">{content.intro}</p>
        </header>

        <StoryStage
          chapters={content.chapters}
          rtl={isAr}
          prefix={isAr ? '/ar' : ''}
          labels={{ cta: content.cta, contact: contactLabel }}
        />
      </div>

      <style>{`
        .n-story__head { display: grid; gap: 16px; max-width: 640px; margin-bottom: 48px; }
        .n-story__head .n-h2 { text-wrap: balance; }

        /* Desktop: the index on the start side, the stage beside it, the same height. */
        .n-pix {
          --pix-h: clamp(440px, 64vh, 580px);
          display: grid;
          grid-template-columns: minmax(0, 42%) minmax(0, 1fr);
          gap: 20px;
        }
        .n-pix__list { display: flex; flex-direction: column; height: var(--pix-h); margin: 0; padding: 0; list-style: none; }
        .n-pix__list li { display: flex; flex: 1; min-height: 0; }
        .n-pix__list li + li .n-pix__row { border-top: 1px solid var(--n-line); }
        .n-pix__row {
          display: flex; align-items: center; gap: 16px;
          width: 100%; min-height: 72px; padding: 14px 4px;
          border: 0; background: transparent; color: var(--n-muted);
          font: inherit; text-align: start; cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: color .3s ease;
        }
        .n-pix__row[aria-pressed="true"] { color: var(--n-ink); }
        .n-pix__row:focus-visible { outline: 2px solid var(--n-ink); outline-offset: -2px; border-radius: 8px; }
        .n-pix__num { flex: 0 0 28px; align-self: flex-start; padding-top: 9px; font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums; }
        .n-pix__text { display: grid; flex: 1; gap: 6px; min-width: 0; }
        .n-pix__name {
          font-family: var(--font-display); font-size: clamp(20px, 2.4vw, 32px); font-weight: 500;
          line-height: 1.08; letter-spacing: -.04em; overflow-wrap: anywhere;
        }
        [dir="rtl"] .n-pix__name { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.35; }
        .n-pix__cat { font-size: 13px; line-height: 1.4; color: var(--n-muted); }
        /* The arrow slides in on the row on show: this one opens. */
        .n-pix__rowarrow {
          display: grid; place-items: center; flex: 0 0 32px; width: 32px; height: 32px;
          border: 1px solid currentColor; border-radius: 999px;
          opacity: 0; transform: translateX(-8px);
          transition: opacity .25s ease, transform .4s cubic-bezier(.2, .75, .25, 1);
        }
        [dir="rtl"] .n-pix__rowarrow { transform: translateX(8px); }
        /* Doha opens nothing from its row: the contact button is on its panel. */
        .n-pix__row[data-state="now"] .n-pix__rowarrow { visibility: hidden; }
        .n-pix__row[aria-pressed="true"] .n-pix__rowarrow,
        .n-pix__row:focus-visible .n-pix__rowarrow { opacity: 1; transform: none; }

        .n-pix__stage {
          position: relative; isolation: isolate; overflow: hidden;
          height: var(--pix-h); border-radius: var(--n-r-md); background: var(--n-tint);
        }
        /* The glyph stage builds the frame from code and draws it in from the top (--reveal 0..1). */
        #story-stage[data-stage] { clip-path: inset(0 0 calc((1 - var(--reveal, 1)) * 100%) 0 round var(--n-r-md)); }
        .n-pix__preload { position: absolute; inset: 0; z-index: -1; opacity: 0; pointer-events: none; }
        .n-pix__layer { position: absolute; inset: 0; }
        .n-pix__open { position: absolute; inset: 0; display: block; color: #F4F3F8; text-decoration: none; }
        .n-pix__open:focus-visible { outline: 2px solid var(--lime-300); outline-offset: -4px; border-radius: var(--n-r-md); }
        .n-pix__img { object-fit: cover; }
        .n-pix__scrim {
          position: absolute; inset: 0;
          background: linear-gradient(180deg, rgb(11 8 25 / 0) 22%, rgb(11 8 25 / .55) 52%, rgb(11 8 25 / .92) 100%);
        }
        .n-pix__bar {
          position: absolute; inset-inline: 0; bottom: 0;
          display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; padding: 28px;
        }
        .n-pix__copy { display: grid; gap: 8px; min-width: 0; }
        .n-pix__meta { font-size: 13px; color: rgb(244 243 248 / .8); }
        .n-pix__title {
          max-width: 20ch; font-family: var(--font-display); font-size: clamp(24px, 2.8vw, 38px); font-weight: 500;
          line-height: 1.12; letter-spacing: -.03em; text-wrap: balance;
        }
        [dir="rtl"] .n-pix__title { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.45; }
        .n-pix__line { max-width: 48ch; font-size: 15px; line-height: 1.5; color: rgb(244 243 248 / .78); }
        .n-pix__go { display: inline-flex; flex-shrink: 0; align-items: center; gap: 12px; font-size: 14px; font-weight: 500; white-space: nowrap; }
        .n-pix__arrow {
          display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px;
          background: var(--lime-300); color: #0B0819;
          transition: transform .35s cubic-bezier(.2, .75, .25, 1);
        }
        .n-pix__open:active .n-pix__arrow { transform: scale(.93); }

        /* Doha: the ending, on the lime panel. */
        .n-pix__finale {
          display: grid; align-content: end; gap: 14px; padding: 32px;
          background: var(--lime-300); color: #0B0819;
        }
        .n-pix__finale .n-pix__meta { font-weight: 600; color: rgb(11 8 25 / .72); font-variant-numeric: tabular-nums; }
        .n-pix__summary {
          margin: 0; max-width: 16ch; font-family: var(--font-display); font-size: clamp(28px, 3vw, 42px); font-weight: 500;
          line-height: 1.12; letter-spacing: -.03em; text-wrap: balance;
        }
        [dir="rtl"] .n-pix__summary { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.45; }
        .n-pix__route { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin: 0; font-size: 14px; }
        .n-pix__stop { display: inline-flex; align-items: center; gap: 10px; }
        .n-pix__stop:first-child, .n-pix__stop:last-child { font-weight: 600; }
        .n-pix__stop svg { opacity: .6; }
        .n-pix__end { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 4px; }
        .n-pix__contact { background: #0B0819; color: var(--lime-300); }
        .n-pix__next { margin: 0; padding: 6px 12px; border: 1px dashed rgb(11 8 25 / .35); border-radius: 999px; font-size: 14px; color: rgb(11 8 25 / .72); }

        @media (hover: hover) and (pointer: fine) {
          .n-pix__row:hover { color: var(--n-ink); }
          .n-pix__row:hover .n-pix__rowarrow { opacity: 1; transform: none; }
          .n-pix__open:hover .n-pix__arrow { transform: rotate(-45deg); }
          [dir="rtl"] .n-pix__open:hover .n-pix__arrow { transform: rotate(45deg); }
          .n-pix__contact:hover { background: #1A1435; }
        }
        @media (prefers-reduced-motion: reduce) {
          .n-pix__row, .n-pix__rowarrow, .n-pix__arrow { transition: none; }
          .n-pix__open:hover .n-pix__arrow { transform: none; }
        }

        /* Phones: the stage on top, the index under it. */
        @media (max-width: 860px) {
          .n-story__head { margin-bottom: 28px; }
          .n-pix { display: flex; flex-direction: column-reverse; gap: 12px; }
          .n-pix__list { height: auto; }
          .n-pix__row { min-height: 64px; padding: 12px 2px; }
          .n-pix__name { font-size: 22px; }
          .n-pix__num { padding-top: 5px; flex-basis: 24px; }
          .n-pix__stage { height: auto; aspect-ratio: 1.4; }
          .n-pix__bar { padding: 20px; gap: 16px; }
          .n-pix__golabel { display: none; }
          .n-pix__arrow { width: 42px; height: 42px; }
          .n-pix__finale { padding: 20px; gap: 10px; }
        }
        @media (max-width: 520px) {
          .n-pix__stage { aspect-ratio: 1.05; }
          .n-pix__title { font-size: 22px; }
          .n-pix__line { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 14px; }
          .n-pix__summary { font-size: clamp(24px, 6.8vw, 30px); max-width: none; }
          .n-pix__route { display: none; }
        }
      `}</style>
    </section>
  )
}
