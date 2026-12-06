import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  IndianRupee,
  RefreshCw,
  Target,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PageHeader } from '@/components/common/PageHeader'
import { Skeleton } from '@/components/common/Skeleton'
import { CustomerChart } from '@/components/dashboard/CustomerChart'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { RevenueChart } from '@/components/dashboard/RevenueChart'
import { TransactionChart } from '@/components/dashboard/TransactionChart'
import { Button } from '@/components/ui/button'
import {
  extractApiErrorMessage,
  formatGrowthPercent,
  formatINR,
  formatINRCompact,
} from '@/lib/formatters'
import { dashboardService } from '@/services/dashboardService'
import { useWorkspaceStore } from '@/store/workspaceStore'
import type {
  CustomerDistributionPoint,
  DashboardSummary,
  KpiMetric,
  MonthlyRevenuePoint,
  TransactionActivityPoint,
} from '@/types'

const PERIOD_OPTIONS = ['Last 6 Months', 'Q4 Focus'] as const

export function AnalyticsPage() {
  const preferredDateRange = useWorkspaceStore(
    (state) => state.preferences?.preferredDateRange,
  )
  const [searchParams, setSearchParams] = useSearchParams()
  const periodParam = searchParams.get('period')
  const defaultPeriodFromPref: (typeof PERIOD_OPTIONS)[number] =
    preferredDateRange === 'Q4 Focus' || preferredDateRange === 'current_month'
      ? 'Q4 Focus'
      : 'Last 6 Months'
  const period: (typeof PERIOD_OPTIONS)[number] =
    periodParam === 'Last 6 Months'
      ? 'Last 6 Months'
      : periodParam === 'Q4 Focus'
        ? 'Q4 Focus'
        : defaultPeriodFromPref

  const setPeriod = (nextPeriod: (typeof PERIOD_OPTIONS)[number]) => {
    const next = new URLSearchParams(searchParams)
    next.set('period', nextPeriod)
    setSearchParams(next)
  }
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

  const loadAnalytics = useCallback(async () => {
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
        extractApiErrorMessage(err, 'Unable to load analytics metrics.'),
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
          extractApiErrorMessage(err, 'Unable to load analytics metrics.'),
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
    void loadAnalytics()
  }

  const areaData = useMemo(
    () => (period === 'Q4 Focus' ? revenueData.slice(3) : revenueData),
    [period, revenueData],
  )

  const analyticsKpis: KpiMetric[] = useMemo(() => {
    if (!summary) return []
    const totalCompletedCount = revenueData.reduce(
      (sum, item) => sum + item.transactionCount,
      0,
    )
    const avgOrderValue =
      totalCompletedCount > 0 ? summary.totalRevenue / totalCompletedCount : 0
    const totalTarget = revenueData.reduce((sum, item) => sum + item.target, 0)
    const attainment =
      totalTarget > 0 ? (summary.totalRevenue / totalTarget) * 100 : 0

    return [
      {
        id: 'completed-revenue',
        label: 'Completed Revenue',
        value: formatINR(summary.totalRevenue),
        change: formatGrowthPercent(summary.revenueGrowth),
        trend: summary.revenueGrowth >= 0 ? 'up' : 'down',
        periodLabel: 'settled total',
        icon: IndianRupee,
      },
      {
        id: 'aov',
        label: 'Avg. Ticket Value',
        value: formatINR(avgOrderValue),
        change: `${totalCompletedCount} settled`,
        trend: 'up',
        periodLabel: 'completed txns',
        icon: Activity,
      },
      {
        id: 'customer-base',
        label: 'Customer Base',
        value: summary.totalCustomers.toLocaleString('en-IN'),
        change: formatGrowthPercent(summary.customerGrowth),
        trend: summary.customerGrowth >= 0 ? 'up' : 'down',
        periodLabel: 'active & inactive',
        icon: Users,
      },
      {
        id: 'attainment',
        label: '6-Month Target Attainment',
        value: `${attainment.toFixed(1)}%`,
        change: formatINRCompact(totalTarget),
        trend: attainment >= 100 ? 'up' : 'neutral',
        periodLabel: 'target benchmark',
        icon: Target,
      },
    ]
  }, [revenueData, summary])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Live financial performance, transaction throughput, and customer segment distribution."
        actions={
          <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-white p-1 shadow-2xs">
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setPeriod(option)}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  period === option
                    ? 'bg-[#635BFF] text-white'
                    : 'text-[#64748B] hover:text-[#111827]'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        }
      />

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
            className="gap-1.5 border-rose-200 bg-white text-rose-700"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      {loading ? (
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
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {analyticsKpis.map((metric) => (
            <KpiCard key={metric.id} metric={metric} />
          ))}
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <RevenueChart data={revenueData} loading={loading} />
        </div>
        <div className="lg:col-span-6">
          <TransactionChart data={transactionData} loading={loading} />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex h-full flex-col rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-[#111827]">
                  Revenue Trajectory
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Completed revenue momentum for {period.toLowerCase()}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                Live data
              </span>
            </div>

            {loading ? (
              <Skeleton className="h-64 w-full rounded-lg" />
            ) : (
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <AreaChart
                    data={areaData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="morphiqRevenueFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="5%" stopColor="#635BFF" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#635BFF" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#E5E7EB"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 12 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={56}
                      tickFormatter={(val: number) => formatINRCompact(val)}
                      tick={{ fill: '#64748B', fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(value) => [
                        typeof value === 'number'
                          ? formatINR(value)
                          : String(value ?? ''),
                        'Revenue',
                      ]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E5E7EB',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#635BFF"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#morphiqRevenueFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4">
          <CustomerChart data={distributionData} loading={loading} />
        </div>
      </section>
    </div>
  )
}
