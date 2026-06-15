import type { ProductStatus, ProductType, ProductVisibility } from './products-types'

export const PRODUCTS_CONFIG = {
  statuses: ['draft', 'active', 'archived', 'out_of_stock', 'discontinued'] as ProductStatus[],
  visibilities: ['visible', 'hidden', 'catalog_only', 'search_only'] as ProductVisibility[],
  types: ['physical', 'digital', 'bundle', 'subscription', 'service'] as ProductType[],
  maxNameLength: 200,
  maxDescriptionLength: 5000,
  maxShortDescriptionLength: 500,
  maxTagCount: 30,
  maxCategoryCount: 10,
  maxImageCount: 20,
  maxVariantCount: 100,
  maxRelatedCount: 20,
  maxKeywordCount: 20,
  lowStockThreshold: 10,
  isValidStatus: (s: string): s is ProductStatus => (['draft', 'active', 'archived', 'out_of_stock', 'discontinued'] as string[]).includes(s),
  isValidVisibility: (v: string): v is ProductVisibility => (['visible', 'hidden', 'catalog_only', 'search_only'] as string[]).includes(v),
  isValidType: (t: string): t is ProductType => (['physical', 'digital', 'bundle', 'subscription', 'service'] as string[]).includes(t),
  allowedStatusTransitions: {
    draft: ['active', 'archived'],
    active: ['draft', 'archived', 'out_of_stock', 'discontinued'],
    archived: ['active', 'draft'],
    out_of_stock: ['active', 'discontinued'],
    discontinued: [],
  } as Record<ProductStatus, ProductStatus[]>,
}
