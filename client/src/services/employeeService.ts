import { apiClient } from '@/lib/apiClient'
import type {
  ApiResponse,
  EmployeePayload,
  EmployeeQueryParams,
  EmployeeRecord,
  PaginationMeta,
} from '@/types'

export const employeeService = {
  async getEmployees(
    params: EmployeeQueryParams = {},
  ): Promise<{ items: EmployeeRecord[]; pagination: PaginationMeta }> {
    const response = await apiClient.get<ApiResponse<EmployeeRecord[]>>(
      '/employees',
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

  async getEmployeeById(id: string): Promise<EmployeeRecord> {
    const response = await apiClient.get<ApiResponse<EmployeeRecord>>(
      `/employees/${id}`,
    )
    return response.data.data
  },

  async createEmployee(payload: EmployeePayload): Promise<EmployeeRecord> {
    const response = await apiClient.post<ApiResponse<EmployeeRecord>>(
      '/employees',
      payload,
    )
    return response.data.data
  },

  async updateEmployee(
    id: string,
    payload: Partial<EmployeePayload>,
  ): Promise<EmployeeRecord> {
    const response = await apiClient.patch<ApiResponse<EmployeeRecord>>(
      `/employees/${id}`,
      payload,
    )
    return response.data.data
  },

  async deleteEmployee(id: string): Promise<{ message: string }> {
    const response = await apiClient.delete<ApiResponse<EmployeeRecord>>(
      `/employees/${id}`,
    )
    return {
      message: response.data.message ?? 'Employee removed successfully',
    }
  },
}
