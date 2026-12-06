export const INTENT_TYPES = [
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
] as const

export type IntentType = (typeof INTENT_TYPES)[number]

export const INTENT_ACTIONS = [
  'summarize',
  'list',
  'filter',
  'search',
  'rank',
  'compare',
  'analyze',
  'generate',
  'visualize',
] as const

export type IntentAction = (typeof INTENT_ACTIONS)[number]

export const INTENT_ENTITIES = [
  'customers',
  'transactions',
  'employees',
  'reports',
  'business',
  'none',
] as const

export type IntentEntity = (typeof INTENT_ENTITIES)[number]

export const INTENT_VISUALIZATIONS = [
  'kpi',
  'table',
  'bar_chart',
  'line_chart',
  'pie_chart',
  'area_chart',
  'mixed',
  'none',
] as const

export type IntentVisualization = (typeof INTENT_VISUALIZATIONS)[number]

export const INTENT_REQUIRED_DATA = [
  'customers',
  'transactions',
  'employees',
  'reports',
] as const

export type IntentDataSource = (typeof INTENT_REQUIRED_DATA)[number]

export type IntentFilterValue = string | number | boolean | null

export interface IntentSort {
  field: string | null
  direction: 'asc' | 'desc' | null
}

export interface StructuredIntent {
  intent: IntentType
  action: IntentAction
  entity: IntentEntity
  metric: string | null
  filters: Record<string, IntentFilterValue>
  groupBy: string[]
  sort: IntentSort
  limit: number | null
  requiredData: IntentDataSource[]
  visualization: IntentVisualization | null
  confidence: number
  needsClarification: boolean
  clarificationQuestion: string | null
  reasoning: string
}

export interface UnderstandIntentRequest {
  message: string
}

export interface ClarifyIntentRequest {
  originalMessage: string
  previousIntent: StructuredIntent
  clarification: string
}

export interface IntentHealthStatus {
  configured: boolean
  available: boolean
  model: string
}

export interface GeminiIntentClient {
  isConfigured(): boolean
  getModelName(): string
  generateStructuredJson(params: {
    systemInstruction: string
    userPrompt: string
  }): Promise<string>
}
