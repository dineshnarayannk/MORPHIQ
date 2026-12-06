import { apiClient } from '@/lib/apiClient'
import type {
  ApiResponse,
  CreateTransactionPayload,
  PaginationMeta,
  TransactionQueryParams,
  TransactionRecord,
  UpdateTransactionPayload,
} from '@/types'

export const transactionService = {
  async getTransactions(
    params: TransactionQueryParams = {},
  ): Promise<{ items: TransactionRecord[]; pagination: PaginationMeta }> {
    const response = await apiClient.get<ApiResponse<TransactionRecord[]>>(
      '/transactions',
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

  async getTransactionById(id: string): Promise<TransactionRecord> {
    const response = await apiClient.get<ApiResponse<TransactionRecord>>(
      `/transactions/${id}`,
    )
    return response.data.data
  },

  async createTransaction(
    payload: CreateTransactionPayload,
  ): Promise<TransactionRecord> {
    const response = await apiClient.post<ApiResponse<TransactionRecord>>(
      '/transactions',
      payload,
    )
    return response.data.data
  },

  async updateTransaction(
    id: string,
    payload: UpdateTransactionPayload,
  ): Promise<TransactionRecord> {
    const response = await apiClient.patch<ApiResponse<TransactionRecord>>(
      `/transactions/${id}`,
      payload,
    )
    return response.data.data
  },
}
