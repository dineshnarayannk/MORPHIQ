import type {
  IntentAction,
  IntentDataSource,
  IntentEntity,
  IntentType,
  IntentVisualization,
  StructuredIntent,
} from '../../types'
import { isRegisteredWidgetId } from './adaptive.registry'
import type {
  AdaptiveLayoutConfig,
  AdaptiveWidgetConfig,
  NormalizedStructuredIntent,
  WidgetSpan,
} from './adaptive.types'

const VALID_INTENTS = new Set<IntentType>([
  'business_overview',
  'customer_analysis',
  'transaction_analysis',
  'revenue_analysis',
  'employee_analysis',
  'report_generation',
  'data_comparison',
  'trend_analysis',
  'general_question',
  'unsupported_request',
])

const VALID_ACTIONS = new Set<IntentAction>([
  'summarize',
  'list',
  'filter',
  'search',
  'rank',
  'compare',
  'analyze',
  'generate',
  'visualize',
])

const VALID_ENTITIES = new Set<IntentEntity>([
  'customers',
  'transactions',
  'employees',
  'reports',
  'business',
  'none',
])

const VALID_DATA_SOURCES = new Set<IntentDataSource>([
  'customers',
  'transactions',
  'employees',
  'reports',
])

const VALID_VISUALIZATIONS = new Set<IntentVisualization>([
  'kpi',
  'table',
  'bar_chart',
  'line_chart',
  'pie_chart',
  'area_chart',
  'mixed',
  'none',
])

export function normalizeIntentInput(
  raw: Partial<StructuredIntent> | null | undefined,
): NormalizedStructuredIntent {
  const intent: IntentType =
    raw?.intent && VALID_INTENTS.has(raw.intent)
      ? raw.intent
      : 'unsupported_request'
  const action: IntentAction =
    raw?.action && VALID_ACTIONS.has(raw.action) ? raw.action : 'summarize'
  const entity: IntentEntity =
    raw?.entity && VALID_ENTITIES.has(raw.entity) ? raw.entity : 'business'
  const visualization: IntentVisualization | null =
    raw?.visualization && VALID_VISUALIZATIONS.has(raw.visualization)
      ? raw.visualization
      : null

  const filters =
    raw?.filters && typeof raw.filters === 'object' && !Array.isArray(raw.filters)
      ? raw.filters
      : {}

  const groupBy = Array.isArray(raw?.groupBy)
    ? raw.groupBy.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : []

  const requiredData = Array.isArray(raw?.requiredData)
    ? raw.requiredData.filter((item): item is IntentDataSource =>
        VALID_DATA_SOURCES.has(item),
      )
    : []

  const sortField =
    raw?.sort && typeof raw.sort.field === 'string' && raw.sort.field.trim().length > 0
      ? raw.sort.field.trim()
      : null
  const sortDirection =
    raw?.sort && (raw.sort.direction === 'asc' || raw.sort.direction === 'desc')
      ? raw.sort.direction
      : null

  const limit =
    typeof raw?.limit === 'number' && Number.isFinite(raw.limit) && raw.limit > 0
      ? Math.min(Math.floor(raw.limit), 100)
      : null

  const confidence =
    typeof raw?.confidence === 'number' && Number.isFinite(raw.confidence)
      ? Math.min(1, Math.max(0, raw.confidence))
      : 0.5

  return {
    intent,
    action,
    entity,
    metric:
      typeof raw?.metric === 'string' && raw.metric.trim().length > 0
        ? raw.metric.trim()
        : null,
    filters,
    groupBy,
    sort: {
      field: sortField,
      direction: sortDirection,
    },
    limit,
    requiredData,
    visualization,
    confidence,
    needsClarification: Boolean(raw?.needsClarification),
    clarificationQuestion:
      typeof raw?.clarificationQuestion === 'string' &&
      raw.clarificationQuestion.trim().length > 0
        ? raw.clarificationQuestion.trim()
        : null,
    reasoning:
      typeof raw?.reasoning === 'string' && raw.reasoning.trim().length > 0
        ? raw.reasoning.trim()
        : 'Workspace layout adapted from structured intent.',
  }
}

export function validateAdaptiveLayout(
  layout: AdaptiveLayoutConfig,
): AdaptiveLayoutConfig {
  const seen = new Set<string>()
  const validatedWidgets: AdaptiveWidgetConfig[] = []

  const ordered = [...layout.widgets].sort((a, b) => a.order - b.order)

  for (const widget of ordered) {
    if (!isRegisteredWidgetId(widget.id)) {
      continue
    }
    if (seen.has(widget.id)) {
      continue
    }
    seen.add(widget.id)
    validatedWidgets.push({
      ...widget,
      order: validatedWidgets.length + 1,
    })
  }

  const hasVisibleWidget = validatedWidgets.some((w) => w.visible)
  if (!hasVisibleWidget && validatedWidgets.length > 0) {
    validatedWidgets[0] = {
      ...validatedWidgets[0],
      visible: true,
      priority: 'primary',
    }
  }

  return {
    ...layout,
    widgets: validatedWidgets,
  }
}

export function formatIntentLabel(intent: IntentType): string {
  return intent
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function getSpanClassName(span: WidgetSpan): string {
  switch (span) {
    case 'full':
      return 'col-span-12'
    case 'two_thirds':
      return 'col-span-12 lg:col-span-8'
    case 'seven_twelfths':
      return 'col-span-12 lg:col-span-7'
    case 'half':
      return 'col-span-12 md:col-span-6'
    case 'five_twelfths':
      return 'col-span-12 lg:col-span-5'
    case 'third':
      return 'col-span-12 md:col-span-6 lg:col-span-4'
    case 'quarter':
      return 'col-span-12 md:col-span-6 lg:col-span-3'
  }
}
