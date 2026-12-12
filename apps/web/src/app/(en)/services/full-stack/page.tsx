import InnerShell from '@/components/layout/InnerShell'
import type { Metadata } from 'next'
import ServicePage, { type ServicePageData } from '@/sections/service/ServicePage'
import { serviceMetadata } from '@/lib/service-seo'

export const metadata: Metadata = serviceMetadata('full-stack', 'en')

const service: ServicePageData = {
  name: 'Full-Stack Engineering',
  nameAr: 'هندسة البرمجيات المتكاملة',
  slug: 'full-stack',
  tagline: 'Web platforms and APIs built to grow with you.',
  description:
    'We build production-grade web applications from frontend to backend: React and Next.js on the frontend, Node.js, Go, or Python on the backend, PostgreSQL or Supabase as the data layer. We are a senior team that writes clean, maintainable code with no dependency on offshore sub-contractors.',
  whatWeDeliver: [
    'React and Next.js web applications (App Router, RSC)',
    'REST and GraphQL API design and development',
    'Real-time features (WebSockets, Server-Sent Events)',
    'Authentication, authorization, and role-based access',
    'Admin dashboards and content management systems',
    'Database design, migrations, and query optimization',
    'Third-party API integrations (payments, CRM, ERP)',
    'Performance auditing and Core Web Vitals optimization',
  ],
  techStack: ['React', 'Next.js', 'TypeScript', 'Node.js', 'Go', 'Python', 'PostgreSQL', 'Supabase', 'Redis', 'Prisma', 'tRPC', 'Tailwind CSS'],
  useCases: [
    {
      title: 'SaaS platforms',
      body: 'Multi-tenant web applications with billing, onboarding, and analytics built in from day one.',
    },
    {
      title: 'Internal tools and dashboards',
      body: 'Replace spreadsheets and manual processes with a custom tool that fits how your team actually works.',
    },
    {
      title: 'API-first products',
      body: 'A well-designed API that powers your web app, mobile app, and partner integrations from a single source of truth.',
    },
  ],
  faq: [
    {
      q: 'Do you work with existing codebases?',
      a: 'Yes. We take on legacy code, rewrites, and greenfield projects. We will audit your existing codebase before scoping any engagement.',
    },
    {
      q: 'Do you support Arabic and RTL layouts?',
      a: 'Yes. Every web application we build is bilingual-ready with native RTL support for Arabic.',
    },
    {
      q: 'Can you maintain the application after launch?',
      a: 'Yes. We offer ongoing retainer agreements for continued development, maintenance, and performance monitoring.',
    },
  ],
}

export const revalidate = 60

export default async function FullStackServicePage() {
  return (
    <InnerShell>
      <ServicePage service={service} />
    </InnerShell>
  )
}
