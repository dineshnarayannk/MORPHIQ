import type { ReactNode } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Skeleton } from '@/components/common/Skeleton'
import type { CustomerDistributionPoint } from '@/types'

const SEGMENT_COLORS: Record<CustomerDistributionPoint['segment'], string> = {
  Enterprise: '#635BFF',
  Business: '#0EA5E9',
  Individual: '#10B981',
}

type CustomerChartProps = {
  data: CustomerDistributionPoint[]
  loading?: boolean
  headerAction?: ReactNode
}

export function CustomerChart({
  data,
  loading = false,
  headerAction,
}: CustomerChartProps) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            Customer Distribution
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Breakdown across active customer segments
          </p>
        </div>
        {headerAction}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-52 w-full rounded-lg" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ) : data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#64748B]">
          No customer segments available.
        </div>
      ) : (
        <>
          <div className="h-52 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="segment"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={80}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {data.map((entry) => (
                    <Cell
                      key={entry.segment}
                      fill={SEGMENT_COLORS[entry.segment]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [
                    typeof value === 'number'
                      ? `${value.toLocaleString('en-IN')} accounts`
                      : String(value ?? ''),
                    'Customers',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '10px',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 space-y-2 border-t border-[#E5E7EB] pt-3">
            {data.map((segment) => (
              <div
                key={segment.segment}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: SEGMENT_COLORS[segment.segment] }}
                  />
                  <span className="font-medium text-[#111827]">
                    {segment.segment}
                  </span>
                </div>
                <span className="text-[#64748B]">
                  {segment.count.toLocaleString('en-IN')} ({segment.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
