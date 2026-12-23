-- Arabic copy rewrite. Only rows still holding the previous default are changed,
-- so anything edited in the admin is left alone.

UPDATE public.site_settings SET value = 'مواقع وتطبيقات وذكاء اصطناعي من نوس: محرّكها متين، واستعمالها سهل من أول لمسة.'
  WHERE key = 'hero_subtext_ar' AND value = 'نوس تبني المواقع والتطبيقات وحلول الذكاء الاصطناعي لشركات تريد تقنية قوية من الداخل، وسهلة على من يستخدمها.';

UPDATE public.site_settings SET value = 'من أفواه عملائنا'
  WHERE key = 'testimonials_label_ar' AND value = 'ما اختبره عملاؤنا';

UPDATE public.site_settings SET value = 'ست حِرَف تحت سقف واحد. خذ ما يلزمك، أو اجمعها كلها.'
  WHERE key = 'capabilities_subtitle_ar' AND value = 'ست حِرَف، وفريق واحد. اختر ما تحتاجه، أو دعها تعمل معاً.';

UPDATE public.site_settings SET value = 'شغلٌ خرج إلى الناس. أدِر العجلة وشاهد.'
  WHERE key = 'works_intro_ar' AND value = 'مشاريع حقيقية، ونتائج حقيقية. أدِر العجلة واكتشف.';

UPDATE public.site_settings SET value = 'أربع خطوات على المكشوف. لا مفاجآت، ولا وقت يضيع.'
  WHERE key = 'process_subtitle_ar' AND value = 'أربع خطوات واضحة. بلا مفاجآت، وبلا وقت ضائع.';

UPDATE public.site_settings SET value = 'أسئلتك، وأجوبتنا بلا لفّ'
  WHERE key = 'faq_title_ar' AND value = 'أسئلتك، بإجابات واضحة';

UPDATE public.site_settings SET value = 'برمجيات كثيرة تعمل، ونادرٌ منها ما يُستخدم فعلاً. ونحن نبني لتلك اللحظة: يفتح إنسان حقيقي المنتج، فيعرف خطوته التالية دون أن يسأل.'
  WHERE key = 'about_body_ar' AND value = 'معظم البرمجيات تعمل، وقليل منها يُستخدم فعلاً. نحن نبني للحظة التي يفتح فيها شخص حقيقي المنتج ويعرف تماماً ماذا يفعل.';

UPDATE public.site_settings SET value = 'من يخطّط ومن يصمّم ومن يبرمج على طاولة واحدة، فلا يضيع شيء في الطريق من الفكرة إلى الإطلاق.'
  WHERE key = 'about_note_ar' AND value = 'الاستراتيجية والتصميم والهندسة على طاولة واحدة، فما نخطط له هو بالضبط ما يُطلق.';
