import { create } from 'zustand'
import type { ProductStatus, ProductStore, ProductType, ProductVisibility } from '@/lib/products'
import { activateProduct, addProductImage, addProductVariant, adjustInventory, archiveProduct, createProduct, createProductsStore, deleteProduct, discontinueProduct, getProductById, getProductStats, reserveInventory, setOutOfStock, unpublishProduct, updateProduct } from '@/lib/products'
import { buildProductSummary, toProductView } from './products-types'
import type { ProductView } from './products-types'

export type ProductTab = 'overview' | 'variants' | 'images' | 'seo'

export interface ProductViewState {
  products: ProductView[]
  selectedId: string | null
  hydrated: boolean
  totalProducts: number
  totalVariants: number
  totalInventory: number
  totalValue: number
  activeCount: number
  draftCount: number
  archivedCount: number
  lowStockCount: number
  outOfStockCount: number
}

export interface ProductUiState {
  activeTab: ProductTab
  statusFilter: ProductStatus | 'all'
  typeFilter: ProductType | 'all'
  visibilityFilter: ProductVisibility | 'all'
  searchTerm: string
  setActiveTab: (tab: ProductTab) => void
  setStatusFilter: (s: ProductStatus | 'all') => void
  setTypeFilter: (t: ProductType | 'all') => void
  setVisibilityFilter: (v: ProductVisibility | 'all') => void
  setSearchTerm: (s: string) => void
  reset: () => void
}

export interface ProductActions {
  hydrate: (store: ProductStore) => void
  select: (id: string | null) => void
  create: (input: Parameters<typeof createProduct>[1]) => ProductView
  update: (id: string, patch: Parameters<typeof updateProduct>[2]) => ProductView
  activate: (id: string) => ProductView
  archive: (id: string) => ProductView
  discontinue: (id: string) => ProductView
  markOutOfStock: (id: string) => ProductView
  unpublish: (id: string) => ProductView
  adjustInventory: (id: string, delta: number) => ProductView
  reserve: (id: string, qty: number) => ProductView
  addImage: (id: string, image: { url: string; altText: string; position?: number }) => ProductView
  addVariant: (id: string, v: { sku: string; name: string; optionValues: Record<string, string>; price: number; inventory?: number }) => ProductView
  remove: (id: string) => void
  refresh: () => void
}

export type ProductStoreState = ProductViewState & ProductUiState & ProductActions

let _store: ProductStore = createProductsStore()

function snapshot(): ProductViewState {
  const products = Array.from(_store.products.values()).map(toProductView)
  const stats = getProductStats(_store)
  const summary = buildProductSummary(stats)
  return {
    products,
    selectedId: null,
    hydrated: true,
    totalProducts: summary.totalProducts,
    totalVariants: summary.totalVariants,
    totalInventory: summary.totalInventory,
    totalValue: summary.totalValue,
    activeCount: summary.activeCount,
    draftCount: summary.draftCount,
    archivedCount: summary.archivedCount,
    lowStockCount: summary.lowStockCount,
    outOfStockCount: summary.outOfStockCount,
  }
}

export const useProductsStore = create<ProductStoreState>((set) => ({
  ...snapshot(),
  activeTab: 'overview',
  statusFilter: 'all',
  typeFilter: 'all',
  visibilityFilter: 'all',
  searchTerm: '',
  setActiveTab: (tab) => set({ activeTab: tab }),
  setStatusFilter: (s) => set({ statusFilter: s }),
  setTypeFilter: (t) => set({ typeFilter: t }),
  setVisibilityFilter: (v) => set({ visibilityFilter: v }),
  setSearchTerm: (s) => set({ searchTerm: s }),
  reset: () => set({ ...snapshot(), hydrated: false, activeTab: 'overview', statusFilter: 'all', typeFilter: 'all', visibilityFilter: 'all', searchTerm: '', selectedId: null }),
  hydrate: (s) => { _store = s; set({ ...snapshot() }) },
  select: (id) => set({ selectedId: id }),
  create: (input) => { const p = createProduct(_store, input); set({ ...snapshot(), selectedId: p.id }); return toProductView(p) },
  update: (id, patch) => { const p = updateProduct(_store, id, patch); set({ ...snapshot() }); return toProductView(p) },
  activate: (id) => { const p = activateProduct(_store, id); set({ ...snapshot() }); return toProductView(p) },
  archive: (id) => { const p = archiveProduct(_store, id); set({ ...snapshot() }); return toProductView(p) },
  discontinue: (id) => { const p = discontinueProduct(_store, id); set({ ...snapshot() }); return toProductView(p) },
  markOutOfStock: (id) => { const p = setOutOfStock(_store, id); set({ ...snapshot() }); return toProductView(p) },
  unpublish: (id) => { const p = unpublishProduct(_store, id); set({ ...snapshot() }); return toProductView(p) },
  adjustInventory: (id, delta) => { const p = adjustInventory(_store, id, delta); set({ ...snapshot() }); return toProductView(p) },
  reserve: (id, qty) => { const p = reserveInventory(_store, id, qty); set({ ...snapshot() }); return toProductView(p) },
  addImage: (id, image) => { const p = addProductImage(_store, id, image); set({ ...snapshot() }); return toProductView(p) },
  addVariant: (id, v) => { const p = addProductVariant(_store, id, v); set({ ...snapshot() }); return toProductView(p) },
  remove: (id) => { deleteProduct(_store, id); set({ ...snapshot(), selectedId: null }) },
  refresh: () => set({ ...snapshot() }),
}))

export function _resetForTests(): void { _store = createProductsStore() }
export function _getRawStore(): ProductStore { return _store }
export function getProductView(id: string): ProductView | undefined { const p = getProductById(_store, id); return p ? toProductView(p) : undefined }
