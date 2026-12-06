import type {
  IntentAction,
  IntentDataSource,
  IntentEntity,
  IntentFilterValue,
  IntentType,
  IntentVisualization,
  StructuredIntent,
} from '../../types'

export const REGISTERED_WIDGET_IDS = [
  'kpi_summary',
  'revenue_chart',
  'transaction_chart',
  'customer_chart',
  'customer_table',
  'transaction_table',
  'employee_table',
  'report_summary',
  'recent_activity',
  'quick_actions',
] as const

export type WidgetId = (typeof REGISTERED_WIDGET_IDS)[number]

export type WidgetSpan =
  | 'full'
  | 'two_thirds'
  | 'seven_twelfths'
  | 'half'
  | 'five_twelfths'
  | 'third'
  | 'quarter'

export type WidgetPriority = 'primary' | 'secondary' | 'supporting'

export interface WidgetDefinition {
  id: WidgetId
  title: string
  description: string
  supportedIntents: IntentType[]
  entity: IntentEntity | 'all'
  dataSource: IntentDataSource | 'dashboard' | 'none'
  basePriority: number
  defaultVisible: boolean
  supportedVisualizations: IntentVisualization[]
  defaultSpan: WidgetSpan
}

export interface WidgetQueryHints {
  metric: string | null
  filters: Record<string, IntentFilterValue>
  groupBy: string[]
  sortField: string | null
  sortDirection: 'asc' | 'desc' | null
  limit: number | null
  visualization: IntentVisualization | null
}

export interface AdaptiveWidgetConfig {
  id: WidgetId
  title: string
  visible: boolean
  order: number
  priority: WidgetPriority
  score: number
  span: WidgetSpan
  reason: string
  queryHints: WidgetQueryHints
}

export type AdaptiveLayoutPattern =
  | 'standard'
  | 'analytical_focus'
  | 'entity_explorer'
  | 'comparison'
  | 'fallback'

export interface AdaptiveLayoutConfig {
  mode: 'default' | 'adaptive'
  layoutPattern: AdaptiveLayoutPattern
  activeIntent: StructuredIntent | null
  activeIntentLabel: string
  explanation: string
  isFallback: boolean
  fallbackMessage: string | null
  widgets: AdaptiveWidgetConfig[]
}

export interface NormalizedStructuredIntent {
  intent: IntentType
  action: IntentAction
  entity: IntentEntity
  metric: string | null
  filters: Record<string, IntentFilterValue>
  groupBy: string[]
  sort: {
    field: string | null
    direction: 'asc' | 'desc' | null
  }
  limit: number | null
  requiredData: IntentDataSource[]
  visualization: IntentVisualization | null
  confidence: number
  needsClarification: boolean
  clarificationQuestion: string | null
  reasoning: string
}
