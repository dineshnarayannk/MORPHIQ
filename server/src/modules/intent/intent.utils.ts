import { AppError } from '../../utils/appError'
import { structuredIntentSchema } from './intent.schema'
import type { StructuredIntent } from './intent.types'

export function sanitizeIntentText(raw: string): string {
  // Remove control characters and reserved prompt delimiter tags while preserving comparison operators
  const withoutControls = raw.replace(
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,
    ' ',
  )
  return withoutControls
    .replace(
      /<\/?(?:user_input|original_user_input|previous_intent_json|clarification_input|system|instructions?)[^>]*>/gi,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim()
}

function stripJsonCodeFences(rawText: string): string {
  const trimmed = rawText.trim()
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  return fenceMatch ? fenceMatch[1].trim() : trimmed
}

export function parseAndValidateIntentJson(rawText: string): StructuredIntent {
  const cleaned = stripJsonCodeFences(rawText)

  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(cleaned)
  } catch (error) {
    console.error('[IntentParser] Failed to parse Gemini response as JSON', {
      name: error instanceof Error ? error.name : 'SyntaxError',
      message: error instanceof Error ? error.message : 'Invalid JSON',
      previewLength: cleaned.length,
    })
    throw new AppError(
      502,
      'Received malformed non-JSON intent output from AI model.',
    )
  }

  const validation = structuredIntentSchema.safeParse(parsedJson)
  if (!validation.success) {
    console.error('[IntentParser] Gemini response failed StructuredIntent validation', {
      issues: validation.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        code: issue.code,
        message: issue.message,
      })),
    })
    throw new AppError(
      502,
      'AI model returned an intent object that failed schema validation.',
    )
  }

  return validation.data
}
