import { AlertCircle, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { IntentInput } from '@/components/dashboard/IntentInput'
import { WelcomeSection } from '@/components/dashboard/WelcomeSection'
import { Button } from '@/components/ui/button'
import { extractApiErrorMessage } from '@/lib/formatters'
import { WIDGET_REGISTRY } from '@/modules/adaptive-ui/adaptive.registry'
import type { WidgetId } from '@/modules/adaptive-ui/adaptive.types'
import { AdaptiveDashboard } from '@/modules/adaptive-ui/AdaptiveDashboard'
import { dashboardService } from '@/services/dashboardService'
import { useToastStore } from '@/store/toastStore'
import { useWorkspaceStore } from '@/store/workspaceStore'
import type {
  CustomerDistributionPoint,
  DashboardSummary,
  MonthlyRevenuePoint,
  PreferredLayoutPattern,
  TransactionActivityPoint,
} from '@/types'

export function OverviewPage() {
  const addToast = useToastStore((state) => state.addToast)
  const {
    uiPreferences,
    adaptiveLayout,
    isAdaptiveMode,
    layoutSource,
    personalizationNotes,
    preferences,
    preferencesSaving,
    preferencesError,
    structuredIntent,
    intentStatus,
    initializePreferences,
    toggleHideWidget,
    reorderWidgets,
    submitAdaptationFeedback,
  } = useWorkspaceStore()

  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [revenueData, setRevenueData] = useState<MonthlyRevenuePoint[]>([])
  const [transactionData, setTransactionData] = useState<
    TransactionActivityPoint[]
  >([])
  const [distributionData, setDistributionData] = useState<
    CustomerDistributionPoint[]
  >([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDashboard = useCallback(async () => {
    try {
      const [summaryRes, revenueRes, txRes, distRes] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getRevenue(),
        dashboardService.getTransactions(),
        dashboardService.getCustomerDistribution(),
      ])
      setSummary(summaryRes)
      setRevenueData(revenueRes)
      setTransactionData(txRes)
      setDistributionData(distRes)
      setError(null)
    } catch (err) {
      setError(
        extractApiErrorMessage(err, 'Failed to load dashboard business metrics.'),
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      dashboardService.getSummary(),
      dashboardService.getRevenue(),
      dashboardService.getTransactions(),
      dashboardService.getCustomerDistribution(),
    ])
      .then(([summaryRes, revenueRes, txRes, distRes]) => {
        if (cancelled) return
        setSummary(summaryRes)
        setRevenueData(revenueRes)
        setTransactionData(txRes)
        setDistributionData(distRes)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(
          extractApiErrorMessage(err, 'Failed to load dashboard business metrics.'),
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleRetry = () => {
    setLoading(true)
    setError(null)
    void fetchDashboard()
  }

  const handleFeedback = async (rating: 'helpful' | 'not_helpful') => {
    try {
      const layoutPattern: PreferredLayoutPattern =
        adaptiveLayout.layoutPattern === 'fallback'
          ? 'standard'
          : adaptiveLayout.layoutPattern
      await submitAdaptationFeedback({
        targetType: 'adaptive_layout',
        intentType: structuredIntent?.intent ?? 'business_overview',
        rating,
        layoutPattern,
      })
      addToast({
        title: 'Feedback saved',
        description: 'Thank you! Your adaptation feedback was recorded.',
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

  const handleToggleHideWidget = async (widgetId: WidgetId) => {
    const wasHidden = (preferences?.hiddenWidgets ?? []).includes(widgetId)
    const widgetTitle = WIDGET_REGISTRY[widgetId]?.title ?? 'Widget'
    await toggleHideWidget(widgetId)

    if (!wasHidden) {
      addToast({
        title: `${widgetTitle} hidden`,
        description: 'Removed from your workspace overview.',
        tone: 'info',
        durationMs: 6000,
        action: {
          label: 'Undo',
          onClick: () => void toggleHideWidget(widgetId),
        },
      })
    } else {
      addToast({
        title: `${widgetTitle} restored`,
        description: 'Added back to your workspace overview.',
        tone: 'success',
      })
    }
  }

  return (
    <div className="space-y-6">
      <WelcomeSection />

      <IntentInput />

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRetry}
            className="gap-1.5 border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      <AdaptiveDashboard
        layout={adaptiveLayout}
        isAdaptiveMode={isAdaptiveMode}
        layoutSource={layoutSource}
        personalizationNotes={personalizationNotes}
        hiddenWidgets={preferences?.hiddenWidgets ?? []}
        isCalculating={intentStatus === 'loading' || intentStatus === 'clarifying'}
        savingPreference={preferencesSaving}
        preferencesError={preferencesError}
        showQuickActions={uiPreferences.showQuickActions}
        onHideWidget={(widgetId) => void handleToggleHideWidget(widgetId)}
        onReorderWidgets={(sourceId, targetId) =>
          void reorderWidgets(sourceId, targetId)
        }
        onRetryPreferences={() => void initializePreferences(true)}
        onSubmitFeedback={handleFeedback}
        data={{
          summary,
          revenueData,
          transactionData,
          distributionData,
          loading,
          compactMode: uiPreferences.compactMode,
          activeIntent: structuredIntent,
        }}
      />
    </div>
  )
}
