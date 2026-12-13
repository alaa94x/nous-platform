// Case-study data layer. Reads the /work/[slug] content from the `projects`
// table (see migration 009) and maps a DB row to the shape CaseStudyPage
// renders. A seed of the three launch case studies is kept here so the pages
// still render if the migration has not been applied yet or Supabase is
// unreachable — the same seed-fallback pattern used elsewhere in the app.

export interface ResultMetric {
  metric: string
  value:  string
  note:   string
}

export interface CaseStudyProject {
  name:        string
  nameAr:      string
  tagline:     string
  taglineAr:   string
  year:        string
  tags:        string[]
  externalUrl: string | null
  /** Where the work was delivered from, for work done before the Doha office. */
  location?:   string | null
  locationAr?: string | null
  services:    string[]
  servicesAr:  string[]
  overview:    string
  overviewAr:  string
  challenge:   string
  challengeAr: string
  solution:    string
  solutionAr:  string
  results:     ResultMetric[]
  resultsAr:   ResultMetric[]
  tech:        string[]
  imageUrl:    string | null
}

// ── Seed fallback (mirrors the original hardcoded pages) ──────────────────────

const SEED: Record<string, CaseStudyProject> = {
  'stitched': {
    name: 'Stitched',
    nameAr: 'ستيتشد',
    tagline: 'A Shopify store for a Doha abaya label.',
    taglineAr: 'متجر Shopify لعلامة عبايات من الدوحة.',
    year: '2024',
    tags: ['E-Commerce', 'Shopify', 'Fashion'],
    externalUrl: 'https://stitched.qa',
    services: ['E-Commerce Solutions', 'Design & Motion'],
    servicesAr: ['حلول التجارة الإلكترونية', 'التصميم والحركة'],
    overview:
      'Stitched is a Doha label making modest abayas and kaftans, released in seasonal edits for Ramadan, Eid and winter. Nous designed and built its online store on Shopify.',
    overviewAr: 'ستيتشد علامة من الدوحة تصمم العبايات والقفاطين المحتشمة، وتطرحها في مجموعات موسمية لرمضان والعيد والشتاء. صممت نوس وبنت متجرها الإلكتروني على Shopify.',
    challenge:
      'The label sells in drops, so the store had to make each new edit easy to launch and easy to shop, with prices and checkout in Qatari riyals and a way to keep customers coming back between seasons.',
    challengeAr: 'تطرح العلامة قطعها على دفعات، فكان على المتجر أن يجعل إطلاق كل مجموعة جديدة وتصفحها سهلاً، مع أسعار ودفع بالريال القطري، وطريقة تُبقي العملاء على تواصل بين موسم وآخر.',
    solution:
      'We built the store on Shopify with collections for each seasonal edit, so the team can add pieces and launch a new edit without a developer. Prices and checkout are in QAR, and an email signup keeps customers updated on new arrivals.',
    solutionAr: 'بنينا المتجر على Shopify مع مجموعة لكل موسم، ليضيف الفريق القطع ويطلق المجموعات الجديدة دون الحاجة إلى مطوّر. الأسعار والدفع بالريال القطري، ونموذج الاشتراك بالبريد يُبقي العملاء على اطلاع بكل جديد.',
    results: [
      { metric: 'Local checkout', value: 'QAR', note: 'prices and payment in riyals' },
      { metric: 'Edits', value: 'Seasonal', note: 'Ramadan, Eid and winter drops' },
      { metric: 'Platform', value: 'Shopify', note: 'run by the team, no developer needed' },
    ],
    resultsAr: [
      { metric: 'دفع محلي', value: 'ريال قطري', note: 'الأسعار والدفع بالريال' },
      { metric: 'المجموعات', value: 'موسمية', note: 'رمضان والعيد والشتاء' },
      { metric: 'المنصة', value: 'Shopify', note: 'يديرها الفريق دون مطوّر' },
    ],
    tech: ['Shopify', 'Figma'],
    imageUrl: null,
  },
  'elite-collections': {
    name: 'Elite Collection',
    nameAr: 'إيليت كولكشن',
    tagline: 'Qatari footwear, crafted in Italy.',
    taglineAr: 'أحذية قطرية، مصنوعة في إيطاليا.',
    year: '2024',
    tags: ['Footwear', 'Bilingual', 'Web App'],
    externalUrl: 'https://elitecollections.qa',
    services: ['Full-Stack Engineering', 'Design & Motion'],
    servicesAr: ['هندسة البرمجيات المتكاملة', 'التصميم والحركة'],
    overview:
      'Elite Collection is a Qatari footwear brand founded in 2018. Its shoes are designed in Qatar and crafted in Italy, and sold from two stores, at The Pearl and in Al Rayyan. Nous designed and built its website.',
    overviewAr: 'إيليت كولكشن علامة أحذية قطرية تأسست عام 2018. تُصمَّم أحذيتها في قطر وتُصنع في إيطاليا، وتُباع في فرعين: اللؤلؤة والريان. صممت نوس وبنت موقعها الإلكتروني.',
    challenge:
      'The brand needed a site that carries the feel of its stores, works fully in Arabic and English, and gets visitors the practical answers they need: sizing, care, and how to reach the right branch.',
    challengeAr: 'احتاجت العلامة موقعاً ينقل إحساس متاجرها، ويعمل بالكامل بالعربية والإنجليزية، ويعطي الزائر ما يحتاجه فعلاً: المقاسات، والعناية بالحذاء، والوصول إلى الفرع المناسب.',
    solution:
      'We built a custom Angular web app with complete Arabic and English versions, size and care guides, and a contact page that lists both stores with opening hours, maps, call and WhatsApp.',
    solutionAr: 'بنينا تطبيق ويب مخصصاً بـ Angular بنسختين كاملتين عربية وإنجليزية، مع دليل للمقاسات ودليل للعناية، وصفحة تواصل تعرض الفرعين مع مواعيد العمل والخرائط والاتصال والواتساب.',
    results: [
      { metric: 'Languages', value: '2', note: 'complete Arabic and English' },
      { metric: 'Stores', value: '2', note: 'The Pearl and Al Rayyan' },
      { metric: 'Build', value: 'Custom', note: 'Angular web app' },
    ],
    resultsAr: [
      { metric: 'اللغات', value: '٢', note: 'عربية وإنجليزية كاملتان' },
      { metric: 'الفروع', value: '٢', note: 'اللؤلؤة والريان' },
      { metric: 'البناء', value: 'مخصص', note: 'تطبيق ويب بـ Angular' },
    ],
    tech: ['Angular', 'Figma'],
    imageUrl: null,
  },
  'the-seventh-sense': {
    name: 'The Seventh Sense',
    nameAr: 'الحاسة السابعة',
    tagline: 'A bilingual Shopify store for a Qatari organic body care brand.',
    taglineAr: 'متجر Shopify بالعربية والإنجليزية لعلامة قطرية للعناية الطبيعية بالجسم.',
    year: '2026',
    tags: ['Wellness', 'Shopify', 'Bilingual'],
    externalUrl: 'https://the-seventhsense.com',
    services: ['E-Commerce Solutions', 'Design & Motion'],
    servicesAr: ['حلول التجارة الإلكترونية', 'التصميم والحركة'],
    overview:
      "The Seventh Sense is a Qatari organic and natural body care brand, developed in Qatar and made in the UK. Its range of body oil, body mist, body scrub and a travel bundle is sold online in Qatar. Nous designed and built the brand's online store on Shopify, in English and Arabic.",
    overviewAr: 'الحاسة السابعة علامة قطرية للعناية الطبيعية والعضوية بالجسم، تُطوَّر منتجاتها في قطر وتُصنع في المملكة المتحدة. تضم مجموعتها زيت الجسم ورذاذ الجسم ومقشر الجسم ومجموعة سفر، وتُباع أونلاين داخل قطر. صممت نوس وبنت متجر العلامة على Shopify باللغتين العربية والإنجليزية.',
    challenge:
      'The brand sells a calm, ritual-led idea of self-care, so the store had to feel unhurried while still making buying easy. It also had to read naturally in Arabic as well as English, show prices in Qatari riyals, and let the team update products and pages on its own.',
    challengeAr: 'تقوم العلامة على فكرة العناية الهادئة كطقس يومي، فكان على المتجر أن يعكس هذا الهدوء وأن يبقى الشراء منه سهلاً. وكان لازماً أن يُقرأ بالعربية بشكل طبيعي كما بالإنجليزية، وأن تظهر الأسعار بالريال القطري، وأن يتمكن الفريق من تحديث المنتجات والصفحات بنفسه.',
    solution:
      "We built a custom Shopify theme with a soft, editorial layout: long-form brand copy, product cards with size and price, and a featured bundle on the home page. The whole store runs in English and Arabic with a right-to-left layout, checkout is in QAR, an Our Story page lays out the brand's timeline, and a newsletter signup grows its mailing list. Everything is managed from Shopify's admin.",
    solutionAr: 'بنينا قالب Shopify مخصصاً بتصميم هادئ ومريح للقراءة: نصوص تحكي قصة العلامة، وبطاقات منتجات تعرض الحجم والسعر، ومساحة بارزة لمجموعة السفر في الصفحة الرئيسية. يعمل المتجر كاملاً بالعربية والإنجليزية مع اتجاه من اليمين إلى اليسار، والدفع بالريال القطري، وصفحة «قصتنا» تعرض مسيرة العلامة، ونموذج اشتراك بالنشرة البريدية. ويُدار كل شيء من لوحة تحكم Shopify.',
    results: [
      { metric: 'Full store', value: 'AR + EN', note: 'right-to-left Arabic layout' },
      { metric: 'Local checkout', value: 'QAR', note: 'prices and payment in riyals' },
      { metric: 'Self-managed', value: 'Shopify', note: 'team updates products and pages' },
    ],
    resultsAr: [
      { metric: 'متجر كامل', value: 'عربي + إنجليزي', note: 'واجهة عربية من اليمين لليسار' },
      { metric: 'دفع محلي', value: 'ريال قطري', note: 'الأسعار والدفع بالريال' },
      { metric: 'إدارة ذاتية', value: 'Shopify', note: 'الفريق يحدّث المنتجات والصفحات' },
    ],
    tech: ['Shopify', 'Liquid', 'Figma'],
    imageUrl: null,
  },
  // ── Work our team delivered from Amman, before the Doha office (2026) ──
  'stepler': {
    name: 'Stepler',
    nameAr: 'ستيبلر',
    tagline: 'A walking app that turns steps into rewards.',
    taglineAr: 'تطبيق يحوّل خطوات المشي إلى مكافآت.',
    year: '2020',
    tags: ['Health', 'Mobile App', 'Rewards'],
    externalUrl: 'https://www.steplerapp.com',
    location: 'Built from Amman for a client in Norway',
    locationAr: 'نُفّذ من عمّان لعميل في النرويج',
    services: ['Mobile Development', 'Full-Stack Engineering'],
    servicesAr: ['تطوير تطبيقات الجوال', 'هندسة البرمجيات المتكاملة'],
    overview:
      'Stepler turns everyday walking into rewards. Steps become points and diamonds that users spend on brand offers, gift cards and cash-out, and millions of people across several countries walk with it. Our team in Amman worked on the product engineering behind it.',
    overviewAr: 'ستيبلر تطبيق يحوّل المشي اليومي إلى مكافآت. تتحول الخطوات إلى نقاط وألماس يستبدلها المستخدم بعروض من العلامات التجارية وبطاقات هدايا ومبالغ نقدية، ويمشي معه ملايين الناس في عدة دول. عمل فريقنا في عمّان على الهندسة البرمجية للمنتج.',
    challenge:
      'A rewards app only works if people trust it. Step data has to sync cleanly from the phone\'s health platform, rewards have to feel fair, and the shop has to convert, for a large audience in several markets.',
    challengeAr: 'تطبيق المكافآت لا ينجح إلا إذا وثق به الناس. يجب أن تُنقل بيانات الخطوات بدقة من منصة الصحة في الهاتف، وأن تبدو المكافآت عادلة، وأن يبيع المتجر فعلاً، لجمهور كبير في عدة أسواق.',
    solution:
      'We worked across the full loop, from step tracking to rewards: reliable health-data integrations, engagement features such as challenges, leaderboards and reports, and the polish expected from a well-rated app on the App Store and Google Play.',
    solutionAr: 'عملنا على الدورة كاملة، من تتبّع الخطوات إلى المكافآت: ربط موثوق ببيانات الصحة، وميزات تفاعل مثل التحديات ولوحات المتصدرين والتقارير، والإتقان الذي يتوقعه المستخدم من تطبيق عالي التقييم على App Store وGoogle Play.',
    results: [
      { metric: 'Users', value: 'Millions', note: 'walkers in several countries' },
      { metric: 'The loop', value: 'Steps to rewards', note: 'points, offers and cash-out' },
      { metric: 'Engagement', value: 'Built in', note: 'challenges, leaderboards, reports' },
    ],
    resultsAr: [
      { metric: 'المستخدمون', value: 'الملايين', note: 'في عدة دول' },
      { metric: 'الدورة', value: 'من الخطوة إلى المكافأة', note: 'نقاط وعروض ومبالغ نقدية' },
      { metric: 'التفاعل', value: 'مدمج', note: 'تحديات ولوحات متصدرين وتقارير' },
    ],
    tech: [],
    imageUrl: '/work/stepler.jpg',
  },
  'curecurve': {
    name: 'CureCurve Medical AI',
    nameAr: 'كيوركيرف',
    tagline: 'Software for AI-driven, personalised medical care.',
    taglineAr: 'برمجيات لرعاية طبية شخصية يقودها الذكاء الاصطناعي.',
    year: '2021',
    tags: ['Health', 'AI', 'Medical'],
    externalUrl: 'https://curecurve.de',
    location: 'Built from Amman for a client in Germany',
    locationAr: 'نُفّذ من عمّان لعميل في ألمانيا',
    services: ['Artificial Intelligence', 'Full-Stack Engineering'],
    servicesAr: ['الذكاء الاصطناعي', 'هندسة البرمجيات المتكاملة'],
    overview:
      'CureCurve is a German medical AI company that connects technology with clinical know-how for patients, doctors and life-science partners. Our team in Amman contributed engineering to its digital health products, including personalised care pathways such as eLina for cardiac patients.',
    overviewAr: 'كيوركيرف شركة ألمانية للذكاء الاصطناعي الطبي، تجمع التقنية مع الخبرة السريرية لخدمة المرضى والأطباء وشركاء علوم الحياة. ساهم فريقنا في عمّان في هندسة منتجاتها الصحية الرقمية، ومنها مسارات رعاية شخصية مثل eLina لمرضى القلب.',
    challenge:
      'Medical software has to be clear and trustworthy. Ambitious AI only matters if doctors and patients can actually use the tools every day.',
    challengeAr: 'البرمجيات الطبية يجب أن تكون واضحة وموثوقة. ولا قيمة لطموح الذكاء الاصطناعي إذا لم يستطع الأطباء والمرضى استخدام الأدوات كل يوم.',
    solution:
      'We worked on the product screens that make personalised care pathways approachable, for patients, for medical professionals and for institutional partners, turning research ambition into interfaces people can use.',
    solutionAr: 'عملنا على واجهات المنتج التي تجعل مسارات الرعاية الشخصية سهلة الفهم، للمرضى وللكوادر الطبية وللمؤسسات الشريكة، فتحوّل طموح البحث إلى أدوات يستخدمها الناس فعلاً.',
    results: [
      { metric: 'Users', value: '2 sides', note: 'patients and clinicians' },
      { metric: 'Care', value: 'Personalised', note: 'AI and data-driven pathways' },
      { metric: 'Focus', value: 'Cardiac', note: 'pathways such as eLina' },
    ],
    resultsAr: [
      { metric: 'المستخدمون', value: 'طرفان', note: 'المرضى والأطباء' },
      { metric: 'الرعاية', value: 'شخصية', note: 'مسارات يقودها الذكاء الاصطناعي والبيانات' },
      { metric: 'التركيز', value: 'القلب', note: 'مسارات مثل eLina' },
    ],
    tech: [],
    imageUrl: '/work/curecurve.jpg',
  },
  'fibbl': {
    name: 'Fibbl',
    nameAr: 'فيبل',
    tagline: '3D product views and virtual try-on for online stores.',
    taglineAr: 'عرض المنتجات ثلاثي الأبعاد والتجربة الافتراضية للمتاجر الإلكترونية.',
    year: '2022',
    tags: ['3D', 'AR', 'E-Commerce'],
    externalUrl: 'https://fibbl.com',
    location: 'Built from Amman for a client in Sweden',
    locationAr: 'نُفّذ من عمّان لعميل في السويد',
    services: ['Full-Stack Engineering', 'E-Commerce Solutions'],
    servicesAr: ['هندسة البرمجيات المتكاملة', 'حلول التجارة الإلكترونية'],
    overview:
      'Fibbl gives footwear and accessory brands lifelike 3D versions of their products: viewers, virtual try-on, AR, packshots and product ads, all from a single 3D scan. Our team in Amman worked on the full-stack engineering behind it.',
    overviewAr: 'تقدّم فيبل لعلامات الأحذية والإكسسوارات نسخاً ثلاثية الأبعاد واقعية من منتجاتها: عارض ثلاثي الأبعاد، وتجربة افتراضية، وواقع معزز، وصور منتجات، وإعلانات، كلها من مسح ثلاثي الأبعاد واحد. عمل فريقنا في عمّان على الهندسة البرمجية المتكاملة خلفها.',
    challenge:
      'Shoppers need to feel a product before they buy it online. 3D and AR only pay off when they load fast, track steadily and plug into real stores and ad campaigns, not when they stay as demos.',
    challengeAr: 'يحتاج المتسوق أن يشعر بالمنتج قبل أن يشتريه أونلاين. ولا يحقق العرض ثلاثي الأبعاد والواقع المعزز نتيجة إلا إذا كان سريعاً وثابتاً ومرتبطاً بالمتاجر والحملات الإعلانية الحقيقية، لا مجرد عرض تجريبي.',
    solution:
      'We worked on the distribution layer, so that one true-to-life 3D model powers product pages, try-on, marketing content and dynamic ads. Brands can roll out 3D across markets without rebuilding each channel.',
    solutionAr: 'عملنا على طبقة التوزيع، ليغذّي نموذج ثلاثي الأبعاد واحد صفحات المنتجات والتجربة الافتراضية والمحتوى التسويقي والإعلانات. وهكذا تطلق العلامات العرض ثلاثي الأبعاد في أسواق متعددة دون إعادة بناء كل قناة.',
    results: [
      { metric: 'One asset', value: 'Many uses', note: 'pages, try-on, ads' },
      { metric: 'Try-on', value: 'AR', note: 'less doubt before buying' },
      { metric: 'Reach', value: 'Multi-market', note: 'brands selling across countries' },
    ],
    resultsAr: [
      { metric: 'نموذج واحد', value: 'استخدامات متعددة', note: 'صفحات وتجربة وإعلانات' },
      { metric: 'التجربة', value: 'واقع معزز', note: 'تردد أقل قبل الشراء' },
      { metric: 'الانتشار', value: 'عدة أسواق', note: 'علامات تبيع في عدة دول' },
    ],
    tech: [],
    imageUrl: '/work/fibbl.jpg',
  },
  'technetics': {
    name: 'Technetics Group',
    nameAr: 'تكنيتكس',
    tagline: 'Engineering document and calculation systems for the nuclear industry.',
    taglineAr: 'أنظمة للوثائق الهندسية والحسابات في قطاع الطاقة النووية.',
    year: '2024-2026',
    tags: ['Nuclear', 'Engineering', 'Automation'],
    externalUrl: 'https://technetics.com',
    location: 'Built from Amman for a client in France',
    locationAr: 'نُفّذ من عمّان لعميل في فرنسا',
    services: ['Full-Stack Engineering'],
    servicesAr: ['هندسة البرمجيات المتكاملة'],
    overview:
      'Technetics Group, an Enpro company, designs high-performance seals and critical components for extreme environments, including nuclear, aerospace and semiconductors. For its operations in France, our team in Amman built software for engineering documents and for the calculations behind parts used in nuclear reactors.',
    overviewAr: 'تكنيتكس، إحدى شركات Enpro، تصمم موانع تسرب ومكونات حساسة عالية الأداء لأقسى البيئات، منها الطاقة النووية والطيران وأشباه الموصلات. بنى فريقنا في عمّان لعملياتها في فرنسا برمجيات للوثائق الهندسية ولحسابات القطع المستخدمة في المفاعلات النووية.',
    challenge:
      'In nuclear engineering every document is checked, reviewed and signed, and every calculation has to be exact. The software had to make that process faster without loosening any of it.',
    challengeAr: 'في الهندسة النووية تُفحص كل وثيقة وتُراجع وتُوقَّع، ويجب أن يكون كل حساب دقيقاً. كان على البرمجيات أن تسرّع هذه العملية دون أن تتساهل في أي خطوة منها.',
    solution:
      'We built a system that generates engineering documents and routes them through review and signature, and tools for calculating reactor parts, so engineers spend less time on paperwork and more on the work itself.',
    solutionAr: 'بنينا نظاماً يُنشئ الوثائق الهندسية ويمرّرها عبر المراجعة والتوقيع، وأدوات لحساب قطع المفاعلات، ليقضي المهندسون وقتاً أقل في الأوراق ووقتاً أكثر في العمل نفسه.',
    results: [
      { metric: 'Documents', value: 'Generated', note: 'with review and signature built in' },
      { metric: 'Calculations', value: 'Reactor parts', note: 'where precision is required' },
      { metric: 'Sector', value: 'Nuclear', note: 'France' },
    ],
    resultsAr: [
      { metric: 'الوثائق', value: 'تُنشأ تلقائياً', note: 'مع المراجعة والتوقيع' },
      { metric: 'الحسابات', value: 'قطع المفاعلات', note: 'حيث الدقة شرط' },
      { metric: 'القطاع', value: 'الطاقة النووية', note: 'فرنسا' },
    ],
    tech: [],
    imageUrl: '/work/technetics.jpg',
  },
}

