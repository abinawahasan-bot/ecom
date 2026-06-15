import type { Money } from '@ecom/types';

const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(locale: string, currency: string): Intl.NumberFormat {
  const key = `${locale}:${currency}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: 'currency', currency });
    formatterCache.set(key, formatter);
  }
  return formatter;
}

export function formatPrice(money: Money, locale: string): string {
  return getFormatter(locale, money.currencyCode).format(Number(money.amount) / 100);
}

export function formatPriceRange(
  range: { min: Money; max: Money },
  locale: string,
): string {
  if (range.min.currencyCode !== range.max.currencyCode) {
    return `${formatPrice(range.min, locale)}`;
  }
  if (range.min.amount === range.max.amount) {
    return formatPrice(range.min, locale);
  }
  return `${formatPrice(range.min, locale)} – ${formatPrice(range.max, locale)}`;
}
