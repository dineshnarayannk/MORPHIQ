import {
  CreditCard,
  EyeOff,
  IndianRupee,
  Pin,
  PinOff,
  UserCheck,
  Users,
} from 'lucide-react'
import { lazy, Suspense, useMemo } from 'react'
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
  isPinned: boolean
  savingPreference: boolean
  onTogglePin: (widgetId: WidgetId) => void
  onHide: (widgetId: WidgetId) => void
  data: AdaptiveDashboardDataProps
}

export function AdaptiveWidget({
  widget,
  isAdaptiveMode,
  isPinned,
  savingPreference,
  onTogglePin,
  onHide,
  data,
}: AdaptiveWidgetProps) {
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
        return <RevenueChart data={data.revenueData} loading={data.loading} />

      case 'transaction_chart':
        return (
          <TransactionChart data={data.transactionData} loading={data.loading} />
        )

      case 'customer_chart':
        return (
          <CustomerChart data={data.distributionData} loading={data.loading} />
        )

      case 'recent_activity':
        return (
          <RecentActivity
            activities={data.summary?.recentActivity ?? []}
            loading={data.loading}
          />
        )

      case 'quick_actions':
        return <QuickActions />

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
      className={cn(
        'group/widget transition-all duration-200',
        spanClass,
        isEntityWidget &&
          'rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs',
        isAdaptiveMode &&
          widget.priority === 'primary' &&
          widget.id !== 'kpi_summary' &&
          'rounded-xl ring-1 ring-[#635BFF]/25',
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
        <div className="flex flex-wrap items-center gap-2">
          {isAdaptiveMode && (
            <span className="text-[11px] font-medium text-[#64748B]">
              {widget.reason}
            </span>
          )}
          {isAdaptiveMode && widget.priority === 'primary' && (
            <StatusBadge label="Primary Focus" tone="info" showDot={false} />
          )}
          {isPinned && (
            <StatusBadge label="Pinned" tone="success" showDot={false} />
          )}
        </div>

        <div className="flex items-center gap-1 opacity-70 transition-opacity group-hover/widget:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            disabled={savingPreference}
            onClick={() => onTogglePin(widget.id)}
            aria-label={isPinned ? `Unpin ${widget.title}` : `Pin ${widget.title}`}
            title={isPinned ? 'Unpin widget' : 'Pin widget'}
            className={cn(
              'flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border text-[#64748B] transition-colors disabled:opacity-50',
              isPinned
                ? 'border-[#635BFF]/30 bg-[#635BFF]/10 text-[#635BFF]'
                : 'border-transparent hover:border-[#E5E7EB] hover:bg-white hover:text-[#111827]',
            )}
          >
            {isPinned ? (
              <PinOff className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Pin className="h-3 w-3" aria-hidden="true" />
            )}
          </button>

          {widget.id !== 'kpi_summary' && (
            <button
              type="button"
              disabled={savingPreference}
              onClick={() => onHide(widget.id)}
              aria-label={`Hide ${widget.title}`}
              title="Hide widget"
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-transparent text-[#64748B] transition-colors hover:border-[#E5E7EB] hover:bg-white hover:text-rose-600 disabled:opacity-50"
            >
              <EyeOff className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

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
