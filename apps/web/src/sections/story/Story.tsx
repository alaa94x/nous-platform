import type { Locale } from '@/i18n/config'
import StoryStage, { type StoryChapter } from './StoryStage'

// "Our story": the team started in Amman, built for companies in Europe, and
// opened Nous in Doha in 2026. Desktop shows a chapter index beside a preview
// card; phones show the same card as tap-through stories. Each project
// chapter links to its case study, and the section leads into the Works wheel.
// The Jordan company is deliberately not named: this is the team's story.

const CONTENT: Record<Locale, { title: string; intro: string; cta: string; pause: string; play: string; replay: string; chapterOf: string; chapters: StoryChapter[] }> = {
  en: {
    title: 'From Amman, building for Europe.',
    intro: 'Before Doha, our team built software from Amman for companies in Norway, Germany, Sweden and France. Each project raised the bar.',
    cta: 'Interested? Explore more',
    pause: 'Pause the story',
    play: 'Play the story',
    replay: 'Replay the story from the start',
    chapterOf: 'Chapter {n} of {total}',
    chapters: [
      { state: 'past', when: '2020', where: 'Norway', sector: 'Digital health', slug: 'stepler', image: '/work/stepler.jpg',
        imageAlt: 'Stepler app showing daily steps converted into rewards',
        stake: 'Millions of steps a day, and every one has to count.',
        line: 'Stepler turns walking into rewards. We learned that users never forgive an app that miscounts.' },
      { state: 'past', when: '2021', where: 'Germany', sector: 'Medical AI', slug: 'curecurve', image: '/work/curecurve.jpg',
        imageAlt: 'CureCurve Medical AI website home page',
        stake: 'Software a heart patient and their doctor can trust.',
        line: 'With CureCurve, clarity stopped being a design detail and became part of the engineering.' },
      { state: 'past', when: '2022', where: 'Sweden', sector: '3D commerce', slug: 'fibbl', image: '/work/fibbl.jpg',
        imageAlt: 'Fibbl website home page for 3D product content',
        stake: 'Letting shoppers turn the shoe before they buy it.',
        line: 'For Fibbl, one 3D model feeds product pages, try-on and ads, fast on every device.' },
      { state: 'past', when: '2024-2026', where: 'France', sector: 'Nuclear energy', slug: 'technetics', image: '/work/technetics-night.jpg',
        imageAlt: 'Technetics Group logo',
        stake: 'Calculations for nuclear reactor parts. No margin for error.',
        line: 'For Technetics, systems that generate, review and sign engineering documents, and calculate parts.' },
      { state: 'now', when: '2026', where: 'Doha',
        stake: 'Based in Doha. Building for the world.',
        summary: 'Six years. Four countries. One standard, now in Doha.',
        route: ['Amman', 'Norway', 'Germany', 'Sweden', 'France', 'Doha'],
        line: 'We opened Nous in Doha to build for clients in Qatar and far beyond it, with the precision we learned in Europe.',
        nextLine: 'Next: wherever the work is.' },
    ],
  },
  ar: {
    title: 'من عمّان، نبني لأوروبا.',
    intro: 'قبل الدوحة، بنى فريقنا من عمّان برمجيات لشركات في النرويج وألمانيا والسويد وفرنسا. وكل مشروع رفع المعيار أكثر من الذي قبله.',
    cta: 'أعجبك؟ اقرأ المزيد',
    pause: 'إيقاف القصة مؤقتاً',
    play: 'تشغيل القصة',
    replay: 'إعادة القصة من البداية',
    chapterOf: 'الفصل {n} من {total}',
    chapters: [
      { state: 'past', when: '2020', where: 'النرويج', sector: 'الصحة الرقمية', slug: 'stepler', image: '/work/stepler.jpg',
        imageAlt: 'تطبيق ستيبلر يعرض الخطوات اليومية وتحويلها إلى مكافآت',
        stake: 'ملايين الخطوات كل يوم، وكل خطوة يجب أن تُحسب.',
        line: 'ستيبلر يحوّل المشي إلى مكافآت. تعلّمنا هنا أن المستخدم لا يسامح تطبيقاً يخطئ في العد.' },
      { state: 'past', when: '2021', where: 'ألمانيا', sector: 'الذكاء الاصطناعي الطبي', slug: 'curecurve', image: '/work/curecurve.jpg',
        imageAlt: 'الصفحة الرئيسية لموقع كيوركيرف للذكاء الاصطناعي الطبي',
        stake: 'برمجيات يثق بها مريض القلب وطبيبه.',
        line: 'مع كيوركيرف صار الوضوح جزءاً من الهندسة، لا تفصيلاً في التصميم.' },
      { state: 'past', when: '2022', where: 'السويد', sector: 'التجارة ثلاثية الأبعاد', slug: 'fibbl', image: '/work/fibbl.jpg',
        imageAlt: 'الصفحة الرئيسية لموقع فيبل لمحتوى المنتجات ثلاثي الأبعاد',
        stake: 'أن يقلّب المتسوق الحذاء قبل أن يشتريه.',
        line: 'لفيبل، نموذج ثلاثي الأبعاد واحد يغذّي صفحات المنتجات والتجربة الافتراضية والإعلانات، بسرعة على كل جهاز.' },
      { state: 'past', when: '2024-2026', where: 'فرنسا', sector: 'الطاقة النووية', slug: 'technetics', image: '/work/technetics-night.jpg',
        imageAlt: 'شعار مجموعة تكنيتكس',
        stake: 'حسابات لقطع المفاعلات النووية. لا هامش للخطأ.',
        line: 'لتكنيتكس، أنظمة تُنشئ الوثائق الهندسية وتراجعها وتوقّعها، وتحسب القطع.' },
      { state: 'now', when: '2026', where: 'الدوحة',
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

// Every visible string can be replaced from the admin (Content, "Our story").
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

export default function Story({ locale = 'en', contactLabel, setting = (_, fallback) => fallback, autoplay = true, seconds = 7 }: {
  locale?: Locale
  contactLabel: string
  setting?: Setting
  /** Phones only: move to the next chapter by itself. */
  autoplay?: boolean
  seconds?: number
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
          autoplay={autoplay}
          seconds={seconds}
          labels={{ cta: content.cta, pause: content.pause, play: content.play, replay: content.replay, chapterOf: content.chapterOf, contact: contactLabel }}
        />
      </div>

      <style>{`
        .n-story__head { display: grid; gap: 16px; max-width: 640px; margin-bottom: 48px; }
        .n-story__head .n-h2 { text-wrap: balance; }

        /* Desktop: index on the start side, the preview card sticks beside it. */
        .n-stage {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
          gap: 56px;
          align-items: start;
        }
        .n-stage__index { margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; }
        .n-stage__row {
          position: relative;
          display: grid;
          grid-template-columns: 76px minmax(0, 1fr) 72px;
          gap: 16px;
          align-items: center;
          width: 100%;
          padding: 14px 16px 14px 20px;
          border: 0;
          border-radius: var(--n-r-sm);
          background: transparent;
          text-align: start;
          font: inherit;
          color: inherit;
          cursor: pointer;
          transition: background var(--motion-ui) ease;
        }
        [dir="rtl"] .n-stage__row { padding: 14px 20px 14px 16px; }
        /* A short bar in the mark colour marks the chapter on show. */
        .n-stage__row::before {
          content: "";
          position: absolute;
          inset-inline-start: 0;
          top: 16px;
          bottom: 16px;
          width: 2px;
          border-radius: 2px;
          background: var(--n-mark);
          transform: scaleY(0);
          transition: transform var(--motion-ui) var(--ease-out);
        }
        .n-stage__row[aria-pressed="true"] { background: var(--n-tint); }
        .n-stage__row[aria-pressed="true"]::before { transform: scaleY(1); }
        .n-stage__row:focus-visible { outline: none; box-shadow: inset 0 0 0 1px var(--n-line-strong); }
        /* Date is the quiet column; the stake is what the eye reads. */
        .n-stage__date { display: grid; gap: 2px; font-size: 13px; line-height: 1.35; color: var(--n-muted); }
        .n-stage__year { font-weight: 600; color: var(--n-ink); font-variant-numeric: tabular-nums; }
        .n-stage__row[data-state="now"] .n-stage__year { color: var(--n-mark); }
        .n-stage__stake {
          font-family: var(--font-display);
          font-size: 18px;
          font-weight: 500;
          line-height: 1.35;
          letter-spacing: -.01em;
          color: var(--n-muted);
          text-wrap: balance;
          transition: color var(--motion-ui) ease;
        }
        [dir="rtl"] .n-stage__stake { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.6; }
        .n-stage__row[aria-pressed="true"] .n-stage__stake { color: var(--n-ink); }
        /* A glimpse of the project ties each row to the card beside it. */
        .n-stage__thumb {
          position: relative; display: block; aspect-ratio: 2 / 1; overflow: hidden;
          border-radius: 6px; background: var(--n-tint); border: 1px solid var(--n-line);
          opacity: .5; filter: grayscale(.6);
          transition: opacity var(--motion-ui) ease, filter var(--motion-ui) ease;
        }
        .n-stage__thumb img { object-fit: cover; }
        .n-stage__row[data-state="now"] .n-stage__thumb { background: var(--n-mark); border-color: transparent; }
        .n-stage__row[aria-pressed="true"] .n-stage__thumb { opacity: 1; filter: none; }

        .n-stage__aside { position: sticky; top: 108px; display: grid; gap: 16px; }
        .n-stage__card {
          display: grid;
          overflow: hidden;
          border: 1px solid var(--n-line);
          border-radius: var(--n-r-md);
          background: var(--n-page);
        }
        .n-stage__media { position: relative; aspect-ratio: 2 / 1; background: var(--n-tint); overflow: hidden; }
        .n-stage__media img { object-fit: cover; opacity: 0; transition: opacity .45s var(--ease-out); }
        .n-stage__media img[data-on] { opacity: 1; }
        /* Doha is the ending: the journey in one line on the mark colour. */
        .n-stage__card[data-state="now"] .n-stage__media { background: var(--n-mark); }
        .n-stage__finale {
          position: absolute; inset: 0; display: grid; align-content: end; gap: 12px;
          padding: 28px; color: var(--n-page);
        }
        .n-stage__finale-when { font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; }
        .n-stage__finale-title {
          margin: 0; max-width: 18ch;
          font-family: var(--font-display); font-size: clamp(26px, 2.6vw, 34px); font-weight: 500;
          line-height: 1.15; letter-spacing: -.025em; text-wrap: balance;
        }
        [dir="rtl"] .n-stage__finale-title { font-family: var(--font-display-ar); letter-spacing: 0; line-height: 1.45; }
        /* On desktop the date sits in the coloured panel; phones show it in the copy like every chapter. */
        .n-stage__meta[data-finale], .n-stage__finale-next { display: none; }
        .n-stage__route { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin: 0; font-size: 14px; }
        .n-stage__stop { display: inline-flex; align-items: center; gap: 10px; }
        .n-stage__stop:first-child, .n-stage__stop:last-child { font-weight: 600; }
        .n-stage__stop svg { opacity: .7; }

        .n-stage__copy { display: grid; gap: 10px; justify-items: start; padding: 24px 28px 28px; }
        .n-stage__meta { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0; font-size: 14px; color: var(--n-muted); }
        /* The call to action leads; what comes next sits beside it. */
        .n-stage__end { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 6px; }
        .n-stage__nextline {
          margin: 0; padding: 6px 12px; border: 1px dashed var(--n-line-strong); border-radius: 999px;
          font-size: 14px; color: var(--n-muted);
        }
        .n-stage__title { margin: 0; text-wrap: balance; }
        .n-stage__line { margin: 0; color: var(--n-muted); max-width: 52ch; }
        .n-stage__link {
          display: inline-flex; align-items: center; gap: 8px; margin-top: 4px;
          font-size: 15px; font-weight: 500; color: var(--n-ink);
          text-decoration: underline; text-decoration-color: var(--n-line-strong); text-underline-offset: 4px;
          transition: text-decoration-color var(--motion-ui) ease;
        }
        .n-stage__link svg { color: var(--n-accent); transition: transform var(--motion-ui) var(--ease-out); }

        /* Story controls are for phones only. */
        .n-stage__bar { display: none; }

        @media (hover: hover) and (pointer: fine) {
          .n-stage__row:hover:not([aria-pressed="true"]) { background: rgb(var(--n-tone) / .04); }
          .n-stage__link:hover { text-decoration-color: currentColor; }
          .n-stage__link:hover svg { transform: translateX(3px); }
          [dir="rtl"] .n-stage__link:hover svg { transform: translateX(-3px); }
        }

        @media (prefers-reduced-motion: no-preference) {
          .n-stage__copy, .n-stage__finale { animation: n-stage-in .4s var(--ease-out) both; }
        }
        @keyframes n-stage-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) {
          .n-stage__media img { transition: none; }
        }

        /* Phones: the index gives way to story segments; the card is tapped or swiped through. */
        @media (max-width: 860px) {
          .n-story__head { margin-bottom: 28px; }
          .n-stage { grid-template-columns: 1fr; gap: 0; }
          .n-stage__index { display: none; }
          .n-stage__aside { position: static; }

          /* Phones: a full-bleed story card. It stays dark in both themes, like a
             film frame, so the tokens are pinned to the dark palette inside it. */
          .n-stage__card {
            --n-page: #0B0819; --n-ink: #F4F3F8; --n-muted: rgb(244 243 248 / .7);
            --n-line-strong: rgb(244 243 248 / .3); --n-mark: var(--lime-300);
            position: relative; display: flex; flex-direction: column; justify-content: flex-end;
            min-height: calc((100vw - 40px) * 1.25);
            border: 0; border-radius: var(--n-r-md); background: var(--n-page); color: var(--n-ink);
            box-shadow: 0 24px 60px -28px rgb(11 8 25 / .55);
            cursor: pointer; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; touch-action: pan-y;
          }
          .n-stage__media { position: absolute; inset: 0 0 auto; height: 66%; aspect-ratio: auto; background: transparent; }
          /* Darken the top for the bars and melt the bottom into the copy. */
          .n-stage__media::after {
            content: ""; position: absolute; z-index: 1; inset: 0; pointer-events: none;
            background: linear-gradient(180deg, rgb(11 8 25 / .55) 0%, rgb(11 8 25 / 0) 24%);
          }
          /* The picture itself fades out, so there is no edge between image and text. */
          .n-stage__media img {
            z-index: 0;
            -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 42%, rgb(0 0 0 / .55) 64%, transparent 92%);
            mask-image: linear-gradient(180deg, #000 0%, #000 42%, rgb(0 0 0 / .55) 64%, transparent 92%);
          }

          .n-stage__bar {
            position: absolute; z-index: 2; top: 10px; inset-inline: 14px;
            display: flex; align-items: center; gap: 10px;
          }
          .n-stage__segments { display: flex; flex: 1; gap: 5px; }
          .n-stage__seg { position: relative; flex: 1; height: 28px; padding: 0; border: 0; background: transparent; cursor: pointer; }
          .n-stage__seg::before, .n-stage__fill {
            position: absolute; inset-inline: 0; top: 50%; height: 2px; margin-top: -1px; border-radius: 2px;
          }
          .n-stage__seg::before { content: ""; background: var(--n-line-strong); }
          .n-stage__seg[data-done]::before { background: var(--n-mark); }
          /* The active bar fills like a story; its end moves to the next chapter. */
          .n-stage__fill {
            display: block; background: var(--n-mark); transform: scaleX(0); transform-origin: left center;
            animation: n-stage-fill 7s linear forwards; animation-play-state: paused;
          }
          [dir="rtl"] .n-stage__fill { transform-origin: right center; }
          .n-stage__fill[data-running] { animation-play-state: running; }
          @keyframes n-stage-fill { to { transform: scaleX(1); } }
          .n-stage__pause {
            display: grid; place-items: center; flex: 0 0 auto; width: 32px; height: 32px; padding: 0;
            border: 1px solid var(--n-line-strong); border-radius: 999px;
            background: rgb(11 8 25 / .35); color: var(--n-ink); cursor: pointer;
            -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
          }
          .n-stage__pause:focus-visible { outline: 2px solid var(--n-mark); outline-offset: 2px; }

          .n-stage__copy { position: relative; z-index: 1; gap: 8px; padding: 20px 20px 22px; }
          .n-stage__meta { font-size: 13px; }
          .n-stage__when { color: var(--n-ink); font-weight: 600; }
          .n-stage__title { font-size: 22px; line-height: 1.25; }
          [dir="rtl"] .n-stage__title { line-height: 1.5; }
          .n-stage__line { font-size: 15px; color: var(--n-muted); }
          .n-stage__link { margin-top: 6px; }

          /* The ending: the whole card turns the mark colour, text and button flip to dark. */
          .n-stage__card[data-state="now"] {
            --n-ink: #0B0819; --n-muted: rgb(11 8 25 / .72); --n-line-strong: rgb(11 8 25 / .25);
            --n-mark: #0B0819; background: var(--lime-300);
          }
          .n-stage__card[data-state="now"] .n-stage__media { background: transparent; }
          /* The summary is the ending's headline; a second title would crowd it. */
          .n-stage__card[data-state="now"] .n-stage__title { display: none; }
          .n-stage__card[data-state="now"] .n-stage__media::after { display: none; }
          .n-stage__card[data-state="now"] .n-stage__pause { background: rgb(11 8 25 / .06); }
          .n-stage__card[data-state="now"] .n-btn--primary { background: #0B0819; color: var(--lime-300); }
          .n-stage__finale { inset: 52px 20px auto; padding: 0; gap: 8px; align-content: start; color: #0B0819; }
          .n-stage__finale-when, .n-stage__route { display: none; }
          .n-stage__finale-title { font-size: clamp(24px, 6.8vw, 32px); max-width: none; }
          .n-stage__finale-next { display: block; margin: 0; font-size: 14px; color: rgb(11 8 25 / .72); }
          .n-stage__meta[data-finale] { display: flex; }
          .n-stage__end { margin-top: 6px; }
          .n-stage__end .n-stage__nextline { display: none; }
        }
      `}</style>
    </section>
  )
}
