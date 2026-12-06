import type { RequestHandler } from 'express'
import { parseWithSchema } from '../../middleware/validate'
import {
  clarifyIntentRequestSchema,
  understandIntentRequestSchema,
} from './intent.schema'
import { intentService, type IntentService } from './intent.service'

export interface IntentController {
  getIntentHealth: RequestHandler
  understandIntent: RequestHandler
  clarifyIntent: RequestHandler
}

export function createIntentController(
  service: IntentService = intentService,
): IntentController {
  return {
    getIntentHealth: (_req, res) => {
      const status = service.getHealth()
      res.status(200).json({
        success: true,
        data: status,
      })
    },

    understandIntent: async (req, res) => {
      const payload = parseWithSchema(
        understandIntentRequestSchema,
        req.body,
        'intent request',
      )
      const result = await service.understandIntent(payload)
      res.status(200).json({
        success: true,
        data: result,
      })
    },

    clarifyIntent: async (req, res) => {
      const payload = parseWithSchema(
        clarifyIntentRequestSchema,
        req.body,
        'clarification request',
      )
      const result = await service.clarifyIntent(payload)
      res.status(200).json({
        success: true,
        data: result,
      })
    },
  }
}

export const intentController = createIntentController()
