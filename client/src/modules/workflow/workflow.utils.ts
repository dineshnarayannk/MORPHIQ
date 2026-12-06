import {
  isAllowedRoute,
  isRegisteredWorkflowId,
  isSupportedActionId,
} from './workflow.registry'
import type {
  TargetAppRoute,
  WorkflowInstance,
  WorkflowStep,
} from './workflow.types'

export function calculateWorkflowProgress(steps: WorkflowStep[]): number {
  if (steps.length === 0) return 0
  const finishedCount = steps.filter(
    (step) => step.status === 'completed' || step.status === 'skipped',
  ).length
  return Math.round((finishedCount / steps.length) * 100)
}

export function buildRouteWithParams(
  route: TargetAppRoute,
  params?: Record<string, string>,
): string {
  if (!isAllowedRoute(route)) {
    return '/'
  }
  if (!params || Object.keys(params).length === 0) {
    return route
  }
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string' && value.trim().length > 0) {
      search.set(key, value.trim())
    }
  }
  const qs = search.toString()
  return qs ? `${route}?${qs}` : route
}

export function validateWorkflowInstance(
  workflow: WorkflowInstance,
): WorkflowInstance {
  if (!isRegisteredWorkflowId(workflow.templateId)) {
    throw new Error(`Unregistered workflow template: ${workflow.templateId}`)
  }

  const sanitizedSteps: WorkflowStep[] = workflow.steps.map((step) => {
    const safeRoute: TargetAppRoute = isAllowedRoute(step.targetRoute)
      ? step.targetRoute
      : '/'
    const safeAction =
      step.supportedAction && isSupportedActionId(step.supportedAction.id)
        ? step.supportedAction
        : undefined

    return {
      ...step,
      targetRoute: safeRoute,
      supportedAction: safeAction,
    }
  })

  return {
    ...workflow,
    steps: sanitizedSteps,
    progressPercent: calculateWorkflowProgress(sanitizedSteps),
    requiresConfirmation: sanitizedSteps.some(
      (step) => step.requiresConfirmation,
    ),
  }
}

export function buildDeterministicWorkflowId(
  templateId: string,
  originalRequest: string,
): string {
  let hash = 0
  const input = `${templateId}:${originalRequest.trim().toLowerCase()}`
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0
  }
  return `wf-${templateId}-${hash.toString(36)}`
}
