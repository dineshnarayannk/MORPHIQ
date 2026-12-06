import { Router } from 'express'
import {
  createIntentController,
  type IntentController,
} from './intent.controller'

export function createIntentRouter(
  controller: IntentController = createIntentController(),
): Router {
  const router = Router()

  router.get('/health', controller.getIntentHealth)
  router.post('/understand', controller.understandIntent)
  router.post('/clarify', controller.clarifyIntent)

  return router
}

export const intentRouter = createIntentRouter()
