import type { ReactNode } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Skeleton } from '@/components/common/Skeleton'
import { formatINR, formatINRCompact } from '@/lib/formatters'
import type { MonthlyRevenuePoint } from '@/types'

type RevenueChartProps = {
  data: MonthlyRevenuePoint[]
  loading?: boolean
  headerAction?: ReactNode
}

export function RevenueChart({
  data,
  loading = false,
  headerAction,
}: RevenueChartProps) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            Revenue Overview
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Monthly completed revenue vs target (Jul – Dec)
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 text-xs text-[#64748B]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#635BFF]" />
              Actual
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#CBD5E1]" />
              Target
            </span>
          </div>
          {headerAction}
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#64748B]">
          No revenue data available yet.
        </div>
      ) : (
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <LineChart
              data={data}
              margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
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
                formatter={(value, name) => [
                  typeof value === 'number' ? formatINR(value) : String(value ?? ''),
                  name === 'revenue' ? 'Actual Revenue' : 'Target',
                ]}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  borderRadius: '10px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
              />
              <Line
                type="monotone"
                dataKey="target"
                stroke="#CBD5E1"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#635BFF"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#635BFF', strokeWidth: 2, stroke: '#FFFFFF' }}
                activeDot={{ r: 5, fill: '#635BFF' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
