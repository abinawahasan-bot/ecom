import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { ProductCard, ProductCardSkeleton, type ProductCardData } from '@/components/product/product-card';
import { ArrowRightIcon } from '@/components/icons/arrow-right';

const FEATURED: ReadonlyArray<ProductCardData> = [
  {
    id: 'p1',
    handle: 'essential-tee-white',
    title: 'Essential Tee',
    vendor: 'ECOM',
    image: {
      url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=1200&q=80&auto=format&fit=crop',
      alt: 'Essential Tee in white on a neutral background',
      width: 1200,
      height: 1600,
    },
    imageHover: {
      url: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=1200&q=80&auto=format&fit=crop',
      alt: 'Essential Tee in white, back view',
      width: 1200,
      height: 1600,
    },
    price: { amount: '3500', currencyCode: 'USD' },
    availableForSale: true,
    href: '/products/essential-tee-white',
  },
  {
    id: 'p2',
    handle: 'merino-crew-charcoal',
    title: 'Merino Crew',
    vendor: 'ECOM',
    image: {
      url: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=1200&q=80&auto=format&fit=crop',
      alt: 'Merino crew neck sweater in charcoal',
      width: 1200,
      height: 1600,
    },
    price: { amount: '12500', currencyCode: 'USD' },
    availableForSale: true,
    href: '/products/merino-crew-charcoal',
  },
  {
    id: 'p3',
    handle: 'wide-leg-trouser-stone',
    title: 'Wide Leg Trouser',
    vendor: 'ECOM',
    image: {
      url: 'https://images.unsplash.com/photo-1593030103066-0093718efeb9?w=1200&q=80&auto=format&fit=crop',
      alt: 'Wide-leg trouser in stone, full length',
      width: 1200,
      height: 1600,
    },
    price: { amount: '14800', currencyCode: 'USD' },
    compareAtPrice: { amount: '18500', currencyCode: 'USD' },
    availableForSale: true,
    href: '/products/wide-leg-trouser-stone',
  },
  {
    id: 'p4',
    handle: 'leather-derby-black',
    title: 'Leather Derby',
    vendor: 'ECOM Atelier',
    image: {
      url: 'https://images.unsplash.com/photo-1614252369475-531eba835eb1?w=1200&q=80&auto=format&fit=crop',
      alt: 'Leather derby shoes in black, side view',
      width: 1200,
      height: 1600,
    },
    price: { amount: '34500', currencyCode: 'USD' },
    availableForSale: true,
    href: '/products/leather-derby-black',
  },
];

const CATEGORIES: ReadonlyArray<{
  title: string;
  handle: string;
  description: string;
  image: string;
}> = [
  {
    title: 'New Arrivals',
    handle: 'new',
    description: 'Just landed.',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1600&q=80&auto=format&fit=crop',
  },
  {
    title: 'Knitwear',
    handle: 'knitwear',
    description: 'Quietly considered.',
    image: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=1600&q=80&auto=format&fit=crop',
  },
  {
    title: 'Outerwear',
    handle: 'outerwear',
    description: 'Made for the season.',
    image: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=1600&q=80&auto=format&fit=crop',
  },
];

export default function HomePage(): React.ReactElement {
  return (
    <>
      <Hero />
      <Suspense fallback={<FeaturedProductsSkeleton />}>
        <FeaturedProducts products={FEATURED} />
      </Suspense>
      <EditorialSplit />
      <CategoryGrid />
      <BrandPromise />
    </>
  );
}

