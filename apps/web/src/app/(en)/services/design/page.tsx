import InnerShell from '@/components/layout/InnerShell'
import type { Metadata } from 'next'
import ServicePage, { type ServicePageData } from '@/sections/service/ServicePage'
import { serviceMetadata } from '@/lib/service-seo'

export const metadata: Metadata = serviceMetadata('design', 'en')

const service: ServicePageData = {
  name: 'Design & Motion',
  nameAr: 'التصميم والحركة',
  slug: 'design',
  tagline: 'Premium interfaces and motion for brands that care about craft.',
  description:
    'We design digital products and brand experiences that feel considered in every detail. Our process starts with research: we study your audience, your competitors and your brand assets before opening Figma. Everything we deliver is ready to build, not a concept that has to be reworked before it can ship.',
  whatWeDeliver: [
    'UI/UX design for web and mobile (Figma)',
    'Design systems and component libraries',
    'Interactive prototypes and user testing',
    'Bilingual Arabic/English design with RTL systems',
    'Motion design and scroll-driven animations (GSAP)',
    '3D web experiences and environments (Three.js)',
    'Brand identity and visual language',
    'Framer-based interactive marketing sites',
  ],
  techStack: ['Figma', 'Framer', 'GSAP', 'Three.js', 'Motion', 'Spline', 'After Effects', 'Lottie', 'CSS Animation', 'WebGL'],
  useCases: [
    {
      title: 'Brand launch sites',
      body: 'A hero-quality launch site that makes investors, clients, and partners take the brand seriously from the first scroll.',
    },
    {
      title: 'SaaS product design',
      body: 'End-to-end product design for a web application, from information architecture and user flows through to a production-ready component library.',
    },
    {
      title: 'Motion and 3D brand experiences',
      body: 'GSAP scroll narratives, Three.js 3D environments, and Framer micro-interactions that make a digital product feel like a physical one.',
    },
  ],
  faq: [
    {
      q: 'Do you design for Arabic and English?',
      a: 'Yes. All our design work includes bilingual layouts with native Arabic RTL treatment. We do not retrofit LTR designs; we design both directions simultaneously.',
    },
    {
      q: 'Do you hand off design files or build the code too?',
      a: 'Both. We can deliver Figma files and design systems for your engineering team, or we can design and build the full product ourselves.',
    },
    {
      q: 'Can you redesign an existing product?',
      a: 'Yes. We start every redesign with an audit of the existing product: what works, what is broken, what the users actually need. We redesign with evidence, not aesthetics alone.',
    },
  ],
}

export const revalidate = 60

export default async function DesignServicePage() {
  return (
    <InnerShell>
      <ServicePage service={service} />
    </InnerShell>
  )
}
