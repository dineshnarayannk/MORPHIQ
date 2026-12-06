import { AlertCircle, Loader2, Sparkles } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'
import { StatusBadge } from '@/components/common/StatusBadge'
import { IntentUnderstandingResult } from '@/components/dashboard/IntentUnderstandingResult'
import { Button } from '@/components/ui/button'
import { INTENT_SUGGESTIONS } from '@/data/mockData'
import { extractApiErrorMessage } from '@/lib/formatters'
import { intentService } from '@/services/intentService'
import { useWorkspaceStore } from '@/store/workspaceStore'
import type { IntentHealthStatus } from '@/types'

const MAX_INTENT_LENGTH = 500

export function IntentInput() {
  const {
    currentIntent,
    setCurrentIntent,
    structuredIntent,
    intentStatus,
    originalIntentMessage,
    intentError,
    setIntentLoading,
    setStructuredIntentResult,
    setIntentError,
    resetIntentState,
  } = useWorkspaceStore()

  const [validationError, setValidationError] = useState<string | null>(null)
  const [health, setHealth] = useState<IntentHealthStatus | null>(null)
  const [lastAction, setLastAction] = useState<
    | { type: 'understand'; message: string }
    | { type: 'clarify'; clarification: string }
    | null
  >(null)

  useEffect(() => {
    let cancelled = false
    intentService
      .getHealth()
      .then((status) => {
        if (!cancelled) setHealth(status)
      })
      .catch(() => {
        if (!cancelled) setHealth(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const submitIntent = async (message: string) => {
    setLastAction({ type: 'understand', message })
    setIntentLoading('loading')
    try {
      const result = await intentService.understandIntent(message)
      setStructuredIntentResult(message, result)
    } catch (err) {
      setIntentError(
        extractApiErrorMessage(
          err,
          'Unable to process your intent right now. Please try again.',
        ),
      )
    }
  }

  const handleClarify = async (clarification: string) => {
    if (!structuredIntent || !originalIntentMessage) return
    setLastAction({ type: 'clarify', clarification })
    setIntentLoading('clarifying')
    try {
      const refined = await intentService.clarifyIntent({
        originalMessage: originalIntentMessage,
        previousIntent: structuredIntent,
        clarification,
      })
      setStructuredIntentResult(originalIntentMessage, refined)
    } catch (err) {
      setIntentError(
        extractApiErrorMessage(
          err,
          'Unable to refine your intent. Please try again.',
        ),
      )
    }
  }

  const handleRetry = () => {
    if (!lastAction) return
    if (lastAction.type === 'understand') {
      void submitIntent(lastAction.message)
    } else {
      void handleClarify(lastAction.clarification)
    }
  }

  const handleSuggestionClick = (suggestion: string) => {
    setCurrentIntent(suggestion)
    setValidationError(null)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = currentIntent.trim()

    if (!trimmed) {
      setValidationError(
        'Please enter a goal or select a suggestion before submitting.',
      )
      return
    }

    if (trimmed.length > MAX_INTENT_LENGTH) {
      setValidationError(
        `Please keep your instruction within ${MAX_INTENT_LENGTH} characters.`,
      )
      return
    }

    setValidationError(null)
    void submitIntent(trimmed)
  }

  const isBusy = intentStatus === 'loading' || intentStatus === 'clarifying'

  return (
    <section
      aria-labelledby="intent-heading"
      className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 id="intent-heading" className="text-lg font-semibold text-[#111827]">
              What would you like to accomplish?
            </h2>
          </div>
          <p className="text-sm text-[#64748B]">
            Describe your goal, and MORPHIQ will help organize your workspace around it.
          </p>
        </div>

        {(structuredIntent || (health && !health.configured)) && (
          <div className="flex items-center gap-2">
            {health && !health.configured && (
              <StatusBadge label="Gemini API Key Missing" tone="warning" />
            )}
            {structuredIntent && (
              <button
                type="button"
                onClick={resetIntentState}
                className="cursor-pointer text-xs font-medium text-[#64748B] hover:text-[#111827]"
              >
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        <div>
          <label htmlFor="workspace-intent-input" className="sr-only">
            Describe your workspace goal
          </label>
          <textarea
            id="workspace-intent-input"
            rows={3}
            maxLength={MAX_INTENT_LENGTH + 50}
            value={currentIntent}
            onChange={(event) => {
              setCurrentIntent(event.target.value)
              if (validationError) setValidationError(null)
            }}
            placeholder="e.g. Analyze this month's sales, identify top customers, and generate a report..."
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? 'intent-error' : undefined}
            className="w-full resize-y rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3 text-sm text-[#111827] placeholder:text-[#64748B] transition-colors focus:border-[#635BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#635BFF]/15"
          />
          <div className="mt-1.5 flex items-center justify-between gap-2">
            {validationError ? (
              <p
                id="intent-error"
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-rose-600"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{validationError}</span>
              </p>
            ) : (
              <span className="text-[11px] text-[#64748B]">
                Natural-language intent understanding powered by Gemini
              </span>
            )}
            <span className="text-[11px] text-[#64748B] tabular-nums">
              {currentIntent.length}/{MAX_INTENT_LENGTH}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#64748B]">Try:</span>
            {INTENT_SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => handleSuggestionClick(suggestion)}
                className="cursor-pointer rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#111827] transition-colors hover:border-[#635BFF]/40 hover:bg-[#635BFF]/5 hover:text-[#635BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40"
              >
                {suggestion}
              </button>
            ))}
          </div>

          <Button
            type="submit"
            disabled={isBusy}
            className="shrink-0 gap-2"
          >
            {intentStatus === 'loading' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Understand Intent</span>
              </>
            )}
          </Button>
        </div>
      </form>

      <IntentUnderstandingResult
        status={intentStatus}
        result={structuredIntent}
        error={intentError}
        onRetry={handleRetry}
        onClarify={handleClarify}
      />
    </section>
  )
}
