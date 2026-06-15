import type { ProductDetailData } from './product-types'
import type { ReviewEntry } from './reviews'
import type { ProductQAEntry } from './product-qa'

export const productSampleData: ProductDetailData = {
  id: 'aura-sweater',
  slug: 'aura-sweater',
  name: 'Aura Sweater',
  brand: 'MERIDIAN',
  category: 'Knitwear',
  sku: 'MRD-AURA-001',
  rating: { value: 4.6, count: 218 },
  price: { amount: 128, currency: 'USD', formatted: '$128.00' },
  compareAtPrice: { amount: 168, currency: 'USD', formatted: '$168.00' },
  currency: 'USD',
  shortDescription: 'A fine-gauge merino sweater with a relaxed silhouette.',
  longDescription: (
    <p>Knit in Italy from 100% merino wool, the Aura is the kind of sweater that works for any day of the year. Layer it under a coat in winter, or wear it solo through spring. The bone color pairs with everything in your closet.</p>
  ),
  highlights: [
    '100% extra-fine merino wool',
    'Italian yarn, ethically sourced',
    'Relaxed fit, hits at the hip',
  ],
  images: [
    { src: '/images/aura-1.jpg', alt: 'Aura sweater — front', width: 800, height: 1000 },
    { src: '/images/aura-2.jpg', alt: 'Aura sweater — side', width: 800, height: 1000 },
    { src: '/images/aura-3.jpg', alt: 'Aura sweater — detail', width: 800, height: 1000 },
    { src: '/images/aura-4.jpg', alt: 'Aura sweater — back', width: 800, height: 1000 },
  ],
  variants: [
    {
      id: 'color',
      name: 'Color',
      type: 'color',
      options: [
        { id: 'slate', label: 'Slate', value: 'slate', swatch: '#3b3f46', inStock: true },
        { id: 'bone', label: 'Bone', value: 'bone', swatch: '#f5f0e8', inStock: true },
        { id: 'olive', label: 'Olive', value: 'olive', swatch: '#5b6a3a', inStock: false },
      ],
    },
    {
      id: 'size',
      name: 'Size',
      type: 'size',
      options: [
        { id: 'xs', label: 'XS', value: 'xs', inStock: true, availableCount: 3 },
        { id: 's', label: 'S', value: 's', inStock: true, availableCount: 8 },
        { id: 'm', label: 'M', value: 'm', inStock: true, availableCount: 12 },
        { id: 'l', label: 'L', value: 'l', inStock: true, availableCount: 5 },
        { id: 'xl', label: 'XL', value: 'xl', inStock: false },
      ],
    },
  ],
  specs: [
    { label: 'Material', value: '100% Merino Wool' },
    { label: 'Yarn', value: 'Italian, Zegna Baruffa' },
    { label: 'Fit', value: 'Relaxed' },
    { label: 'Care', value: 'Hand wash cold' },
    { label: 'Origin', value: 'Made in Italy' },
  ],
  accordions: [
    {
      id: 'materials',
      title: 'Materials & care',
      defaultOpen: true,
      content: (
        <ul className="flex flex-col gap-1.5 text-sm text-ink-700">
          <li>100% extra-fine merino wool</li>
          <li>Hand wash cold, lay flat to dry</li>
          <li>Do not bleach. Cool iron if needed.</li>
        </ul>
      ),
    },
    {
      id: 'shipping',
      title: 'Shipping & returns',
      content: (
        <div className="text-sm text-ink-700">
          <p>Free standard shipping on orders over $100. Express and international options available at checkout.</p>
          <p className="mt-2">Free returns within 30 days. Items must be unworn with original tags.</p>
        </div>
      ),
    },
    {
      id: 'sustainability',
      title: 'Sustainability',
      content: (
        <div className="text-sm text-ink-700">
          <p>Our merino is sourced from non-mulesed sheep farms in New Zealand and spun in Italy using renewable energy.</p>
        </div>
      ),
    },
  ],
  breadcrumbs: [
    { label: 'Home', href: '/' },
    { label: 'Shop', href: '/shop' },
    { label: 'Knitwear', href: '/shop/knitwear' },
    { label: 'Aura Sweater', href: '/shop/aura-sweater' },
  ],
  sustainability: [
    { label: 'Ethically sourced wool', icon: 'leaf' },
    { label: 'Recyclable packaging', icon: 'recycle' },
    { label: 'Made in Italy', icon: 'ruler' },
  ],
  shipping: [
    { label: 'Free standard shipping', detail: 'Arrives in 4–6 business days', icon: 'truck' },
    { label: 'Free 30-day returns', detail: 'On all unworn items with tags', icon: 'truck' },
    { label: '2-year quality warranty', detail: 'Covered against manufacturing defects', icon: 'truck' },
  ],
  inStock: true,
  lowStockThreshold: 5,
  availableCount: 3,
  categoryTags: ['knitwear', 'merino', 'sweater'],
  releaseDate: '2025-09-01',
  fitNotes: 'Model is 6\'1" and wears a size M. For a closer fit, we recommend sizing down.',
  careInstructions: ['Hand wash cold', 'Lay flat to dry', 'Do not bleach'],
}

