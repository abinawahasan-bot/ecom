import { NextRequest, NextResponse } from 'next/server'
import { activateCustomer, addAddress, addNote, blockCustomer, deactivateCustomer, deleteCustomer, deleteNote, recordActivity, removeAddress, updateCustomer, upgradeTier } from '@/lib/customers/customers-service'
import { getCustomerById } from '@/lib/customers/customers-store'
import { normalizeCustomersError } from '@/lib/customers/customers-errors'
import { getCustomersRouteStore } from '@/lib/customers/customers-route-store'

function shape(c: ReturnType<typeof getCustomerById>) {
  if (!c) return null
  return { ...c, addresses: c.addresses.map((a) => ({ ...a })), notes: c.notes.map((n) => ({ ...n })), activity: c.activity.map((a) => ({ ...a, metadata: { ...a.metadata } })), tags: [...c.tags], marketingChannels: [...c.marketingChannels] }
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getCustomersRouteStore()
    const c = getCustomerById(store, params.id)
    if (!c) return NextResponse.json({ error: { code: 'not_found', message: 'Customer not found' } }, { status: 404 })
    return NextResponse.json({ item: shape(c) })
  } catch (e) {
    const err = normalizeCustomersError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const store = getCustomersRouteStore()
    const action: string = body?.action
    const updated = (() => {
      switch (action) {
        case 'update': return updateCustomer(store, params.id, body?.patch ?? {})
        case 'activate': return activateCustomer(store, params.id)
        case 'deactivate': return deactivateCustomer(store, params.id)
        case 'block': return blockCustomer(store, params.id)
        case 'upgradeTier': return upgradeTier(store, params.id, body?.tier)
        case 'addAddress': return addAddress(store, params.id, { label: String(body?.label ?? ''), fullName: String(body?.fullName ?? ''), line1: String(body?.line1 ?? ''), ...(body?.line2 !== undefined ? { line2: body.line2 } : {}), city: String(body?.city ?? ''), postalCode: String(body?.postalCode ?? ''), country: String(body?.country ?? ''), ...(body?.phone !== undefined ? { phone: body.phone } : {}), isDefault: Boolean(body?.isDefault) })
        case 'removeAddress': return removeAddress(store, params.id, String(body?.addressId ?? ''))
        case 'addNote': return addNote(store, params.id, String(body?.body ?? ''), String(body?.authorId ?? 'system'), String(body?.authorName ?? 'System'), Boolean(body?.pinned))
        case 'deleteNote': return deleteNote(store, params.id, String(body?.noteId ?? ''))
        case 'recordActivity': return recordActivity(store, params.id, body?.type, String(body?.description ?? ''), body?.metadata ?? {})
        default: throw new Error('Unknown action')
      }
    })()
    return NextResponse.json({ item: shape(updated) })
  } catch (e) {
    const err = normalizeCustomersError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getCustomersRouteStore()
    deleteCustomer(store, params.id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    const err = normalizeCustomersError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}
