-- ============================================================
-- Migration 023: Project location, and the work our team delivered from Amman
-- Run in: Supabase Dashboard, SQL Editor, New Query
--
-- 1. Adds location / location_ar to projects. A case study with a location
--    shows it under the tagline ("Built from Amman for a client in Norway")
--    and titles its solution "Our part" instead of "What we built".
-- 2. Adds the four projects our team delivered from Amman before the Doha
--    office opened in 2026. Text mirrors the seed in
--    apps/web/src/lib/case-studies.ts. Tech is left empty on purpose, so the
--    "Built with" block stays hidden until real stacks are confirmed.
--
-- Safe to re-run: columns use IF NOT EXISTS, rows skip existing slugs.
-- Run this BEFORE saving any project in the admin, which now writes these
-- columns.
-- ============================================================

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS location    TEXT,
  ADD COLUMN IF NOT EXISTS location_ar TEXT;

COMMENT ON COLUMN public.projects.location IS
  'Where the work was delivered from, for work done outside the Doha office. Shown on the case study page.';

INSERT INTO public.projects (
  name, name_ar, slug, is_case_study, year, tags,
  description, description_ar,
  tagline, tagline_ar,
  location, location_ar,
  url, external_url, image_url,
  services, services_ar,
  overview, overview_ar, challenge, challenge_ar, solution, solution_ar,
  results, results_ar,
  tech, sort_order, active
)
VALUES
  (
    $q$Stepler$q$, $q$ستيبلر$q$, $q$stepler$q$, true, $q$2020$q$, ARRAY[$q$Health$q$, $q$Mobile App$q$, $q$Rewards$q$]::text[],
    $q$A walking app that turns steps into rewards.$q$, $q$تطبيق يحوّل خطوات المشي إلى مكافآت.$q$,
    $q$A walking app that turns steps into rewards.$q$, $q$تطبيق يحوّل خطوات المشي إلى مكافآت.$q$,
    $q$Built from Amman for a client in Norway$q$, $q$نُفّذ من عمّان لعميل في النرويج$q$,
    $q$https://www.steplerapp.com$q$, $q$https://www.steplerapp.com$q$, $q$/work/stepler.jpg$q$,
    ARRAY[$q$Mobile Development$q$, $q$Full-Stack Engineering$q$]::text[], ARRAY[$q$تطوير تطبيقات الجوال$q$, $q$هندسة البرمجيات المتكاملة$q$]::text[],
    $q$Stepler turns everyday walking into rewards. Steps become points and diamonds that users spend on brand offers, gift cards and cash-out, and millions of people across several countries walk with it. Our team in Amman worked on the product engineering behind it.$q$,
    $q$ستيبلر تطبيق يحوّل المشي اليومي إلى مكافآت. تتحول الخطوات إلى نقاط وألماس يستبدلها المستخدم بعروض من العلامات التجارية وبطاقات هدايا ومبالغ نقدية، ويمشي معه ملايين الناس في عدة دول. عمل فريقنا في عمّان على الهندسة البرمجية للمنتج.$q$,
    $q$A rewards app only works if people trust it. Step data has to sync cleanly from the phone's health platform, rewards have to feel fair, and the shop has to convert, for a large audience in several markets.$q$,
    $q$تطبيق المكافآت لا ينجح إلا إذا وثق به الناس. يجب أن تُنقل بيانات الخطوات بدقة من منصة الصحة في الهاتف، وأن تبدو المكافآت عادلة، وأن يبيع المتجر فعلاً، لجمهور كبير في عدة أسواق.$q$,
    $q$We worked across the full loop, from step tracking to rewards: reliable health-data integrations, engagement features such as challenges, leaderboards and reports, and the polish expected from a well-rated app on the App Store and Google Play.$q$,
    $q$عملنا على الدورة كاملة، من تتبّع الخطوات إلى المكافآت: ربط موثوق ببيانات الصحة، وميزات تفاعل مثل التحديات ولوحات المتصدرين والتقارير، والإتقان الذي يتوقعه المستخدم من تطبيق عالي التقييم على App Store وGoogle Play.$q$,
    $q$[{"metric":"Users","value":"Millions","note":"walkers in several countries"},{"metric":"The loop","value":"Steps to rewards","note":"points, offers and cash-out"},{"metric":"Engagement","value":"Built in","note":"challenges, leaderboards, reports"}]$q$::jsonb,
    $q$[{"metric":"المستخدمون","value":"الملايين","note":"في عدة دول"},{"metric":"الدورة","value":"من الخطوة إلى المكافأة","note":"نقاط وعروض ومبالغ نقدية"},{"metric":"التفاعل","value":"مدمج","note":"تحديات ولوحات متصدرين وتقارير"}]$q$::jsonb,
    '{}', 10, true
  ),
  (
    $q$CureCurve Medical AI$q$, $q$كيوركيرف$q$, $q$curecurve$q$, true, $q$2021$q$, ARRAY[$q$Health$q$, $q$AI$q$, $q$Medical$q$]::text[],
    $q$Software for AI-driven, personalised medical care.$q$, $q$برمجيات لرعاية طبية شخصية يقودها الذكاء الاصطناعي.$q$,
    $q$Software for AI-driven, personalised medical care.$q$, $q$برمجيات لرعاية طبية شخصية يقودها الذكاء الاصطناعي.$q$,
    $q$Built from Amman for a client in Germany$q$, $q$نُفّذ من عمّان لعميل في ألمانيا$q$,
    $q$https://curecurve.de$q$, $q$https://curecurve.de$q$, $q$/work/curecurve.jpg$q$,
    ARRAY[$q$Artificial Intelligence$q$, $q$Full-Stack Engineering$q$]::text[], ARRAY[$q$الذكاء الاصطناعي$q$, $q$هندسة البرمجيات المتكاملة$q$]::text[],
    $q$CureCurve is a German medical AI company that connects technology with clinical know-how for patients, doctors and life-science partners. Our team in Amman contributed engineering to its digital health products, including personalised care pathways such as eLina for cardiac patients.$q$,
    $q$كيوركيرف شركة ألمانية للذكاء الاصطناعي الطبي، تجمع التقنية مع الخبرة السريرية لخدمة المرضى والأطباء وشركاء علوم الحياة. ساهم فريقنا في عمّان في هندسة منتجاتها الصحية الرقمية، ومنها مسارات رعاية شخصية مثل eLina لمرضى القلب.$q$,
    $q$Medical software has to be clear and trustworthy. Ambitious AI only matters if doctors and patients can actually use the tools every day.$q$,
    $q$البرمجيات الطبية يجب أن تكون واضحة وموثوقة. ولا قيمة لطموح الذكاء الاصطناعي إذا لم يستطع الأطباء والمرضى استخدام الأدوات كل يوم.$q$,
    $q$We worked on the product screens that make personalised care pathways approachable, for patients, for medical professionals and for institutional partners, turning research ambition into interfaces people can use.$q$,
    $q$عملنا على واجهات المنتج التي تجعل مسارات الرعاية الشخصية سهلة الفهم، للمرضى وللكوادر الطبية وللمؤسسات الشريكة، فتحوّل طموح البحث إلى أدوات يستخدمها الناس فعلاً.$q$,
    $q$[{"metric":"Users","value":"2 sides","note":"patients and clinicians"},{"metric":"Care","value":"Personalised","note":"AI and data-driven pathways"},{"metric":"Focus","value":"Cardiac","note":"pathways such as eLina"}]$q$::jsonb,
    $q$[{"metric":"المستخدمون","value":"طرفان","note":"المرضى والأطباء"},{"metric":"الرعاية","value":"شخصية","note":"مسارات يقودها الذكاء الاصطناعي والبيانات"},{"metric":"التركيز","value":"القلب","note":"مسارات مثل eLina"}]$q$::jsonb,
    '{}', 11, true
  ),
  (
    $q$Fibbl$q$, $q$فيبل$q$, $q$fibbl$q$, true, $q$2022$q$, ARRAY[$q$3D$q$, $q$AR$q$, $q$E-Commerce$q$]::text[],
    $q$3D product views and virtual try-on for online stores.$q$, $q$عرض المنتجات ثلاثي الأبعاد والتجربة الافتراضية للمتاجر الإلكترونية.$q$,
    $q$3D product views and virtual try-on for online stores.$q$, $q$عرض المنتجات ثلاثي الأبعاد والتجربة الافتراضية للمتاجر الإلكترونية.$q$,
    $q$Built from Amman for a client in Sweden$q$, $q$نُفّذ من عمّان لعميل في السويد$q$,
    $q$https://fibbl.com$q$, $q$https://fibbl.com$q$, $q$/work/fibbl.jpg$q$,
    ARRAY[$q$Full-Stack Engineering$q$, $q$E-Commerce Solutions$q$]::text[], ARRAY[$q$هندسة البرمجيات المتكاملة$q$, $q$حلول التجارة الإلكترونية$q$]::text[],
    $q$Fibbl gives footwear and accessory brands lifelike 3D versions of their products: viewers, virtual try-on, AR, packshots and product ads, all from a single 3D scan. Our team in Amman worked on the full-stack engineering behind it.$q$,
    $q$تقدّم فيبل لعلامات الأحذية والإكسسوارات نسخاً ثلاثية الأبعاد واقعية من منتجاتها: عارض ثلاثي الأبعاد، وتجربة افتراضية، وواقع معزز، وصور منتجات، وإعلانات، كلها من مسح ثلاثي الأبعاد واحد. عمل فريقنا في عمّان على الهندسة البرمجية المتكاملة خلفها.$q$,
    $q$Shoppers need to feel a product before they buy it online. 3D and AR only pay off when they load fast, track steadily and plug into real stores and ad campaigns, not when they stay as demos.$q$,
    $q$يحتاج المتسوق أن يشعر بالمنتج قبل أن يشتريه أونلاين. ولا يحقق العرض ثلاثي الأبعاد والواقع المعزز نتيجة إلا إذا كان سريعاً وثابتاً ومرتبطاً بالمتاجر والحملات الإعلانية الحقيقية، لا مجرد عرض تجريبي.$q$,
    $q$We worked on the distribution layer, so that one true-to-life 3D model powers product pages, try-on, marketing content and dynamic ads. Brands can roll out 3D across markets without rebuilding each channel.$q$,
    $q$عملنا على طبقة التوزيع، ليغذّي نموذج ثلاثي الأبعاد واحد صفحات المنتجات والتجربة الافتراضية والمحتوى التسويقي والإعلانات. وهكذا تطلق العلامات العرض ثلاثي الأبعاد في أسواق متعددة دون إعادة بناء كل قناة.$q$,
    $q$[{"metric":"One asset","value":"Many uses","note":"pages, try-on, ads"},{"metric":"Try-on","value":"AR","note":"less doubt before buying"},{"metric":"Reach","value":"Multi-market","note":"brands selling across countries"}]$q$::jsonb,
    $q$[{"metric":"نموذج واحد","value":"استخدامات متعددة","note":"صفحات وتجربة وإعلانات"},{"metric":"التجربة","value":"واقع معزز","note":"تردد أقل قبل الشراء"},{"metric":"الانتشار","value":"عدة أسواق","note":"علامات تبيع في عدة دول"}]$q$::jsonb,
    '{}', 12, true
  ),
  (
    $q$Technetics Group$q$, $q$تكنيتكس$q$, $q$technetics$q$, true, $q$2024-2026$q$, ARRAY[$q$Nuclear$q$, $q$Engineering$q$, $q$Automation$q$]::text[],
    $q$Engineering document and calculation systems for the nuclear industry.$q$, $q$أنظمة للوثائق الهندسية والحسابات في قطاع الطاقة النووية.$q$,
    $q$Engineering document and calculation systems for the nuclear industry.$q$, $q$أنظمة للوثائق الهندسية والحسابات في قطاع الطاقة النووية.$q$,
    $q$Built from Amman for a client in France$q$, $q$نُفّذ من عمّان لعميل في فرنسا$q$,
    $q$https://technetics.com$q$, $q$https://technetics.com$q$, $q$/work/technetics.jpg$q$,
    ARRAY[$q$Full-Stack Engineering$q$]::text[], ARRAY[$q$هندسة البرمجيات المتكاملة$q$]::text[],
    $q$Technetics Group, an Enpro company, designs high-performance seals and critical components for extreme environments, including nuclear, aerospace and semiconductors. For its operations in France, our team in Amman built software for engineering documents and for the calculations behind parts used in nuclear reactors.$q$,
    $q$تكنيتكس، إحدى شركات Enpro، تصمم موانع تسرب ومكونات حساسة عالية الأداء لأقسى البيئات، منها الطاقة النووية والطيران وأشباه الموصلات. بنى فريقنا في عمّان لعملياتها في فرنسا برمجيات للوثائق الهندسية ولحسابات القطع المستخدمة في المفاعلات النووية.$q$,
    $q$In nuclear engineering every document is checked, reviewed and signed, and every calculation has to be exact. The software had to make that process faster without loosening any of it.$q$,
    $q$في الهندسة النووية تُفحص كل وثيقة وتُراجع وتُوقَّع، ويجب أن يكون كل حساب دقيقاً. كان على البرمجيات أن تسرّع هذه العملية دون أن تتساهل في أي خطوة منها.$q$,
    $q$We built a system that generates engineering documents and routes them through review and signature, and tools for calculating reactor parts, so engineers spend less time on paperwork and more on the work itself.$q$,
    $q$بنينا نظاماً يُنشئ الوثائق الهندسية ويمرّرها عبر المراجعة والتوقيع، وأدوات لحساب قطع المفاعلات، ليقضي المهندسون وقتاً أقل في الأوراق ووقتاً أكثر في العمل نفسه.$q$,
    $q$[{"metric":"Documents","value":"Generated","note":"with review and signature built in"},{"metric":"Calculations","value":"Reactor parts","note":"where precision is required"},{"metric":"Sector","value":"Nuclear","note":"France"}]$q$::jsonb,
    $q$[{"metric":"الوثائق","value":"تُنشأ تلقائياً","note":"مع المراجعة والتوقيع"},{"metric":"الحسابات","value":"قطع المفاعلات","note":"حيث الدقة شرط"},{"metric":"القطاع","value":"الطاقة النووية","note":"فرنسا"}]$q$::jsonb,
    '{}', 13, true
  )
ON CONFLICT (slug) WHERE slug IS NOT NULL DO NOTHING;

-- Check:
-- SELECT name, slug, year, location, image_url FROM public.projects WHERE slug IN ('stepler','curecurve','fibbl','technetics');
