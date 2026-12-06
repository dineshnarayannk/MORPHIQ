import { ApiError, GoogleGenAI } from '@google/genai'
import { env } from '../../config/env'
import { AppError } from '../../utils/appError'
import { INTENT_RESPONSE_JSON_SCHEMA } from './intent.prompt'
import type { GeminiIntentClient } from './intent.types'

const PLACEHOLDER_KEYS = new Set([
  'your_gemini_api_key_here',
  'changeme',
  'placeholder',
])

export function isGeminiApiKeyConfigured(apiKey: string | undefined): boolean {
  if (!apiKey) return false
  const trimmed = apiKey.trim()
  if (!trimmed) return false
  return !PLACEHOLDER_KEYS.has(trimmed.toLowerCase())
}

function redactSensitiveText(input: string): string {
  let sanitized = input
  if (env.GEMINI_API_KEY) {
    sanitized = sanitized.split(env.GEMINI_API_KEY).join('[REDACTED_KEY]')
  }
  return sanitized
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]')
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]')
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]')
}

interface ParsedGeminiApiErrorBody {
  code?: number
  status?: string
  message?: string
  details?: unknown
}

function parseGeminiApiErrorBody(rawMessage: string): ParsedGeminiApiErrorBody {
  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: ParsedGeminiApiErrorBody
    }
    if (parsed && typeof parsed === 'object' && parsed.error) {
      return parsed.error
    }
  } catch {
    // Raw message is plain text rather than JSON
  }
  return { message: rawMessage }
}

class GoogleGenAIIntentClient implements GeminiIntentClient {
  private client: GoogleGenAI | null = null
  private cachedKey: string | undefined

  public isConfigured(): boolean {
    return isGeminiApiKeyConfigured(env.GEMINI_API_KEY)
  }

  public getModelName(): string {
    return env.GEMINI_MODEL
  }

  private getClient(): GoogleGenAI {
    if (!this.isConfigured() || !env.GEMINI_API_KEY) {
      throw new AppError(
        503,
        'Gemini AI integration is not configured on the server. Set GEMINI_API_KEY in server/.env.',
      )
    }

    if (!this.client || this.cachedKey !== env.GEMINI_API_KEY) {
      this.cachedKey = env.GEMINI_API_KEY
      this.client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })
    }

    return this.client
  }

  public async generateStructuredJson(params: {
    systemInstruction: string
    userPrompt: string
  }): Promise<string> {
    const ai = this.getClient()
    const model = this.getModelName()
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), env.GEMINI_TIMEOUT_MS)

    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.userPrompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseJsonSchema: INTENT_RESPONSE_JSON_SCHEMA,
          temperature: 0.1,
          abortSignal: controller.signal,
        },
      })

      const text = response.text?.trim()
      if (!text) {
        console.error('[GeminiIntentClient] Empty text response from Gemini', {
          model,
          candidatesCount: response.candidates?.length ?? 0,
        })
        throw new AppError(
          502,
          'Gemini returned an empty response while analyzing intent.',
        )
      }
      return text
    } catch (error) {
      if (error instanceof AppError) {
        throw error
      }

      if (controller.signal.aborted) {
        console.error('[GeminiIntentClient] Request aborted due to timeout', {
          name: error instanceof Error ? error.name : 'AbortError',
          model,
          timeoutMs: env.GEMINI_TIMEOUT_MS,
        })
        throw new AppError(
          504,
          'Gemini intent request timed out. Please try again.',
        )
      }

      if (error instanceof ApiError) {
        const apiDetails = parseGeminiApiErrorBody(error.message)
        console.error('[GeminiIntentClient] Gemini API request failed', {
          name: error.name,
          status: error.status,
          model,
          apiCode: apiDetails.code ?? error.status,
          apiStatus: apiDetails.status ?? null,
          message: redactSensitiveText(apiDetails.message ?? error.message),
          ...(apiDetails.details ? { details: apiDetails.details } : {}),
        })

        if (error.status === 429) {
          throw new AppError(
            429,
            'Gemini API rate limit reached. Please wait a moment and retry.',
          )
        }
        if (error.status === 401 || error.status === 403) {
          throw new AppError(
            502,
            'Gemini API authentication failed. Verify server configuration.',
          )
        }
        if (error.status === 404) {
          throw new AppError(
            502,
            `Configured Gemini model "${model}" is unavailable or not found. Verify GEMINI_MODEL in server/.env.`,
          )
        }
        if (error.status === 400) {
          throw new AppError(
            502,
            'Gemini API rejected the intent request parameters or structured output schema.',
          )
        }
        if (error.status === 503) {
          throw new AppError(
            503,
            'Gemini AI service is temporarily experiencing high demand. Please retry in a moment.',
          )
        }
        throw new AppError(
          502,
          'Gemini API could not process the intent request.',
        )
      }

      const errorRecord =
        error && typeof error === 'object'
          ? (error as { name?: string; message?: string; code?: unknown; status?: unknown })
          : undefined
      console.error('[GeminiIntentClient] Unexpected Gemini client failure', {
        name: errorRecord?.name ?? 'UnknownError',
        status: errorRecord?.status ?? null,
        code: errorRecord?.code ?? null,
        model,
        message: redactSensitiveText(
          errorRecord?.message ?? String(error ?? 'Unknown error'),
        ),
      })

      throw new AppError(
        502,
        'Failed to communicate with Gemini AI service.',
      )
    } finally {
      clearTimeout(timeoutId)
    }
  }
}

export const defaultGeminiIntentClient: GeminiIntentClient =
  new GoogleGenAIIntentClient()
