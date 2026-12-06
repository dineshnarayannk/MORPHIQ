import type { StructuredIntent } from '../../types'
import { applyIntentRules, buildDefaultWidgetConfigs, resolveLayoutPattern } from './adaptive.rules'
import type { AdaptiveLayoutConfig } from './adaptive.types'
import {
  formatIntentLabel,
  normalizeIntentInput,
  validateAdaptiveLayout,
} from './adaptive.utils'

export function createDefaultLayout(): AdaptiveLayoutConfig {
  return validateAdaptiveLayout({
    mode: 'default',
    layoutPattern: 'standard',
    activeIntent: null,
    activeIntentLabel: 'Default Workspace',
    explanation: 'Showing the standard MORPHIQ business overview workspace.',
    isFallback: false,
    fallbackMessage: null,
    widgets: buildDefaultWidgetConfigs(),
  })
}

export function generateAdaptiveLayout(
  rawIntent: Partial<StructuredIntent> | null | undefined,
): AdaptiveLayoutConfig {
  if (!rawIntent || typeof rawIntent !== 'object') {
    return createDefaultLayout()
  }

  const normalized = normalizeIntentInput(rawIntent)

  if (
    normalized.intent === 'unsupported_request' ||
    normalized.intent === 'general_question'
  ) {
    const fallbackMessage =
      normalized.intent === 'general_question'
        ? 'Your request looks conversational rather than analytical, so the standard overview workspace is displayed.'
        : normalized.clarificationQuestion ??
          'The request was too broad or unsupported to adapt specific widgets, so the default overview is displayed.'

    return validateAdaptiveLayout({
      mode: 'adaptive',
      layoutPattern: 'fallback',
      activeIntent: normalized,
      activeIntentLabel: formatIntentLabel(normalized.intent),
      explanation: normalized.reasoning,
      isFallback: true,
      fallbackMessage,
      widgets: buildDefaultWidgetConfigs(),
    })
  }

  const widgets = applyIntentRules(normalized)
  const visibleTitles = widgets
    .filter((widget) => widget.visible)
    .map((widget) => widget.title)

  const explanation =
    visibleTitles.length > 0
      ? `Adapted workspace for ${formatIntentLabel(normalized.intent).toLowerCase()} — prioritizing ${visibleTitles.slice(0, 3).join(', ')}.`
      : normalized.reasoning

  return validateAdaptiveLayout({
    mode: 'adaptive',
    layoutPattern: resolveLayoutPattern(normalized),
    activeIntent: normalized,
    activeIntentLabel: formatIntentLabel(normalized.intent),
    explanation,
    isFallback: false,
    fallbackMessage: null,
    widgets,
  })
}
