'use client'

import { cn } from '@/lib/utils'
import type { TaxBreakdown, TaxLine } from './checkout-types'

export interface TaxDisplayProps {
  breakdown: TaxBreakdown
  inclusive?: boolean
  jurisdiction?: string
  className?: string | undefined
  inline?: boolean
  showDetails?: boolean
  formatPrice?: ((amount: number, currency: string) => string) | undefined
  label?: string
}

export function TaxDisplay({
  breakdown,
  inclusive = false,
  jurisdiction,
  className,
  inline = false,
  showDetails = false,
  formatPrice,
  label = 'Tax',
}: TaxDisplayProps): React.ReactElement {
  const format = formatPrice ?? defaultFormatPrice
  const formatted = format(breakdown.total, breakdown.currency)
  const isInclusive = inclusive || (breakdown.lines[0]?.inclusive ?? false)

  if (inline) {
    return (
      <span className={cn('flex items-center gap-1 text-sm', className)}>
        {isInclusive ? (
          <span className="text-2xs uppercase tracking-wider text-ink-500">
            (incl.)
          </span>
        ) : null}
        <span className="text-ink-700">{label}</span>
        <span className="ml-auto font-medium text-ink-900">{formatted}</span>
      </span>
    )
  }

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-ink-700">
          {label}
          {isInclusive ? (
            <span className="ml-1 text-2xs uppercase tracking-wider text-ink-500">
              (incl.)
            </span>
          ) : null}
        </span>
        <span className="font-medium text-ink-900">{formatted}</span>
      </div>
      {showDetails && breakdown.lines.length > 0 ? (
        <ul className="flex flex-col gap-1 pl-2 text-2xs text-ink-500">
          {breakdown.lines.map((line: TaxLine, idx: number) => (
            <li key={`${line.label}-${idx}`} className="flex items-center justify-between gap-2">
              <span>
                {line.label}
                {line.rate != null ? ` · ${(line.rate * 100).toFixed(2)}%` : ''}
              </span>
              <span>{format(line.amount, breakdown.currency)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {showDetails && jurisdiction ? (
        <p className="text-2xs text-ink-500">Jurisdiction: {jurisdiction}</p>
      ) : null}
    </div>
  )
}

function defaultFormatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}
