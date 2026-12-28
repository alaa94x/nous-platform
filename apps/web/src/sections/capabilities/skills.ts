import type { Locale } from '@/i18n/config'
import type { ServiceKey } from './panels'

/** One thing a service includes: what it is called and what it gives. */
export interface Skill { name: string; line: string }
type Pair = { en: string; ar: string }

/** Four for each service, all on show together. The admin can change the names and lines (Page text). */
const SKILLS: Record<ServiceKey, Array<{ name: Pair; line: Pair }>> = {
  ai: [
    { name: { en: 'Your own model', ar: 'نموذجك الخاص' }, line: { en: 'A model that knows your business, trained on your data.', ar: 'نموذج يتعلّم من بياناتك، فيعرف عملك.' } },
    { name: { en: 'Assistants & agents', ar: 'مساعدون ووكلاء' }, line: { en: 'Assistants that understand a request and carry it out.', ar: 'مساعد يفهم الطلب، ثم ينجزه خطوة بخطوة.' } },
    { name: { en: 'Computer vision', ar: 'رؤية حاسوبية' }, line: { en: "Reads images and documents, so your team doesn't have to.", ar: 'يقرأ الصور والمستندات نيابةً عن فريقك.' } },
    { name: { en: 'Inside your app', ar: 'داخل نظامك' }, line: { en: 'AI added to the software you already use.', ar: 'ذكاء يدخل نظامك الحالي، دون أن تستبدله.' } },
  ],
  'full-stack': [
    { name: { en: 'Dashboards & portals', ar: 'لوحات وبوابات' }, line: { en: 'Portals and dashboards shaped around your work.', ar: 'لوحات وبوابات تتبع طريقة عملك.' } },
    { name: { en: 'Connected systems', ar: 'ربط الأنظمة' }, line: { en: 'Your systems share data on their own, so nobody types it twice.', ar: 'أنظمتك تتبادل البيانات وحدها، فلا يُدخلها أحد مرتين.' } },
    { name: { en: 'Access & roles', ar: 'صلاحيات الدخول' }, line: { en: 'Everyone sees what they need, and nothing more.', ar: 'كلٌّ يرى ما يخصّه، ولا شيء غيره.' } },
    { name: { en: 'Databases', ar: 'قواعد البيانات' }, line: { en: 'Your data in order, and quick to find.', ar: 'بيانات مرتّبة، تجدها حين تحتاجها.' } },
  ],
  mobile: [
    { name: { en: 'iPhone', ar: 'آيفون' }, line: { en: 'A native app that feels at home on iPhone.', ar: 'تطبيق أصلي بُني لآيفون.' } },
    { name: { en: 'Android', ar: 'أندرويد' }, line: { en: 'The same care on Android, across its many screens.', ar: 'وبالعناية نفسها على أندرويد، مهما اختلفت شاشاته.' } },
    { name: { en: 'Tablet', ar: 'الجهاز اللوحي' }, line: { en: 'The same app, laid out for a larger screen.', ar: 'التطبيق نفسه، مرتّب لشاشة أكبر.' } },
    { name: { en: 'Web app', ar: 'تطبيق ويب' }, line: { en: 'Opens in the browser, with nothing to install.', ar: 'يفتح من المتصفح، دون تنزيل.' } },
  ],
  ecommerce: [
    { name: { en: 'Your design', ar: 'تصميم يخصّك' }, line: { en: "A store that looks like your brand and no one else's.", ar: 'متجر يشبه علامتك وحدها.' } },
    { name: { en: 'Two languages', ar: 'لغتان' }, line: { en: 'One store, in Arabic and English.', ar: 'متجر واحد، بالعربية والإنجليزية.' } },
    { name: { en: 'Payments', ar: 'الدفع' }, line: { en: 'Checkout with the payment methods your customers already use.', ar: 'دفع بالطرق التي اعتادها عملاؤك.' } },
    { name: { en: 'Stock', ar: 'المخزون' }, line: { en: 'One stock count, up to date everywhere.', ar: 'مخزون واحد، محدّث في كل مكان.' } },
  ],
  cloud: [
    { name: { en: 'Security', ar: 'الحماية' }, line: { en: 'Secured systems, with access under control.', ar: 'أنظمة مؤمّنة، ودخول تحت السيطرة.' } },
    { name: { en: 'Auto scaling', ar: 'توسّع تلقائي' }, line: { en: 'More capacity when more people arrive.', ar: 'قدرة أكبر حين يزيد الزوار.' } },
    { name: { en: 'Monitoring', ar: 'المراقبة' }, line: { en: 'An early warning when something changes.', ar: 'تنبيه مبكر حين يتغيّر شيء.' } },
    { name: { en: 'Backups', ar: 'النسخ الاحتياطي' }, line: { en: 'A copy that is ready to restore.', ar: 'نسخة جاهزة، متى احتجت أن تسترجع.' } },
  ],
  design: [
    { name: { en: 'User experience', ar: 'تجربة المستخدم' }, line: { en: 'We plan the path before the look.', ar: 'نرسم الطريق قبل الشكل.' } },
    { name: { en: 'Interfaces', ar: 'الواجهات' }, line: { en: 'Screens that are clear at first glance.', ar: 'شاشات تُفهم من أول نظرة.' } },
    { name: { en: 'Design system', ar: 'نظام التصميم' }, line: { en: 'Colors, type and parts your team can build with.', ar: 'ألوان وخطوط وقطع يبني بها فريقك.' } },
    { name: { en: 'Identity', ar: 'الهوية' }, line: { en: 'One identity, wherever you appear.', ar: 'هوية واحدة أينما ظهرت.' } },
  ],
}

/** What each is built with, for those who ask. */
export const BUILT_WITH: Record<ServiceKey, string> = {
  ai: 'LLMs, RAG, fine-tuning, computer vision, NLP',
  'full-stack': 'React, Next.js, GraphQL, PostgreSQL, Redis',
  mobile: 'Swift, Kotlin, React Native, Flutter, PWA',
  ecommerce: 'Shopify, Next.js, Tap, KNET, Mada, Stripe',
  cloud: 'Docker, Kubernetes, IAM, Grafana, Datadog',
  design: 'Figma, prototypes, motion, 3D',
}

/** What a service includes, in the page's language. None for a service the site does not know. */
export function skillsOf(service: ServiceKey | undefined, locale: Locale, setting: (key: string, fallback: string) => string): Skill[] {
  if (!service) return []
  const key = service.replace('-', '_')
  return SKILLS[service].map(({ name, line }, i) => ({
    name: setting(`capability_${key}_${i + 1}_title`, name[locale]),
    line: setting(`capability_${key}_${i + 1}_line`, line[locale]),
  }))
}
