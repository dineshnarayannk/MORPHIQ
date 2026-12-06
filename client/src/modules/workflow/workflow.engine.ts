import type { StructuredIntent } from '../../types'
import { buildWorkflowFromIntent } from './workflow.rules'
import type { WorkflowInstance, WorkflowStep } from './workflow.types'
import {
  calculateWorkflowProgress,
  validateWorkflowInstance,
} from './workflow.utils'

export function generateWorkflowForIntent(
  intent: Partial<StructuredIntent> | null | undefined,
  originalRequest = '',
): WorkflowInstance | null {
  return buildWorkflowFromIntent(intent, originalRequest)
}

function findNextPendingIndex(steps: WorkflowStep[], afterIndex: number): number {
  for (let i = afterIndex + 1; i < steps.length; i += 1) {
    if (steps[i].status === 'pending' || steps[i].status === 'failed') {
      return i
    }
  }
  return -1
}

export function startWorkflow(workflow: WorkflowInstance): WorkflowInstance {
  const validated = validateWorkflowInstance(workflow)
  if (validated.steps.length === 0) {
    return {
      ...validated,
      status: 'completed',
      progressPercent: 100,
    }
  }

  const steps = validated.steps.map((step, index) => ({
    ...step,
    status: index === 0 ? ('active' as const) : ('pending' as const),
    errorMessage: null,
  }))

  return {
    ...validated,
    steps,
    currentStepIndex: 0,
    status: 'running',
    progressPercent: calculateWorkflowProgress(steps),
  }
}

export function completeStep(
  workflow: WorkflowInstance,
  stepId: string,
): WorkflowInstance {
  if (workflow.status === 'cancelled' || workflow.status === 'completed') {
    throw new Error(`Cannot complete step when workflow is ${workflow.status}`)
  }

  const targetIndex = workflow.steps.findIndex((step) => step.id === stepId)
  if (targetIndex === -1) {
    throw new Error(`Workflow step not found: ${stepId}`)
  }

  const targetStep = workflow.steps[targetIndex]
  if (targetStep.status === 'completed' || targetStep.status === 'skipped') {
    throw new Error(`Workflow step "${targetStep.title}" is already ${targetStep.status}`)
  }
  if (targetIndex !== workflow.currentStepIndex) {
    throw new Error(
      `Workflow step "${targetStep.title}" cannot execute out of order`,
    )
  }

  const nextIndex = findNextPendingIndex(workflow.steps, targetIndex)
  const steps = workflow.steps.map((step, index) => {
    if (index === targetIndex) {
      return { ...step, status: 'completed' as const, errorMessage: null }
    }
    if (index === nextIndex) {
      return { ...step, status: 'active' as const, errorMessage: null }
    }
    return step
  })

  const allFinished = nextIndex === -1
  return {
    ...workflow,
    steps,
    currentStepIndex: allFinished ? targetIndex : nextIndex,
    status: allFinished ? 'completed' : 'running',
    progressPercent: calculateWorkflowProgress(steps),
  }
}

export function skipStep(
  workflow: WorkflowInstance,
  stepId: string,
): WorkflowInstance {
  if (workflow.status === 'cancelled' || workflow.status === 'completed') {
    throw new Error(`Cannot skip step when workflow is ${workflow.status}`)
  }

  const targetIndex = workflow.steps.findIndex((step) => step.id === stepId)
  if (targetIndex === -1) {
    throw new Error(`Workflow step not found: ${stepId}`)
  }

  const targetStep = workflow.steps[targetIndex]
  if (targetStep.type === 'complete') {
    throw new Error('The final completion step cannot be skipped')
  }
  if (targetStep.status === 'completed' || targetStep.status === 'skipped') {
    throw new Error(`Workflow step "${targetStep.title}" is already ${targetStep.status}`)
  }
  if (targetIndex !== workflow.currentStepIndex) {
    throw new Error('Only the active step can be skipped')
  }

  const nextIndex = findNextPendingIndex(workflow.steps, targetIndex)
  const steps = workflow.steps.map((step, index) => {
    if (index === targetIndex) {
      return { ...step, status: 'skipped' as const, errorMessage: null }
    }
    if (index === nextIndex) {
      return { ...step, status: 'active' as const, errorMessage: null }
    }
    return step
  })

  const allFinished = nextIndex === -1
  return {
    ...workflow,
    steps,
    currentStepIndex: allFinished ? targetIndex : nextIndex,
    status: allFinished ? 'completed' : 'running',
    progressPercent: calculateWorkflowProgress(steps),
  }
}

export function failStep(
  workflow: WorkflowInstance,
  stepId: string,
  errorMessage: string,
): WorkflowInstance {
  const targetIndex = workflow.steps.findIndex((step) => step.id === stepId)
  if (targetIndex === -1) {
    throw new Error(`Workflow step not found: ${stepId}`)
  }

  const steps = workflow.steps.map((step, index) =>
    index === targetIndex
      ? { ...step, status: 'failed' as const, errorMessage }
      : step,
  )

  return {
    ...workflow,
    steps,
    currentStepIndex: targetIndex,
    status: 'failed',
    progressPercent: calculateWorkflowProgress(steps),
  }
}

export function retryStep(
  workflow: WorkflowInstance,
  stepId: string,
): WorkflowInstance {
  const targetIndex = workflow.steps.findIndex((step) => step.id === stepId)
  if (targetIndex === -1) {
    throw new Error(`Workflow step not found: ${stepId}`)
  }

  const steps = workflow.steps.map((step, index) =>
    index === targetIndex
      ? { ...step, status: 'active' as const, errorMessage: null }
      : step,
  )

  return {
    ...workflow,
    steps,
    currentStepIndex: targetIndex,
    status: 'running',
    progressPercent: calculateWorkflowProgress(steps),
  }
}

export function cancelWorkflow(workflow: WorkflowInstance): WorkflowInstance {
  return {
    ...workflow,
    status: 'cancelled',
  }
}

export function restartWorkflow(workflow: WorkflowInstance): WorkflowInstance {
  const steps = workflow.steps.map((step) => ({
    ...step,
    status: 'pending' as const,
    errorMessage: null,
  }))

  return {
    ...workflow,
    steps,
    currentStepIndex: 0,
    status: 'ready',
    progressPercent: 0,
  }
}
