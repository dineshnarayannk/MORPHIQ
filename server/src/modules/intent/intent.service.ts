import { AppError } from '../../utils/appError'
import { defaultGeminiIntentClient } from './intent.model'
import {
  buildClarifyPrompt,
  buildUnderstandPrompt,
  INTENT_SYSTEM_INSTRUCTION,
} from './intent.prompt'
import type {
  ClarifyIntentRequest,
  GeminiIntentClient,
  IntentHealthStatus,
  StructuredIntent,
  UnderstandIntentRequest,
} from './intent.types'
import { parseAndValidateIntentJson, sanitizeIntentText } from './intent.utils'

export interface IntentService {
  getHealth(): IntentHealthStatus
  understandIntent(request: UnderstandIntentRequest): Promise<StructuredIntent>
  clarifyIntent(request: ClarifyIntentRequest): Promise<StructuredIntent>
}

export function createIntentService(
  client: GeminiIntentClient = defaultGeminiIntentClient,
): IntentService {
  return {
    getHealth(): IntentHealthStatus {
      const configured = client.isConfigured()
      return {
        configured,
        available: configured,
        model: client.getModelName(),
      }
    },

    async understandIntent(
      request: UnderstandIntentRequest,
    ): Promise<StructuredIntent> {
      const sanitizedMessage = sanitizeIntentText(request.message)
      if (!sanitizedMessage) {
        throw new AppError(400, 'Please enter a valid non-empty message')
      }

      if (!client.isConfigured()) {
        throw new AppError(
          503,
          'Gemini AI integration is not configured on the server. Set GEMINI_API_KEY in server/.env.',
        )
      }

      const rawOutput = await client.generateStructuredJson({
        systemInstruction: INTENT_SYSTEM_INSTRUCTION,
        userPrompt: buildUnderstandPrompt(sanitizedMessage),
      })

      return parseAndValidateIntentJson(rawOutput)
    },

    async clarifyIntent(
      request: ClarifyIntentRequest,
    ): Promise<StructuredIntent> {
      const sanitizedOriginal = sanitizeIntentText(request.originalMessage)
      const sanitizedClarification = sanitizeIntentText(request.clarification)

      if (!sanitizedOriginal || !sanitizedClarification) {
        throw new AppError(
          400,
          'Both originalMessage and clarification must contain valid text',
        )
      }

      if (!client.isConfigured()) {
        throw new AppError(
          503,
          'Gemini AI integration is not configured on the server. Set GEMINI_API_KEY in server/.env.',
        )
      }

      const rawOutput = await client.generateStructuredJson({
        systemInstruction: INTENT_SYSTEM_INSTRUCTION,
        userPrompt: buildClarifyPrompt({
          originalMessage: sanitizedOriginal,
          previousIntent: request.previousIntent,
          clarification: sanitizedClarification,
        }),
      })

      return parseAndValidateIntentJson(rawOutput)
    },
  }
}

export const intentService = createIntentService()
