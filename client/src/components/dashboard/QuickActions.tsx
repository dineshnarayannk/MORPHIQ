import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { QUICK_ACTIONS } from '@/data/mockData'

type QuickActionsProps = {
  headerAction?: ReactNode
}

export function QuickActions({ headerAction }: QuickActionsProps) {
  return (
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            Quick Actions
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Jump directly to key operational sections
          </p>
        </div>
        {headerAction}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.id}
              to={action.path}
              className="group flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-[#F8FAFC]/60 p-4 transition-all duration-150 hover:border-[#635BFF]/40 hover:bg-white hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <ArrowUpRight
                  className="h-4 w-4 text-[#64748B] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#635BFF]"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold text-[#111827] group-hover:text-[#635BFF]">
                  {action.title}
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {action.description}
                </p>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
