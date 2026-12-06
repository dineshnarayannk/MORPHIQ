import { apiClient } from '@/lib/apiClient'
import type {
  ApiResponse,
  CreateReportPayload,
  PaginationMeta,
  ReportItem,
  ReportQueryParams,
} from '@/types'

export const reportService = {
  async getReports(
    params: ReportQueryParams = {},
  ): Promise<{ items: ReportItem[]; pagination: PaginationMeta }> {
    const response = await apiClient.get<ApiResponse<ReportItem[]>>('/reports', {
      params,
    })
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

  async getReportById(id: string): Promise<ReportItem> {
    const response = await apiClient.get<ApiResponse<ReportItem>>(
      `/reports/${id}`,
    )
    return response.data.data
  },

  async createReport(payload: CreateReportPayload): Promise<ReportItem> {
    const response = await apiClient.post<ApiResponse<ReportItem>>(
      '/reports',
      payload,
    )
    return response.data.data
  },
}
