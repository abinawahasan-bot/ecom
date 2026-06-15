import { Money } from '@ecom/utils';

import { useTranslator } from '@/lib/i18n/context';
import { formatPrice } from '@/lib/format/price';
import { cn } from '@/lib/utils';

export type ProductCardData = {
  readonly id: string;
  readonly handle: string;
  readonly title: string;
  readonly vendor?: string;
  readonly image: { url: string; alt: string; width: number; height: number };
  readonly imageHover?: { url: string; alt: string; width: number; height: number };
  readonly price: { amount: string; currencyCode: string };
  readonly compareAtPrice?: { amount: string; currencyCode: string };
  readonly availableForSale: boolean;
  readonly href: string;
  readonly priority?: boolean;
};

export function ProductCard({
  product,
  className,
  priority = false,
}: {
  readonly product: ProductCardData;
  readonly className?: string;
  readonly priority?: boolean;
}): React.ReactElement {
  const t = useTranslator();

  const price = Money.fromDTO(product.price);
  const compareAt = product.compareAtPrice ? Money.fromDTO(product.compareAtPrice) : undefined;
  const onSale = compareAt && compareAt.compare(price) > 0;

  return (
    <article className={cn('group relative', className)}>
      <a href={product.href} className="block" aria-label={product.title}>
        <div className="relative aspect-[3/4] bg-bg-surface overflow-hidden rounded-md">
          <img
            src={product.image.url}
            alt={product.image.alt}
            width={product.image.width}
            height={product.image.height}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-slow group-hover:opacity-0"
          />
          {product.imageHover ? (
            <img
              src={product.imageHover.url}
              alt={product.imageHover.alt}
              width={product.imageHover.width}
              height={product.imageHover.height}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-slow group-hover:opacity-100"
            />
          ) : null}

          {!product.availableForSale ? (
            <div className="absolute top-3 left-3 bg-bg-canvas/90 text-fg-primary text-xs px-2 py-1 rounded-full">
              {t.t('product.outOfStock')}
            </div>
          ) : null}

          {onSale ? (
            <div className="absolute top-3 right-3 bg-danger-bg text-danger-fg text-xs px-2 py-1 rounded-full">
              {t.t('nav.shop')} −
              {Math.round(((Number(compareAt!.major) - Number(price.major)) / Number(compareAt!.major)) * 100)}%
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-col gap-1">
          {product.vendor ? <p className="text-xs text-fg-tertiary">{product.vendor}</p> : null}
          <h3 className="text-sm font-medium leading-snug">{product.title}</h3>
          <div className="flex items-baseline gap-2 text-sm">
            <span className={onSale ? 'text-danger-fg' : 'text-fg-primary'}>
              {formatPrice(price.toDTO(), t.locale)}
            </span>
            {onSale ? (
              <span className="text-fg-tertiary line-through text-xs">
                {formatPrice(compareAt!.toDTO(), t.locale)}
              </span>
            ) : null}
          </div>
        </div>
      </a>
    </article>
  );
}

export function ProductCardSkeleton(): React.ReactElement {
  return (
    <div className="animate-pulse">
      <div className="aspect-[3/4] bg-bg-surface rounded-md" />
      <div className="mt-4 h-3 w-16 bg-bg-surface rounded" />
      <div className="mt-2 h-4 w-3/4 bg-bg-surface rounded" />
      <div className="mt-2 h-3 w-12 bg-bg-surface rounded" />
    </div>
  );
}
