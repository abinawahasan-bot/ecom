import { z } from 'zod'
import { MoneyAmountSchema, CurrencySchema } from './primitives'

export const MoneySchema = z.object({
  amount: MoneyAmountSchema,
  currency: CurrencySchema,
})

export type Money = z.infer<typeof MoneySchema>

export function formatMoney(money: Money): string {
  return `${money.amount} ${money.currency}`
}

export function sumMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`Cannot sum ${a.currency} and ${b.currency}`)
  }
  const result = (BigInt(toMinorUnits(a.amount)) + BigInt(toMinorUnits(b.amount))).toString()
  return { amount: fromMinorUnits(result), currency: a.currency }
}

const CURRENCY_MINOR_DIGITS: Record<string, number> = {
  USD: 2, EUR: 2, GBP: 2, JPY: 0, KRW: 0, BHD: 3, KWD: 3, JOD: 3,
}

export function toMinorUnits(amount: string | number, currency: string = 'USD'): string {
  const digits = CURRENCY_MINOR_DIGITS[currency] ?? 2
  const [whole, fraction = ''] = String(amount).split('.')
  const padded = (fraction + '0'.repeat(digits)).slice(0, digits)
  return `${BigInt(whole ?? '0')}${padded}`.replace(/^0+(?=\d)/, '') || '0'
}

export function fromMinorUnits(minor: string, currency: string = 'USD'): string {
  const digits = CURRENCY_MINOR_DIGITS[currency] ?? 2
  const str = minor.padStart(digits + 1, '0')
  const whole = str.slice(0, str.length - digits)
  const fraction = str.slice(str.length - digits)
  if (digits === 0) return whole
  const trimmed = fraction.replace(/0+$/, '')
  return trimmed === '' ? whole : `${whole}.${trimmed}`
}
