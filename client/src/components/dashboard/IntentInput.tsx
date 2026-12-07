import {
  AlertCircle,
  ArrowUp,
  CornerDownLeft,
  Loader2,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react'
import {
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { StatusBadge } from '@/components/common/StatusBadge'
import { IntentUnderstandingResult } from '@/components/dashboard/IntentUnderstandingResult'
import { Button } from '@/components/ui/button'
import { INTENT_SUGGESTIONS } from '@/data/mockData'
import { extractApiErrorMessage } from '@/lib/formatters'
import { intentService } from '@/services/intentService'
import { useWorkspaceStore } from '@/store/workspaceStore'
import type { IntentHealthStatus } from '@/types'

const MAX_INTENT_LENGTH = 500
const PLACEHOLDER_PROMPTS = [
  'Show me the top 5 customers based on their total spending...',
  'Analyze monthly revenue vs target for the last 6 months...',
  'Review pending transactions and flag high-value settlements...',
  'Compare employee performance ratings across departments...',
]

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
  const [templatesOpen, setTemplatesOpen] = useState(false)
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [isFocused, setIsFocused] = useState(false)
  const templatesRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [lastAction, setLastAction] = useState<
    | { type: 'understand'; message: string }
    | { type: 'clarify'; clarification: string }
    | null
  >(null)

  useEffect(() => {
    if (isFocused || currentIntent.length > 0) return
    const timer = window.setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDER_PROMPTS.length)
    }, 3500)
    return () => window.clearInterval(timer)
  }, [currentIntent.length, isFocused])

  useEffect(() => {
    if (!templatesOpen) return
    const handleClickOutside = (event: MouseEvent) => {
      if (
        templatesRef.current &&
        !templatesRef.current.contains(event.target as Node)
      ) {
        setTemplatesOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTemplatesOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [templatesOpen])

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

  const validateAndSubmit = () => {
    const trimmed = currentIntent.trim()

    if (!trimmed) {
      setValidationError('Please enter a goal before submitting.')
      return
    }

    if (trimmed.length > MAX_INTENT_LENGTH) {
      setValidationError(
        `Please keep your instruction within ${MAX_INTENT_LENGTH} characters.`,
      )
      return
    }

    setValidationError(null)
    setTemplatesOpen(false)
    void submitIntent(trimmed)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    validateAndSubmit()
  }

  const handleTextareaKeyDown = (
    event: ReactKeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      if (!isBusy) {
        validateAndSubmit()
      }
    }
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
              MORPHIQ AI Assistant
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

      <form onSubmit={handleSubmit} className="mt-4" noValidate>
        <div
          className={`relative rounded-2xl border bg-[#F8FAFC] transition-all duration-150 focus-within:bg-white focus-within:ring-4 ${
            validationError
              ? 'border-rose-300 focus-within:border-rose-500 focus-within:ring-rose-500/10'
              : 'border-[#E5E7EB] focus-within:border-[#635BFF] focus-within:ring-[#635BFF]/10'
          }`}
        >
          <label htmlFor="workspace-intent-input" className="sr-only">
            Describe your workspace goal
          </label>
          <textarea
            ref={textareaRef}
            id="workspace-intent-input"
            rows={3}
            maxLength={MAX_INTENT_LENGTH + 50}
            value={currentIntent}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleTextareaKeyDown}
            onChange={(event) => {
              setCurrentIntent(event.target.value)
              if (validationError) setValidationError(null)
            }}
            placeholder={PLACEHOLDER_PROMPTS[placeholderIndex]}
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? 'intent-error' : undefined}
            className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm text-[#111827] placeholder:text-[#64748B] focus:outline-none"
          />

          {/* Integrated Composer Bottom Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB]/80 px-3 py-2.5">
            <div className="flex items-center gap-1.5">
              <div ref={templatesRef} className="relative">
                <button
                  type="button"
                  onClick={() => setTemplatesOpen((prev) => !prev)}
                  aria-expanded={templatesOpen}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#64748B] transition-colors hover:border-[#635BFF]/40 hover:text-[#635BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40"
                >
                  <Wand2 className="h-3.5 w-3.5 text-[#635BFF]" aria-hidden="true" />
                  <span>Prompts</span>
                </button>

                {templatesOpen && (
                  <div className="absolute bottom-10 left-0 z-30 w-80 max-w-[calc(100vw-4rem)] rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-xl">
                    <p className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#64748B] uppercase">
                      Quick Workspace Prompts
                    </p>
                    <ul className="space-y-0.5">
                      {INTENT_SUGGESTIONS.map((prompt) => (
                        <li key={prompt}>
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentIntent(prompt)
                              setValidationError(null)
                              setTemplatesOpen(false)
                              textareaRef.current?.focus()
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#111827] transition-colors hover:bg-[#EEF2FF]/75 dark:hover:bg-[#1E293B]"
                          >
                            <Sparkles
                              className="h-3.5 w-3.5 shrink-0 text-[#635BFF]"
                              aria-hidden="true"
                            />
                            <span className="truncate">{prompt}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {currentIntent.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIntent('')
                    setValidationError(null)
                    textareaRef.current?.focus()
                  }}
                  aria-label="Clear prompt text"
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#64748B] transition-colors hover:bg-white hover:text-[#111827]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2 py-0.5 text-[11px] font-medium text-[#64748B] sm:inline-flex">
                <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                <span>Enter to run</span>
              </span>

              <span className="text-[11px] text-[#64748B] tabular-nums">
                {currentIntent.length}/{MAX_INTENT_LENGTH}
              </span>

              <Button
                type="submit"
                size="sm"
                disabled={isBusy}
                className="h-8 gap-1.5 rounded-xl px-3.5 shadow-xs"
              >
                {intentStatus === 'loading' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <span>Understand Intent</span>
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {validationError && (
          <p
            id="intent-error"
            role="alert"
            className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </p>
        )}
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
