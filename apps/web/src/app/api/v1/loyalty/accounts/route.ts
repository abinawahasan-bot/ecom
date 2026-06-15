import { NextRequest, NextResponse } from 'next/server'
import { generateId, generateReferralCode, normalizeLoyaltyError } from '@/lib/loyalty'
import { getLoyaltyRouteStore } from '@/lib/loyalty/loyalty-route-store'
import type { CreateLoyaltyAccountInput, LoyaltyAccount, LoyaltyTier } from '@/lib/loyalty'
import { getLoyaltyConfig } from '@/lib/loyalty/loyalty-config'
import { earnPoints } from '@/lib/loyalty/points-service'
import { appendLoyaltyEvent, getAccountByCustomerId } from '@/lib/loyalty/loyalty-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const store = getLoyaltyRouteStore()
  const customerId = req.nextUrl.searchParams.get('customerId') ?? undefined
  const tier = req.nextUrl.searchParams.get('tier') ?? undefined
  let accounts = Array.from(store.accounts.values())
  if (customerId) {
    accounts = accounts.filter((a) => a.customerId === customerId)
  }
  if (tier) {
    accounts = accounts.filter((a) => a.tier === tier)
  }
  accounts.sort((a, b) => b.lifetimePoints - a.lifetimePoints)
  return NextResponse.json({ accounts, total: accounts.length })
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getLoyaltyRouteStore()
    const body = (await req.json()) as CreateLoyaltyAccountInput
    if (!body.customerId) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'customerId is required', param: 'customerId' } }, { status: 400 })
    }
    if (!body.customerEmail) {
      return NextResponse.json({ error: { code: 'validation_error', message: 'customerEmail is required', param: 'customerEmail' } }, { status: 400 })
    }
    const existing = getAccountByCustomerId(store, body.customerId)
    if (existing) {
      return NextResponse.json({ error: { code: 'duplicate', message: 'Loyalty account already exists for this customer', param: 'customerId' } }, { status: 409 })
    }
    const config = getLoyaltyConfig()
    const now = new Date().toISOString()
    const account: LoyaltyAccount = {
      id: generateId('acc'),
      customerId: body.customerId,
      customerEmail: body.customerEmail,
      ...(body.customerName !== undefined ? { customerName: body.customerName } : {}),
      tier: 'bronze' as LoyaltyTier,
      pointsBalance: 0,
      lifetimePoints: 0,
      pointsRedeemed: 0,
      pointsExpired: 0,
      lifetimeSpend: 0,
      currency: config.defaultCurrency,
      joinedAt: now,
      lastActivityAt: now,
      ...(body.birthday !== undefined ? { birthday: body.birthday } : {}),
      ...(body.referredBy !== undefined ? { referredBy: body.referredBy } : {}),
      referralCode: generateReferralCode(config.referralCodeLength),
      active: true,
      optedInMarketing: body.optedInMarketing ?? true,
      createdAt: now,
      updatedAt: now,
    }
    store.accounts.set(account.id, account)
    appendLoyaltyEvent(store, 'account.created', { accountId: account.id, customerId: account.customerId })

    if (config.signupBonusPoints > 0) {
      earnPoints(store, {
        accountId: account.id,
        customerId: account.customerId,
        type: 'bonus',
        amount: config.signupBonusPoints,
        source: 'signup',
        description: 'Welcome bonus',
      })
    }

    return NextResponse.json({ account: store.accounts.get(account.id) }, { status: 201 })
  } catch (err) {
    const e = normalizeLoyaltyError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
