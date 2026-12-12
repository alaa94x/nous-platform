import InnerShell from '@/components/layout/InnerShell'
import type { Metadata } from 'next'
import ServicePage, { type ServicePageData } from '@/sections/service/ServicePage'
import { serviceMetadata } from '@/lib/service-seo'

export const metadata: Metadata = serviceMetadata('ai', 'en')

const service: ServicePageData = {
  name: 'Artificial Intelligence',
  nameAr: 'الذكاء الاصطناعي',
  slug: 'ai',
  tagline: 'Custom AI that does real work for your team.',
  description:
    'We design, build, and deploy production-grade AI systems, from large language model integrations and retrieval-augmented generation pipelines to custom NLP models and AI agents. Every system we build is grounded in real business outcomes, not technology for its own sake.',
  whatWeDeliver: [
    'LLM integration (GPT, Claude, Gemini and open-source models)',
    'Retrieval-Augmented Generation (RAG) pipelines',
    'Custom AI agents and autonomous workflows',
    'Natural language processing and text classification',
    'Computer vision and image analysis systems',
    'AI-powered search and recommendation engines',
    'Fine-tuned models on proprietary data',
    'AI readiness assessments and architecture consulting',
  ],
  techStack: ['Python', 'LangChain', 'LlamaIndex', 'OpenAI', 'Anthropic Claude', 'TensorFlow', 'PyTorch', 'Pinecone', 'Weaviate', 'FastAPI', 'AWS', 'GCP'],
  useCases: [
    {
      title: 'Intelligent document processing',
      body: 'Extract, classify, and summarize contracts, invoices, and reports at scale. Reduce manual review time and eliminate transcription errors.',
    },
    {
      title: 'Customer-facing AI assistants',
      body: 'Arabic and English chatbots that understand context, access your product data in real time, and hand off to human agents when needed.',
    },
    {
      title: 'Internal knowledge systems',
      body: 'Give your team instant access to company knowledge through a RAG-powered assistant that cites sources and stays current.',
    },
  ],
  faq: [
    {
      q: 'Do you build AI systems in Arabic?',
      a: 'Yes. We build bilingual AI products with native Arabic-language support, including RTL interfaces and Arabic NLP where required.',
    },
    {
      q: 'Can you integrate AI into our existing software?',
      a: 'Yes. Most of our AI engagements are integrations into existing platforms, not greenfield builds. We work with your current stack.',
    },
    {
      q: 'How long does an AI project take?',
      a: 'A focused AI integration typically takes 4-8 weeks from scope to production. More complex systems with custom model training take 3-6 months.',
    },
  ],
}

export const revalidate = 60

export default async function AIServicePage() {
  return (
    <InnerShell>
      <ServicePage service={service} />
    </InnerShell>
  )
}
