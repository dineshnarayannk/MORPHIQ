import { apiClient } from '@/lib/apiClient'
import type {
  ApiResponse,
  CustomerDistributionPoint,
  DashboardSummary,
  MonthlyRevenuePoint,
  TransactionActivityPoint,
} from '@/types'

export const dashboardService = {
  async getSummary(): Promise<DashboardSummary> {
    const response = await apiClient.get<ApiResponse<DashboardSummary>>(
      '/dashboard/summary',
    )
    return response.data.data
  },

  async getRevenue(): Promise<MonthlyRevenuePoint[]> {
    const response = await apiClient.get<ApiResponse<MonthlyRevenuePoint[]>>(
      '/dashboard/revenue',
    )
    return response.data.data
  },

  async getTransactions(): Promise<TransactionActivityPoint[]> {
    const response = await apiClient.get<
      ApiResponse<TransactionActivityPoint[]>
    >('/dashboard/transactions')
    return response.data.data
  },

  async getCustomerDistribution(): Promise<CustomerDistributionPoint[]> {
    const response = await apiClient.get<
      ApiResponse<CustomerDistributionPoint[]>
    >('/dashboard/customer-distribution')
    return response.data.data
  },
}
