import { apiClient } from '@/lib/apiClient'
import type {
  ApiResponse,
  CustomerPayload,
  CustomerQueryParams,
  CustomerRecord,
  PaginationMeta,
} from '@/types'

export interface PaginatedResponse<T> {
  items: T[]
  pagination: PaginationMeta
}

export const customerService = {
  async getCustomers(
    params: CustomerQueryParams = {},
  ): Promise<PaginatedResponse<CustomerRecord>> {
    const response = await apiClient.get<ApiResponse<CustomerRecord[]>>(
      '/customers',
      { params },
    )
    return {
      items: response.data.data,
      pagination: response.data.pagination ?? {
        page: 1,
        limit: response.data.data.length || 10,
        total: response.data.data.length,
        totalPages: 1,
      },
    }
  },

  async getCustomerById(id: string): Promise<CustomerRecord> {
    const response = await apiClient.get<ApiResponse<CustomerRecord>>(
      `/customers/${id}`,
    )
    return response.data.data
  },

  async createCustomer(payload: CustomerPayload): Promise<CustomerRecord> {
    const response = await apiClient.post<ApiResponse<CustomerRecord>>(
      '/customers',
      payload,
    )
    return response.data.data
  },

  async updateCustomer(
    id: string,
    payload: Partial<CustomerPayload>,
  ): Promise<CustomerRecord> {
    const response = await apiClient.patch<ApiResponse<CustomerRecord>>(
      `/customers/${id}`,
      payload,
    )
    return response.data.data
  },

  async deleteCustomer(id: string): Promise<{ message: string }> {
    const response = await apiClient.delete<ApiResponse<CustomerRecord>>(
      `/customers/${id}`,
    )
    return {
      message: response.data.message ?? 'Customer deleted successfully',
    }
  },
}
