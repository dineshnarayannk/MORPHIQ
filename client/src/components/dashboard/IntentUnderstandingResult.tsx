import {
  AlertCircle,
  BrainCircuit,
  HelpCircle,
  Loader2,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  Workflow,
} from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Skeleton } from '@/components/common/Skeleton'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { useWorkspaceStore } from '@/store/workspaceStore'
import type { IntentProcessingStatus, StructuredIntent } from '@/types'

type IntentUnderstandingResultProps = {
  status: IntentProcessingStatus
  result: StructuredIntent | null
  error: string | null
  onRetry: () => void
  onClarify: (clarification: string) => Promise<void>
}

function formatTokenLabel(token: string | null): string {
  if (!token) return 'None'
  return token
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function IntentUnderstandingResult({
  status,
  result,
  error,
  onRetry,
  onClarify,
}: IntentUnderstandingResultProps) {
  const { activeWorkflow, startActiveWorkflow, setWorkflowDrawerOpen } =
    useWorkspaceStore()
  const [clarificationText, setClarificationText] = useState('')
  const [clarificationError, setClarificationError] = useState<string | null>(
    null,
  )

  const handleClarifySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = clarificationText.trim()
    if (!trimmed) {
      setClarificationError('Please provide an answer to clarify your intent.')
      return
    }
    setClarificationError(null)
    await onClarify(trimmed)
    setClarificationText('')
  }

  if (status === 'idle' && !result) {
    return (
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8FAFC]/70 px-4 py-3 text-xs text-[#64748B]">
        <BrainCircuit
          className="h-4 w-4 shrink-0 text-[#635BFF]"
          aria-hidden="true"
        />
        <span>
          Submit an instruction above to inspect MORPHIQ&apos;s structured intent
          understanding (intent, entity, metric, filters, and recommended visualization).
        </span>
      </div>
    )
  }

  if (status === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mt-4 space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC]/80 p-4"
      >
        <div className="flex items-center gap-2 text-xs font-medium text-[#635BFF]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Understanding your business intent with Gemini...</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      </div>
    )
  }

  if (status === 'error' && error) {
    return (
      <div
        role="alert"
        className="mt-4 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium text-rose-800">
              Unable to understand intent
            </p>
            <p className="mt-0.5 text-xs text-rose-700">{error}</p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="shrink-0 gap-1.5 border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      </div>
    )
  }

  if (!result) return null

  const filterEntries = Object.entries(result.filters)
  const confidencePercent = Math.round(result.confidence * 100)
  const isClarifying = status === 'clarifying'

  return (
    <div
      aria-live="polite"
      className="mt-4 space-y-4 rounded-xl border border-[#635BFF]/20 bg-[#F8FAFC]/70 p-4 sm:p-5"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#111827]">
              Intent Understanding Plan
            </h3>
            <p className="text-xs text-[#64748B]">{result.reasoning}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge
            label={`Confidence ${confidencePercent}%`}
            tone={
              confidencePercent >= 80
                ? 'success'
                : confidencePercent >= 55
                  ? 'info'
                  : 'warning'
            }
          />
          {result.needsClarification && (
            <StatusBadge label="Needs Clarification" tone="warning" />
          )}
        </div>
      </div>

      {/* Primary Structured Fields */}
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-[#64748B] uppercase">
            Detected Intent
          </dt>
          <dd className="mt-1 text-sm font-semibold text-[#635BFF]">
            {formatTokenLabel(result.intent)}
          </dd>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-[#64748B] uppercase">
            Requested Action
          </dt>
          <dd className="mt-1 text-sm font-semibold text-[#111827]">
            {formatTokenLabel(result.action)}
          </dd>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-[#64748B] uppercase">
            Identified Entity
          </dt>
          <dd className="mt-1 text-sm font-semibold text-[#111827]">
            {formatTokenLabel(result.entity)}
          </dd>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-[#64748B] uppercase">
            Metric
          </dt>
          <dd className="mt-1 text-sm font-medium text-[#111827]">
            {result.metric ?? 'None'}
          </dd>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-[#64748B] uppercase">
            Requested Visualization
          </dt>
          <dd className="mt-1 text-sm font-medium text-[#111827]">
            {formatTokenLabel(result.visualization)}
          </dd>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5">
          <dt className="text-[11px] font-medium text-[#64748B] uppercase">
            Required Data
          </dt>
          <dd className="mt-1 text-sm font-medium text-[#111827]">
            {result.requiredData.length > 0
              ? result.requiredData.map(formatTokenLabel).join(', ')
              : 'None'}
          </dd>
        </div>
      </dl>

      {/* Filters & Query Modifiers */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium text-[#64748B]">Filters:</span>
        {filterEntries.length > 0 ? (
          filterEntries.map(([key, value]) => (
            <span
              key={key}
              className="rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 font-medium text-[#111827]"
            >
              {key}: {String(value)}
            </span>
          ))
        ) : (
          <span className="text-[#64748B]">None</span>
        )}

        {result.groupBy.length > 0 && (
          <span className="rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 font-medium text-[#111827]">
            Group by: {result.groupBy.join(', ')}
          </span>
        )}

        {result.sort.field && (
          <span className="rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 font-medium text-[#111827]">
            Sort: {result.sort.field} ({result.sort.direction ?? 'desc'})
          </span>
        )}

        {result.limit !== null && (
          <span className="rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 font-medium text-[#111827]">
            Limit: {result.limit}
          </span>
        )}
      </div>

      {/* Guided Workflow Call-to-Action */}
      {activeWorkflow && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#635BFF]/20 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
              <Workflow className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#111827]">
                {activeWorkflow.title} ({activeWorkflow.steps.length} steps)
              </p>
              <p className="text-xs text-[#64748B]">
                {activeWorkflow.description}
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => {
              if (activeWorkflow.status === 'ready') {
                startActiveWorkflow()
              }
              setWorkflowDrawerOpen(true)
            }}
            className="shrink-0 gap-1.5"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {activeWorkflow.status === 'ready'
                ? 'Start Workflow'
                : 'Open Workflow Guide'}
            </span>
          </Button>
        </div>
      )}

      {/* Clarification Follow-up Prompt */}
      {result.needsClarification && result.clarificationQuestion && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="flex items-start gap-2.5">
            <HelpCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <div className="flex-1 space-y-2.5">
              <div>
                <p className="text-xs font-semibold text-amber-900">
                  Clarification needed
                </p>
                <p className="mt-0.5 text-sm text-amber-950">
                  {result.clarificationQuestion}
                </p>
              </div>

              <form
                onSubmit={(e) => void handleClarifySubmit(e)}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <label htmlFor="intent-clarification-input" className="sr-only">
                  Clarification answer
                </label>
                <input
                  id="intent-clarification-input"
                  type="text"
                  value={clarificationText}
                  onChange={(e) => {
                    setClarificationText(e.target.value)
                    if (clarificationError) setClarificationError(null)
                  }}
                  disabled={isClarifying}
                  placeholder="Provide additional details..."
                  className="h-9 flex-1 rounded-lg border border-amber-300 bg-white px-3 text-sm text-[#111827] placeholder:text-[#64748B] focus:border-[#635BFF] focus:outline-none"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={isClarifying}
                  className="shrink-0 gap-1.5"
                >
                  {isClarifying ? (
                    <>
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Refining...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Refine Intent</span>
                    </>
                  )}
                </Button>
              </form>

              {clarificationError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {clarificationError}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
