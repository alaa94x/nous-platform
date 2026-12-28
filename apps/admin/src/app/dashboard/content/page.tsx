'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowSquareOut, FloppyDisk } from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import { Badge, Button, Field, Page, SITE_URL, Skeleton, Switch, useUI } from '@/components/ui'
import './content.css'

/* Only keys the live homepage reads (apps/web/src/sections/home/HomeExperience.tsx).
   Each pair is stored as <key>_en and <key>_ar. Empty means the site uses its built-in text. */
type Pair = { key: string; label: string; help?: string; max: number; multiline?: boolean; rows?: number; en?: string; ar?: string }
/* Behaviour switches are stored as 'on' / 'off'; a number is stored as its digits. Unset means the default. */
type Control = { key: string; label: string; help: string; kind: 'switch' | 'seconds'; min?: number; max?: number; fallback?: number; /** A switch that is off until turned on. */ startsOff?: boolean }
/* visible: the section's show/hide switch, stored as section_visible_<id> = 'true' | 'false'. */
type Section = { id: string; title: string; anchor: string; visible?: string; controls?: Control[]; pairs: Pair[] }

const SECTIONS: Section[] = [
  { id: 'hero', title: 'Top of the homepage', anchor: '', controls: [
    { key: 'home_world', kind: 'switch', startsOff: true, label: 'New homepage design', help: 'One 3D world that the visitor scrolls through. Turn it off to bring back the current homepage at once. See it first at /preview/home and /ar/preview/home.' },
  ], pairs: [
    { key: 'hero_headline', label: 'Headline', max: 84, en: 'We make complex systems feel clear.', ar: 'نحوّل التعقيد إلى أنظمة واضحة.' },
    { key: 'hero_subtext', label: 'Line under the headline', help: 'One sentence, under 20 words.', max: 220, multiline: true, rows: 2 },
    { key: 'hero_cta_primary', label: 'Main button', max: 36, en: 'Start a project', ar: 'ابدأ مشروعك' },
    { key: 'hero_cta_secondary', label: 'WhatsApp button', max: 20, en: 'WhatsApp', ar: 'واتساب' },
  ] },
  { id: 'about', title: 'Why Nous', anchor: '#about', visible: 'about', controls: [
    { key: 'about_motion', kind: 'switch', label: 'Animate this section', help: 'Symbols write the name, then become a grid of cubes where one stays lit. Off shows the last picture.' },
  ], pairs: [
    { key: 'about_title', label: 'Section name', help: 'Not shown on the page. Search engines and screen readers use it.', max: 40, en: 'Why Nous', ar: 'لماذا نوس' },
    { key: 'about_origin', label: 'Where the name comes from', help: 'The line above the statement.', max: 160, multiline: true, rows: 2, en: "Anaxagoras said nous, the mind, put the chaos of the universe in order. We'll start with your project.", ar: 'قال أناكساغوراس إن العقل، «نُوس»، رتّب فوضى الكون. نحن نبدأ بمشروعك.' },
    { key: 'about_origin_highlight', label: 'The name in colour', help: 'Copy it exactly as it appears in the line above.', max: 24, en: 'nous', ar: '«نُوس»' },
    { key: 'about_body', label: 'Main statement', help: 'The large line of the section.', max: 380, multiline: true, rows: 4 },
    { key: 'about_highlight', label: 'Words in colour', help: 'Copy them exactly as they appear in the statement above.', max: 40, en: 'gets used', ar: 'يُستخدم فعلاً' },
    { key: 'about_note', label: 'Line under the statement', max: 300, multiline: true, rows: 3 },
    { key: 'about_fact_1_title', label: 'Point 1, title', max: 40, en: "Built to be used", ar: "مصمم ليُستخدم" },
    { key: 'about_fact_1_text', label: 'Point 1, line', max: 70, en: "Adoption is the goal, not delivery", ar: "الهدف أن يُستخدم، لا أن يُسلَّم" },
    { key: 'about_fact_2_title', label: 'Point 2, title', max: 40, en: "One table", ar: "طاولة واحدة" },
    { key: 'about_fact_2_text', label: 'Point 2, line', max: 70, en: "The people who plan it build it", ar: "من يخطط هو من يبني" },
    { key: 'about_fact_3_title', label: 'Point 3, title', max: 40, en: "Proof, not reports", ar: "نتائج لا تقارير" },
    { key: 'about_fact_3_text', label: 'Point 3, line', max: 70, en: "Live previews you can click", ar: "نسخ حية تجربها بنفسك" },
  ] },
  { id: 'capabilities', title: 'What we build', anchor: '#capabilities', visible: 'capabilities', pairs: [
    { key: 'capabilities_title', label: 'Title', help: 'The services themselves are edited under Services.', max: 54, en: 'What we build', ar: 'ما نبنيه' },
    { key: 'capabilities_subtitle', label: 'Line under the title', max: 160, multiline: true, rows: 2, en: 'Six crafts, one team. Pick the one you need, or let them work together.', ar: 'ست حِرَف، وفريق واحد. اختر ما تحتاجه، أو دعها تعمل معاً.' },
  ] },
  /* Shown in the new homepage design only. Defaults: apps/web/src/sections/capabilities/skills.ts */
  { id: 'capability-parts', title: 'What each service includes', anchor: '#capabilities', pairs: [
    { key: 'capability_ai_1_title', label: 'AI, part 1, name', max: 24, en: "Your own model", ar: "نموذجك الخاص" },
    { key: 'capability_ai_1_line', label: 'AI, part 1, line', max: 80, multiline: true, rows: 2, en: "A model that knows your business, trained on your data.", ar: "نموذج يتعلّم من بياناتك، فيعرف عملك." },
    { key: 'capability_ai_2_title', label: 'AI, part 2, name', max: 24, en: "Assistants & agents", ar: "مساعدون ووكلاء" },
    { key: 'capability_ai_2_line', label: 'AI, part 2, line', max: 80, multiline: true, rows: 2, en: "Assistants that understand a request and carry it out.", ar: "مساعد يفهم الطلب، ثم ينجزه خطوة بخطوة." },
    { key: 'capability_ai_3_title', label: 'AI, part 3, name', max: 24, en: "Computer vision", ar: "رؤية حاسوبية" },
    { key: 'capability_ai_3_line', label: 'AI, part 3, line', max: 80, multiline: true, rows: 2, en: "Reads images and documents, so your team doesn't have to.", ar: "يقرأ الصور والمستندات نيابةً عن فريقك." },
    { key: 'capability_ai_4_title', label: 'AI, part 4, name', max: 24, en: "Inside your app", ar: "داخل نظامك" },
    { key: 'capability_ai_4_line', label: 'AI, part 4, line', max: 80, multiline: true, rows: 2, en: "AI added to the software you already use.", ar: "ذكاء يدخل نظامك الحالي، دون أن تستبدله." },
    { key: 'capability_full_stack_1_title', label: 'Platforms, part 1, name', max: 24, en: "Dashboards & portals", ar: "لوحات وبوابات" },
    { key: 'capability_full_stack_1_line', label: 'Platforms, part 1, line', max: 80, multiline: true, rows: 2, en: "Portals and dashboards shaped around your work.", ar: "لوحات وبوابات تتبع طريقة عملك." },
    { key: 'capability_full_stack_2_title', label: 'Platforms, part 2, name', max: 24, en: "Connected systems", ar: "ربط الأنظمة" },
    { key: 'capability_full_stack_2_line', label: 'Platforms, part 2, line', max: 80, multiline: true, rows: 2, en: "Your systems share data on their own, so nobody types it twice.", ar: "أنظمتك تتبادل البيانات وحدها، فلا يُدخلها أحد مرتين." },
    { key: 'capability_full_stack_3_title', label: 'Platforms, part 3, name', max: 24, en: "Access & roles", ar: "صلاحيات الدخول" },
    { key: 'capability_full_stack_3_line', label: 'Platforms, part 3, line', max: 80, multiline: true, rows: 2, en: "Everyone sees what they need, and nothing more.", ar: "كلٌّ يرى ما يخصّه، ولا شيء غيره." },
    { key: 'capability_full_stack_4_title', label: 'Platforms, part 4, name', max: 24, en: "Databases", ar: "قواعد البيانات" },
    { key: 'capability_full_stack_4_line', label: 'Platforms, part 4, line', max: 80, multiline: true, rows: 2, en: "Your data in order, and quick to find.", ar: "بيانات مرتّبة، تجدها حين تحتاجها." },
    { key: 'capability_mobile_1_title', label: 'Apps, part 1, name', max: 24, en: "iPhone", ar: "آيفون" },
    { key: 'capability_mobile_1_line', label: 'Apps, part 1, line', max: 80, multiline: true, rows: 2, en: "A native app that feels at home on iPhone.", ar: "تطبيق أصلي بُني لآيفون." },
    { key: 'capability_mobile_2_title', label: 'Apps, part 2, name', max: 24, en: "Android", ar: "أندرويد" },
    { key: 'capability_mobile_2_line', label: 'Apps, part 2, line', max: 80, multiline: true, rows: 2, en: "The same care on Android, across its many screens.", ar: "وبالعناية نفسها على أندرويد، مهما اختلفت شاشاته." },
    { key: 'capability_mobile_3_title', label: 'Apps, part 3, name', max: 24, en: "Tablet", ar: "الجهاز اللوحي" },
    { key: 'capability_mobile_3_line', label: 'Apps, part 3, line', max: 80, multiline: true, rows: 2, en: "The same app, laid out for a larger screen.", ar: "التطبيق نفسه، مرتّب لشاشة أكبر." },
    { key: 'capability_mobile_4_title', label: 'Apps, part 4, name', max: 24, en: "Web app", ar: "تطبيق ويب" },
    { key: 'capability_mobile_4_line', label: 'Apps, part 4, line', max: 80, multiline: true, rows: 2, en: "Opens in the browser, with nothing to install.", ar: "يفتح من المتصفح، دون تنزيل." },
    { key: 'capability_ecommerce_1_title', label: 'Stores, part 1, name', max: 24, en: "Your design", ar: "تصميم يخصّك" },
    { key: 'capability_ecommerce_1_line', label: 'Stores, part 1, line', max: 80, multiline: true, rows: 2, en: "A store that looks like your brand and no one else's.", ar: "متجر يشبه علامتك وحدها." },
    { key: 'capability_ecommerce_2_title', label: 'Stores, part 2, name', max: 24, en: "Two languages", ar: "لغتان" },
    { key: 'capability_ecommerce_2_line', label: 'Stores, part 2, line', max: 80, multiline: true, rows: 2, en: "One store, in Arabic and English.", ar: "متجر واحد، بالعربية والإنجليزية." },
    { key: 'capability_ecommerce_3_title', label: 'Stores, part 3, name', max: 24, en: "Payments", ar: "الدفع" },
    { key: 'capability_ecommerce_3_line', label: 'Stores, part 3, line', max: 80, multiline: true, rows: 2, en: "Checkout with the payment methods your customers already use.", ar: "دفع بالطرق التي اعتادها عملاؤك." },
    { key: 'capability_ecommerce_4_title', label: 'Stores, part 4, name', max: 24, en: "Stock", ar: "المخزون" },
    { key: 'capability_ecommerce_4_line', label: 'Stores, part 4, line', max: 80, multiline: true, rows: 2, en: "One stock count, up to date everywhere.", ar: "مخزون واحد، محدّث في كل مكان." },
    { key: 'capability_cloud_1_title', label: 'Cloud, part 1, name', max: 24, en: "Security", ar: "الحماية" },
    { key: 'capability_cloud_1_line', label: 'Cloud, part 1, line', max: 80, multiline: true, rows: 2, en: "Secured systems, with access under control.", ar: "أنظمة مؤمّنة، ودخول تحت السيطرة." },
    { key: 'capability_cloud_2_title', label: 'Cloud, part 2, name', max: 24, en: "Auto scaling", ar: "توسّع تلقائي" },
    { key: 'capability_cloud_2_line', label: 'Cloud, part 2, line', max: 80, multiline: true, rows: 2, en: "More capacity when more people arrive.", ar: "قدرة أكبر حين يزيد الزوار." },
    { key: 'capability_cloud_3_title', label: 'Cloud, part 3, name', max: 24, en: "Monitoring", ar: "المراقبة" },
    { key: 'capability_cloud_3_line', label: 'Cloud, part 3, line', max: 80, multiline: true, rows: 2, en: "An early warning when something changes.", ar: "تنبيه مبكر حين يتغيّر شيء." },
    { key: 'capability_cloud_4_title', label: 'Cloud, part 4, name', max: 24, en: "Backups", ar: "النسخ الاحتياطي" },
    { key: 'capability_cloud_4_line', label: 'Cloud, part 4, line', max: 80, multiline: true, rows: 2, en: "A copy that is ready to restore.", ar: "نسخة جاهزة، متى احتجت أن تسترجع." },
    { key: 'capability_design_1_title', label: 'Design, part 1, name', max: 24, en: "User experience", ar: "تجربة المستخدم" },
    { key: 'capability_design_1_line', label: 'Design, part 1, line', max: 80, multiline: true, rows: 2, en: "We plan the path before the look.", ar: "نرسم الطريق قبل الشكل." },
    { key: 'capability_design_2_title', label: 'Design, part 2, name', max: 24, en: "Interfaces", ar: "الواجهات" },
    { key: 'capability_design_2_line', label: 'Design, part 2, line', max: 80, multiline: true, rows: 2, en: "Screens that are clear at first glance.", ar: "شاشات تُفهم من أول نظرة." },
    { key: 'capability_design_3_title', label: 'Design, part 3, name', max: 24, en: "Design system", ar: "نظام التصميم" },
    { key: 'capability_design_3_line', label: 'Design, part 3, line', max: 80, multiline: true, rows: 2, en: "Colors, type and parts your team can build with.", ar: "ألوان وخطوط وقطع يبني بها فريقك." },
    { key: 'capability_design_4_title', label: 'Design, part 4, name', max: 24, en: "Identity", ar: "الهوية" },
    { key: 'capability_design_4_line', label: 'Design, part 4, line', max: 80, multiline: true, rows: 2, en: "One identity, wherever you appear.", ar: "هوية واحدة أينما ظهرت." },
  ] },
  { id: 'story', title: 'Built for Europe', anchor: '#story', visible: 'story', pairs: [
    { key: "story_title", label: "Title", max: 60, en: "Built for Europe.", ar: "بنيناها لأوروبا." },
    { key: "story_intro", label: "Introduction", max: 240, multiline: true, rows: 3, en: "Before Doha, our team built software from Amman for companies in Norway, Germany, Sweden and France. Each project raised the bar.", ar: "قبل الدوحة، بنى فريقنا من عمّان برمجيات لشركات في النرويج وألمانيا والسويد وفرنسا. وكل مشروع رفع المعيار أكثر من الذي قبله." },
    { key: "story_cta", label: "Link to each project", help: "The label beside the arrow on each project picture. Images and links come from Work.", max: 30, en: "Interested? Explore more", ar: "أعجبك؟ اقرأ المزيد" },
    { key: "story_1_when", label: "Chapter 1 (Stepler), year", max: 12, en: "2020", ar: "2020" },
    { key: "story_1_where", label: "Chapter 1 (Stepler), country", max: 24, en: "Norway", ar: "النرويج" },
    { key: "story_1_sector", label: "Chapter 1 (Stepler), field", max: 32, en: "Digital health", ar: "الصحة الرقمية" },
    { key: "story_1_stake", label: "Chapter 1 (Stepler), headline", max: 80, multiline: true, rows: 2, en: "Millions of steps a day, and every one has to count.", ar: "ملايين الخطوات كل يوم، وكل خطوة يجب أن تُحسب." },
    { key: "story_1_line", label: "Chapter 1 (Stepler), text", max: 180, multiline: true, rows: 2, en: "Stepler turns walking into rewards. We learned that users never forgive an app that miscounts.", ar: "ستيبلر يحوّل المشي إلى مكافآت. تعلّمنا هنا أن المستخدم لا يسامح تطبيقاً يخطئ في العد." },
    { key: "story_2_when", label: "Chapter 2 (CureCurve), year", max: 12, en: "2021", ar: "2021" },
    { key: "story_2_where", label: "Chapter 2 (CureCurve), country", max: 24, en: "Germany", ar: "ألمانيا" },
    { key: "story_2_sector", label: "Chapter 2 (CureCurve), field", max: 32, en: "Medical AI", ar: "الذكاء الاصطناعي الطبي" },
    { key: "story_2_stake", label: "Chapter 2 (CureCurve), headline", max: 80, multiline: true, rows: 2, en: "Software a heart patient and their doctor can trust.", ar: "برمجيات يثق بها مريض القلب وطبيبه." },
    { key: "story_2_line", label: "Chapter 2 (CureCurve), text", max: 180, multiline: true, rows: 2, en: "With CureCurve, clarity stopped being a design detail and became part of the engineering.", ar: "مع كيوركيرف صار الوضوح جزءاً من الهندسة، لا تفصيلاً في التصميم." },
    { key: "story_3_when", label: "Chapter 3 (Fibbl), year", max: 12, en: "2022", ar: "2022" },
    { key: "story_3_where", label: "Chapter 3 (Fibbl), country", max: 24, en: "Sweden", ar: "السويد" },
    { key: "story_3_sector", label: "Chapter 3 (Fibbl), field", max: 32, en: "3D commerce", ar: "التجارة ثلاثية الأبعاد" },
    { key: "story_3_stake", label: "Chapter 3 (Fibbl), headline", max: 80, multiline: true, rows: 2, en: "Letting shoppers turn the shoe before they buy it.", ar: "أن يقلّب المتسوق الحذاء قبل أن يشتريه." },
    { key: "story_3_line", label: "Chapter 3 (Fibbl), text", max: 180, multiline: true, rows: 2, en: "For Fibbl, one 3D model feeds product pages, try-on and ads, fast on every device.", ar: "لفيبل، نموذج ثلاثي الأبعاد واحد يغذّي صفحات المنتجات والتجربة الافتراضية والإعلانات، بسرعة على كل جهاز." },
    { key: "story_4_when", label: "Chapter 4 (Technetics), year", max: 12, en: "2024-2026", ar: "2024-2026" },
    { key: "story_4_where", label: "Chapter 4 (Technetics), country", max: 24, en: "France", ar: "فرنسا" },
    { key: "story_4_sector", label: "Chapter 4 (Technetics), field", max: 32, en: "Nuclear energy", ar: "الطاقة النووية" },
    { key: "story_4_stake", label: "Chapter 4 (Technetics), headline", max: 80, multiline: true, rows: 2, en: "Calculations for nuclear reactor parts. No margin for error.", ar: "حسابات لقطع المفاعلات النووية. لا هامش للخطأ." },
    { key: "story_4_line", label: "Chapter 4 (Technetics), text", max: 180, multiline: true, rows: 2, en: "For Technetics, systems that generate, review and sign engineering documents, and calculate parts.", ar: "لتكنيتكس، أنظمة تُنشئ الوثائق الهندسية وتراجعها وتوقّعها، وتحسب القطع." },
    { key: "story_5_when", label: "Chapter 5 (Doha), year", max: 12, en: "2026", ar: "2026" },
    { key: "story_5_where", label: "Chapter 5 (Doha), city", max: 24, en: "Doha", ar: "الدوحة" },
    { key: "story_summary", label: "Chapter 5 (Doha), summary", help: "The large line on the coloured panel.", max: 70, multiline: true, rows: 2, en: "Six years. Four countries. One standard, now in Doha.", ar: "ست سنوات. أربع دول. معيار واحد، والآن في الدوحة." },
    { key: "story_route", label: "Chapter 5 (Doha), route", help: "Stops separated by commas. Shown on computers.", max: 120, en: "Amman, Norway, Germany, Sweden, France, Doha", ar: "عمّان، النرويج، ألمانيا، السويد، فرنسا، الدوحة" },
    { key: "story_5_stake", label: "Chapter 5 (Doha), headline", help: "Shown in the chapter list and on computers.", max: 80, en: "Based in Doha. Building for the world.", ar: "من الدوحة، نبني للعالم." },
    { key: "story_5_line", label: "Chapter 5 (Doha), text", max: 200, multiline: true, rows: 3, en: "We opened Nous in Doha to build for clients in Qatar and far beyond it, with the precision we learned in Europe.", ar: "افتتحنا نوس في الدوحة لنبني لعملائنا في قطر وخارجها، بالدقة التي تعلّمناها في أوروبا." },
    { key: "story_next", label: "Chapter 5 (Doha), what comes next", max: 60, en: "Next: wherever the work is.", ar: "التالي: حيثما يكون العمل." },
  ] },
  { id: 'works', title: 'Selected work', anchor: '#works', visible: 'works', controls: [
    { key: 'works_autospin', kind: 'switch', label: 'Turn the wheel by itself', help: 'The wheel moves to the next project every few seconds while nobody touches it.' },
  ], pairs: [
    { key: 'works_title', label: 'Title', max: 54, en: 'Selected work', ar: 'أعمال مختارة' },
    { key: 'works_intro', label: 'Introduction', help: 'Projects are edited under Work.', max: 240, multiline: true, rows: 2 },
  ] },
  { id: 'process', title: 'How we work', anchor: '#how-we-work', visible: 'process', controls: [
    { key: 'process_motion', kind: 'switch', label: 'Fill the path on scroll', help: 'The lime line fills between the steps as visitors scroll. Off shows it complete.' },
  ], pairs: [
    { key: 'process_title', label: 'Title', max: 62 },
    { key: 'process_subtitle', label: 'Introduction', max: 240, multiline: true, rows: 3 },
    { key: 'process_engagement_title', label: 'Ways of working, title', max: 48 },
    { key: 'process_engagement_intro', label: 'Ways of working, introduction', max: 220, multiline: true, rows: 2 },
    { key: 'process_step_1_label', label: 'Step 1, tag', max: 20, en: "Brief", ar: "الفكرة" },
    { key: 'process_step_1_heading', label: 'Step 1, title', max: 48, en: "Tell us what you are building", ar: "أخبرنا عمّا تريد بناءه" },
    { key: 'process_step_1_body', label: 'Step 1, text', max: 200, multiline: true, rows: 2, en: "Submit a project brief or reach us on WhatsApp. We ask the right questions upfront so there are no surprises later.", ar: "أرسل موجز مشروعك أو تواصل معنا عبر واتساب. نطرح الأسئلة الصحيحة منذ البداية." },
    { key: 'process_step_2_label', label: 'Step 2, tag', max: 20, en: "Scope", ar: "النطاق" },
    { key: 'process_step_2_heading', label: 'Step 2, title', max: 48, en: "We scope it together", ar: "نحدّد النطاق معاً" },
    { key: 'process_step_2_body', label: 'Step 2, text', max: 200, multiline: true, rows: 2, en: "Within 24 hours we send a clear proposal covering deliverables, timeline, and a fixed or milestone-based fee.", ar: "خلال 24 ساعة نرسل عرضاً واضحاً يشمل المخرجات والجدول الزمني والتكلفة." },
    { key: 'process_step_3_label', label: 'Step 3, tag', max: 20, en: "Build", ar: "البناء" },
    { key: 'process_step_3_heading', label: 'Step 3, title', max: 48, en: "We design and engineer", ar: "نصمم ونطوّر" },
    { key: 'process_step_3_body', label: 'Step 3, text', max: 200, multiline: true, rows: 2, en: "Our senior team works in focused sprints with live staging previews. You see real progress, not status updates.", ar: "يعمل فريقنا الخبير ضمن مراحل مركّزة مع نسخ تجريبية حية تُظهر التقدم الحقيقي." },
    { key: 'process_step_4_label', label: 'Step 4, tag', max: 20, en: "Launch", ar: "الإطلاق" },
    { key: 'process_step_4_heading', label: 'Step 4, title', max: 48, en: "We ship and support", ar: "نطلق وندعم" },
    { key: 'process_step_4_body', label: 'Step 4, text', max: 200, multiline: true, rows: 2, en: "We handle deployment, performance checks, and post-launch support so the product stays dependable.", ar: "نتولى النشر واختبارات الأداء ودعم ما بعد الإطلاق ليبقى المنتج موثوقاً." },
    { key: 'process_engagement_1_type', label: 'Way of working 1, title', max: 40, en: "Fixed-scope project", ar: "مشروع محدد النطاق" },
    { key: 'process_engagement_1_description', label: 'Way of working 1, text', max: 180, multiline: true, rows: 2, en: "Clear brief, agreed price, defined deliverables. Best for new products and redesigns.", ar: "موجز واضح، تكلفة متفق عليها، ومخرجات محددة. مناسب للمنتجات الجديدة وإعادة التصميم." },
    { key: 'process_engagement_2_type', label: 'Way of working 2, title', max: 40, en: "Ongoing retainer", ar: "تعاون مستمر" },
    { key: 'process_engagement_2_description', label: 'Way of working 2, text', max: 180, multiline: true, rows: 2, en: "A dedicated monthly allocation for continuous development, design, and maintenance.", ar: "ساعات شهرية مخصصة للتطوير والتصميم والصيانة المستمرة." },
    { key: 'process_engagement_3_type', label: 'Way of working 3, title', max: 40, en: "AI consultation", ar: "استشارة ذكاء اصطناعي" },
    { key: 'process_engagement_3_description', label: 'Way of working 3, text', max: 180, multiline: true, rows: 2, en: "A focused engagement to assess AI readiness and architect a solution before build.", ar: "تقييم مركز للجاهزية وبناء معمارية الحل قبل بدء التطوير." },
  ] },
  { id: 'testimonials', title: 'Testimonials', anchor: '#testimonials', visible: 'testimonials', controls: [
    { key: 'testimonials_autoplay', kind: 'switch', label: 'Move to the next client by itself', help: 'Pauses while the visitor points at it, and stops once they pick a client.' },
    { key: 'testimonials_interval', kind: 'seconds', label: 'Seconds per client', help: 'Between 3 and 30.', min: 3, max: 30, fallback: 8 },
  ], pairs: [
    { key: 'testimonials_title', label: 'Title', help: 'The quotes are edited under Testimonials.', max: 58 },
  ] },
  { id: 'faq', title: 'Questions and answers', anchor: '#faq', visible: 'faq', pairs: [
    { key: 'faq_title', label: 'Title', max: 54 },
    { key: 'faq_intro', label: 'Introduction', max: 180, multiline: true, rows: 2 },
    ...[1, 2, 3, 4, 5].flatMap(n => [
      { key: `faq_${n}_question`, label: `Question ${n}`, max: 160, multiline: true, rows: 2 },
      { key: `faq_${n}_answer`, label: `Answer ${n}`, max: 420, multiline: true, rows: 3 },
    ]),
  ] },
  { id: 'contact', title: 'Contact invitation', anchor: '#contact', visible: 'contact', pairs: [
    { key: 'contact_title', label: 'Title', max: 72 },
    { key: 'contact_support', label: 'Supporting text', max: 260, multiline: true, rows: 3 },
    { key: 'contact_idea_label', label: 'Idea field, question', help: 'What visitors type here is waiting in the message on the contact page.', max: 40, en: "What's your idea?", ar: 'ما فكرتك؟' },
    { key: 'contact_idea_hint', label: 'Idea field, hint', max: 60, en: 'One line is enough to start', ar: 'سطر واحد يكفي للبداية' },
    { key: 'contact_response_note', label: 'Reply time note', max: 48, en: 'We reply within 24 hours', ar: 'نرد خلال ٢٤ ساعة' },
  ] },
]

