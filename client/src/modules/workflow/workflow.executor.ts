import type {
  CreateReportPayload,
  ReportCategory,
  ReportFormat,
  ReportItem,
  TransactionRecord,
  TransactionStatus,
  UpdateTransactionPayload,
} from '../../types'
import { completeStep, failStep, retryStep } from './workflow.engine'
import {
  isAllowedRoute,
  isRegisteredWorkflowId,
  isSupportedActionId,
} from './workflow.registry'
import type { WorkflowInstance, WorkflowStep } from './workflow.types'
import { buildRouteWithParams } from './workflow.utils'

export interface WorkflowExecutorDeps {
  navigate: (to: string) => void
  createReport: (payload: CreateReportPayload) => Promise<ReportItem>
  updateTransactionStatus: (
    id: string,
    payload: UpdateTransactionPayload,
  ) => Promise<TransactionRecord>
}

export interface ExecuteWorkflowStepResult {
  workflow: WorkflowInstance
  navigatedTo: string | null
  feedbackMessage: string
}

function asReportCategory(value: unknown): ReportCategory {
  if (
    value === 'Financial' ||
    value === 'Customer' ||
    value === 'Operations' ||
    value === 'Workforce'
  ) {
    return value
  }
  return 'Financial'
}

function asReportFormat(value: unknown): ReportFormat {
  if (value === 'PDF' || value === 'CSV' || value === 'XLSX') {
    return value
  }
  return 'PDF'
}

function asTransactionStatus(value: unknown): TransactionStatus | null {
  if (
    value === 'Completed' ||
    value === 'Pending' ||
    value === 'Failed' ||
    value === 'Refunded'
  ) {
    return value
  }
  return null
}

export async function executeWorkflowStep(params: {
  workflow: WorkflowInstance
  stepId: string
  confirmed?: boolean
  deps: WorkflowExecutorDeps
}): Promise<ExecuteWorkflowStepResult> {
  const { workflow, stepId, confirmed = false, deps } = params

  if (!isRegisteredWorkflowId(workflow.templateId)) {
    throw new Error(`Unregistered workflow template: ${workflow.templateId}`)
  }

  if (workflow.status === 'cancelled' || workflow.status === 'completed') {
    throw new Error(`Workflow is already ${workflow.status}`)
  }

  const stepIndex = workflow.steps.findIndex((item) => item.id === stepId)
  if (stepIndex === -1) {
    throw new Error(`Workflow step not found: ${stepId}`)
  }

  let workingWorkflow = workflow
  let step: WorkflowStep = workingWorkflow.steps[stepIndex]

  if (step.status === 'completed' || step.status === 'skipped') {
    throw new Error(`Step "${step.title}" has already been ${step.status}`)
  }

  if (stepIndex !== workingWorkflow.currentStepIndex) {
    throw new Error(`Step "${step.title}" must run in order`)
  }

  if (step.status === 'failed') {
    workingWorkflow = retryStep(workingWorkflow, stepId)
    step = workingWorkflow.steps[stepIndex]
  }

  if (step.requiresConfirmation && !confirmed) {
    throw new Error(
      `Explicit user confirmation is required before executing "${step.title}"`,
    )
  }

  if (!isAllowedRoute(step.targetRoute)) {
    throw new Error(`Untrusted target route rejected: ${step.targetRoute}`)
  }

  const action = step.supportedAction
  if (action && !isSupportedActionId(action.id)) {
    throw new Error(`Unregistered workflow action rejected: ${String(action.id)}`)
  }

  let navigatedTo: string | null = null
  let feedbackMessage = `Completed "${step.title}".`

  try {
    const actionId = action?.id

    if (
      actionId === 'navigate_route' ||
      actionId === 'apply_customer_filters' ||
      actionId === 'apply_transaction_filters' ||
      actionId === 'apply_employee_filters' ||
      actionId === 'apply_analytics_focus' ||
      actionId === 'apply_report_filters'
    ) {
      const targetUrl = buildRouteWithParams(
        step.targetRoute,
        step.navigationParams,
      )
      deps.navigate(targetUrl)
      navigatedTo = targetUrl
      feedbackMessage =
        actionId === 'navigate_route'
          ? `Navigated to ${targetUrl}.`
          : `Applied parameters on ${step.targetRoute}.`
    } else if (actionId === 'create_report') {
      const category = asReportCategory(action?.params.category)
      const format = asReportFormat(action?.params.format)
      const title =
        typeof action?.params.title === 'string' &&
        action.params.title.trim().length >= 3
          ? action.params.title.trim()
          : undefined

      const created = await deps.createReport({
        category,
        format,
        title,
      })

      const targetUrl = buildRouteWithParams('/reports', {
        category: created.category,
        createdId: created.id,
      })
      deps.navigate(targetUrl)
      navigatedTo = targetUrl
      feedbackMessage = `Generated "${created.title}" (${created.format}).`
    } else if (actionId === 'update_transaction_status') {
      const transactionId =
        typeof action?.params.transactionId === 'string'
          ? action.params.transactionId
          : ''
      const nextStatus = asTransactionStatus(action?.params.status)
      if (!transactionId || !nextStatus) {
        throw new Error('Missing transaction ID or valid target status')
      }
      const updated = await deps.updateTransactionStatus(transactionId, {
        status: nextStatus,
      })
      feedbackMessage = `Updated ${updated.transactionNumber} to ${updated.status}.`
    } else if (actionId === 'mark_review_complete') {
      feedbackMessage = `Reviewed "${step.title}".`
    } else if (actionId === 'complete_workflow') {
      feedbackMessage = `Workflow "${workingWorkflow.title}" completed.`
    }

    const updatedWorkflow = completeStep(workingWorkflow, stepId)
    return {
      workflow: updatedWorkflow,
      navigatedTo,
      feedbackMessage,
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Workflow step execution failed'
    const failedWorkflow = failStep(workingWorkflow, stepId, message)
    return {
      workflow: failedWorkflow,
      navigatedTo: null,
      feedbackMessage: message,
    }
  }
}
