import type { PaginatedResult, SortOrder } from '../models/common'

export function paginateAndSort<T>(
  items: T[],
  page: number,
  limit: number,
  comparator?: (a: T, b: T) => number,
  sortOrder: SortOrder = 'desc',
): PaginatedResult<T> {
  const ordered = [...items]
  if (comparator) {
    ordered.sort((a, b) => {
      const result = comparator(a, b)
      return sortOrder === 'asc' ? result : -result
    })
  }

  const total = ordered.length
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const startIndex = (safePage - 1) * limit
  const pagedItems = ordered.slice(startIndex, startIndex + limit)

  return {
    items: pagedItems,
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
  }
}
