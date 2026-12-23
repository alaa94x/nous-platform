import type { Locale } from '@/i18n/config'
import StoryStage, { type StoryChapter } from './StoryStage'

// "Built for Europe": the team started in Amman, built for companies in Europe,
// and opened Nous in Doha in 2026. A project index sits beside a globe that
// travels to each project's country (on phones the globe sits above it). Each
// project's card opens its case study, and Doha closes the journey on the lime card.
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
    title: 'امتحاننا الأول كان أوروبا.',
    intro: 'قبل الدوحة، كان فريقنا في عمّان يبني لشركات في النرويج وألمانيا والسويد وفرنسا. وكل مشروع رفع السقف على الذي يليه.',
    cta: 'أعجبك؟ للقصة بقية',
    chapters: [
      { state: 'past', name: 'ستيبلر', when: '2020', where: 'النرويج', sector: 'الصحة الرقمية', slug: 'stepler', image: '/work/stepler.jpg',
        imageAlt: 'تطبيق ستيبلر يعرض الخطوات اليومية وتحويلها إلى مكافآت',
        stake: 'ملايين الخطوات كل يوم، ولا خطوة تضيع.',
        line: 'ستيبلر يجعل المشي يكافئ صاحبه. وفيه تعلّمنا أن المستخدم قد يسامح على أي شيء، إلا خطوة لم تُحسب.' },
      { state: 'past', name: 'كيوركيرف', when: '2021', where: 'ألمانيا', sector: 'الذكاء الاصطناعي الطبي', slug: 'curecurve', image: '/work/curecurve.jpg',
        imageAlt: 'الصفحة الرئيسية لموقع كيوركيرف للذكاء الاصطناعي الطبي',
        stake: 'برمجيات يأتمنها مريض القلب وطبيبه.',
        line: 'مع كيوركيرف تعلّمنا أن الوضوح ليس زينة في التصميم، بل من صلب الهندسة.' },
      { state: 'past', name: 'فيبل', when: '2022', where: 'السويد', sector: 'التجارة ثلاثية الأبعاد', slug: 'fibbl', image: '/work/fibbl.jpg',
        imageAlt: 'الصفحة الرئيسية لموقع فيبل لمحتوى المنتجات ثلاثي الأبعاد',
        stake: 'أن يقلّب المتسوق الحذاء بين يديه قبل أن يشتريه.',
        line: 'لفيبل: نموذج واحد ثلاثي الأبعاد يغذّي صفحة المنتج والتجربة الافتراضية والإعلان، وبسرعة على أي جهاز.' },
      { state: 'past', name: 'تكنيتكس', when: '2024-2026', where: 'فرنسا', sector: 'الطاقة النووية', slug: 'technetics', image: '/work/technetics-night.jpg',
        imageAlt: 'شعار مجموعة تكنيتكس',
        stake: 'قطع لمفاعلات نووية. هنا لا يوجد «تقريباً».',
        line: 'لتكنيتكس: أنظمة تكتب الوثائق الهندسية، وتمرّرها للمراجعة والتوقيع، وتحسب القطع.' },
      { state: 'now', name: 'الدوحة', when: '2026', where: 'الدوحة',
        stake: 'من الدوحة، وإلى العالم.',
        summary: 'ست سنوات، وأربع دول، ومعيار واحد. واليوم من الدوحة.',
        route: ['عمّان', 'النرويج', 'ألمانيا', 'السويد', 'فرنسا', 'الدوحة'],
        line: 'فتحنا نوس في الدوحة لنبني لعملائنا في قطر وخارجها، بالدقة التي ربّتنا عليها أوروبا.',
        nextLine: 'المحطة القادمة؟ حيث مشروعك.' },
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
          labels={{
            cta: content.cta,
            contact: contactLabel,
            play: isAr ? 'شغّل الرحلة' : 'Play the journey',
            pause: isAr ? 'أوقف الرحلة' : 'Pause the journey',
          }}
        />
      </div>

      <style>{`
        .n-story__head { display: grid; gap: 16px; max-width: 640px; margin-bottom: 48px; }
        .n-story__head .n-h2 { text-wrap: balance; }

        /* Desktop: the index on the start side, the stage beside it, the same height. */
        .n-pix {
          --pix-h: clamp(520px, 76vh, 700px);
          position: relative;
          display: grid;
          grid-template-columns: minmax(0, 34%) minmax(0, 1fr);
          gap: 32px;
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
        .n-pix__num { flex: 0 0 76px; white-space: nowrap; align-self: flex-start; padding-top: 6px; font-size: 13px; line-height: 1.35; font-weight: 500; font-variant-numeric: tabular-nums; }
        .n-pix__text { display: grid; flex: 1; gap: 6px; min-width: 0; }
        .n-pix__name {
          font-family: var(--font-display); font-size: clamp(20px, 2vw, 27px); font-weight: 500;
          line-height: 1.08; letter-spacing: -.04em; overflow-wrap: anywhere;
        }
        [dir="rtl"] .n-pix__name { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.35; }
        .n-pix__cat { font-size: 13px; line-height: 1.4; color: var(--n-muted); }
        /* The country the globe is on, whether the visitor chose it or the journey got there. */
        .n-pix__place, .n-pix__name { transition: color .35s ease; }
        .n-pix__row[aria-pressed="true"] .n-pix__place { color: var(--n-mark); font-weight: 600; }
        .n-pix__row[aria-pressed="true"][data-state="now"] .n-pix__name { color: var(--n-mark); }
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
          position: relative; isolation: isolate; min-width: 0;
          height: var(--pix-h); perspective: 1300px;
        }
        .n-pix__preload { position: absolute; inset: 0; z-index: -1; opacity: 0; pointer-events: none; }
        /* The globe bleeds past the stage and melts into the page at its edges. */
        .n-pix__globe {
          position: absolute; inset: -56px -40px; z-index: 0; opacity: 0; pointer-events: none;
          transition: opacity .8s ease;
          -webkit-mask-image: radial-gradient(ellipse 50% 50% at 50% 50%, #000 78%, transparent 100%);
          mask-image: radial-gradient(ellipse 50% 50% at 50% 50%, #000 78%, transparent 100%);
        }
        .n-pix__globe[data-ready] { opacity: 1; }
        .n-pix__globe canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
        .n-pix__float {
          position: absolute; inset-block-end: 0; inset-inline-start: 0; z-index: 1;
          width: min(450px, 72%); aspect-ratio: 1.08; transform-style: preserve-3d;
        }
        .n-pix__layer {
          position: absolute; inset: 0; overflow: hidden; border-radius: var(--n-r-md);
          box-shadow: 0 30px 60px -28px rgb(6 4 20 / .65), 0 0 0 1px rgb(255 255 255 / .08);
        }
        .n-pix__play {
          position: absolute; inset-block-end: 0; inset-inline-end: 0; z-index: 2;
          display: grid; place-items: center; width: 44px; height: 44px;
          border: 1px solid var(--n-line); border-radius: 999px; background: var(--n-card); color: var(--n-ink); cursor: pointer;
          transition: transform .2s var(--ease-out);
        }
        .n-pix__play:active { transform: scale(.94); }
        .n-pix__play:focus-visible { outline: 2px solid var(--n-accent); outline-offset: 3px; }
        .n-pix__open { position: absolute; inset: 0; display: flex; flex-direction: column; color: var(--n-ink); text-decoration: none; }
        .n-pix__open:focus-visible { outline: 2px solid var(--n-accent); outline-offset: -4px; border-radius: var(--n-r-md); }
        .n-pix__img { object-fit: cover; }
        .n-pix__shot { position: relative; flex: 1; min-height: 0; }
        .n-pix__bar { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; padding: 18px 20px 20px; background: var(--n-card); }
        .n-pix__copy { display: grid; gap: 6px; min-width: 0; }
        .n-pix__meta { font-size: 13px; color: var(--n-muted); }
        .n-pix__title {
          max-width: 26ch; font-family: var(--font-display); font-size: clamp(19px, 1.5vw, 22px); font-weight: 500;
          line-height: 1.12; letter-spacing: -.03em; text-wrap: balance;
        }
        [dir="rtl"] .n-pix__title { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.45; }
        .n-pix__line { max-width: 48ch; font-size: 14px; line-height: 1.5; color: var(--n-muted); }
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
          margin: 0; max-width: 16ch; font-family: var(--font-display); font-size: clamp(24px, 2.3vw, 32px); font-weight: 500;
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
          .n-pix__row, .n-pix__place, .n-pix__name, .n-pix__rowarrow, .n-pix__arrow { transition: none; }
          .n-pix__open:hover .n-pix__arrow { transform: none; }
        }

        /* Phones: the globe on top with the card before it, the stops in a row under them. */
        @media (max-width: 860px) {
          .n-story__head { margin-bottom: 28px; }
          .n-pix { display: flex; flex-direction: column-reverse; gap: 12px; }
          .n-pix__list {
            flex-direction: row; gap: 8px; height: auto; margin-inline: calc(var(--n-gutter, 20px) * -1); padding: 4px var(--n-gutter, 20px);
            overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none;
          }
          .n-pix__list::-webkit-scrollbar { display: none; }
          .n-pix__list li { flex: 0 0 auto; }
          .n-pix__list li + li .n-pix__row { border-top: 1px solid var(--n-line); }
          .n-pix__row { flex-direction: column; align-items: flex-start; justify-content: center; gap: 2px; min-height: 60px; padding: 8px 16px; border: 1px solid var(--n-line); border-radius: var(--n-r-sm); }
          .n-pix__row[aria-pressed="true"] { border-color: var(--n-accent) !important; background: var(--n-tint); }
          .n-pix__name { font-size: 17px; letter-spacing: -.02em; white-space: nowrap; }
          .n-pix__num { padding: 0; flex: none; font-size: 12px; }
          .n-pix__sector, .n-pix__rowarrow, .n-pix__row[data-state="now"] .n-pix__cat { display: none; }
          .n-pix__stage { height: 540px; }
          .n-pix__globe { inset: -20px calc(var(--n-gutter, 20px) * -1) 0; }
          .n-pix__float { width: 100%; max-width: 440px; inset-inline: 0; margin-inline: auto; aspect-ratio: 1.12; }
          .n-pix__play { inset-block: 0 auto; }
          .n-pix__bar { padding: 14px 16px 16px; gap: 12px; }
          .n-pix__golabel { display: none; }
          .n-pix__arrow { width: 42px; height: 42px; }
          .n-pix__finale { padding: 20px; gap: 10px; }
        }
        @media (max-width: 520px) {
          .n-pix__title { font-size: 22px; }
          .n-pix__line { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 14px; }
          .n-pix__summary { font-size: clamp(22px, 6vw, 26px); max-width: none; }
          .n-pix__route { display: none; }
        }
      `}</style>
    </section>
  )
}
