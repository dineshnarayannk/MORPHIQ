import type { WorkflowStep } from '@/modules/workflow/workflow.types'

type WorkflowProgressProps = {
  steps: WorkflowStep[]
  progressPercent: number
}

export function WorkflowProgress({
  steps,
  progressPercent,
}: WorkflowProgressProps) {
  const doneCount = steps.filter(
    (step) => step.status === 'completed' || step.status === 'skipped',
  ).length

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#64748B]">
          Progress ({doneCount} of {steps.length} steps)
        </span>
        <span className="font-semibold text-[#111827] tabular-nums">
          {progressPercent}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]"
      >
        <div
          className="h-full rounded-full bg-[#635BFF] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  )
}
