import { AppError } from '../../utils/appError'
import {
  drizzlePreferenceRepository,
  type PreferenceRepository,
} from './preference.repository'
import { workspaceIdHeaderSchema } from './preference.schema'
import {
  DEFAULT_WORKSPACE_ID,
  type AdaptationFeedbackRecord,
  type RegisteredWidgetId,
  type SaveDashboardConfigInput,
  type SaveWorkflowPreferenceInput,
  type SubmitFeedbackInput,
  type UpdatePreferencesInput,
  type WorkspacePreferences,
} from './preference.types'

function deduplicateWidgets(list: RegisteredWidgetId[]): RegisteredWidgetId[] {
  return Array.from(new Set(list))
}

function reconcilePinnedAndHidden(
  pinned: RegisteredWidgetId[],
  hidden: RegisteredWidgetId[],
): { pinnedWidgets: RegisteredWidgetId[]; hiddenWidgets: RegisteredWidgetId[] } {
  const cleanPinned = deduplicateWidgets(pinned)
  const pinnedSet = new Set(cleanPinned)
  const cleanHidden = deduplicateWidgets(hidden).filter(
    (id) => !pinnedSet.has(id),
  )
  return {
    pinnedWidgets: cleanPinned,
    hiddenWidgets: cleanHidden,
  }
}

export function resolveWorkspaceId(
  headerValue: string | string[] | undefined,
): string {
  if (headerValue === undefined) {
    return DEFAULT_WORKSPACE_ID
  }
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue
  const parsed = workspaceIdHeaderSchema.safeParse(raw)
  if (!parsed.success) {
    throw new AppError(
      400,
      parsed.error.issues[0]?.message ?? 'Invalid workspace identifier',
    )
  }
  return parsed.data
}

export interface PreferenceService {
  getPreferences(workspaceId: string): Promise<WorkspacePreferences>
  updatePreferences(
    workspaceId: string,
    input: UpdatePreferencesInput,
  ): Promise<WorkspacePreferences>
  resetPreferences(workspaceId: string): Promise<WorkspacePreferences>
  saveDashboardConfig(
    workspaceId: string,
    input: SaveDashboardConfigInput,
  ): Promise<WorkspacePreferences>
  saveWorkflowPreference(
    workspaceId: string,
    input: SaveWorkflowPreferenceInput,
  ): Promise<WorkspacePreferences>
  submitFeedback(
    workspaceId: string,
    input: SubmitFeedbackInput,
  ): Promise<AdaptationFeedbackRecord>
}

export function createPreferenceService(
  repository: PreferenceRepository = drizzlePreferenceRepository,
): PreferenceService {
  return {
    async getPreferences(workspaceId) {
      return repository.getOrCreatePreferences(workspaceId)
    },

    async updatePreferences(workspaceId, input) {
      const current = await repository.getOrCreatePreferences(workspaceId)

      const nextPinned = input.pinnedWidgets ?? current.pinnedWidgets
      const nextHidden = input.hiddenWidgets ?? current.hiddenWidgets

      // When user explicitly updates pinnedWidgets, unhide any newly pinned widget; when updating hiddenWidgets, unpin any newly hidden widget
      let pinnedAfter = deduplicateWidgets(nextPinned)
      let hiddenAfter = deduplicateWidgets(nextHidden)

      if (input.hiddenWidgets && !input.pinnedWidgets) {
        const hiddenSet = new Set(hiddenAfter)
        pinnedAfter = pinnedAfter.filter((id) => !hiddenSet.has(id))
      } else {
        const reconciled = reconcilePinnedAndHidden(pinnedAfter, hiddenAfter)
        pinnedAfter = reconciled.pinnedWidgets
        hiddenAfter = reconciled.hiddenWidgets
      }

      return repository.updatePreferences(workspaceId, {
        ...input,
        ...(input.preferredWidgets !== undefined
          ? { preferredWidgets: deduplicateWidgets(input.preferredWidgets) }
          : {}),
        pinnedWidgets: pinnedAfter,
        hiddenWidgets: hiddenAfter,
      })
    },

    async resetPreferences(workspaceId) {
      return repository.resetPreferences(workspaceId)
    },

    async saveDashboardConfig(workspaceId, input) {
      const reconciled = reconcilePinnedAndHidden(
        input.pinnedWidgets,
        input.hiddenWidgets,
      )
      return repository.saveDashboardConfig(workspaceId, {
        ...input,
        widgetOrder: deduplicateWidgets(input.widgetOrder),
        pinnedWidgets: reconciled.pinnedWidgets,
        hiddenWidgets: reconciled.hiddenWidgets,
      })
    },

    async saveWorkflowPreference(workspaceId, input) {
      return repository.saveWorkflowPreference(workspaceId, input)
    },

    async submitFeedback(workspaceId, input) {
      return repository.submitFeedback(workspaceId, input)
    },
  }
}

export const preferenceService = createPreferenceService()
