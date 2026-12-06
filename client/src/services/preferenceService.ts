import { apiClient } from '@/lib/apiClient'
import type {
  AdaptationFeedbackRecord,
  ApiResponse,
  SaveDashboardConfigPayload,
  SaveWorkflowPreferencePayload,
  SubmitFeedbackPayload,
  UpdatePreferencesPayload,
  WorkspacePreferences,
} from '@/types'

export const preferenceService = {
  async getPreferences(): Promise<WorkspacePreferences> {
    const response = await apiClient.get<ApiResponse<WorkspacePreferences>>(
      '/preferences',
    )
    return response.data.data
  },

  async updatePreferences(
    payload: UpdatePreferencesPayload,
  ): Promise<WorkspacePreferences> {
    const response = await apiClient.patch<ApiResponse<WorkspacePreferences>>(
      '/preferences',
      payload,
    )
    return response.data.data
  },

  async resetPreferences(): Promise<WorkspacePreferences> {
    const response = await apiClient.delete<ApiResponse<WorkspacePreferences>>(
      '/preferences',
    )
    return response.data.data
  },

  async saveDashboardConfig(
    payload: SaveDashboardConfigPayload,
  ): Promise<WorkspacePreferences> {
    const response = await apiClient.post<ApiResponse<WorkspacePreferences>>(
      '/preferences/dashboard',
      payload,
    )
    return response.data.data
  },

  async saveWorkflowPreference(
    payload: SaveWorkflowPreferencePayload,
  ): Promise<WorkspacePreferences> {
    const response = await apiClient.post<ApiResponse<WorkspacePreferences>>(
      '/preferences/workflows',
      payload,
    )
    return response.data.data
  },

  async submitFeedback(
    payload: SubmitFeedbackPayload,
  ): Promise<AdaptationFeedbackRecord> {
    const response = await apiClient.post<ApiResponse<AdaptationFeedbackRecord>>(
      '/preferences/feedback',
      payload,
    )
    return response.data.data
  },
}
