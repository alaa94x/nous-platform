// Search titles and descriptions for the six service pages, in both
// languages. Titles carry the words people actually type ("company",
// "Shopify", "Qatar", "شركة", "في قطر"); the on-page copy stays as written.
import type { Metadata } from 'next'
import type { Locale } from '@/i18n/config'
import { buildMetadata } from '@/lib/seo'

interface ServiceSeo {
  serviceType: { en: string; ar: string }
  title: { en: string; ar: string }
  description: { en: string; ar: string }
}

export const SERVICE_SEO: Record<string, ServiceSeo> = {
  ai: {
    serviceType: { en: 'Artificial Intelligence Development', ar: 'تطوير الذكاء الاصطناعي' },
    title: { en: 'AI Development Company in Qatar', ar: 'شركة تطوير ذكاء اصطناعي في قطر' },
    description: {
      en: 'Custom AI for businesses in Qatar and the Gulf: LLM integration, RAG knowledge assistants, AI agents and Arabic NLP, built into your systems.',
      ar: 'ذكاء اصطناعي مخصص للشركات في قطر والخليج: دمج نماذج اللغة، ومساعدات معرفة RAG، ووكلاء ذكيون، ومعالجة اللغة العربية داخل أنظمتك.',
    },
  },
  'full-stack': {
    serviceType: { en: 'Web Development', ar: 'تطوير المواقع والمنصات' },
    title: { en: 'Web Development Company in Qatar', ar: 'شركة تطوير مواقع ومنصات ويب في قطر' },
    description: {
      en: 'Custom websites, web apps and portals in Arabic and English, built with Next.js, React, Node.js and PostgreSQL by a team in Doha.',
      ar: 'مواقع وتطبيقات ويب وبوابات مخصصة بالعربية والإنجليزية، نبنيها بـ Next.js وReact وNode.js وPostgreSQL من فريق في الدوحة.',
    },
  },
  mobile: {
    serviceType: { en: 'Mobile App Development', ar: 'تطوير تطبيقات الجوال' },
    title: { en: 'Mobile App Development in Qatar', ar: 'تطوير تطبيقات الجوال في قطر' },
    description: {
      en: 'iOS and Android apps with full Arabic support, built in React Native, Flutter or native Swift and Kotlin, from design to App Store launch.',
      ar: 'تطبيقات iOS وأندرويد بدعم عربي كامل، بتقنيات React Native وFlutter أو Swift وKotlin، من التصميم حتى النشر في المتاجر.',
    },
  },
  ecommerce: {
    serviceType: { en: 'E-Commerce and Shopify Development', ar: 'تصميم المتاجر الإلكترونية وShopify' },
    title: { en: 'Shopify & E-Commerce Development in Qatar', ar: 'تصميم متاجر إلكترونية وShopify في قطر' },
    description: {
      en: 'Bilingual Shopify and headless online stores with QAR checkout, local payments and an admin your team runs itself. See our work for Qatari brands.',
      ar: 'متاجر Shopify ومتاجر إلكترونية بالعربية والإنجليزية، بالدفع بالريال القطري وبوابات دفع محلية ولوحة تحكم يديرها فريقك. شاهد أعمالنا لعلامات قطرية.',
    },
  },
  cloud: {
    serviceType: { en: 'Cloud Infrastructure and DevOps', ar: 'البنية السحابية وDevOps' },
    title: { en: 'Cloud Infrastructure & DevOps in Qatar', ar: 'البنية السحابية وDevOps في قطر' },
    description: {
      en: 'AWS and GCP architecture, Docker, Kubernetes, Terraform and CI/CD pipelines that keep your product fast, secure and affordable to run.',
      ar: 'بنية سحابية على AWS وGCP، وDocker وKubernetes وTerraform ومسارات CI/CD تُبقي منتجك سريعاً وآمناً وبتكلفة تشغيل معقولة.',
    },
  },
  design: {
    serviceType: { en: 'UI/UX and Website Design', ar: 'تصميم واجهات المستخدم والمواقع' },
    title: { en: 'UI/UX & Website Design Agency in Qatar', ar: 'تصميم واجهات المستخدم والمواقع في قطر' },
    description: {
      en: 'Interface, website and motion design in Arabic and English: research, Figma design systems and prototypes that developers can build.',
      ar: 'تصميم واجهات ومواقع وحركة بالعربية والإنجليزية: بحث وأنظمة تصميم على Figma ونماذج أولية جاهزة للتطوير.',
    },
  },
}

export function serviceMetadata(slug: string, locale: Locale): Metadata {
  const seo = SERVICE_SEO[slug]
  return buildMetadata({
    locale,
    path: `/services/${slug}`,
    title: seo.title[locale],
    description: seo.description[locale],
  })
}
