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
    origin: string
    originHighlight: string
    replay: string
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
      origin: "Anaxagoras said nous, the mind, put the chaos of the universe in order. We'll start with your project.",
      originHighlight: 'nous',
      replay: 'Play the animation again',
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
      storyLabel: 'امتحاننا الأول كان أوروبا',
      storySub: 'من عمّان إلى الدوحة',
      workSub: 'ما خرج إلى الناس',
      processSub: 'كيف نشتغل معك',
      faqSub: 'الأسعار والمدد',
      whatsappSub: 'كلّم إنساناً الآن',
      home: 'NOUS، العودة إلى الأعلى',
      here: 'أنت في',
      unfold: 'افتح الشريط الكامل',
      ideas: 'أفكار للبدء',
    },
    hero: {
      eyebrow: 'نوس · أنظمة رقمية',
      headline: 'نُحدّث الآلة بلغتها، ونكتب للناس بلغتهم.',
      subtext: 'مواقع وتطبيقات وذكاء اصطناعي من نوس: محرّكها متين، واستعمالها سهل من أول لمسة.',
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
      origin: 'قال أناكساغوراس إن العقل، «نُوس»، رتّب فوضى الكون. نحن نبدأ بمشروعك.',
      originHighlight: '«نُوس»',
      replay: 'أعد تشغيل الحركة',
      body: 'برمجيات كثيرة تعمل، ونادرٌ منها ما يُستخدم فعلاً. ونحن نبني لتلك اللحظة: يفتح إنسان حقيقي المنتج، فيعرف خطوته التالية دون أن يسأل.',
      note: 'من يخطّط ومن يصمّم ومن يبرمج على طاولة واحدة، فلا يضيع شيء في الطريق من الفكرة إلى الإطلاق.',
    },
    capabilities: {
      label: '[ ما نبنيه ]',
      title: 'ما نبنيه',
      subtitle: 'ست حِرَف تحت سقف واحد. خذ ما يلزمك، أو اجمعها كلها.',
      business: 'بلغة الأعمال',
      engineering: 'بلغة التقنية',
      explore: 'اضغط على الخدمة لاستكشافها',
      openService: 'افتح صفحة الخدمة',
    },
    process: {
      title: 'من الفكرة إلى الأثر',
      subtitle: 'أربع خطوات على المكشوف. لا مفاجآت، ولا وقت يضيع.',
      engagementTitle: 'طرق العمل معنا',
      steps: [
        { label: 'الفكرة', heading: 'احكِ لنا الفكرة', body: 'أرسل موجز مشروعك أو راسلنا على واتساب، ونبدأ من أول رسالة بالأسئلة التي تهمّ.' },
        { label: 'النطاق', heading: 'نرسم الحدود معاً', body: 'خلال 24 ساعة يصلك عرض واضح: ماذا ستستلم، ومتى، وبكم.' },
        { label: 'البناء', heading: 'نصمّم ونبني', body: 'نمضي على مراحل مركّزة، وبين يديك نسخة حيّة ترى فيها التقدم بعينك.' },
        { label: 'الإطلاق', heading: 'نطلق ونبقى', body: 'ننشر ونختبر الأداء، ولا نختفي بعد الإطلاق، ليبقى منتجك محلّ ثقة.' },
      ],
      engagements: [
        { type: 'مشروع بحدود واضحة', description: 'موجز واضح، وتكلفة متفق عليها، ومخرجات معلومة. الأنسب لمنتج جديد أو إعادة تصميم.' },
        { type: 'تعاون مستمر', description: 'ساعات شهرية محجوزة لك: تطوير وتصميم وعناية مستمرة.' },
        { type: 'استشارة ذكاء اصطناعي', description: 'قبل أول سطر برمجي: نقيس جاهزيتك ونرسم معمارية الحل.' },
      ],
    },
    works: { label: '[ أعمال مختارة ]', title: 'أعمال مختارة', empty: 'الجديد في الطريق' },
    testimonials: {
      title: 'بكلماتهم',
      items: [
        { quote: 'قدّمت نوس متجرنا على شوبيفاي خلال ستة أسابيع، وكانت تجربة العربية واتجاه RTL متقنة منذ اليوم الأول.', author: 'المؤسِّسة', role: 'ستيتشد', initials: 'س' },
        { quote: 'احتجنا منصة تعكس جودة تجربتنا في المتجر، وفهم فريق نوس ذلك فوراً. النتيجة موقع يكسب ثقة عملائنا.', author: 'المديرة', role: 'إيليت كولكشن', initials: 'إ' },
        { quote: 'بنى فريق نوس نظام إدارة محتوى تبنّاه فريقنا غير التقني من اليوم الأول، ويعمل الموقع بسلاسة على الجوال.', author: 'المدير الإبداعي', role: 'الحاسة السابعة', initials: 'ح' },
      ],
    },
    faq: {
      label: 'تعرّف علينا',
      title: 'أسئلتك، وأجوبتنا بلا لفّ',
      items: [
        { q: 'ماذا تقدم نوس؟', a: 'نوس استوديو تقني يحوّل الأفكار إلى منتجات: أنظمة ذكاء اصطناعي، ومنصات رقمية، وتطبيقات جوال، ومتاجر إلكترونية، وبنية سحابية.' },
        { q: 'هل تعملون مع عملاء من أي مكان؟', a: 'أكيد. المسافة لا تعنينا: نعمل عن بُعد مع المؤسسين والفرق أينما كانوا، بتحديثات واضحة على توقيتهم.' },
        { q: 'ما التقنيات التي تستخدمها نوس؟', a: 'نعمل مع React وNext.js وNode.js وPython وGo وتقنيات الجوال وشوبيفاي وAWS وGCP وأطر الذكاء الاصطناعي الحديثة.' },
        { q: 'متى ترد نوس على الاستفسارات؟', a: 'ابعث عن مشروعك، ويصلك ردّنا خلال 24 ساعة. ومستعجل؟ واتساب أقرب طريق.' },
        { q: 'هل تبني نوس منتجات عربية وإنجليزية؟', a: 'نعم، والعربية عندنا ليست ترجمة تُضاف في الآخر: نصمّم لها ولاتجاه RTL من أول رسمة.' },
      ],
    },
    contact: {
      aria: 'ابدأ مشروعاً',
      titleTop: 'عندك فكرة؟',
      titleBottom: 'دعنا نمنحها عقلاً.',
      body: 'احكِ لنا ما تريد بناءه، وردّنا يصلك خلال 24 ساعة.',
      cta: 'ابدأ مشروعك',
    },
  },
}

export function getDictionary(locale: Locale) {
  return dictionaries[locale]
}
