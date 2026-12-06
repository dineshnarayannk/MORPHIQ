import { apiClient } from '@/lib/apiClient'
import type {
  ApiResponse,
  ClarifyIntentPayload,
  IntentHealthStatus,
  StructuredIntent,
} from '@/types'

export const intentService = {
  async getHealth(): Promise<IntentHealthStatus> {
    const response = await apiClient.get<ApiResponse<IntentHealthStatus>>(
      '/intent/health',
    )
    return response.data.data
  },

  async understandIntent(message: string): Promise<StructuredIntent> {
    const response = await apiClient.post<ApiResponse<StructuredIntent>>(
      '/intent/understand',
      { message },
      { timeout: 25000 },
    )
    return response.data.data
  },

  async clarifyIntent(
    payload: ClarifyIntentPayload,
  ): Promise<StructuredIntent> {
    const response = await apiClient.post<ApiResponse<StructuredIntent>>(
      '/intent/clarify',
      payload,
      { timeout: 25000 },
    )
    return response.data.data
  },
}