const SEED_SLUGS = Object.keys(SEED)

// ── DB row shape (only the columns we read) ──────────────────────────────────

interface ProjectRow {
  name:          string
  name_ar:       string | null
  tagline:       string | null
  tagline_ar:    string | null
  year:          string | null
  tags:          string[] | null
  external_url:  string | null
  location:      string | null
  location_ar:   string | null
  services:      string[] | null
  services_ar:   string[] | null
  overview:      string | null
  overview_ar:   string | null
  challenge:     string | null
  challenge_ar:  string | null
  solution:      string | null
  solution_ar:   string | null
  results:       ResultMetric[] | null
  results_ar:    ResultMetric[] | null
  tech:          string[] | null
  image_url:     string | null
  slug:          string | null
  is_case_study: boolean | null
}

const PROJECT_COLUMNS =
  'name, name_ar, tagline, tagline_ar, year, tags, external_url, location, location_ar, services, services_ar, overview, overview_ar, challenge, challenge_ar, solution, solution_ar, results, results_ar, tech, image_url, slug, is_case_study'

// Missing Arabic fields fall back to the seed's Arabic copy for the same
// slug before falling back to English.
function mapRow(row: ProjectRow): CaseStudyProject {
  const seed = row.slug ? SEED[row.slug] : undefined
  return {
    name:        row.name,
    nameAr:      row.name_ar ?? seed?.nameAr ?? '',
    tagline:     row.tagline ?? '',
    taglineAr:   row.tagline_ar ?? seed?.taglineAr ?? row.tagline ?? '',
    year:        row.year ?? '',
    tags:        row.tags ?? [],
    externalUrl: row.external_url ?? null,
    location:    row.location ?? seed?.location ?? null,
    locationAr:  row.location_ar ?? seed?.locationAr ?? row.location ?? null,
    services:    row.services ?? [],
    servicesAr:  row.services_ar?.length ? row.services_ar : (seed?.servicesAr ?? row.services ?? []),
    overview:    row.overview ?? '',
    overviewAr:  row.overview_ar ?? seed?.overviewAr ?? row.overview ?? '',
    challenge:   row.challenge ?? '',
    challengeAr: row.challenge_ar ?? seed?.challengeAr ?? row.challenge ?? '',
    solution:    row.solution ?? '',
    solutionAr:  row.solution_ar ?? seed?.solutionAr ?? row.solution ?? '',
    results:     Array.isArray(row.results) ? row.results : [],
    resultsAr:   Array.isArray(row.results_ar) && row.results_ar.length ? row.results_ar : (seed?.resultsAr ?? (Array.isArray(row.results) ? row.results : [])),
    tech:        row.tech ?? [],
    imageUrl:    row.image_url ?? null,
  }
}

function getClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key || url.includes('your-project')) return null
  return { url, key }
}

async function withTimeout<T>(p: PromiseLike<T>, ms = 4000): Promise<T> {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Supabase request timed out')), ms),
  )
  return Promise.race([p, timeout])
}

// Returns the case study for a slug, DB first, seed fallback. null = 404.
export async function getCaseStudy(slug: string): Promise<CaseStudyProject | null> {
  const creds = getClient()
  if (creds) {
    try {
      const { createClient } = await import('@supabase/supabase-js')
      const supabase = createClient(creds.url, creds.key, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
      const { data } = await withTimeout(
        supabase
          .from('projects')
          .select(PROJECT_COLUMNS)
          .eq('slug', slug)
          .eq('is_case_study', true)
          .eq('active', true)
          .maybeSingle(),
      )
      // Only trust the DB row if it actually carries case-study content.
      if (data && (data as ProjectRow).overview) return mapRow(data as ProjectRow)
    } catch {
      /* fall through to seed */
    }
  }
  return SEED[slug] ?? null
}

// All case-study slugs (DB ∪ seed) for generateStaticParams / sitemap.
export async function getCaseStudySlugs(): Promise<string[]> {
  const creds = getClient()
  if (creds) {
    try {
      const { createClient } = await import('@supabase/supabase-js')
      const supabase = createClient(creds.url, creds.key, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
      const { data } = await withTimeout(
        supabase
          .from('projects')
          .select('slug')
          .eq('is_case_study', true)
          .eq('active', true)
          .not('slug', 'is', null),
      )
      const dbSlugs = ((data as { slug: string | null }[] | null) ?? [])
        .map(r => r.slug)
        .filter((s): s is string => Boolean(s))
      if (dbSlugs.length > 0) return Array.from(new Set([...dbSlugs, ...SEED_SLUGS]))
    } catch {
      /* fall through to seed */
    }
  }
  return SEED_SLUGS
}

// Every active case study with its slug, in slug order. Used for "related
// work" on service pages and "next project" on case study pages.
export async function getCaseStudies(): Promise<Array<{ slug: string; project: CaseStudyProject }>> {
  const slugs = await getCaseStudySlugs()
  const rows = await Promise.all(slugs.map(async slug => ({ slug, project: await getCaseStudy(slug) })))
  return rows.filter((row): row is { slug: string; project: CaseStudyProject } => row.project !== null)
}
