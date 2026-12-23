import type { Locale } from '@/i18n/config'
import type { StoryChapter } from './StoryStage'

// The journey's text, shared by both home designs.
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
export type Setting = (base: string, fallback: string) => string

// Every visible string can be replaced from the admin (Content, "Built for Europe").
// Keys: story_title, story_intro, story_cta, story_<n>_when|where|sector|stake|line
// for chapters 1 to 5, and story_summary, story_route, story_next for Doha.
// Images and case-study links stay tied to the projects.
export function storyContent(locale: Locale, setting: Setting) {
  const base = CONTENT[locale]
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
