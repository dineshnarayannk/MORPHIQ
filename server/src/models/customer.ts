import type { SortOrder } from './common'

export type CustomerSegment = 'Enterprise' | 'Business' | 'Individual'
export type CustomerStatus = 'Active' | 'Inactive'

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  company: string
  location: string
  customerSegment: CustomerSegment
  status: CustomerStatus
  totalSpent: number
  createdAt: string
}

export interface CreateCustomerInput {
  name: string
  email: string
  phone: string
  company: string
  location: string
  customerSegment: CustomerSegment
  status?: CustomerStatus
}

export interface UpdateCustomerInput {
  name?: string
  email?: string
  phone?: string
  company?: string
  location?: string
  customerSegment?: CustomerSegment
  status?: CustomerStatus
}

export type CustomerSortField = 'name' | 'company' | 'totalSpent' | 'createdAt'

export interface CustomerQuery {
  page: number
  limit: number
  search?: string
  status?: CustomerStatus
  customerSegment?: CustomerSegment
  sortBy: CustomerSortField
  sortOrder: SortOrder
}
