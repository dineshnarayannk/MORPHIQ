export type SortOrder = 'asc' | 'desc'

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedResult<T> {
  items: T[]
  pagination: PaginationMeta
}

export interface ApiSuccessResponse<T> {
  success: true
  data: T
  pagination?: PaginationMeta
  message?: string
}

export interface ApiErrorResponse {
  success: false
  message: string
  details?: Record<string, string[]>
}
