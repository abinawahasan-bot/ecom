import type { PaginationInfo } from './browse-types'

export function buildPaginationInfo(page: number, pageSize: number, totalItems: number): PaginationInfo {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1
  const endIndex = Math.min(safePage * pageSize, totalItems)
  return {
    page: safePage,
    pageSize,
    totalItems,
    totalPages,
    hasNext: safePage < totalPages,
    hasPrevious: safePage > 1,
    startIndex,
    endIndex,
  }
}
