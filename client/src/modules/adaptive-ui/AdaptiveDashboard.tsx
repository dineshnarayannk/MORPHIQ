import {
  AlertCircle,
  Eye,
  Info,
  Loader2,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Skeleton } from '@/components/common/Skeleton'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import type { LayoutSource } from '@/modules/adaptive-ui/adaptive.personalization'
import { WIDGET_REGISTRY, isRegisteredWidgetId } from '@/modules/adaptive-ui/adaptive.registry'
import type {
  AdaptiveLayoutConfig,
  AdaptiveWidgetConfig,
  WidgetId,
  WidgetSpan,
} from '@/modules/adaptive-ui/adaptive.types'

const SPAN_COLS: Record<WidgetSpan, number> = {
  full: 12,
  two_thirds: 8,
  seven_twelfths: 7,
  half: 6,
  five_twelfths: 5,
  third: 4,
  quarter: 3,
}

function reflowWidgetSpans(
  widgets: AdaptiveWidgetConfig[],
): AdaptiveWidgetConfig[] {
  const rows: AdaptiveWidgetConfig[][] = []
  let currentRow: AdaptiveWidgetConfig[] = []
  let currentWidth = 0

  for (const widget of widgets) {
    const cols = SPAN_COLS[widget.span] ?? 12
    if (cols === 12) {
      if (currentRow.length > 0) {
        rows.push(currentRow)
        currentRow = []
        currentWidth = 0
      }
      rows.push([widget])
      continue
    }

    if (currentWidth + cols > 12 && currentRow.length > 0) {
      rows.push(currentRow)
      currentRow = [widget]
      currentWidth = cols
    } else {
      currentRow.push(widget)
      currentWidth += cols
    }
  }

  if (currentRow.length > 0) {
    rows.push(currentRow)
  }

  const normalized: AdaptiveWidgetConfig[] = []
  for (const row of rows) {
    if (row.length === 1) {
      normalized.push({ ...row[0], span: 'full' })
      continue
    }

    const totalCols = row.reduce(
      (sum, item) => sum + (SPAN_COLS[item.span] ?? 6),
      0,
    )
    if (totalCols === 12) {
      normalized.push(...row)
      continue
    }

    if (row.length === 2) {
      normalized.push(
        { ...row[0], span: 'half' },
        { ...row[1], span: 'half' },
      )
      continue
    }

    if (row.length === 3) {
      normalized.push(
        { ...row[0], span: 'third' },
        { ...row[1], span: 'third' },
        { ...row[2], span: 'third' },
      )
      continue
    }

    normalized.push(...row)
  }

  return normalized
}
import { validateAdaptiveLayout } from '@/modules/adaptive-ui/adaptive.utils'
import {
  AdaptiveWidget,
  type AdaptiveDashboardDataProps,
} from '@/modules/adaptive-ui/AdaptiveWidget'

type AdaptiveDashboardProps = {
  layout: AdaptiveLayoutConfig
  isAdaptiveMode: boolean
  layoutSource: LayoutSource
  personalizationNotes: string[]
  hiddenWidgets?: string[]
  isCalculating: boolean
  savingPreference: boolean
  preferencesError: string | null
  showQuickActions: boolean
  data: AdaptiveDashboardDataProps
  onHideWidget: (widgetId: WidgetId) => void
  onReorderWidgets?: (sourceId: WidgetId, targetId: WidgetId) => void
  onRetryPreferences: () => void
  onSubmitFeedback: (rating: 'helpful' | 'not_helpful') => Promise<void>
}

const SOURCE_LABELS: Record<LayoutSource, string> = {
  default: 'Default Layout',
  intent: 'Intent-Adapted',
  personalized: 'Personalized',
}

