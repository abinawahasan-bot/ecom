import { NextRequest, NextResponse } from 'next/server'
import { isValidStatus, isValidType, isValidVisibility } from '@/lib/products/products-helpers'
import { createProduct, getProductStats } from '@/lib/products/products-service'
import { listAllProducts } from '@/lib/products/products-store'
import { normalizeProductsError } from '@/lib/products/products-errors'
import { getProductsRouteStore } from '@/lib/products/products-route-store'
import { PRODUCTS_CONFIG } from '@/lib/products/products-config'
import type { ProductStatus, ProductType, ProductVisibility } from '@/lib/products/products-types'

export async function GET(request: NextRequest) {
  try {
    const store = getProductsRouteStore()
    const status = request.nextUrl.searchParams.get('status') as ProductStatus | null
    const type = request.nextUrl.searchParams.get('type') as ProductType | null
    const visibility = request.nextUrl.searchParams.get('visibility') as ProductVisibility | null
    const category = request.nextUrl.searchParams.get('category')
    const tag = request.nextUrl.searchParams.get('tag')
    const vendor = request.nextUrl.searchParams.get('vendor')
    let items = listAllProducts(store)
    if (status) {
      if (!isValidStatus(status)) return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid status' } }, { status: 400 })
      items = items.filter((p) => p.status === status)
    }
    if (type) {
      if (!isValidType(type)) return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid type' } }, { status: 400 })
      items = items.filter((p) => p.type === type)
    }
    if (visibility) {
      if (!isValidVisibility(visibility)) return NextResponse.json({ error: { code: 'validation_error', message: 'Invalid visibility' } }, { status: 400 })
      items = items.filter((p) => p.visibility === visibility)
    }
    if (category) items = items.filter((p) => p.categories.includes(category))
    if (tag) items = items.filter((p) => p.tags.includes(tag))
    if (vendor) items = items.filter((p) => p.vendor === vendor)
    return NextResponse.json({
      items: items.map((p) => ({ ...p, categories: [...p.categories], tags: [...p.tags], images: p.images.map((i) => ({ ...i })), variants: p.variants.map((v) => ({ ...v, optionValues: { ...v.optionValues } })), seo: { ...p.seo, keywords: [...p.seo.keywords] }, attributes: { ...p.attributes }, relatedProducts: [...p.relatedProducts] })),
      total: items.length,
      stats: getProductStats(store),
      statuses: PRODUCTS_CONFIG.statuses,
      types: PRODUCTS_CONFIG.types,
      visibilities: PRODUCTS_CONFIG.visibilities,
    })
  } catch (e) {
    const err = normalizeProductsError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const store = getProductsRouteStore()
    const product = createProduct(store, {
      sku: body?.sku, name: body?.name,
      description: body?.description, shortDescription: body?.shortDescription,
      price: body?.price, compareAtPrice: body?.compareAtPrice, costPrice: body?.costPrice,
      currency: body?.currency, status: body?.status, visibility: body?.visibility, type: body?.type,
      categories: body?.categories, tags: body?.tags, vendor: body?.vendor, taxable: body?.taxable,
      weight: body?.weight, inventoryQuantity: body?.inventoryQuantity,
      lowStockThreshold: body?.lowStockThreshold, trackInventory: body?.trackInventory, allowBackorder: body?.allowBackorder,
      seoTitle: body?.seoTitle, seoDescription: body?.seoDescription, seoKeywords: body?.seoKeywords,
    })
    return NextResponse.json({ item: { ...product, categories: [...product.categories], tags: [...product.tags] } }, { status: 201 })
  } catch (e) {
    const err = normalizeProductsError(e)
    return NextResponse.json({ error: err }, { status: err.statusCode })
  }
}
