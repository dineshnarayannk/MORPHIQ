import { Router } from 'express'
import {
  createPreferenceController,
  type PreferenceController,
} from './preference.controller'

export function createPreferenceRouter(
  controller: PreferenceController = createPreferenceController(),
): Router {
  const router = Router()

  router.get('/', controller.getPreferences)
  router.patch('/', controller.updatePreferences)
  router.delete('/', controller.resetPreferences)
  router.post('/dashboard', controller.saveDashboardConfig)
  router.post('/workflows', controller.saveWorkflowPreference)
  router.post('/feedback', controller.submitFeedback)

  return router
}

export const preferenceRouter = createPreferenceRouter()
