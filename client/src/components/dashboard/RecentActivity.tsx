import type { ReactNode } from 'react'
import {
  CreditCard,
  FileText,
  type LucideIcon,
  UserCheck,
  UserPlus,
} from 'lucide-react'
import { Skeleton } from '@/components/common/Skeleton'
import { formatDateDisplay } from '@/lib/formatters'
import type { ActivityItem } from '@/types'

const ACTIVITY_ICON_MAP: Record<ActivityItem['type'], LucideIcon> = {
  customer: UserPlus,
  transaction: CreditCard,
  employee: UserCheck,
  report: FileText,
}

const ACTIVITY_ACCENT_MAP: Record<ActivityItem['type'], string> = {
  customer: 'bg-[#635BFF]/10 text-[#635BFF]',
  transaction: 'bg-emerald-50 text-emerald-600',
  employee: 'bg-sky-50 text-sky-600',
  report: 'bg-amber-50 text-amber-600',
}

type RecentActivityProps = {
  activities: ActivityItem[]
  loading?: boolean
  headerAction?: ReactNode
}

export function RecentActivity({
  activities,
  loading = false,
  headerAction,
}: RecentActivityProps) {
  return (
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            Recent Activity
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Latest updates across customers, payments, and team
          </p>
        </div>
        {headerAction}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : activities.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#64748B]">
          No recent activity recorded yet.
        </p>
      ) : (
        <ul className="divide-y divide-[#E5E7EB]">
          {activities.map((activity) => {
            const Icon = ACTIVITY_ICON_MAP[activity.type]
            return (
              <li
                key={activity.id}
                className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${ACTIVITY_ACCENT_MAP[activity.type]}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-medium text-[#111827]">
                      {activity.title}
                    </p>
                    <span className="shrink-0 text-xs text-[#64748B]">
                      {formatDateDisplay(activity.timestamp)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {activity.description}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
