import { NextRequest, NextResponse } from 'next/server'
import { getFulfillmentRouteStore } from '@/lib/fulfillment/fulfillment-route-store'
import { listInvoicesByOrderId } from '@/lib/fulfillment/fulfillment-store'
import { createInvoice } from '@/lib/fulfillment/invoice-service'
import type { CreateInvoiceInput, Currency, InvoiceAddress, InvoiceLineItem, InvoiceStatus, InvoiceTax } from '@/lib/fulfillment/fulfillment-types'

function getStore() {
  return getFulfillmentRouteStore()
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface CreateInvoiceBody {
  orderId?: string
  orderNumber?: string
  customerId?: string
  customerEmail?: string
  items?: Array<{
    productId?: string
    variantId?: string
    sku?: string
    name: string
    description?: string
    quantity: number
    unitPrice: number
    totalPrice: number
    taxRate?: number
    taxAmount?: number
    discountAmount?: number
  }>
  currency?: string
  billingAddress?: { name: string; company?: string; street1: string; street2?: string; city: string; region: string; postalCode: string; countryCode: string; phone?: string; email?: string; taxId?: string }
  shippingAddress?: { name: string; company?: string; street1: string; street2?: string; city: string; region: string; postalCode: string; countryCode: string; phone?: string; email?: string; taxId?: string }
  shippingTotal?: number
  discountTotal?: number
  tipTotal?: number
  taxes?: Array<{ label: string; rate: number; amount: number; jurisdiction?: string; taxId?: string }>
  paymentTermsDays?: number
  paymentTerms?: string
  notes?: string
  internalNotes?: string
  poNumber?: string
  reference?: string
  dueAt?: string
  status?: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const store = getStore()
  let body: CreateInvoiceBody
  try {
    body = (await request.json()) as CreateInvoiceBody
  } catch {
    return NextResponse.json({ error: { code: 'invalid_json', message: 'Invalid JSON body' } }, { status: 400 })
  }
  if (!body.orderId) return NextResponse.json({ error: { code: 'missing_order_id', message: 'orderId is required', param: 'orderId' } }, { status: 400 })
  if (!body.customerId) return NextResponse.json({ error: { code: 'missing_customer_id', message: 'customerId is required', param: 'customerId' } }, { status: 400 })
  if (!body.customerEmail) return NextResponse.json({ error: { code: 'missing_customer_email', message: 'customerEmail is required', param: 'customerEmail' } }, { status: 400 })
  if (!Array.isArray(body.items) || body.items.length === 0) return NextResponse.json({ error: { code: 'missing_items', message: 'items is required', param: 'items' } }, { status: 400 })
  if (!body.currency) return NextResponse.json({ error: { code: 'missing_currency', message: 'currency is required', param: 'currency' } }, { status: 400 })
  if (!body.billingAddress) return NextResponse.json({ error: { code: 'missing_billing_address', message: 'billingAddress is required', param: 'billingAddress' } }, { status: 400 })

  const r = createInvoice(store, {
    orderId: body.orderId,
    orderNumber: body.orderNumber ?? body.orderId,
    customerId: body.customerId,
    customerEmail: body.customerEmail,
    items: body.items as InvoiceLineItem[],
    currency: body.currency as Currency,
    billingAddress: body.billingAddress as InvoiceAddress,
    ...(body.shippingAddress !== undefined ? { shippingAddress: body.shippingAddress as InvoiceAddress } : {}),
    ...(body.shippingTotal !== undefined ? { shippingTotal: body.shippingTotal } : {}),
    ...(body.discountTotal !== undefined ? { discountTotal: body.discountTotal } : {}),
    ...(body.tipTotal !== undefined ? { tipTotal: body.tipTotal } : {}),
    ...(body.taxes !== undefined ? { taxes: body.taxes as InvoiceTax[] } : {}),
    ...(body.paymentTermsDays !== undefined ? { paymentTermsDays: body.paymentTermsDays } : {}),
    ...(body.paymentTerms !== undefined ? { paymentTerms: body.paymentTerms } : {}),
    ...(body.notes !== undefined ? { notes: body.notes } : {}),
    ...(body.internalNotes !== undefined ? { internalNotes: body.internalNotes } : {}),
    ...(body.poNumber !== undefined ? { poNumber: body.poNumber } : {}),
    ...(body.reference !== undefined ? { reference: body.reference } : {}),
    ...(body.dueAt !== undefined ? { dueAt: body.dueAt } : {}),
    ...(body.status !== undefined ? { status: body.status as InvoiceStatus } : {}),
    ...(body.metadata !== undefined ? { metadata: body.metadata } : {}),
  } satisfies CreateInvoiceInput)
  if (!r.ok) {
    return NextResponse.json({ error: r.error }, { status: 400 })
  }
  return NextResponse.json({ invoice: r.data, invoiceId: r.data?.id, invoiceNumber: r.data?.invoiceNumber }, { status: 201 })
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const store = getStore()
  const orderId = request.nextUrl.searchParams.get('orderId')
  if (orderId) {
    return NextResponse.json({ invoices: listInvoicesByOrderId(store, orderId), orderId })
  }
  return NextResponse.json({ invoices: Array.from(store.invoices.values()) })
}