function FeaturedProductsSkeleton(): React.ReactElement {
  return (
    <section className="container-page py-20 sm:py-28">
      <div className="flex items-end justify-between mb-10">
        <div>
          <div className="h-3 w-24 bg-bg-surface rounded" />
          <div className="mt-2 h-8 w-64 bg-bg-surface rounded" />
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-12 sm:gap-x-6">
        {[0, 1, 2, 3].map((i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </section>
  );
}

function Hero(): React.ReactElement {
  return (
    <section className="relative h-[85vh] min-h-[560px] w-full overflow-hidden bg-bg-surface">
      <Image
        src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=2400&q=85&auto=format&fit=crop"
        alt="Editorial still life of the autumn collection"
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
      <div className="absolute inset-0 container-page flex flex-col justify-end pb-16 sm:pb-24">
        <p className="eyebrow text-white/80">Autumn 2025</p>
        <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl text-white tracking-tight text-balance mt-2 max-w-3xl">
          The considered wardrobe, season after season.
        </h1>
        <p className="prose text-white/90 mt-4 max-w-xl">
          Refined essentials, made to last. Crafted from natural fibres, designed to be worn for years.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/collections/new"
            className="inline-flex items-center gap-2 bg-white text-fg-primary hover:bg-white/90 px-6 h-12 rounded-full font-medium transition-colors"
          >
            Shop the collection
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
          <Link
            href="/about"
            className="inline-flex items-center gap-2 bg-white/10 backdrop-blur text-white border border-white/30 hover:bg-white/20 px-6 h-12 rounded-full font-medium transition-colors"
          >
            Our story
          </Link>
        </div>
      </div>
    </section>
  );
}

function FeaturedProducts({ products }: { readonly products: ReadonlyArray<ProductCardData> }): React.ReactElement {
  return (
    <section className="container-page py-20 sm:py-28" aria-labelledby="featured-heading">
      <div className="flex items-end justify-between mb-10">
        <div>
          <p className="eyebrow">Selected pieces</p>
          <h2 id="featured-heading" className="font-display text-3xl sm:text-4xl mt-2 tracking-tight">
            New in this week
          </h2>
        </div>
        <Link
          href="/products"
          className="hidden sm:inline-flex items-center gap-1 text-sm hover:underline"
        >
          View all
          <ArrowRightIcon className="w-4 h-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-12 sm:gap-x-6">
        {products.map((p, i) => (
          <ProductCard key={p.id} product={p} priority={i < 2} />
        ))}
      </div>
    </section>
  );
}

function EditorialSplit(): React.ReactElement {
  return (
    <section className="bg-bg-surface" aria-labelledby="editorial-heading">
      <div className="container-page py-20 sm:py-28 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div className="relative aspect-[4/5] lg:aspect-[3/4] rounded-md overflow-hidden order-2 lg:order-1">
          <Image
            src="https://images.unsplash.com/photo-1485518882345-15568b007407?w=1600&q=85&auto=format&fit=crop"
            alt="A model wearing a tailored wool coat in an editorial setting"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="order-1 lg:order-2">
          <p className="eyebrow">The Wool Coat</p>
          <h2 id="editorial-heading" className="font-display text-3xl sm:text-5xl mt-2 tracking-tight text-balance">
            A single coat, made to be worn for a decade.
          </h2>
          <p className="prose mt-6 text-base sm:text-lg">
            Cut from a 750gsm Italian wool, finished by hand in our partner atelier in Biella.
            The kind of piece that gets better with every winter — and that you reach for,
            without thinking, every time you walk out the door.
          </p>
          <dl className="mt-10 grid grid-cols-2 gap-6 max-w-md">
            <div>
              <dt className="eyebrow">Material</dt>
              <dd className="mt-1 text-sm">100% Italian virgin wool</dd>
            </div>
            <div>
              <dt className="eyebrow">Construction</dt>
              <dd className="mt-1 text-sm">Hand-finished in Biella</dd>
            </div>
            <div>
              <dt className="eyebrow">Lining</dt>
              <dd className="mt-1 text-sm">Cupro, naturally breathable</dd>
            </div>
            <div>
              <dt className="eyebrow">Care</dt>
              <dd className="mt-1 text-sm">Dry clean only</dd>
            </div>
          </dl>
          <Link
            href="/products/wool-coat-camel"
            className="mt-10 inline-flex items-center gap-2 btn-primary"
          >
            Shop the coat
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function CategoryGrid(): React.ReactElement {
  return (
    <section className="container-page py-20 sm:py-28" aria-labelledby="categories-heading">
      <h2 id="categories-heading" className="sr-only">
        Shop by category
      </h2>
      <div className="grid md:grid-cols-3 gap-4 sm:gap-6">
        {CATEGORIES.map((cat) => (
          <Link
            key={cat.handle}
            href={`/collections/${cat.handle}`}
            className="group relative aspect-[4/5] overflow-hidden rounded-md bg-bg-surface"
          >
            <Image
              src={cat.image}
              alt={cat.title}
              fill
              sizes="(min-width: 768px) 33vw, 100vw"
              className="object-cover transition-transform duration-slower group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <p className="eyebrow text-white/80">{cat.description}</p>
              <p className="font-display text-2xl sm:text-3xl mt-1">{cat.title}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm">
                Shop
                <ArrowRightIcon className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function BrandPromise(): React.ReactElement {
  const promises = [
    {
      title: 'Made to last',
      body: 'We choose natural fibres and partner with ateliers who share our belief: fewer, better things.',
    },
    {
      title: 'Free shipping & returns',
      body: 'On all orders, no minimum. Free 30-day returns within the EU, US, JP, and ID.',
    },
    {
      title: 'Carbon-neutral delivery',
      body: 'Every order is offset through verified forestry projects. We report emissions quarterly.',
    },
  ];

  return (
    <section className="container-page pb-20 sm:pb-28" aria-labelledby="promise-heading">
      <h2 id="promise-heading" className="sr-only">
        Our promise
      </h2>
      <div className="grid md:grid-cols-3 gap-10 sm:gap-16">
        {promises.map((p) => (
          <div key={p.title}>
            <h3 className="font-display text-lg">{p.title}</h3>
            <p className="prose mt-2 text-sm">{p.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
