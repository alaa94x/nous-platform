import InnerShell from '@/components/layout/InnerShell'
import type { Metadata } from 'next'
import ServicePage, { type ServicePageData } from '@/sections/service/ServicePage'
import { serviceMetadata } from '@/lib/service-seo'

export const metadata: Metadata = serviceMetadata('ecommerce', 'en')

const service: ServicePageData = {
  name: 'E-Commerce Solutions',
  nameAr: 'حلول التجارة الإلكترونية',
  slug: 'ecommerce',
  tagline: 'Online stores built to sell, in every language your customers speak.',
  description:
    'We design and develop e-commerce platforms built for any market, bilingual from day one, integrated with local payment gateways, and optimized for how people really shop: on their phones. Whether you need a Shopify store, a headless storefront, or a fully custom platform, we deliver it complete.',
  whatWeDeliver: [
    'Shopify store design, development, and theme customization',
    'Headless Shopify with Next.js custom storefront',
    'WooCommerce and custom e-commerce builds',
    'Bilingual Arabic/English storefronts with RTL',
    'Payment gateway integration (Tap, KNET, Mada, Stripe)',
    'Inventory management and ERP integration',
    'WhatsApp order notifications and customer support automation',
    'Conversion rate optimization and A/B testing setup',
  ],
  techStack: ['Shopify', 'Shopify Storefront API', 'Next.js', 'WooCommerce', 'Stripe', 'Tap Payments', 'Twilio', 'Klaviyo', 'PostgreSQL', 'Supabase'],
  useCases: [
    {
      title: 'Fashion and apparel',
      body: 'Premium bilingual storefronts with editorial design, size guides, and WhatsApp-based post-purchase support for fashion brands.',
    },
    {
      title: 'Food and specialty retail',
      body: 'Product catalogs with rich media, subscription options, and delivery zone management for food brands.',
    },
    {
      title: 'B2B wholesale platforms',
      body: 'Private wholesale portals with tiered pricing, bulk ordering, and quote-request workflows for distributors.',
    },
  ],
  faq: [
    {
      q: 'Can you build a Shopify store in Arabic?',
      a: 'Yes. We build fully bilingual Shopify stores with native RTL Arabic layouts, Arabic product descriptions, and Arabic checkout flows.',
    },
    {
      q: 'Which payment gateways do you integrate with?',
      a: 'We integrate with Tap Payments, KNET, Mada, Apple Pay, Stripe, and PayPal. We pick the gateway that fits your market and customers.',
    },
    {
      q: 'Do you offer ongoing store management after launch?',
      a: 'Yes. We offer retainer packages for ongoing design updates, feature additions, and technical maintenance.',
    },
  ],
}

export const revalidate = 60

export default async function EcommerceServicePage() {
  return (
    <InnerShell>
      <ServicePage service={service} />
    </InnerShell>
  )
}
