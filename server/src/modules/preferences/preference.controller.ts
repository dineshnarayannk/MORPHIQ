import type { RequestHandler } from 'express'
import { parseWithSchema } from '../../middleware/validate'
import {
  saveDashboardConfigSchema,
  saveWorkflowPreferenceSchema,
  submitFeedbackSchema,
  updatePreferencesSchema,
} from './preference.schema'
import {
  preferenceService,
  resolveWorkspaceId,
  type PreferenceService,
} from './preference.service'

export interface PreferenceController {
  getPreferences: RequestHandler
  updatePreferences: RequestHandler
  resetPreferences: RequestHandler
  saveDashboardConfig: RequestHandler
  saveWorkflowPreference: RequestHandler
  submitFeedback: RequestHandler
}

export function createPreferenceController(
  service: PreferenceService = preferenceService,
): PreferenceController {
  return {
    getPreferences: async (req, res) => {
      const workspaceId = resolveWorkspaceId(req.headers['x-morphiq-workspace-id'])
      const prefs = await service.getPreferences(workspaceId)
      res.status(200).json({
        success: true,
        data: prefs,
      })
    },

    updatePreferences: async (req, res) => {
      const workspaceId = resolveWorkspaceId(req.headers['x-morphiq-workspace-id'])
      const payload = parseWithSchema(
        updatePreferencesSchema,
        req.body,
        'preferences payload',
      )
      const updated = await service.updatePreferences(workspaceId, payload)
      res.status(200).json({
        success: true,
        data: updated,
        message: 'Workspace preferences updated',
      })
    },

    resetPreferences: async (req, res) => {
      const workspaceId = resolveWorkspaceId(req.headers['x-morphiq-workspace-id'])
      const reset = await service.resetPreferences(workspaceId)
      res.status(200).json({
        success: true,
        data: reset,
        message: 'Workspace preferences reset to defaults',
      })
    },

    saveDashboardConfig: async (req, res) => {
      const workspaceId = resolveWorkspaceId(req.headers['x-morphiq-workspace-id'])
      const payload = parseWithSchema(
        saveDashboardConfigSchema,
        req.body,
        'dashboard configuration payload',
      )
      const updated = await service.saveDashboardConfig(workspaceId, payload)
      res.status(200).json({
        success: true,
        data: updated,
        message: 'Dashboard configuration saved',
      })
    },

    saveWorkflowPreference: async (req, res) => {
      const workspaceId = resolveWorkspaceId(req.headers['x-morphiq-workspace-id'])
      const payload = parseWithSchema(
        saveWorkflowPreferenceSchema,
        req.body,
        'workflow preference payload',
      )
      const updated = await service.saveWorkflowPreference(workspaceId, payload)
      res.status(200).json({
        success: true,
        data: updated,
        message: 'Workflow preferences saved',
      })
    },

    submitFeedback: async (req, res) => {
      const workspaceId = resolveWorkspaceId(req.headers['x-morphiq-workspace-id'])
      const payload = parseWithSchema(
        submitFeedbackSchema,
        req.body,
        'adaptation feedback payload',
      )
      const record = await service.submitFeedback(workspaceId, payload)
      res.status(201).json({
        success: true,
        data: record,
        message: 'Feedback recorded',
      })
    },
  }
}

export const preferenceController = createPreferenceController()
