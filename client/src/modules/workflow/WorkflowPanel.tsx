import {
  CheckCircle2,
  Info,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  Workflow,
  X,
  XCircle,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { extractApiErrorMessage } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { executeWorkflowStep } from '@/modules/workflow/workflow.executor'
import type { WorkflowStep as WorkflowStepModel } from '@/modules/workflow/workflow.types'
import { WorkflowProgress } from '@/modules/workflow/WorkflowProgress'
import { WorkflowStep } from '@/modules/workflow/WorkflowStep'
import { preferenceService } from '@/services/preferenceService'
import { reportService } from '@/services/reportService'
import { transactionService } from '@/services/transactionService'
import { useToastStore } from '@/store/toastStore'
import { useWorkspaceStore } from '@/store/workspaceStore'

const STATUS_BADGE_TONE = {
  ready: 'info',
  running: 'info',
  awaiting_confirmation: 'warning',
  completed: 'success',
  cancelled: 'neutral',
  failed: 'danger',
} as const

export function WorkflowPanel() {
  const navigate = useNavigate()
  const addToast = useToastStore((state) => state.addToast)

  const {
    activeWorkflow,
    preferences,
    workflowDrawerOpen,
    workflowExecuting,
    workflowError,
    pendingConfirmationStepId,
    setWorkflowDrawerOpen,
    setWorkflowExecuting,
    setWorkflowError,
    setPendingConfirmationStepId,
    startActiveWorkflow,
    updateActiveWorkflow,
    skipActiveWorkflowStep,
    cancelActiveWorkflow,
    restartActiveWorkflow,
    initializePreferences,
    submitAdaptationFeedback,
  } = useWorkspaceStore()

  const [workflowFeedback, setWorkflowFeedback] = useState<
    'helpful' | 'not_helpful' | null
  >(null)
  const drawerBodyRef = useRef<HTMLDivElement>(null)

  const isFavoriteTemplate = Boolean(
    activeWorkflow &&
      preferences?.favoriteWorkflowTemplates.includes(activeWorkflow.templateId),
  )

  const handleToggleFavoriteTemplate = async () => {
    if (!activeWorkflow) return
    try {
      const current = preferences?.favoriteWorkflowTemplates ?? []
      const next = isFavoriteTemplate
        ? current.filter((id) => id !== activeWorkflow.templateId)
        : [...current, activeWorkflow.templateId]
      await preferenceService.saveWorkflowPreference({
        favoriteWorkflowTemplates: next,
      })
      await initializePreferences(true)
      addToast({
        title: isFavoriteTemplate ? 'Removed favorite' : 'Saved workflow preference',
        description: isFavoriteTemplate
          ? `${activeWorkflow.title} removed from favorites.`
          : `${activeWorkflow.title} pinned to preferred workflows.`,
        tone: 'success',
      })
    } catch (err) {
      addToast({
        title: 'Preference update failed',
        description: extractApiErrorMessage(err),
        tone: 'error',
      })
    }
  }

  const handleWorkflowFeedback = async (rating: 'helpful' | 'not_helpful') => {
    if (!activeWorkflow) return
    try {
      await submitAdaptationFeedback({
        targetType: 'workflow',
        intentType: activeWorkflow.intent,
        rating,
        workflowTemplateId: activeWorkflow.templateId,
      })
      setWorkflowFeedback(rating)
      addToast({
        title: 'Feedback recorded',
        description: 'Workflow feedback saved to TiDB Cloud.',
        tone: 'success',
      })
    } catch (err) {
      addToast({
        title: 'Feedback failed',
        description: extractApiErrorMessage(err),
        tone: 'error',
      })
    }
  }

  useEffect(() => {
    if (!workflowDrawerOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !pendingConfirmationStepId) {
        setWorkflowDrawerOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [pendingConfirmationStepId, setWorkflowDrawerOpen, workflowDrawerOpen])

  const runStep = async (step: WorkflowStepModel, confirmed: boolean) => {
    if (!activeWorkflow || workflowExecuting) return

    if (step.requiresConfirmation && !confirmed) {
      setPendingConfirmationStepId(step.id)
      return
    }

    setWorkflowExecuting(true)
    setWorkflowError(null)

    try {
      const result = await executeWorkflowStep({
        workflow: activeWorkflow,
        stepId: step.id,
        confirmed,
        deps: {
          navigate: (to) => navigate(to),
          createReport: (payload) => reportService.createReport(payload),
          updateTransactionStatus: (id, payload) =>
            transactionService.updateTransaction(id, payload),
        },
      })

      updateActiveWorkflow(result.workflow)
      setPendingConfirmationStepId(null)

      if (result.workflow.status === 'failed') {
        setWorkflowError(result.feedbackMessage)
        addToast({
          title: 'Workflow step failed',
          description: result.feedbackMessage,
          tone: 'error',
        })
      } else {
        addToast({
          title:
            result.workflow.status === 'completed'
              ? 'Workflow completed'
              : 'Step completed',
          description: result.feedbackMessage,
          tone: 'success',
        })
        if (result.workflow.status === 'completed') {
          setWorkflowDrawerOpen(false)
        }
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to execute workflow step.'
      setWorkflowError(message)
      addToast({
        title: 'Execution blocked',
        description: message,
        tone: 'error',
      })
    } finally {
      setWorkflowExecuting(false)
    }
  }

  const pendingStep =
    activeWorkflow?.steps.find((s) => s.id === pendingConfirmationStepId) ??
    null

  const isWorkflowActive =
    activeWorkflow?.status === 'running' || activeWorkflow?.status === 'failed'
  const activeWorkflowId = activeWorkflow?.id
  const activeWorkflowStatus = activeWorkflow?.status
  const activeStepIndex = activeWorkflow?.currentStepIndex

  useEffect(() => {
    if (
      !workflowDrawerOpen ||
      (activeWorkflowStatus !== 'running' && activeWorkflowStatus !== 'failed')
    ) {
      return
    }
    const container = drawerBodyRef.current
    if (!container) return

    const rafId = window.requestAnimationFrame(() => {
      const activeStepElement = container.querySelector<HTMLElement>(
        '[data-active-workflow-step="true"]',
      )
      activeStepElement?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [
    workflowDrawerOpen,
    activeWorkflowId,
    activeWorkflowStatus,
    activeStepIndex,
  ])

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-40',
          workflowDrawerOpen ? 'pointer-events-auto' : 'pointer-events-none',
        )}
        aria-hidden={!workflowDrawerOpen}
      >
        <div
          onClick={() => setWorkflowDrawerOpen(false)}
          className={cn(
            'fixed inset-0 bg-[#111827]/30 backdrop-blur-[1px] transition-opacity duration-200',
            workflowDrawerOpen ? 'opacity-100' : 'opacity-0',
          )}
        />

        <aside
          aria-label="Smart Workflow Assistant"
          className={cn(
            'fixed inset-y-0 right-0 z-10 flex w-full max-w-md flex-col border-l border-[#E5E7EB] bg-[#F8FAFC] shadow-2xl transition-transform duration-200',
            workflowDrawerOpen ? 'translate-x-0' : 'translate-x-full',
          )}
        >
          {/* Drawer Header */}
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E5E7EB] bg-white px-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
                <Workflow className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-[#111827]">
                  Smart Workflow Guide
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  Step-by-step intent execution
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setWorkflowDrawerOpen(false)}
              aria-label="Close workflow panel"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#111827]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Drawer Body */}
          <div ref={drawerBodyRef} className="flex-1 overflow-y-auto p-5">
            {!activeWorkflow ? (
              <EmptyState
                title="No active workflow"
                description="Enter a natural-language business goal on the Overview page to generate a guided workflow."
                icon={Sparkles}
                action={
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      navigate('/')
                      setWorkflowDrawerOpen(false)
                    }}
                  >
                    Go to Overview
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {/* Summary Card */}
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#111827]">
                      {activeWorkflow.title}
                    </h3>
                    <StatusBadge
                      label={activeWorkflow.status.replace('_', ' ')}
                      tone={STATUS_BADGE_TONE[activeWorkflow.status]}
                    />
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {activeWorkflow.description}
                  </p>

                  <div className="mt-3 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-xs">
                    <span className="font-medium text-[#64748B]">Request: </span>
                    <span className="text-[#111827]">
                      &ldquo;{activeWorkflow.originalRequest}&rdquo;
                    </span>
                  </div>

                  {activeWorkflow.limitationNote && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      <Info
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{activeWorkflow.limitationNote}</span>
                    </div>
                  )}

                  <div className="mt-4">
                    <WorkflowProgress
                      steps={activeWorkflow.steps}
                      progressPercent={activeWorkflow.progressPercent}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-2.5">
                    <button
                      type="button"
                      onClick={() => void handleToggleFavoriteTemplate()}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#64748B] hover:text-[#635BFF]"
                    >
                      <Star
                        className={cn(
                          'h-3.5 w-3.5',
                          isFavoriteTemplate && 'fill-amber-400 text-amber-400',
                        )}
                        aria-hidden="true"
                      />
                      <span>
                        {isFavoriteTemplate
                          ? 'Saved Workflow'
                          : 'Save as Preferred'}
                      </span>
                    </button>

                    <div className="flex items-center gap-1 text-[11px] text-[#64748B]">
                      <span>Helpful?</span>
                      <button
                        type="button"
                        onClick={() => void handleWorkflowFeedback('helpful')}
                        aria-label="Workflow was helpful"
                        className={cn(
                          'flex h-6 w-6 cursor-pointer items-center justify-center rounded',
                          workflowFeedback === 'helpful'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'hover:bg-[#F8FAFC] hover:text-[#111827]',
                        )}
                      >
                        <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleWorkflowFeedback('not_helpful')}
                        aria-label="Workflow was not helpful"
                        className={cn(
                          'flex h-6 w-6 cursor-pointer items-center justify-center rounded',
                          workflowFeedback === 'not_helpful'
                            ? 'bg-rose-100 text-rose-700'
                            : 'hover:bg-[#F8FAFC] hover:text-[#111827]',
                        )}
                      >
                        <ThumbsDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {workflowError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                  >
                    {workflowError}
                  </div>
                )}

                {activeWorkflow.status === 'completed' && (
                  <div
                    role="status"
                    className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>
                      All workflow steps completed! You can continue exploring or
                      restart anytime.
                    </span>
                  </div>
                )}

                {/* Steps List */}
                <div className="space-y-2.5">
                  {activeWorkflow.steps.map((step, index) => (
                    <div
                      key={step.id}
                      data-active-workflow-step={
                        Boolean(isWorkflowActive) &&
                        index === activeWorkflow.currentStepIndex
                          ? 'true'
                          : undefined
                      }
                    >
                      <WorkflowStep
                        step={step}
                        index={index}
                        isCurrent={index === activeWorkflow.currentStepIndex}
                        isWorkflowActive={Boolean(isWorkflowActive)}
                        executing={workflowExecuting}
                        onExecute={(targetStep) => void runStep(targetStep, false)}
                        onSkip={skipActiveWorkflowStep}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Drawer Footer Controls */}
          {activeWorkflow && (
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] bg-white px-5 py-3.5">
              {activeWorkflow.status === 'ready' ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={startActiveWorkflow}
                  className="gap-1.5"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start Workflow</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={workflowExecuting}
                  onClick={restartActiveWorkflow}
                  className="gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restart</span>
                </Button>
              )}

              {(activeWorkflow.status === 'ready' ||
                activeWorkflow.status === 'running' ||
                activeWorkflow.status === 'failed') && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={workflowExecuting}
                  onClick={cancelActiveWorkflow}
                  className="gap-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cancel Workflow</span>
                </Button>
              )}
            </div>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(pendingStep)}
        onClose={() => setPendingConfirmationStepId(null)}
        onConfirm={() => {
          if (pendingStep) {
            void runStep(pendingStep, true)
          }
        }}
        loading={workflowExecuting}
        title="Confirm Workflow Action"
        description={
          pendingStep?.confirmationPrompt ??
          'This workflow step modifies persistent business records. Confirm to proceed.'
        }
        confirmLabel="Confirm & Execute"
      />
    </>
  )
}