export const sampleReviews: ReviewEntry[] = [
  {
    id: 'r1',
    author: { name: 'Mira Aalto', verifiedBuyer: true, reviewCount: 24 },
    rating: 5,
    title: 'Couldn\'t be happier',
    body: 'Beautifully knit. Holds shape after a hand-wash. The bone color is exactly as pictured.',
    createdAt: '2025-09-12',
    helpfulCount: 18,
    attributes: [{ label: 'Size', value: 'M' }],
  },
  {
    id: 'r2',
    author: { name: 'Theo Vega' },
    rating: 4,
    title: 'Great sweater, runs slightly large',
    body: 'I sized down and it fits perfectly. Quality is excellent for the price.',
    createdAt: '2025-08-22',
    helpfulCount: 9,
    photos: [{ src: '/images/reviews/theo.jpg', alt: 'Theo wearing the sweater' }],
  },
  {
    id: 'r3',
    author: { name: 'Imani Cole', verifiedBuyer: true },
    rating: 3,
    title: 'Decent, but itchy',
    body: 'It\'s merino so I expected softness. A bit scratchy on bare arms.',
    createdAt: '2025-07-04',
    helpfulCount: 4,
  },
  {
    id: 'r4',
    author: { name: 'Joaquín Ríos' },
    rating: 5,
    title: 'Beautiful knit',
    body: 'I bought this for my partner and they love it. The slate is gorgeous.',
    createdAt: '2025-06-12',
    helpfulCount: 7,
  },
]

export const sampleQAEntries: ProductQAEntry[] = [
  {
    id: 'q1',
    question: 'Is this sweater true to size?',
    askedBy: { name: 'Mira Aalto', verifiedBuyer: true, askCount: 3 },
    askedAt: '2025-09-12',
    voteCount: 12,
    isStaffAnswered: true,
    category: 'fit',
    answers: [
      {
        id: 'a1',
        body: 'It runs slightly large. We recommend sizing down if you prefer a closer fit.',
        author: { name: 'MERIDIAN Concierge', title: 'Customer Care', isMerchant: true, isStaff: true },
        createdAt: '2025-09-13',
        voteCount: 8,
        isOfficial: true,
        isAccepted: true,
      },
    ],
  },
  {
    id: 'q2',
    question: 'How should I wash this?',
    askedBy: { name: 'Theo Vega' },
    askedAt: '2025-08-22',
    voteCount: 4,
    category: 'care',
    answers: [
      {
        id: 'a2',
        body: 'Hand wash cold, lay flat to dry. Do not bleach.',
        author: { name: 'Imani Cole', verifiedBuyer: true },
        createdAt: '2025-08-23',
        voteCount: 5,
      },
    ],
  },
  {
    id: 'q3',
    question: 'Where is the wool sourced?',
    askedBy: { name: 'Lena Park' },
    askedAt: '2025-05-30',
    category: 'materials',
    answers: [
      {
        id: 'a3',
        body: 'Our merino is sourced from non-mulesed sheep farms in New Zealand and spun in Italy.',
        author: { name: 'MERIDIAN Concierge', title: 'Customer Care', isMerchant: true, isStaff: true },
        createdAt: '2025-05-31',
        voteCount: 3,
        isOfficial: true,
      },
    ],
  },
]
