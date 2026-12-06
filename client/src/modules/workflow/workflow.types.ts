import type { IntentEntity, IntentType } from '../../types'

export const WORKFLOW_TEMPLATE_IDS = [
  'customer_ranked_review',
  'pending_transaction_review',
  'revenue_analysis_walkthrough',
  'employee_department_review',
  'report_generation_flow',
  'business_overview_tour',
  'fallback_guidance',
] as const

export type WorkflowTemplateId = (typeof WORKFLOW_TEMPLATE_IDS)[number]

export const ALLOWED_TARGET_ROUTES = [
  '/',
  '/workspaces',
  '/analytics',
  '/customers',
  '/transactions',
  '/employees',
  '/reports',
  '/history',
  '/settings',
] as const

export type TargetAppRoute = (typeof ALLOWED_TARGET_ROUTES)[number]

export const WORKFLOW_STEP_TYPES = [
  'navigate',
  'filter',
  'search',
  'review',
  'analyze',
  'create',
  'update',
  'complete',
] as const

export type WorkflowStepType = (typeof WORKFLOW_STEP_TYPES)[number]

export type WorkflowStepStatus =
  | 'pending'
  | 'active'
  | 'completed'
  | 'skipped'
  | 'failed'

export type WorkflowStatus =
  | 'ready'
  | 'running'
  | 'awaiting_confirmation'
  | 'completed'
  | 'cancelled'
  | 'failed'

export const SUPPORTED_WORKFLOW_ACTIONS = [
  'navigate_route',
  'apply_customer_filters',
  'apply_transaction_filters',
  'apply_employee_filters',
  'apply_analytics_focus',
  'apply_report_filters',
  'create_report',
  'update_transaction_status',
  'mark_review_complete',
  'complete_workflow',
] as const

export type SupportedWorkflowActionId = (typeof SUPPORTED_WORKFLOW_ACTIONS)[number]

export type WorkflowActionParamValue = string | number | boolean

export interface WorkflowStepAction {
  id: SupportedWorkflowActionId
  params: Record<string, WorkflowActionParamValue>
}

export interface WorkflowStep {
  id: string
  title: string
  description: string
  type: WorkflowStepType
  targetRoute: TargetAppRoute
  navigationParams?: Record<string, string>
  supportedAction?: WorkflowStepAction
  status: WorkflowStepStatus
  requiresConfirmation: boolean
  confirmationPrompt?: string
  optional?: boolean
  errorMessage?: string | null
}

export interface WorkflowTemplateDefinition {
  id: WorkflowTemplateId
  title: string
  description: string
  supportedIntents: IntentType[]
  defaultRoute: TargetAppRoute
}

export interface WorkflowInstance {
  id: string
  templateId: WorkflowTemplateId
  title: string
  description: string
  originalRequest: string
  intent: IntentType
  entity: IntentEntity
  steps: WorkflowStep[]
  currentStepIndex: number
  status: WorkflowStatus
  progressPercent: number
  requiresConfirmation: boolean
  isFallback: boolean
  limitationNote: string | null
}