export function AdaptiveDashboard({
  layout,
  isAdaptiveMode,
  layoutSource,
  personalizationNotes,
  hiddenWidgets = [],
  isCalculating,
  savingPreference,
  preferencesError,
  showQuickActions,
  data,
  onHideWidget,
  onReorderWidgets,
  onRetryPreferences,
  onSubmitFeedback,
}: AdaptiveDashboardProps) {
  const [feedbackSent, setFeedbackSent] = useState<'helpful' | 'not_helpful' | null>(
    null,
  )
  const [draggedWidgetId, setDraggedWidgetId] = useState<WidgetId | null>(null)
  const [dragOverWidgetId, setDragOverWidgetId] = useState<WidgetId | null>(null)

  const validatedLayout = useMemo(() => validateAdaptiveLayout(layout), [layout])
  const restorableHiddenWidgets = useMemo(
    () => hiddenWidgets.filter((id): id is WidgetId => isRegisteredWidgetId(id)),
    [hiddenWidgets],
  )

  const visibleWidgets = useMemo(() => {
    return validatedLayout.widgets.filter((widget) => {
      if (!widget.visible) return false
      if (
        !isAdaptiveMode &&
        layoutSource === 'default' &&
        widget.id === 'quick_actions' &&
        !showQuickActions
      ) {
        return false
      }
      return true
    })
  }, [isAdaptiveMode, layoutSource, showQuickActions, validatedLayout.widgets])

  const adjustedWidgets = useMemo(() => {
    return reflowWidgetSpans(visibleWidgets)
  }, [visibleWidgets])

  const handleFeedback = async (rating: 'helpful' | 'not_helpful') => {
    await onSubmitFeedback(rating)
    setFeedbackSent(rating)
  }

  return (
    <section aria-label="Adaptive business workspace" className="space-y-4">
      {preferencesError && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{preferencesError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetryPreferences}
            className="gap-1.5 border-amber-300 bg-white text-amber-900"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      {isAdaptiveMode && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#635BFF]/25 bg-white px-4 py-3.5 shadow-xs lg:flex-row lg:items-center lg:justify-between lg:px-5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label="Workspace adapted" tone="info" />
                <StatusBadge
                  label={SOURCE_LABELS[layoutSource]}
                  tone={layoutSource === 'personalized' ? 'success' : 'neutral'}
                  showDot={false}
                />
                <span className="text-xs font-semibold text-[#111827]">
                  {validatedLayout.activeIntentLabel}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                {validatedLayout.explanation}
              </p>
              {personalizationNotes.length > 0 && (
                <p className="mt-1 text-[11px] font-medium text-[#635BFF]">
                  Personalization: {personalizationNotes.join(' • ')}
                </p>
              )}
              {validatedLayout.isFallback && validatedLayout.fallbackMessage && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                  <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{validatedLayout.fallbackMessage}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdaptiveMode && (
              <div className="flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-2 py-1 text-xs">
                <span className="pr-1 text-[11px] text-[#64748B]">
                  Helpful?
                </span>
                <button
                  type="button"
                  onClick={() => void handleFeedback('helpful')}
                  aria-label="Layout was helpful"
                  className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded transition-colors ${
                    feedbackSent === 'helpful'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'text-[#64748B] hover:bg-white hover:text-[#111827]'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleFeedback('not_helpful')}
                  aria-label="Layout was not helpful"
                  className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded transition-colors ${
                    feedbackSent === 'not_helpful'
                      ? 'bg-rose-100 text-rose-700'
                      : 'text-[#64748B] hover:bg-white hover:text-[#111827]'
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {isCalculating ? (
        <div
          role="status"
          aria-live="polite"
          className="space-y-4 rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-[#635BFF]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Adapting workspace layout to your intent...</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-36 w-full rounded-xl" />
            <Skeleton className="h-36 w-full rounded-xl" />
            <Skeleton className="h-36 w-full rounded-xl" />
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-12 gap-4">
            {adjustedWidgets.map((widget) => (
              <AdaptiveWidget
                key={widget.id}
                widget={widget}
                isAdaptiveMode={isAdaptiveMode}
                savingPreference={savingPreference}
                onHide={onHideWidget}
                onDragStartWidget={
                  onReorderWidgets && widget.id !== 'kpi_summary'
                    ? (id) => setDraggedWidgetId(id)
                    : undefined
                }
                onDragOverWidget={(id) => {
                  if (draggedWidgetId && id !== draggedWidgetId && id !== 'kpi_summary') {
                    setDragOverWidgetId(id)
                  }
                }}
                onDropWidget={(targetId) => {
                  if (
                    draggedWidgetId &&
                    targetId !== draggedWidgetId &&
                    targetId !== 'kpi_summary'
                  ) {
                    onReorderWidgets?.(draggedWidgetId, targetId)
                  }
                  setDraggedWidgetId(null)
                  setDragOverWidgetId(null)
                }}
                onDragEndWidget={() => {
                  setDraggedWidgetId(null)
                  setDragOverWidgetId(null)
                }}
                isDragging={draggedWidgetId === widget.id}
                isDropTarget={
                  dragOverWidgetId === widget.id && draggedWidgetId !== widget.id
                }
                data={data}
              />
            ))}
          </div>

          {restorableHiddenWidgets.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs text-[#64748B]">
              <span className="font-medium text-[#111827]">Hidden widgets:</span>
              {restorableHiddenWidgets.map((widgetId) => (
                <button
                  key={widgetId}
                  type="button"
                  disabled={savingPreference}
                  onClick={() => onHideWidget(widgetId)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#111827] transition-colors hover:border-[#635BFF]/40 hover:bg-[#635BFF]/5 hover:text-[#635BFF] disabled:opacity-50"
                >
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  <span>Restore {WIDGET_REGISTRY[widgetId].title}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}
