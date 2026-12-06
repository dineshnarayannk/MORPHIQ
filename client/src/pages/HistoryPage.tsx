import { Clock, FileText, FolderKanban, Settings, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { HISTORY_EVENTS } from '@/data/mockData'
import type { HistoryEvent } from '@/types'

const CATEGORY_FILTERS: Array<'All' | HistoryEvent['category']> = [
  'All',
  'Intent',
  'Workspace',
  'Report',
  'System',
]

const CATEGORY_ICON = {
  Intent: Sparkles,
  Workspace: FolderKanban,
  Report: FileText,
  System: Settings,
}

const CATEGORY_TONE: Record<
  HistoryEvent['category'],
  'info' | 'success' | 'warning' | 'neutral'
> = {
  Intent: 'info',
  Workspace: 'success',
  Report: 'warning',
  System: 'neutral',
}

export function HistoryPage() {
  const [categoryFilter, setCategoryFilter] =
    useState<'All' | HistoryEvent['category']>('All')

  const filteredEvents = HISTORY_EVENTS.filter(
    (event) => categoryFilter === 'All' || event.category === categoryFilter,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="History"
        description="Chronological log of recent user actions, drafted intents, and workspace activity."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_FILTERS.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setCategoryFilter(category)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  categoryFilter === category
                    ? 'bg-[#635BFF] text-white'
                    : 'border border-[#E5E7EB] bg-white text-[#64748B] hover:text-[#111827]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        }
      />

      {filteredEvents.length === 0 ? (
        <EmptyState
          title="No activity in this category"
          description="Select another category to view recorded events."
          icon={Clock}
        />
      ) : (
        <div className="rounded-xl border border-[#E5E7EB] bg-white shadow-xs">
          <ul className="divide-y divide-[#E5E7EB]">
            {filteredEvents.map((event) => {
              const Icon = CATEGORY_ICON[event.category]
              return (
                <li
                  key={event.id}
                  className="flex flex-col gap-3 p-4 transition-colors hover:bg-[#EEF2FF]/75 dark:hover:bg-[#1E293B] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#111827]">
                          {event.action}
                        </p>
                        <StatusBadge
                          label={event.category}
                          tone={CATEGORY_TONE[event.category]}
                          showDot={false}
                        />
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {event.detail}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-row items-center gap-3 pl-12 text-xs text-[#64748B] sm:flex-col sm:items-end sm:gap-0.5 sm:pl-0">
                    <span className="font-medium text-[#111827]">
                      {event.actor}
                    </span>
                    <span>{event.timestamp}</span>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
