import type { FaqCategory, FaqItem, FaqLocale, FaqStatus } from '@/lib/faq'

export function buildFaqCategory(overrides: Partial<FaqCategory> = {}): FaqCategory {
  return {
    id: 'fcat_test_1',
    code: 'shipping',
    label: 'Shipping',
    description: 'A test category',
    order: 0,
    isActive: true,
    itemCount: 0,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

export function buildFaqItem(overrides: Partial<FaqItem> = {}): FaqItem {
  return {
    id: 'fitm_test_1',
    questionNumber: 'FAQ-000001',
    question: 'How do I return?',
    answer: 'Visit our returns page.',
    categoryId: 'c1',
    tags: [],
    status: 'published',
    locales: ['en'],
    authorEmail: 'support@meridian.test',
    viewCount: 0,
    helpfulCount: 0,
    notHelpfulCount: 0,
    relatedItemIds: [],
    searchKeywords: [],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

export function buildFaqCategorySeed(): FaqCategory[] {
  return [
    buildFaqCategory({ id: 'c1', code: 'shipping', label: 'Shipping & Delivery', description: 'Questions about shipping methods, timing, and tracking.', order: 0 }),
    buildFaqCategory({ id: 'c2', code: 'returns', label: 'Returns & Exchanges', description: 'How to return or exchange items.', order: 1 }),
    buildFaqCategory({ id: 'c3', code: 'account', label: 'Account & Profile', description: 'Account settings, password, profile management.', order: 2 }),
    buildFaqCategory({ id: 'c4', code: 'products', label: 'Products & Sizing', description: 'Product details, sizing, materials, and care.', order: 3 }),
    buildFaqCategory({ id: 'c5', code: 'orders', label: 'Orders & Payment', description: 'Order status, payment methods, and receipts.', order: 4 }),
    buildFaqCategory({ id: 'c6', code: 'payment', label: 'Payment & Billing', description: 'Payment options, billing issues, and gift cards.', order: 5 }),
  ]
}

export function buildFaqItemSeed(): { item: FaqItem; categoryId: string }[] {
  return [
    { categoryId: 'c1', item: buildFaqItem({ id: 'i1', questionNumber: 'FAQ-000001', question: 'How long does standard shipping take?', answer: 'Standard shipping arrives in 3-5 business days within the continental US. International orders typically arrive in 7-14 business days.', status: 'published', viewCount: 12500, helpfulCount: 980, notHelpfulCount: 42, locales: ['en', 'es', 'fr'], tags: ['shipping', 'timing'], publishedAt: '2024-12-01T00:00:00.000Z' }) },
    { categoryId: 'c1', item: buildFaqItem({ id: 'i2', questionNumber: 'FAQ-000002', question: 'Do you offer expedited shipping?', answer: 'Yes, we offer 2-day and overnight shipping options at checkout. Expedited orders placed before 12pm ET ship the same business day.', status: 'published', viewCount: 8200, helpfulCount: 612, notHelpfulCount: 28, locales: ['en'], tags: ['shipping', 'expedited'] }) },
    { categoryId: 'c2', item: buildFaqItem({ id: 'i3', questionNumber: 'FAQ-000003', question: 'What is your return policy?', answer: 'We accept returns within 30 days of delivery for unworn items in original condition. Final sale items are not eligible for return. Use the prepaid label included in your order.', status: 'published', viewCount: 21000, helpfulCount: 1850, notHelpfulCount: 95, locales: ['en', 'es', 'fr', 'de'], tags: ['returns', 'policy'], publishedAt: '2024-11-15T00:00:00.000Z' }) },
    { categoryId: 'c2', item: buildFaqItem({ id: 'i4', questionNumber: 'FAQ-000004', question: 'How do I exchange a different size?', answer: 'Request an exchange through your order page. We will send the new size with a prepaid return label for the original.', status: 'published', viewCount: 7400, helpfulCount: 540, notHelpfulCount: 18, locales: ['en'] }) },
    { categoryId: 'c3', item: buildFaqItem({ id: 'i5', questionNumber: 'FAQ-000005', question: 'How do I reset my password?', answer: 'Click "Forgot password" on the sign-in page and enter your email. We will send a secure link to reset your password.', status: 'published', viewCount: 5400, helpfulCount: 410, notHelpfulCount: 22, locales: ['en', 'es', 'fr', 'de', 'ja'], tags: ['account', 'password'] }) },
    { categoryId: 'c4', item: buildFaqItem({ id: 'i6', questionNumber: 'FAQ-000006', question: 'How do I find my size?', answer: 'Refer to the size guide on each product page. It includes measurements in inches and centimeters with a fit recommendation.', status: 'published', viewCount: 9800, helpfulCount: 720, notHelpfulCount: 35, locales: ['en', 'ja'], tags: ['sizing'] }) },
    { categoryId: 'c5', item: buildFaqItem({ id: 'i7', questionNumber: 'FAQ-000007', question: 'Can I modify or cancel my order?', answer: 'Orders can be modified or cancelled within 30 minutes of placement from your order page. After that, the order is locked for fulfillment.', status: 'published', viewCount: 6200, helpfulCount: 480, notHelpfulCount: 40, locales: ['en'] }) },
    { categoryId: 'c6', item: buildFaqItem({ id: 'i8', questionNumber: 'FAQ-000008', question: 'What payment methods do you accept?', answer: 'We accept Visa, Mastercard, American Express, Discover, PayPal, Apple Pay, Google Pay, and Klarna installments.', status: 'published', viewCount: 11200, helpfulCount: 890, notHelpfulCount: 25, locales: ['en', 'es', 'fr', 'de'], tags: ['payment'] }) },
    { categoryId: 'c6', item: buildFaqItem({ id: 'i9', questionNumber: 'FAQ-000009', question: 'Do you offer gift cards?', answer: 'Yes, digital gift cards are available in amounts from $25 to $500. Physical gift cards can be shipped with free standard shipping.', status: 'draft', viewCount: 0, locales: ['en'] }) },
    { categoryId: 'c4', item: buildFaqItem({ id: 'i10', questionNumber: 'FAQ-000010', question: 'How should I care for wool garments?', answer: 'Dry clean or hand wash in cold water with a wool-safe detergent. Lay flat to dry on a clean towel. Store folded with cedar to deter moths.', status: 'published', viewCount: 3400, helpfulCount: 280, notHelpfulCount: 12, locales: ['en'] }) },
  ]
}

export function buildFaqItems(n: number, categoryIds: string[]): FaqItem[] {
  const locales: FaqLocale[] = ['en', 'es', 'fr', 'de', 'ja']
  const statuses: FaqStatus[] = ['draft', 'published', 'archived']
  return Array.from({ length: n }).map((_, i) => buildFaqItem({
    id: `fitm_${i}`,
    questionNumber: `FAQ-${(i + 1).toString().padStart(6, '0')}`,
    question: `Question ${i + 1}`,
    answer: `Answer for question ${i + 1}.`,
    categoryId: categoryIds[i % categoryIds.length] ?? 'c1',
    status: statuses[i % statuses.length] ?? 'draft',
    locales: [locales[i % locales.length] ?? 'en'],
  }))
}
