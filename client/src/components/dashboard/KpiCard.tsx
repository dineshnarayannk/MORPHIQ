import { TrendingDown, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { KpiMetric } from '@/types'

type KpiCardProps = {
  metric: KpiMetric
}

export function KpiCard({ metric }: KpiCardProps) {
  const Icon = metric.icon
  const isPositive = metric.trend === 'up'
  const isNegative = metric.trend === 'down'

  return (
    <article className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs transition-all duration-150 hover:border-[#D1D5DB] hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#64748B]">{metric.label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-[#111827]">
            {metric.value}
          </p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
            isPositive && 'bg-emerald-50 text-emerald-700',
            isNegative && 'bg-rose-50 text-rose-700',
            !isPositive && !isNegative && 'bg-[#F8FAFC] text-[#64748B]',
          )}
        >
          {isPositive && <TrendingUp className="h-3 w-3" aria-hidden="true" />}
          {isNegative && <TrendingDown className="h-3 w-3" aria-hidden="true" />}
          {metric.change}
        </span>
        <span className="text-xs text-[#64748B]">{metric.periodLabel}</span>
      </div>
    </article>
  )
}
