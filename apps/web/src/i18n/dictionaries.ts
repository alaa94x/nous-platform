import type { Locale } from './config'

export interface HomeDictionary {
  locale: Locale
  direction: 'ltr' | 'rtl'
  nav: {
    capabilities: string
    proof: string
    contact: string
    process: string
    faq: string
    menu: string
    close: string
    switchLabel: string
    mobileStart: string
  }
  command: {
    label: string
    placeholder: string
    examples: string[]
    examplePrefix: string
    submit: string
    suggestions: string
    briefLabel: string
    servicesSub: string
    storyLabel: string
    storySub: string
    workSub: string
    processSub: string
    faqSub: string
    whatsappSub: string
    home: string
    here: string
    unfold: string
    ideas: string
  }
  hero: {
    eyebrow: string
    headline: string
    subtext: string
    primary: string
    secondary: string
    location: string
    signal: string
    responsive: string
    /** What the stage spells, in order, each with a short line under it (empty for the brand). */
    stageWords: { word: string; caption: string }[]
    pointerHint: string
    tiltHint: string
    tiltTitle: string
    tiltSub: string
    footer: string[]
    scroll: string
  }
  about: {
    title: string
    body: string
    note: string
  }
  capabilities: {
    label: string
    title: string
    subtitle: string
    business: string
    engineering: string
    explore: string
    openService: string
  }
  process: {
    title: string
    subtitle: string
    engagementTitle: string
    steps: Array<{ label: string; heading: string; body: string }>
    engagements: Array<{ type: string; description: string }>
  }
  works: {
    label: string
    title: string
    empty: string
  }
  testimonials: {
    title: string
    items: Array<{ quote: string; author: string; role: string; initials: string }>
  }
  faq: {
    label: string
    title: string
    items: Array<{ q: string; a: string }>
  }
  contact: {
    aria: string
    titleTop: string
    titleBottom: string
    body: string
    cta: string
  }
}

