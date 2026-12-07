import {
  CreditCard,
  EyeOff,
  IndianRupee,
  UserCheck,
  Users,
} from 'lucide-react'
import { lazy, Suspense, useMemo, useState } from 'react'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { Skeleton } from '@/components/common/Skeleton'
import { StatusBadge } from '@/components/common/StatusBadge'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { QuickActions } from '@/components/dashboard/QuickActions'
import { RecentActivity } from '@/components/dashboard/RecentActivity'
import { formatGrowthPercent, formatINR } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { isRegisteredWidgetId } from '@/modules/adaptive-ui/adaptive.registry'
import type {
  AdaptiveWidgetConfig,
  WidgetId,
} from '@/modules/adaptive-ui/adaptive.types'
import { getSpanClassName } from '@/modules/adaptive-ui/adaptive.utils'

const CustomerChart = lazy(() =>
  import('@/components/dashboard/CustomerChart').then((module) => ({
    default: module.CustomerChart,
  })),
)
const RevenueChart = lazy(() =>
  import('@/components/dashboard/RevenueChart').then((module) => ({
    default: module.RevenueChart,
  })),
)
const TransactionChart = lazy(() =>
  import('@/components/dashboard/TransactionChart').then((module) => ({
    default: module.TransactionChart,
  })),
)
const AdaptiveCustomerTableWidget = lazy(() =>
  import('@/modules/adaptive-ui/widgets/AdaptiveCustomerTableWidget').then(
    (module) => ({ default: module.AdaptiveCustomerTableWidget }),
  ),
)
const AdaptiveEmployeeTableWidget = lazy(() =>
  import('@/modules/adaptive-ui/widgets/AdaptiveEmployeeTableWidget').then(
    (module) => ({ default: module.AdaptiveEmployeeTableWidget }),
  ),
)
const AdaptiveReportSummaryWidget = lazy(() =>
  import('@/modules/adaptive-ui/widgets/AdaptiveReportSummaryWidget').then(
    (module) => ({ default: module.AdaptiveReportSummaryWidget }),
  ),
)
const AdaptiveTransactionTableWidget = lazy(() =>
  import('@/modules/adaptive-ui/widgets/AdaptiveTransactionTableWidget').then(
    (module) => ({ default: module.AdaptiveTransactionTableWidget }),
  ),
)
import type {
  CustomerDistributionPoint,
  DashboardSummary,
  KpiMetric,
  MonthlyRevenuePoint,
  StructuredIntent,
  TransactionActivityPoint,
} from '@/types'

function resolveTrend(delta: number): 'up' | 'down' | 'neutral' {
  if (delta > 0) return 'up'
  if (delta < 0) return 'down'
  return 'neutral'
}

function getKpiOrderForIntent(intent: StructuredIntent | null): string[] {
  if (!intent) {
    return ['revenue', 'customers', 'transactions', 'employees']
  }
  if (intent.intent === 'customer_analysis' || intent.entity === 'customers') {
    return ['customers', 'revenue', 'transactions', 'employees']
  }
  if (intent.intent === 'transaction_analysis') {
    return ['transactions', 'revenue', 'customers', 'employees']
  }
  if (intent.intent === 'employee_analysis' || intent.entity === 'employees') {
    return ['employees', 'revenue', 'customers', 'transactions']
  }
  return ['revenue', 'transactions', 'customers', 'employees']
}

export interface AdaptiveDashboardDataProps {
  summary: DashboardSummary | null
  revenueData: MonthlyRevenuePoint[]
  transactionData: TransactionActivityPoint[]
  distributionData: CustomerDistributionPoint[]
  loading: boolean
  compactMode: boolean
  activeIntent: StructuredIntent | null
}

type AdaptiveWidgetProps = {
  widget: AdaptiveWidgetConfig
  isAdaptiveMode: boolean
  savingPreference: boolean
  onHide: (widgetId: WidgetId) => void
  onDragStartWidget?: (widgetId: WidgetId) => void
  onDragOverWidget?: (widgetId: WidgetId) => void
  onDropWidget?: (targetId: WidgetId) => void
  onDragEndWidget?: () => void
  isDragging?: boolean
  isDropTarget?: boolean
  data: AdaptiveDashboardDataProps
}

function ReorderGridIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <rect x="3.5" y="2" width="3.5" height="3.5" rx="0.75" />
      <rect x="9" y="2" width="3.5" height="3.5" rx="0.75" />
      <rect x="3.5" y="6.25" width="3.5" height="3.5" rx="0.75" />
      <rect x="9" y="6.25" width="3.5" height="3.5" rx="0.75" />
      <rect x="3.5" y="10.5" width="3.5" height="3.5" rx="0.75" />
      <rect x="9" y="10.5" width="3.5" height="3.5" rx="0.75" />
    </svg>
  )
}

export function AdaptiveWidget({
  widget,
  isAdaptiveMode,
  savingPreference,
  onHide,
  onDragStartWidget,
  onDragOverWidget,
  onDropWidget,
  onDragEndWidget,
  isDragging = false,
  isDropTarget = false,
  data,
}: AdaptiveWidgetProps) {
  const [dragArmed, setDragArmed] = useState(false)
  const orderedKpis: KpiMetric[] = useMemo(() => {
    if (!data.summary) return []
    const map: Record<string, KpiMetric> = {
      revenue: {
        id: 'revenue',
        label: 'Total Revenue',
        value: formatINR(data.summary.totalRevenue),
        change: formatGrowthPercent(data.summary.revenueGrowth),
        trend: resolveTrend(data.summary.revenueGrowth),
        periodLabel: 'vs previous month',
        icon: IndianRupee,
      },
      customers: {
        id: 'customers',
        label: 'Total Customers',
        value: data.summary.totalCustomers.toLocaleString('en-IN'),
        change: formatGrowthPercent(data.summary.customerGrowth),
        trend: resolveTrend(data.summary.customerGrowth),
        periodLabel: 'vs previous month',
        icon: Users,
      },
      transactions: {
        id: 'transactions',
        label: 'Total Transactions',
        value: data.summary.totalTransactions.toLocaleString('en-IN'),
        change: formatGrowthPercent(data.summary.transactionGrowth),
        trend: resolveTrend(data.summary.transactionGrowth),
        periodLabel: 'vs previous month',
        icon: CreditCard,
      },
      employees: {
        id: 'employees',
        label: 'Active Employees',
        value: data.summary.activeEmployees.toLocaleString('en-IN'),
        change: formatGrowthPercent(data.summary.employeeGrowth),
        trend: resolveTrend(data.summary.employeeGrowth),
        periodLabel: 'vs previous month',
        icon: UserCheck,
      },
    }

    return getKpiOrderForIntent(data.activeIntent)
      .map((id) => map[id])
      .filter((item): item is KpiMetric => Boolean(item))
  }, [data.activeIntent, data.summary])

  if (!isRegisteredWidgetId(widget.id) || !widget.visible) {
    return null
  }

  const spanClass = getSpanClassName(widget.span)
  const isEntityWidget =
    widget.id === 'customer_table' ||
    widget.id === 'transaction_table' ||
    widget.id === 'employee_table' ||
    widget.id === 'report_summary'
  const usesInternalHeaderActions =
    widget.id === 'revenue_chart' ||
    widget.id === 'transaction_chart' ||
    widget.id === 'customer_chart' ||
    widget.id === 'recent_activity' ||
    widget.id === 'quick_actions'

  const canReorder = Boolean(onDragStartWidget) && !isAdaptiveMode
  const actionControls =
    widget.id !== 'kpi_summary' ? (
      <div className="flex shrink-0 items-center gap-1.5">
        {canReorder && (
          <button
            type="button"
            disabled={savingPreference}
            onMouseDown={() => setDragArmed(true)}
            onMouseUp={() => setDragArmed(false)}
            onBlur={() => setDragArmed(false)}
            aria-label={`Reorder ${widget.title}`}
            title="Drag to reorder widget"
            className="flex h-7 w-7 cursor-grab items-center justify-center rounded-md border border-[#635BFF]/30 bg-[#635BFF]/5 text-[#635BFF] transition-colors hover:border-[#635BFF]/60 hover:bg-[#635BFF]/10 active:cursor-grabbing disabled:opacity-50"
          >
            <ReorderGridIcon />
          </button>
        )}

        <button
          type="button"
          disabled={savingPreference}
          onClick={() => onHide(widget.id)}
          aria-label={`Hide ${widget.title}`}
          title="Hide widget"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-transparent text-[#64748B] transition-colors hover:border-[#E5E7EB] hover:bg-[#F8FAFC] hover:text-rose-600 disabled:opacity-50"
        >
          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    ) : null

  const renderContent = () => {
    switch (widget.id) {
      case 'kpi_summary':
        if (data.loading) {
          return (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs"
                >
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="mt-3 h-8 w-32" />
                  <Skeleton className="mt-4 h-4 w-24" />
                </div>
              ))}
            </div>
          )
        }
        return (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {orderedKpis.map((metric, idx) => (
              <div
                key={metric.id}
                className={cn(
                  'rounded-xl transition-all duration-200',
                  isAdaptiveMode &&
                    idx === 0 &&
                    'ring-1 ring-[#635BFF]/30',
                )}
              >
                <KpiCard metric={metric} />
              </div>
            ))}
          </div>
        )

      case 'revenue_chart':
        return (
          <RevenueChart
            data={data.revenueData}
            loading={data.loading}
            headerAction={actionControls}
          />
        )

      case 'transaction_chart':
        return (
          <TransactionChart
            data={data.transactionData}
            loading={data.loading}
            headerAction={actionControls}
          />
        )

      case 'customer_chart':
        return (
          <CustomerChart
            data={data.distributionData}
            loading={data.loading}
            headerAction={actionControls}
          />
        )

      case 'recent_activity':
        return (
          <RecentActivity
            activities={data.summary?.recentActivity ?? []}
            loading={data.loading}
            headerAction={actionControls}
          />
        )

      case 'quick_actions':
        return <QuickActions headerAction={actionControls} />

      case 'customer_table':
        return (
          <AdaptiveCustomerTableWidget
            queryHints={widget.queryHints}
            compact={data.compactMode}
          />
        )

      case 'transaction_table':
        return (
          <AdaptiveTransactionTableWidget
            queryHints={widget.queryHints}
            compact={data.compactMode}
          />
        )

      case 'employee_table':
        return (
          <AdaptiveEmployeeTableWidget
            queryHints={widget.queryHints}
            compact={data.compactMode}
          />
        )

      case 'report_summary':
        return <AdaptiveReportSummaryWidget queryHints={widget.queryHints} />
    }
  }

  return (
    <div
      data-widget-id={widget.id}
      data-widget-priority={widget.priority}
      draggable={canReorder && dragArmed}
      onDragStart={(event) => {
        if (!canReorder || !dragArmed) {
          event.preventDefault()
          return
        }
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', widget.id)
        onDragStartWidget?.(widget.id)
      }}
      onDragOver={(event) => {
        if (!canReorder) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        onDragOverWidget?.(widget.id)
      }}
      onDrop={(event) => {
        if (!canReorder) return
        event.preventDefault()
        setDragArmed(false)
        onDropWidget?.(widget.id)
      }}
      onDragEnd={() => {
        setDragArmed(false)
        onDragEndWidget?.()
      }}
      className={cn(
        'group/widget transition-all duration-200',
        spanClass,
        isEntityWidget &&
          'rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs',
        isAdaptiveMode &&
          widget.priority === 'primary' &&
          widget.id !== 'kpi_summary' &&
          'rounded-xl ring-1 ring-[#635BFF]/25',
        isDragging && 'opacity-50',
        isDropTarget &&
          'rounded-xl ring-2 ring-[#635BFF]/60 ring-offset-2',
      )}
    >
      {isEntityWidget && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isAdaptiveMode && (
              <span className="text-[11px] font-medium text-[#64748B]">
                {widget.reason}
              </span>
            )}
            {isAdaptiveMode && widget.priority === 'primary' && (
              <StatusBadge label="Primary Focus" tone="info" showDot={false} />
            )}
          </div>

          {actionControls}
        </div>
      )}

      {usesInternalHeaderActions && isAdaptiveMode && (
        <div className="mb-1.5 flex flex-wrap items-center gap-2 px-1">
          <span className="text-[11px] font-medium text-[#64748B]">
            {widget.reason}
          </span>
          {widget.priority === 'primary' && (
            <StatusBadge label="Primary Focus" tone="info" showDot={false} />
          )}
        </div>
      )}

      <Suspense
        fallback={
          <LoadingSpinner variant="section" label={`Loading ${widget.title}...`} />
        }
      >
        {renderContent()}
      </Suspense>
    </div>
  )
}