const visKey = (id: string) => `section_visible_${id}`
const KEYS = [
  ...SECTIONS.flatMap(s => s.pairs.flatMap(p => [`${p.key}_en`, `${p.key}_ar`])),
  ...SECTIONS.flatMap(s => [...(s.visible ? [visKey(s.visible)] : []), ...(s.controls ?? []).map(c => c.key)]),
]

export default function ContentPage() {
  const { toast } = useUI()
  const [values, setValues] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [active, setActive] = useState(SECTIONS[0]!.id)

  useEffect(() => {
    supabase.from('site_settings').select('key,value').in('key', KEYS).then(({ data }) => {
      const map = Object.fromEntries((data ?? []).map(r => [r.key, r.value ?? '']))
      setValues(map); setSaved(map); setLoading(false)
    })
  }, [])

  const changed = useMemo(() => KEYS.filter(k => (values[k] ?? '') !== (saved[k] ?? '')), [values, saved])
  const missingAr = (s: Section) => s.pairs.filter(p => (values[`${p.key}_en`] ?? '').trim() && !(values[`${p.key}_ar`] ?? '').trim()).length

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!changed.length) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [changed.length])

  // Highlight the section in view in the side index.
  useEffect(() => {
    if (loading) return
    const obs = new IntersectionObserver(entries => {
      const top = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
      if (top) setActive(top.target.id.replace('sec-', ''))
    }, { rootMargin: '-20% 0px -60% 0px' })
    SECTIONS.forEach(s => { const el = document.getElementById(`sec-${s.id}`); if (el) obs.observe(el) })
    return () => obs.disconnect()
  }, [loading])

  const save = async () => {
    setSaving(true)
    const rows = changed.map(key => ({ key, value: values[key] ?? '', updated_at: new Date().toISOString() }))
    const { error } = await supabase.from('site_settings').upsert(rows)
    setSaving(false)
    if (error) return toast('Could not save. Your edits are still here, try again.', 'error')
    setSaved({ ...values })
    toast(`Saved. nous.qa shows the change within a minute.`)
  }

  const set = (k: string) => (v: string) => setValues(prev => ({ ...prev, [k]: v }))
  const isShown = (s: Section) => !s.visible || values[visKey(s.visible)] !== 'false'

  return (
    <Page
      title="Page text"
      subtitle="The words on the nous.qa homepage, in the order visitors see them, with a switch to show or hide each section and its motion settings. Leave a box empty to keep the site's built-in text."
      actions={<a className="ui-btn ui-btn--secondary ui-btn--sm" href={SITE_URL} target="_blank" rel="noreferrer"><ArrowSquareOut size={16} /> Open homepage</a>}
    >
      <div className="content">
        <nav className="content__index" aria-label="Sections">
          {SECTIONS.map(s => {
            const miss = missingAr(s)
            return (
              <a key={s.id} href={`#sec-${s.id}`} aria-current={active === s.id ? 'true' : undefined}>
                <span>{s.title}</span>
                {!isShown(s) && <span className="content__hidden">Hidden</span>}
                {miss > 0 && <span className="content__miss" title={`${miss} Arabic text missing`}>AR {miss}</span>}
              </a>
            )
          })}
        </nav>

        <div className="content__body">
          {loading ? [0, 1, 2].map(i => <div key={i} className="ui-card content__sec"><Skeleton h={22} w={200} /><Skeleton h={44} /><Skeleton h={44} /></div>) :
            SECTIONS.map(s => (
              <section key={s.id} id={`sec-${s.id}`} className="ui-card content__sec" data-hidden={!isShown(s) || undefined}>
                <header className="content__head">
                  <h2 className="ui-card__title">{s.title}</h2>
                  <div className="ui-row">
                    {s.visible && (
                      <span className="content__show">
                        <span>{isShown(s) ? 'Shown on site' : 'Hidden from site'}</span>
                        <Switch label={`Show ${s.title} on the homepage`} checked={isShown(s)} onChange={on => set(visKey(s.visible!))(on ? 'true' : 'false')} />
                      </span>
                    )}
                    {missingAr(s) > 0 && <Badge tone="warn">Arabic missing</Badge>}
                    <a className="content__view" href={`${SITE_URL}/${s.anchor}`} target="_blank" rel="noreferrer">View on site <ArrowSquareOut size={14} /></a>
                  </div>
                </header>
                {s.controls && (
                  <div className="content__controls">
                    {s.controls.map(c => (
                      <div key={c.key} className="content__control">
                        <div><p className="content__control-label">{c.label}</p><p className="content__control-help">{c.help}</p></div>
                        {c.kind === 'switch' ? (
                          <Switch label={c.label} checked={c.startsOff ? values[c.key] === 'on' : values[c.key] !== 'off'} onChange={on => set(c.key)(on ? 'on' : 'off')} />
                        ) : (
                          <input
                            className="content__seconds"
                            type="number" inputMode="numeric" min={c.min} max={c.max}
                            aria-label={c.label}
                            value={values[c.key] ?? ''}
                            placeholder={String(c.fallback ?? '')}
                            onChange={e => set(c.key)(e.target.value.replace(/[^0-9]/g, ''))}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <div className="content__cols" aria-hidden="true"><span>English</span><span>Arabic</span></div>
                {s.pairs.map(p => (
                  <div key={p.key} className="content__pair">
                    <Field label={p.label} help={p.help} value={values[`${p.key}_en`] ?? ''} onChange={set(`${p.key}_en`)} maxChars={p.max} multiline={p.multiline} rows={p.rows} placeholder={p.en ?? 'Built-in text'} />
                    <Field label={`${p.label} (Arabic)`} value={values[`${p.key}_ar`] ?? ''} onChange={set(`${p.key}_ar`)} maxChars={p.max} multiline={p.multiline} rows={p.rows} placeholder={p.ar ?? 'النص الافتراضي'} rtl />
                  </div>
                ))}
              </section>
            ))}
        </div>
      </div>

      {changed.length > 0 && (
        <div className="savebar" role="region" aria-label="Unsaved changes">
          <span>{changed.length} unsaved change{changed.length === 1 ? '' : 's'}</span>
          <Button variant="ghost" size="sm" onClick={() => setValues({ ...saved })} disabled={saving}>Discard</Button>
          <Button variant="primary" size="sm" onClick={save} disabled={saving}><FloppyDisk size={16} /> {saving ? 'Saving…' : 'Save changes'}</Button>
        </div>
      )}
    </Page>
  )
}
