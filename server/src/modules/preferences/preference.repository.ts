import crypto from 'node:crypto'
import { count, desc, eq } from 'drizzle-orm'
import { getDb } from '../../config/database'
import {
  adaptationFeedbackTable,
  savedDashboardsTable,
  workspacePreferencesTable,
} from '../../db/schema'
import { mapDatabaseError } from '../../utils/dbError'
import {
  buildDefaultWorkspacePreferences,
  type AdaptationFeedbackRecord,
  type PreferredCustomerSort,
  type PreferredDateRange,
  type PreferredEmployeeDepartment,
  type PreferredLayoutPattern,
  type PreferredTransactionStatus,
  type RegisteredWidgetId,
  type RegisteredWorkflowTemplateId,
  type SaveDashboardConfigInput,
  type SaveWorkflowPreferenceInput,
  type SavedDashboardConfig,
  type SubmitFeedbackInput,
  type UpdatePreferencesInput,
  type WorkflowDisplayMode,
  type WorkspacePreferences,
} from './preference.types'

export interface PreferenceRepository {
  getOrCreatePreferences(workspaceId: string): Promise<WorkspacePreferences>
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

function mapSavedDashboardRow(
  row: typeof savedDashboardsTable.$inferSelect,
): SavedDashboardConfig {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    layoutPattern: row.layoutPattern as PreferredLayoutPattern,
    widgetOrder: (row.widgetOrder ?? []) as RegisteredWidgetId[],
    pinnedWidgets: (row.pinnedWidgets ?? []) as RegisteredWidgetId[],
    hiddenWidgets: (row.hiddenWidgets ?? []) as RegisteredWidgetId[],
    updatedAt: row.updatedAt.toISOString(),
  }
}

function mapPreferenceRow(
  row: typeof workspacePreferencesTable.$inferSelect,
  savedDashboard: SavedDashboardConfig | null,
  recentFeedbackCount: number,
): WorkspacePreferences {
  return {
    workspaceId: row.workspaceId,
    preferredLayout: row.preferredLayout as PreferredLayoutPattern,
    preferredWidgets: (row.preferredWidgets ?? []) as RegisteredWidgetId[],
    pinnedWidgets: (row.pinnedWidgets ?? []) as RegisteredWidgetId[],
    hiddenWidgets: (row.hiddenWidgets ?? []) as RegisteredWidgetId[],
    preferredDateRange: row.preferredDateRange as PreferredDateRange,
    preferredCustomerSort: row.preferredCustomerSort as PreferredCustomerSort,
    preferredTransactionStatus:
      row.preferredTransactionStatus as PreferredTransactionStatus,
    preferredEmployeeDepartment:
      row.preferredEmployeeDepartment as PreferredEmployeeDepartment,
    compactMode: row.compactMode,
    showQuickActions: row.showQuickActions,
    defaultLandingPage: row.defaultLandingPage as '/' | '/workspaces' | '/analytics',
    theme: row.theme === 'dark' ? 'dark' : 'light',
    workflowDisplayMode: row.workflowDisplayMode as WorkflowDisplayMode,
    favoriteWorkflowTemplates: (row.favoriteWorkflowTemplates ??
      []) as RegisteredWorkflowTemplateId[],
    autoOpenWorkflowOnIntent: row.autoOpenWorkflowOnIntent,
    savedDashboard,
    recentFeedbackCount,
    updatedAt: row.updatedAt.toISOString(),
  }
}

async function ensureWorkspaceRow(workspaceId: string) {
  const db = getDb()
  const existing = await db
    .select()
    .from(workspacePreferencesTable)
    .where(eq(workspacePreferencesTable.workspaceId, workspaceId))
    .limit(1)

  if (existing[0]) {
    return existing[0]
  }

  const defaults = buildDefaultWorkspacePreferences(workspaceId)
  await db
    .insert(workspacePreferencesTable)
    .ignore()
    .values({
      workspaceId,
      preferredLayout: defaults.preferredLayout,
      preferredWidgets: defaults.preferredWidgets,
      pinnedWidgets: defaults.pinnedWidgets,
      hiddenWidgets: defaults.hiddenWidgets,
      preferredDateRange: defaults.preferredDateRange,
      preferredCustomerSort: defaults.preferredCustomerSort,
      preferredTransactionStatus: defaults.preferredTransactionStatus,
      preferredEmployeeDepartment: defaults.preferredEmployeeDepartment,
      compactMode: defaults.compactMode,
      showQuickActions: defaults.showQuickActions,
      defaultLandingPage: defaults.defaultLandingPage,
      theme: defaults.theme,
      workflowDisplayMode: defaults.workflowDisplayMode,
      favoriteWorkflowTemplates: defaults.favoriteWorkflowTemplates,
      autoOpenWorkflowOnIntent: defaults.autoOpenWorkflowOnIntent,
    })

  const [created] = await db
    .select()
    .from(workspacePreferencesTable)
    .where(eq(workspacePreferencesTable.workspaceId, workspaceId))
    .limit(1)

  return created
}

