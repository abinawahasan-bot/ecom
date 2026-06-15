import { NextRequest, NextResponse } from 'next/server'
import { isValidStatus, isValidTier } from '@/lib/customers/customers-helpers'
import { createCustomer, getCustomerStats } from '@/lib/customers/customers-service'
import { listAllCustomers } from '@/lib/customers/customers-store'
import { normalizeCustomersError } from '@/lib/customers/customers-errors'
import { getCustomersRouteStore } from '@/lib/customers/customers-route-store'
import { CUSTOMERS_CONFIG } from '@/lib/customers/customers-config'
import type { CustomerStatus, CustomerTier } from '@/lib/customers/customers-types'

export async function GET(request: NextRequest) {
  try {
    const store = getCustomersRouteStore()
    const status = request.nextUrl.searchParams.get('status') as CustomerStatus | null
    const tier = request.nextUrl.searchParams.get('tier') as CustomerTier | null
    const tag = request.nextUrl.searchParams.get('tag')
    let items = listAllCustomers(store)
    if (status) {
      if (!isValidStatus(status)) return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid status' } }, { status: 400 })
      items = items.filter((c) => c.status === status)
    }
    if (tier) {
      if (!isValidTier(tier)) return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid tier' } }, { status: 400 })
      items = items.filter((c) => c.tier === tier)
    }
    if (tag) items = items.filter((c) => c.tags.includes(tag))
    return NextResponse.json({
      items: items.map((c) => ({ ...c, addresses: c.addresses.map((a) => ({ ...a })), notes: c.notes.map((n) => ({ ...n })), activity: c.activity.map((a) => ({ ...a, metadata: { ...a.metadata } })), tags: [...c.tags], marketingChannels: [...c.marketingChannels] })),
      total: items.length,
      stats: getCustomerStats(store),
      statuses: CUSTOMERS_CONFIG.statuses,
      tiers: CUSTOMERS_CONFIG.tiers,
    })
  } catch (e) {
    const err = normalizeCustomersError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const store = getCustomersRouteStore()
    const customer = createCustomer(store, {
      email: body?.email, firstName: body?.firstName, lastName: body?.lastName,
      ...(body?.phone !== undefined ? { phone: body.phone } : {}),
      status: body?.status, tier: body?.tier, currency: body?.currency, locale: body?.locale, timezone: body?.timezone,
      ...(body?.company !== undefined ? { company: body.company } : {}),
      ...(body?.vatNumber !== undefined ? { vatNumber: body.vatNumber } : {}),
      taxExempt: body?.taxExempt,
      ...(body?.dateOfBirth !== undefined ? { dateOfBirth: body.dateOfBirth } : {}),
      ...(body?.gender !== undefined ? { gender: body.gender } : {}),
      acceptsMarketing: body?.acceptsMarketing, marketingChannels: body?.marketingChannels, tags: body?.tags,
    })
    return NextResponse.json({ item: { ...customer, addresses: [...customer.addresses], notes: [...customer.notes], activity: [...customer.activity], tags: [...customer.tags], marketingChannels: [...customer.marketingChannels] } }, { status: 201 })
  } catch (e) {
    const err = normalizeCustomersError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}