export const dictionaries: Record<Locale, HomeDictionary> = {
  en: {
    locale: 'en',
    direction: 'ltr',
    nav: {
      capabilities: 'Services',
      proof: 'Work',
      contact: 'Start a project',
      process: 'Process',
      faq: 'FAQ',
      menu: 'Open menu',
      close: 'Close menu',
      switchLabel: 'عرض الموقع بالعربية',
      mobileStart: 'Start',
    },
    command: {
      label: 'What do you want to build?',
      placeholder: 'What do you want to build?',
      examples: ['a delivery app', 'AI for my clinic', 'a booking platform', 'an Arabic chatbot'],
      examplePrefix: 'Build ',
      submit: 'Go',
      suggestions: 'Suggestions',
      briefLabel: 'Your idea: ',
      servicesSub: 'AI, apps, platforms',
      storyLabel: 'Built for Europe',
      storySub: 'From Amman to Doha',
      workSub: 'What we shipped',
      processSub: 'How we work with you',
      faqSub: 'Pricing and timelines',
      whatsappSub: 'Talk to a person now',
      home: 'NOUS, back to the top',
      here: "You're in",
      unfold: 'Open the full bar',
      ideas: 'Ideas to start from',
    },
    hero: {
      eyebrow: 'Nous · Digital Systems',
      headline: 'Fluent in machine. Written for humans.',
      subtext: 'Nous builds websites, apps and AI for companies that want serious technology their customers never have to think about.',
      primary: 'Start a project',
      secondary: 'WhatsApp',
      location: 'Anywhere',
      signal: 'Live system',
      responsive: 'Ambient / Responsive',
      stageWords: [
        { word: 'NOUS', caption: '' },
        { word: 'AI', caption: 'Artificial intelligence' },
        { word: 'Apps', caption: 'iOS and Android apps' },
        { word: 'Web', caption: 'Custom web platforms' },
        { word: 'Stores', caption: 'E-commerce' },
        { word: 'نوس', caption: '' },
      ],
      pointerHint: 'Move your mouse over it',
      tiltHint: 'Tilt your phone',
      tiltTitle: 'With you at every angle.',
      tiltSub: 'We catch the smallest detail.',
      footer: ['Strategy', 'Intelligence', 'Software'],
      scroll: 'Scroll to explore',
    },
    about: {
      title: 'Why Nous',
      body: 'Most software works. Very little of it gets used. We build for the moment a real person opens it and knows exactly what to do.',
      note: 'Strategy, design and engineering sit at one table, so what we plan is exactly what ships.',
    },
    capabilities: {
      label: '[ THE PROOF ]',
      title: 'What We Build',
      subtitle: 'Six crafts, one team. Pick the one you need, or let them work together.',
      business: 'Business View',
      engineering: 'Engineering View',
      explore: 'Tap a service to explore',
      openService: 'Open service page',
    },
    process: {
      title: 'From idea to impact',
      subtitle: 'Four clear steps. No surprises, no wasted time.',
      engagementTitle: 'Ways to work with us',
      steps: [
        { label: 'Brief', heading: 'Tell us what you are building', body: 'Submit a project brief or reach us on WhatsApp. We ask the right questions upfront so there are no surprises later.' },
        { label: 'Scope', heading: 'We scope it together', body: 'Within 24 hours we send a clear proposal covering deliverables, timeline, and a fixed or milestone-based fee.' },
        { label: 'Build', heading: 'We design and engineer', body: 'Our senior team works in focused sprints with live staging previews. You see real progress, not status updates.' },
        { label: 'Launch', heading: 'We ship and support', body: 'We handle deployment, performance checks, and post-launch support so the product stays dependable.' },
      ],
      engagements: [
        { type: 'Fixed-scope project', description: 'Clear brief, agreed price, defined deliverables. Best for new products and redesigns.' },
        { type: 'Ongoing retainer', description: 'A dedicated monthly allocation for continuous development, design, and maintenance.' },
        { type: 'AI consultation', description: 'A focused engagement to assess AI readiness and architect a solution before build.' },
      ],
    },
    works: { label: '[ THE ART ]', title: 'Selected Work', empty: 'Projects coming soon' },
    testimonials: { title: 'In their words', items: [] },
    faq: {
      label: 'Get to know us',
      title: 'Questions, answered',
      items: [
        { q: 'What does Nous do?', a: 'Nous is a technology studio. We design and build AI systems, web platforms, mobile apps, online stores and cloud infrastructure.' },
        { q: 'Do you work with clients anywhere?', a: 'Yes. We work remotely with founders and teams wherever they are, with clear updates that fit your time zone.' },
        { q: 'What technologies does Nous build with?', a: 'We work with React, Next.js, Node.js, Python, Go, React Native, Swift, Flutter, Shopify, AWS, GCP, and leading AI frameworks.' },
        { q: 'How quickly does Nous respond?', a: 'We reply to all project inquiries within 24 hours. You can also reach us immediately through WhatsApp.' },
        { q: 'Does Nous build bilingual products?', a: 'Yes. We build bilingual Arabic and English products with native RTL support from the beginning.' },
      ],
    },
    contact: {
      aria: 'Start a project',
      titleTop: 'Got an idea?',
      titleBottom: "Let's give it a mind.",
      body: "Tell us what you're building. We'll reply within 24 hours.",
      cta: 'Start a project',
    },
  },
  ar: {
    locale: 'ar',
    direction: 'rtl',
    nav: {
      capabilities: 'خدماتنا',
      proof: 'أعمالنا',
      contact: 'ابدأ مشروعك',
      process: 'طريقة العمل',
      faq: 'الأسئلة',
      menu: 'افتح القائمة',
      close: 'أغلق القائمة',
      switchLabel: 'View the site in English',
      mobileStart: 'ابدأ',
    },
    command: {
      label: 'ماذا تريد أن تبني؟',
      placeholder: 'ماذا تريد أن تبني؟',
      examples: ['تطبيق توصيل', 'ذكاء اصطناعي لعيادتي', 'منصة حجوزات', 'مساعد محادثة بالعربية'],
      examplePrefix: 'ابنِ ',
      submit: 'انطلق',
      suggestions: 'اقتراحات',
      briefLabel: 'فكرتك: ',
      servicesSub: 'ذكاء اصطناعي، تطبيقات، منصات',
      storyLabel: 'بنيناها لأوروبا',
      storySub: 'من عمّان إلى الدوحة',
      workSub: 'ما أطلقناه',
      processSub: 'كيف نعمل معك',
      faqSub: 'الأسعار والمدد',
      whatsappSub: 'تحدث مع شخص الآن',
      home: 'NOUS، العودة إلى الأعلى',
      here: 'أنت في',
      unfold: 'افتح الشريط الكامل',
      ideas: 'أفكار للبدء',
    },
    hero: {
      eyebrow: 'نوس · أنظمة رقمية',
      headline: 'نُحدّث الآلة بلغتها، ونكتب للناس بلغتهم.',
      subtext: 'نوس تبني المواقع والتطبيقات وحلول الذكاء الاصطناعي لشركات تريد تقنية قوية من الداخل، وسهلة على من يستخدمها.',
      primary: 'ابدأ مشروعك',
      secondary: 'واتساب',
      location: 'من أي مكان',
      signal: 'نظام حي',
      responsive: 'متفاعل / متجاوب',
      stageWords: [
        { word: 'نوس', caption: '' },
        { word: 'ذكاء', caption: 'الذكاء الاصطناعي' },
        { word: 'تطبيقات', caption: 'تطبيقات iOS وأندرويد' },
        { word: 'منصات', caption: 'منصات ويب مخصصة' },
        { word: 'متاجر', caption: 'التجارة الإلكترونية' },
        { word: 'NOUS', caption: '' },
      ],
      pointerHint: 'حرّك الماوس فوقها',
      tiltHint: 'أمِل جوالك',
      tiltTitle: 'معك من كل زاوية.',
      tiltSub: 'نلتقط أدق التفاصيل.',
      footer: ['استراتيجية', 'ذكاء', 'برمجيات'],
      scroll: 'مرّر للاستكشاف',
    },
    about: {
      title: 'لماذا نوس',
      body: 'معظم البرمجيات تعمل، وقليل منها يُستخدم فعلاً. نحن نبني للحظة التي يفتح فيها شخص حقيقي المنتج ويعرف تماماً ماذا يفعل.',
      note: 'الاستراتيجية والتصميم والهندسة على طاولة واحدة، فما نخطط له هو بالضبط ما يُطلق.',
    },
    capabilities: {
      label: '[ ما نبنيه ]',
      title: 'ما نبنيه',
      subtitle: 'ست حِرَف، وفريق واحد. اختر ما تحتاجه، أو دعها تعمل معاً.',
      business: 'منظور الأعمال',
      engineering: 'المنظور التقني',
      explore: 'اضغط على الخدمة لاستكشافها',
      openService: 'افتح صفحة الخدمة',
    },
    process: {
      title: 'من الفكرة إلى الأثر',
      subtitle: 'أربع خطوات واضحة. بلا مفاجآت، وبلا وقت ضائع.',
      engagementTitle: 'طرق العمل معنا',
      steps: [
        { label: 'الفكرة', heading: 'أخبرنا عمّا تريد بناءه', body: 'أرسل موجز مشروعك أو تواصل معنا عبر واتساب. نطرح الأسئلة الصحيحة منذ البداية.' },
        { label: 'النطاق', heading: 'نحدّد النطاق معاً', body: 'خلال 24 ساعة نرسل عرضاً واضحاً يشمل المخرجات والجدول الزمني والتكلفة.' },
        { label: 'البناء', heading: 'نصمم ونطوّر', body: 'يعمل فريقنا الخبير ضمن مراحل مركّزة مع نسخ تجريبية حية تُظهر التقدم الحقيقي.' },
        { label: 'الإطلاق', heading: 'نطلق وندعم', body: 'نتولى النشر واختبارات الأداء ودعم ما بعد الإطلاق ليبقى المنتج موثوقاً.' },
      ],
      engagements: [
        { type: 'مشروع محدد النطاق', description: 'موجز واضح، تكلفة متفق عليها، ومخرجات محددة. مناسب للمنتجات الجديدة وإعادة التصميم.' },
        { type: 'تعاون مستمر', description: 'ساعات شهرية مخصصة للتطوير والتصميم والصيانة المستمرة.' },
        { type: 'استشارة ذكاء اصطناعي', description: 'تقييم مركز للجاهزية وبناء معمارية الحل قبل بدء التطوير.' },
      ],
    },
    works: { label: '[ أعمال مختارة ]', title: 'أعمال مختارة', empty: 'مشاريع جديدة قريباً' },
    testimonials: {
      title: 'بكلماتهم',
      items: [
        { quote: 'قدّمت نوس متجرنا على شوبيفاي خلال ستة أسابيع، وكانت تجربة العربية واتجاه RTL متقنة منذ اليوم الأول.', author: 'المؤسِّسة', role: 'ستيتشد', initials: 'س' },
        { quote: 'احتجنا منصة تعكس جودة تجربتنا في المتجر، وفهم فريق نوس ذلك فوراً. النتيجة موقع يكسب ثقة عملائنا.', author: 'المديرة', role: 'إيليت كولكشنز', initials: 'إ' },
        { quote: 'بنى فريق نوس نظام إدارة محتوى تبنّاه فريقنا غير التقني من اليوم الأول، ويعمل الموقع بسلاسة على الجوال.', author: 'المدير الإبداعي', role: 'الحاسة السابعة', initials: 'ح' },
      ],
    },
    faq: {
      label: 'تعرّف علينا',
      title: 'أسئلتك، بإجابات واضحة',
      items: [
        { q: 'ماذا تقدم نوس؟', a: 'نوس استوديو تقني يصمم ويبني أنظمة الذكاء الاصطناعي، والمنصات الرقمية، وتطبيقات الجوال، والمتاجر الإلكترونية، والبنية السحابية.' },
        { q: 'هل تعملون مع عملاء من أي مكان؟', a: 'نعم. نعمل عن بُعد مع المؤسسين والفرق أينما كانوا، بتحديثات واضحة تناسب توقيتهم.' },
        { q: 'ما التقنيات التي تستخدمها نوس؟', a: 'نعمل مع React وNext.js وNode.js وPython وGo وتقنيات الجوال وشوبيفاي وAWS وGCP وأطر الذكاء الاصطناعي الحديثة.' },
        { q: 'متى ترد نوس على الاستفسارات؟', a: 'نرد على جميع استفسارات المشاريع خلال 24 ساعة، ويمكن التواصل معنا مباشرة عبر واتساب.' },
        { q: 'هل تبني نوس منتجات عربية وإنجليزية؟', a: 'نعم. نبني المنتجات ثنائية اللغة بدعم عربي أصيل واتجاه RTL منذ بداية التصميم.' },
      ],
    },
    contact: {
      aria: 'ابدأ مشروعاً',
      titleTop: 'عندك فكرة؟',
      titleBottom: 'دعنا نمنحها عقلاً.',
      body: 'أخبرنا عمّا تريد بناءه، وسنرد عليك خلال 24 ساعة.',
      cta: 'ابدأ مشروعك',
    },
  },
}

export function getDictionary(locale: Locale) {
  return dictionaries[locale]
}