export const drizzlePreferenceRepository: PreferenceRepository = {
  async getOrCreatePreferences(workspaceId) {
    try {
      const db = getDb()
      const row = await ensureWorkspaceRow(workspaceId)
      const [dashboardRows, [feedbackCountRow]] = await Promise.all([
        db
          .select()
          .from(savedDashboardsTable)
          .where(eq(savedDashboardsTable.workspaceId, workspaceId))
          .orderBy(desc(savedDashboardsTable.updatedAt))
          .limit(1),
        db
          .select({ value: count() })
          .from(adaptationFeedbackTable)
          .where(eq(adaptationFeedbackTable.workspaceId, workspaceId)),
      ])

      return mapPreferenceRow(
        row,
        dashboardRows[0] ? mapSavedDashboardRow(dashboardRows[0]) : null,
        Number(feedbackCountRow?.value ?? 0),
      )
    } catch (error) {
      mapDatabaseError(error, 'Failed to load workspace preferences.')
    }
  },

  async updatePreferences(workspaceId, input) {
    try {
      const db = getDb()
      await ensureWorkspaceRow(workspaceId)

      await db
        .update(workspacePreferencesTable)
        .set({
          ...(input.preferredLayout !== undefined
            ? { preferredLayout: input.preferredLayout }
            : {}),
          ...(input.preferredWidgets !== undefined
            ? { preferredWidgets: input.preferredWidgets }
            : {}),
          ...(input.pinnedWidgets !== undefined
            ? { pinnedWidgets: input.pinnedWidgets }
            : {}),
          ...(input.hiddenWidgets !== undefined
            ? { hiddenWidgets: input.hiddenWidgets }
            : {}),
          ...(input.preferredDateRange !== undefined
            ? { preferredDateRange: input.preferredDateRange }
            : {}),
          ...(input.preferredCustomerSort !== undefined
            ? { preferredCustomerSort: input.preferredCustomerSort }
            : {}),
          ...(input.preferredTransactionStatus !== undefined
            ? { preferredTransactionStatus: input.preferredTransactionStatus }
            : {}),
          ...(input.preferredEmployeeDepartment !== undefined
            ? { preferredEmployeeDepartment: input.preferredEmployeeDepartment }
            : {}),
          ...(input.compactMode !== undefined
            ? { compactMode: input.compactMode }
            : {}),
          ...(input.showQuickActions !== undefined
            ? { showQuickActions: input.showQuickActions }
            : {}),
          ...(input.defaultLandingPage !== undefined
            ? { defaultLandingPage: input.defaultLandingPage }
            : {}),
          ...(input.theme !== undefined ? { theme: input.theme } : {}),
          ...(input.workflowDisplayMode !== undefined
            ? { workflowDisplayMode: input.workflowDisplayMode }
            : {}),
          ...(input.favoriteWorkflowTemplates !== undefined
            ? { favoriteWorkflowTemplates: input.favoriteWorkflowTemplates }
            : {}),
          ...(input.autoOpenWorkflowOnIntent !== undefined
            ? { autoOpenWorkflowOnIntent: input.autoOpenWorkflowOnIntent }
            : {}),
        })
        .where(eq(workspacePreferencesTable.workspaceId, workspaceId))

      return this.getOrCreatePreferences(workspaceId)
    } catch (error) {
      mapDatabaseError(error, 'Failed to update workspace preferences.')
    }
  },

  async resetPreferences(workspaceId) {
    try {
      const db = getDb()
      const defaults = buildDefaultWorkspacePreferences(workspaceId)
      await ensureWorkspaceRow(workspaceId)

      await db.transaction(async (tx) => {
        await tx
          .delete(savedDashboardsTable)
          .where(eq(savedDashboardsTable.workspaceId, workspaceId))

        await tx
          .update(workspacePreferencesTable)
          .set({
            preferredLayout: defaults.preferredLayout,
            preferredWidgets: defaults.preferredWidgets,
            pinnedWidgets: defaults.pinnedWidgets,
            hiddenWidgets: defaults.hiddenWidgets,
            preferredDateRange: defaults.preferredDateRange,
            preferredCustomerSort: defaults.preferredCustomerSort,
            preferredTransactionStatus: defaults.preferredTransactionStatus,
            preferredEmployeeDepartment: defaults.preferredEmployeeDepartment,
            compactMode: defaults.compactMode,
            showQuickActions: defaults.showQuickActions,
            defaultLandingPage: defaults.defaultLandingPage,
            theme: defaults.theme,
            workflowDisplayMode: defaults.workflowDisplayMode,
            favoriteWorkflowTemplates: defaults.favoriteWorkflowTemplates,
            autoOpenWorkflowOnIntent: defaults.autoOpenWorkflowOnIntent,
          })
          .where(eq(workspacePreferencesTable.workspaceId, workspaceId))
      })

      return this.getOrCreatePreferences(workspaceId)
    } catch (error) {
      mapDatabaseError(error, 'Failed to reset workspace preferences.')
    }
  },

  async saveDashboardConfig(workspaceId, input) {
    try {
      const db = getDb()
      await ensureWorkspaceRow(workspaceId)

      await db.transaction(async (tx) => {
        await tx
          .update(workspacePreferencesTable)
          .set({
            preferredLayout: input.layoutPattern,
            preferredWidgets: input.widgetOrder,
            pinnedWidgets: input.pinnedWidgets,
            hiddenWidgets: input.hiddenWidgets,
          })
          .where(eq(workspacePreferencesTable.workspaceId, workspaceId))

        const dashboardId = `dash-${workspaceId}`
        const existing = await tx
          .select()
          .from(savedDashboardsTable)
          .where(eq(savedDashboardsTable.id, dashboardId))
          .limit(1)

        if (existing[0]) {
          await tx
            .update(savedDashboardsTable)
            .set({
              name: input.name ?? existing[0].name,
              layoutPattern: input.layoutPattern,
              widgetOrder: input.widgetOrder,
              pinnedWidgets: input.pinnedWidgets,
              hiddenWidgets: input.hiddenWidgets,
            })
            .where(eq(savedDashboardsTable.id, dashboardId))
        } else {
          await tx.insert(savedDashboardsTable).values({
            id: dashboardId,
            workspaceId,
            name: input.name ?? 'Custom Workspace Layout',
            layoutPattern: input.layoutPattern,
            widgetOrder: input.widgetOrder,
            pinnedWidgets: input.pinnedWidgets,
            hiddenWidgets: input.hiddenWidgets,
          })
        }
      })

      return this.getOrCreatePreferences(workspaceId)
    } catch (error) {
      mapDatabaseError(error, 'Failed to save dashboard configuration.')
    }
  },

  async saveWorkflowPreference(workspaceId, input) {
    try {
      const current = await this.getOrCreatePreferences(workspaceId)
      const favorites = new Set(
        input.favoriteWorkflowTemplates ?? current.favoriteWorkflowTemplates,
      )
      if (input.preferredWorkflowTemplate) {
        favorites.add(input.preferredWorkflowTemplate)
      }

      return this.updatePreferences(workspaceId, {
        ...(input.workflowDisplayMode !== undefined
          ? { workflowDisplayMode: input.workflowDisplayMode }
          : {}),
        ...(input.autoOpenWorkflowOnIntent !== undefined
          ? { autoOpenWorkflowOnIntent: input.autoOpenWorkflowOnIntent }
          : {}),
        favoriteWorkflowTemplates: Array.from(favorites),
      })
    } catch (error) {
      mapDatabaseError(error, 'Failed to save workflow preference.')
    }
  },

  async submitFeedback(workspaceId, input) {
    try {
      const db = getDb()
      await ensureWorkspaceRow(workspaceId)
      const id = `fb-${crypto.randomUUID().slice(0, 8)}`

      await db.insert(adaptationFeedbackTable).values({
        id,
        workspaceId,
        targetType: input.targetType,
        intentType: input.intentType,
        rating: input.rating,
        layoutPattern: input.layoutPattern ?? null,
        workflowTemplateId: input.workflowTemplateId ?? null,
        affectedWidgetId: input.affectedWidgetId ?? null,
        comment: input.comment ?? null,
      })

      const [created] = await db
        .select()
        .from(adaptationFeedbackTable)
        .where(eq(adaptationFeedbackTable.id, id))
        .limit(1)

      return {
        id: created.id,
        workspaceId: created.workspaceId,
        targetType: created.targetType as 'adaptive_layout' | 'workflow',
        intentType: created.intentType,
        rating: created.rating as 'helpful' | 'not_helpful',
        layoutPattern: created.layoutPattern as
          | PreferredLayoutPattern
          | null,
        workflowTemplateId: created.workflowTemplateId as
          | RegisteredWorkflowTemplateId
          | null,
        affectedWidgetId: created.affectedWidgetId as RegisteredWidgetId | null,
        comment: created.comment,
        createdAt: created.createdAt.toISOString(),
      }
    } catch (error) {
      mapDatabaseError(error, 'Failed to save adaptation feedback.')
    }
  },
}
