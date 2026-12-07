import type { ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Skeleton } from '@/components/common/Skeleton'
import { useWorkspaceStore } from '@/store/workspaceStore'
import type { TransactionActivityPoint } from '@/types'

type TransactionChartProps = {
  data: TransactionActivityPoint[]
  loading?: boolean
  headerAction?: ReactNode
}

export function TransactionChart({
  data,
  loading = false,
  headerAction,
}: TransactionChartProps) {
  const theme = useWorkspaceStore((state) => state.theme)
  const isDark = theme === 'dark'

  return (
    <div className="flex h-full flex-col rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            Transaction Activity
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Completed vs pending volume by weekday
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 text-xs text-[#64748B]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#635BFF]" />
              Completed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#CBD5E1]" />
              Pending
            </span>
          </div>
          {headerAction}
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#64748B]">
          No transaction activity recorded yet.
        </div>
      ) : (
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748B', fontSize: 12 }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748B', fontSize: 12 }}
              />
              <Tooltip
                cursor={{
                  fill: isDark ? 'rgba(148, 163, 184, 0.12)' : '#F8FAFC',
                }}
                contentStyle={{
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  border: isDark ? '1px solid #334155' : '1px solid #E5E7EB',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: isDark ? '#F8FAFC' : '#111827',
                  boxShadow: isDark
                    ? '0 4px 12px rgba(0, 0, 0, 0.35)'
                    : '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
              />
              <Bar
                dataKey="completed"
                name="Completed"
                fill="#635BFF"
                radius={[4, 4, 0, 0]}
                barSize={18}
              />
              <Bar
                dataKey="pending"
                name="Pending"
                fill="#CBD5E1"
                radius={[4, 4, 0, 0]}
                barSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
