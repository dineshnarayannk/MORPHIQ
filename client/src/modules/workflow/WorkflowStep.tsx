import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Loader2,
  RotateCw,
  ShieldAlert,
  SkipForward,
} from 'lucide-react'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { WorkflowStep as WorkflowStepModel } from '@/modules/workflow/workflow.types'

type WorkflowStepProps = {
  step: WorkflowStepModel
  index: number
  isCurrent: boolean
  isWorkflowActive: boolean
  executing: boolean
  onExecute: (step: WorkflowStepModel) => void
  onSkip: (stepId: string) => void
}

function getActionLabel(step: WorkflowStepModel): string {
  if (step.status === 'failed') return 'Retry Step'
  if (step.requiresConfirmation) return 'Confirm & Execute'
  if (step.type === 'navigate') return 'Open Page'
  if (step.type === 'filter' || step.type === 'search') return 'Apply Filters'
  if (step.type === 'analyze') return 'View Analysis'
  if (step.type === 'review') return 'Mark Reviewed'
  if (step.type === 'complete') return 'Finish Workflow'
  return 'Continue'
}

export function WorkflowStep({
  step,
  index,
  isCurrent,
  isWorkflowActive,
  executing,
  onExecute,
  onSkip,
}: WorkflowStepProps) {
  const canAct =
    isWorkflowActive &&
    isCurrent &&
    (step.status === 'active' || step.status === 'failed')

  return (
    <div
      className={cn(
        'rounded-xl border p-3.5 transition-all duration-150',
        canAct
          ? 'border-[#635BFF]/40 bg-[#635BFF]/[0.03] shadow-2xs'
          : 'border-[#E5E7EB] bg-white',
        step.status === 'skipped' && 'opacity-65',
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0">
          {step.status === 'completed' ? (
            <CheckCircle2
              className="h-5 w-5 text-emerald-600"
              aria-hidden="true"
            />
          ) : step.status === 'failed' ? (
            <AlertCircle className="h-5 w-5 text-rose-600" aria-hidden="true" />
          ) : step.status === 'skipped' ? (
            <SkipForward
              className="h-5 w-5 text-[#64748B]"
              aria-hidden="true"
            />
          ) : canAct ? (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#635BFF] text-[11px] font-bold text-white">
              {index + 1}
            </span>
          ) : (
            <Circle className="h-5 w-5 text-[#CBD5E1]" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#111827]">{step.title}</p>
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] uppercase">
                {step.type}
              </span>
              {step.status === 'completed' && (
                <StatusBadge label="Done" tone="success" showDot={false} />
              )}
              {step.status === 'skipped' && (
                <StatusBadge label="Skipped" tone="neutral" showDot={false} />
              )}
              {step.status === 'failed' && (
                <StatusBadge label="Failed" tone="danger" showDot={false} />
              )}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#64748B]">
            {step.description}
          </p>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
            <span className="rounded border border-[#E5E7EB] bg-[#F8FAFC] px-2 py-0.5 font-mono">
              {step.targetRoute}
            </span>
            {step.requiresConfirmation && (
              <span className="inline-flex items-center gap-1 text-amber-700">
                <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                Requires confirmation
              </span>
            )}
          </div>

          {step.status === 'failed' && step.errorMessage && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700"
            >
              {step.errorMessage}
            </p>
          )}

          {canAct && (
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              <Button
                type="button"
                size="sm"
                disabled={executing}
                onClick={() => onExecute(step)}
                className="gap-1.5"
              >
                {executing ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Running...</span>
                  </>
                ) : step.status === 'failed' ? (
                  <>
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{getActionLabel(step)}</span>
                  </>
                ) : (
                  <>
                    <span>{getActionLabel(step)}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </Button>

              {step.optional && step.type !== 'complete' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={executing}
                  onClick={() => onSkip(step.id)}
                  className="gap-1"
                >
                  <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Skip</span>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
