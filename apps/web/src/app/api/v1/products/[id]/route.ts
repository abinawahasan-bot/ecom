import { NextRequest, NextResponse } from 'next/server'
import { activateProduct, addProductImage, addProductVariant, adjustInventory, archiveProduct, deleteProduct, discontinueProduct, reserveInventory, setOutOfStock, unpublishProduct, updateProduct } from '@/lib/products/products-service'
import { getProductById } from '@/lib/products/products-store'
import { normalizeProductsError } from '@/lib/products/products-errors'
import { getProductsRouteStore } from '@/lib/products/products-route-store'

function shape(p: ReturnType<typeof getProductById>) {
  if (!p) return null
  return { ...p, categories: [...p.categories], tags: [...p.tags], images: p.images.map((i) => ({ ...i })), variants: p.variants.map((v) => ({ ...v, optionValues: { ...v.optionValues } })), seo: { ...p.seo, keywords: [...p.seo.keywords] }, attributes: { ...p.attributes }, relatedProducts: [...p.relatedProducts] }
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getProductsRouteStore()
    const p = getProductById(store, params.id)
    if (!p) return NextResponse.json({ error: { code: 'not_found', message: 'Product not found' } }, { status: 404 })
    return NextResponse.json({ item: shape(p) })
  } catch (e) {
    const err = normalizeProductsError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const store = getProductsRouteStore()
    const action: string = body?.action
    const updated = (() => {
      switch (action) {
        case 'update': return updateProduct(store, params.id, body?.patch ?? {})
        case 'activate': return activateProduct(store, params.id)
        case 'archive': return archiveProduct(store, params.id)
        case 'discontinue': return discontinueProduct(store, params.id)
        case 'outOfStock': return setOutOfStock(store, params.id)
        case 'unpublish': return unpublishProduct(store, params.id)
        case 'adjustInventory': {
          const delta = Number(body?.delta ?? 0)
          if (!Number.isFinite(delta)) throw new Error('Invalid delta')
          return adjustInventory(store, params.id, delta)
        }
        case 'reserve': {
          const qty = Number(body?.quantity ?? 0)
          if (!Number.isFinite(qty) || qty <= 0) throw new Error('Invalid quantity')
          return reserveInventory(store, params.id, qty)
        }
        case 'addImage': return addProductImage(store, params.id, { url: String(body?.url ?? ''), altText: String(body?.altText ?? ''), ...(body?.position !== undefined ? { position: Number(body.position) } : {}), ...(body?.width !== undefined ? { width: Number(body.width) } : {}), ...(body?.height !== undefined ? { height: Number(body.height) } : {}) })
        case 'addVariant': return addProductVariant(store, params.id, { sku: String(body?.sku ?? ''), name: String(body?.name ?? ''), optionValues: body?.optionValues ?? {}, price: Number(body?.price ?? 0), ...(body?.inventory !== undefined ? { inventory: Number(body.inventory) } : {}) })
        default: throw new Error('Unknown action')
      }
    })()
    return NextResponse.json({ item: shape(updated) })
  } catch (e) {
    const err = normalizeProductsError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getProductsRouteStore()
    deleteProduct(store, params.id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    const err = normalizeProductsError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}
