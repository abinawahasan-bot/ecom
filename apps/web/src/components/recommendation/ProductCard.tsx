'use client'

import type { JSX } from 'react'
import type { ProductView } from './recommendation-types'

interface ProductCardProps {
  product: ProductView
  onSelect?: (id: string) => void
}

export function ProductCard({ product, onSelect }: ProductCardProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(product.id)}
      data-testid="product-card"
      data-product-id={product.id}
      className="flex w-full flex-col items-start gap-1.5 rounded-md border border-stone-200 bg-white p-3 text-left transition-colors hover:border-stone-400"
    >
      <div className="flex w-full items-center justify-between">
        <span className="font-mono text-xs font-semibold text-stone-700">{product.sku}</span>
        <span className="text-sm font-semibold text-stone-900">{product.priceLabel}</span>
      </div>
      <p className="text-sm font-medium text-stone-900">{product.name}</p>
      <p className="text-xs text-stone-500">{product.brand} · {product.categoryLabel}</p>
      {product.attributes.length > 0 ? (
        <div className="mt-1 flex flex-wrap gap-1">
          {product.attributes.slice(0, 3).map((a) => (
            <span key={a} className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-600">
              {a.replace(/_/g, ' ')}
            </span>
          ))}
        </div>
      ) : null}
    </button>
  )
}
