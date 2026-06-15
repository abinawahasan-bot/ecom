export interface BrowseCategory {
  id: string
  slug: string
  label: string
  description?: string
  href: string
  thumbnail?: { src: string; alt: string }
  heroImage?: { src: string; alt: string }
  productCount?: number
  featured?: boolean
  parentId?: string | null
  children?: BrowseCategory[]
  metadata?: { label: string; value: string }[]
}

export interface BrowseCollection {
  id: string
  slug: string
  label: string
  description?: string
  href: string
  thumbnail?: { src: string; alt: string }
  heroImage?: { src: string; alt: string }
  accentColor?: string
  productCount?: number
  season?: string
  releaseDate?: string
  featured?: boolean
  tags?: string[]
  curator?: string
}

export type FilterOptionValue = string | number | [number, number]

export interface FilterOption {
  label: string
  value: string
  count?: number
  swatch?: string
  disabled?: boolean
  inStock?: boolean
}

export type FilterGroupType = 'checkbox' | 'radio' | 'range' | 'color' | 'swatch' | 'rating' | 'size'

export interface FilterGroup {
  id: string
  label: string
  type: FilterGroupType
  options?: FilterOption[]
  rangeMin?: number
  rangeMax?: number
  rangeStep?: number
  unit?: string
  defaultOpen?: boolean
  showCount?: boolean
  showSearch?: boolean
  searchPlaceholder?: string
  helpText?: string
}

export type FilterValue = string | string[] | [number, number] | null

export type FilterValues = Record<string, FilterValue>

export interface ActiveFilterChip {
  groupId: string
  optionValue: string
  label: string
}

export type SortDirection = 'asc' | 'desc'

export type SortValue = 'relevance' | 'newest' | 'price-asc' | 'price-desc' | 'rating-desc' | 'popularity' | 'title-asc' | 'title-desc' | 'discount-desc' | 'in-stock'

export interface SortOption {
  id: string
  label: string
  value: SortValue
  description?: string
  allowedDirections?: SortDirection[]
  defaultDirection?: SortDirection
}

export interface PaginationInfo {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
  startIndex: number
  endIndex: number
}

export type PaginationLayout = 'numbered' | 'compact' | 'load-more' | 'infinite'

export type SortVariant = 'dropdown' | 'tabs' | 'segmented' | 'select'
