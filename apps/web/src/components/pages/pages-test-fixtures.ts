import type { StaticPage, StaticPageSection, StaticPageStatus, StaticPageTemplate } from '@/lib/pages'

export function buildStaticPageSection(overrides: Partial<StaticPageSection> = {}): StaticPageSection {
  return {
    id: 'sec_test_1',
    type: 'body',
    title: 'Section title',
    body: 'Section body content for the page section.',
    metadata: { key: 'value' },
    order: 1,
    ...overrides,
  }
}

export function buildStaticPage(overrides: Partial<StaticPage> = {}): StaticPage {
  return {
    id: 'page_test_1',
    pageNumber: 'PGE-000001',
    slug: 'about',
    title: 'About MERIDIAN',
    excerpt: 'Learn about MERIDIAN, a fashion brand focused on considered essentials.',
    content: 'MERIDIAN crafts considered essentials from sustainable materials. Founded in 2018, we believe in timeless design, ethical production, and circular fashion.',
    status: 'published',
    template: 'about',
    sections: [],
    authorEmail: 'team@meridian.test',
    viewCount: 0,
    shareCount: 0,
    searchKeywords: ['about', 'company', 'mission'],
    seoTitle: 'About MERIDIAN',
    seoDescription: 'Learn about MERIDIAN.',
    seoKeywords: ['about', 'company'],
    relatedPageIds: [],
    availableLocales: ['en'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

export function buildStaticPageSeed(): StaticPage[] {
  return [
    buildStaticPage({
      id: 'pg1', pageNumber: 'PGE-000001', slug: 'about', title: 'About MERIDIAN', template: 'about',
      excerpt: 'Learn about our company, our mission, and the team behind MERIDIAN.',
      content: 'MERIDIAN crafts considered essentials from sustainable materials. Founded in 2018, we believe in timeless design, ethical production, and circular fashion. Every piece is designed in our Copenhagen studio and produced by carefully selected partners in Portugal, Italy, and Japan.',
      status: 'published', viewCount: 48200, shareCount: 1240, publishedAt: '2024-01-15T00:00:00.000Z',
      sections: [
        buildStaticPageSection({ id: 's1', type: 'hero', title: 'Considered by design', body: 'Six generations of textile tradition, reimagined for modern life.', order: 1 }),
        buildStaticPageSection({ id: 's2', type: 'body', title: 'Our story', body: 'Founded in 2018, MERIDIAN began as a small project to create a single white shirt. We have grown, but our commitment to quality, sustainability, and timeless design remains unchanged.', order: 2 }),
        buildStaticPageSection({ id: 's3', type: 'stats', title: 'By the numbers', body: '150+ styles · 4 ateliers · 12 countries · 0 short-lived collections', metadata: { products: '150+', ateliers: '4', countries: '12' }, order: 3 }),
      ],
      seoKeywords: ['about', 'company', 'mission', 'sustainability'],
    }),
    buildStaticPage({
      id: 'pg2', pageNumber: 'PGE-000002', slug: 'sustainability', title: 'Sustainability', template: 'sustainability',
      excerpt: 'Our commitment to sustainable materials, ethical production, and circular fashion.',
      content: 'We are committed to reducing our environmental impact at every stage of the product lifecycle. From organic cotton to recycled wool, every material is chosen for its environmental credentials.',
      status: 'published', viewCount: 32800, shareCount: 980, publishedAt: '2024-02-10T00:00:00.000Z',
      sections: [
        buildStaticPageSection({ id: 's4', type: 'rich_text', title: 'Our commitments', body: 'By 2027, 100% of our materials will be organic, recycled, or regenerative.', order: 1 }),
        buildStaticPageSection({ id: 's5', type: 'stats', title: 'Progress', body: '78% sustainable materials · 100% carbon-neutral shipping · 0 plastic in packaging', metadata: { sustainable: '78', carbon: '100', plastic: '0' }, order: 2 }),
      ],
      seoKeywords: ['sustainability', 'environment', 'materials'],
    }),
    buildStaticPage({
      id: 'pg3', pageNumber: 'PGE-000003', slug: 'contact', title: 'Contact us', template: 'contact',
      excerpt: 'Get in touch with the MERIDIAN team for support, press, or partnership inquiries.',
      content: 'Our customer support team is available Monday through Friday, 9am to 6pm CET. Reach us by email, phone, or live chat.',
      status: 'published', viewCount: 21400, shareCount: 320, publishedAt: '2024-03-01T00:00:00.000Z',
      sections: [
        buildStaticPageSection({ id: 's6', type: 'form', title: 'Send us a message', body: 'Fill out the form below and we will respond within 24 hours.', order: 1, ctaLabel: 'Send message', ctaUrl: 'mailto:hello@meridian.test' }),
        buildStaticPageSection({ id: 's7', type: 'locations', title: 'Visit us', body: 'Copenhagen · Paris · New York · Tokyo', metadata: { cities: '4' }, order: 2 }),
      ],
    }),
    buildStaticPage({
      id: 'pg4', pageNumber: 'PGE-000004', slug: 'careers', title: 'Careers', template: 'careers',
      excerpt: 'Join the MERIDIAN team and help shape the future of considered fashion.',
      content: 'We are always looking for talented people who share our values. Explore current openings across design, production, technology, and customer experience.',
      status: 'published', viewCount: 18600, shareCount: 280, publishedAt: '2024-04-15T00:00:00.000Z',
      sections: [
        buildStaticPageSection({ id: 's8', type: 'team', title: 'Meet the team', body: 'A diverse team of 140 people across 8 countries.', order: 1, metadata: { headcount: '140' } }),
        buildStaticPageSection({ id: 's9', type: 'cta', title: 'Open positions', body: 'Browse current openings and apply.', order: 2, ctaLabel: 'View open roles', ctaUrl: '/careers/jobs' }),
      ],
    }),
    buildStaticPage({
      id: 'pg5', pageNumber: 'PGE-000005', slug: 'press', title: 'Press', template: 'press',
      excerpt: 'Press releases, media kit, and contact information for journalists.',
      content: 'For press inquiries, please contact our communications team. We are happy to provide high-resolution imagery, product samples, and interviews with our founders.',
      status: 'published', viewCount: 9200, shareCount: 140, publishedAt: '2024-05-01T00:00:00.000Z',
      sections: [
        buildStaticPageSection({ id: 's10', type: 'press_release', title: 'Latest release', body: 'MERIDIAN launches circular denim line', order: 1, metadata: { date: '2025-05-20' } }),
        buildStaticPageSection({ id: 's11', type: 'gallery', title: 'Media kit', body: 'Logos, brand assets, and product imagery', order: 2 }),
      ],
    }),
    buildStaticPage({
      id: 'pg6', pageNumber: 'PGE-000006', slug: 'stores', title: 'Our stores', template: 'stores',
      excerpt: 'Visit MERIDIAN in our flagship stores worldwide.',
      content: 'We have flagship stores in Copenhagen, Paris, New York, and Tokyo. Each store is designed to reflect the local context while embodying the MERIDIAN aesthetic.',
      status: 'published', viewCount: 15200, shareCount: 410, publishedAt: '2024-06-01T00:00:00.000Z',
      sections: [
        buildStaticPageSection({ id: 's12', type: 'locations', title: 'Flagship stores', body: 'Copenhagen · Paris · New York · Tokyo', order: 1 }),
        buildStaticPageSection({ id: 's13', type: 'gallery', title: 'Inside the stores', body: 'Photography by Martin Adolfsson', order: 2 }),
      ],
    }),
    buildStaticPage({
      id: 'pg7', pageNumber: 'PGE-000007', slug: 'terms', title: 'Terms of service', template: 'terms',
      excerpt: 'The terms and conditions governing your use of the MERIDIAN website and services.',
      content: 'These terms of service govern your use of the MERIDIAN website and any related services. By accessing or using our services, you agree to be bound by these terms.',
      status: 'published', viewCount: 4800, shareCount: 22, publishedAt: '2024-07-01T00:00:00.000Z',
      availableLocales: ['en', 'es', 'fr', 'de', 'ja'],
      sections: [
        buildStaticPageSection({ id: 's14', type: 'rich_text', title: '1. Acceptance of terms', body: 'By using our services, you accept these terms in full.', order: 1 }),
        buildStaticPageSection({ id: 's15', type: 'rich_text', title: '2. Use of services', body: 'You may use our services only for lawful purposes and in accordance with these terms.', order: 2 }),
        buildStaticPageSection({ id: 's16', type: 'rich_text', title: '3. Limitation of liability', body: 'To the maximum extent permitted by law, MERIDIAN shall not be liable for any indirect, incidental, or consequential damages.', order: 3 }),
      ],
    }),
    buildStaticPage({
      id: 'pg8', pageNumber: 'PGE-000008', slug: 'privacy', title: 'Privacy policy', template: 'privacy',
      excerpt: 'How we collect, use, and protect your personal information.',
      content: 'At MERIDIAN, we take your privacy seriously. This policy describes what personal data we collect, how we use it, and the rights you have over your data.',
      status: 'published', viewCount: 5200, shareCount: 28, publishedAt: '2024-07-15T00:00:00.000Z',
      availableLocales: ['en', 'es', 'fr', 'de', 'ja'],
      sections: [
        buildStaticPageSection({ id: 's17', type: 'rich_text', title: 'Data we collect', body: 'We collect information you provide directly, automatically through your use of our services, and from trusted third parties.', order: 1 }),
        buildStaticPageSection({ id: 's18', type: 'rich_text', title: 'How we use your data', body: 'We use your data to provide and improve our services, process orders, and communicate with you.', order: 2 }),
      ],
    }),
    buildStaticPage({
      id: 'pg9', pageNumber: 'PGE-000009', slug: 'gift-cards', title: 'Gift cards', template: 'gift_cards',
      excerpt: 'Digital and physical gift cards for the MERIDIAN collection.',
      content: 'Give the gift of considered design. Digital gift cards are delivered instantly by email, physical gift cards ship with free standard shipping.',
      status: 'draft', viewCount: 0, shareCount: 0,
      sections: [
        buildStaticPageSection({ id: 's19', type: 'hero', title: 'Give the gift of MERIDIAN', body: 'Available in amounts from $25 to $500', order: 1 }),
      ],
    }),
    buildStaticPage({
      id: 'pg10', pageNumber: 'PGE-000010', slug: 'size-guide', title: 'Size guide', template: 'size_guide',
      excerpt: 'Comprehensive sizing charts for all MERIDIAN garments.',
      content: 'Find your perfect fit with our detailed sizing charts. Measurements are provided in both inches and centimeters.',
      status: 'archived', viewCount: 1200, shareCount: 8, archivedAt: '2024-12-01T00:00:00.000Z',
      availableLocales: ['en', 'fr', 'de', 'ja'],
    }),
  ]
}

export function buildStaticPages(n: number): StaticPage[] {
  const statuses: StaticPageStatus[] = ['draft', 'published', 'archived']
  const templates: StaticPageTemplate[] = ['about', 'contact', 'terms', 'privacy', 'custom']
  return Array.from({ length: n }).map((_, i) => buildStaticPage({
    id: `pg_${i}`,
    pageNumber: `PGE-${(i + 1).toString().padStart(6, '0')}`,
    slug: `page-${i + 1}`,
    title: `Page ${i + 1}`,
    status: statuses[i % statuses.length] ?? 'draft',
    template: templates[i % templates.length] ?? 'custom',
  }))
}
