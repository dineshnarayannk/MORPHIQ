import { ArrowUpRight, FolderKanban, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { WORKSPACES_DATA } from '@/data/mockData'
import type { WorkspaceItem } from '@/types'

const STATUS_FILTERS: Array<'All' | WorkspaceItem['status']> = [
  'All',
  'Active',
  'Draft',
  'Archived',
]

const STATUS_TONE: Record<
  WorkspaceItem['status'],
  'success' | 'warning' | 'neutral'
> = {
  Active: 'success',
  Draft: 'warning',
  Archived: 'neutral',
}

export function WorkspacesPage() {
  const [statusFilter, setStatusFilter] =
    useState<'All' | WorkspaceItem['status']>('All')
  const [query, setQuery] = useState('')

  const filteredWorkspaces = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return WORKSPACES_DATA.filter((workspace) => {
      const matchesStatus =
        statusFilter === 'All' || workspace.status === statusFilter
      const matchesQuery =
        !normalized ||
        workspace.name.toLowerCase().includes(normalized) ||
        workspace.category.toLowerCase().includes(normalized) ||
        workspace.description.toLowerCase().includes(normalized)
      return matchesStatus && matchesQuery
    })
  }, [query, statusFilter])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workspaces"
        description="Structured views tailored for operations, customer health, and executive planning."
      />

      <div className="flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter workspaces by name or category..."
          aria-label="Filter workspaces"
          className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] placeholder:text-[#64748B] focus:border-[#635BFF] focus:bg-white focus:outline-none sm:max-w-xs"
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === filter
                  ? 'bg-[#635BFF] text-white'
                  : 'bg-[#F8FAFC] text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827]'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {filteredWorkspaces.length === 0 ? (
        <EmptyState
          title="No workspaces found"
          description="Try clearing the search query or switching the status filter."
          icon={FolderKanban}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredWorkspaces.map((workspace) => (
            <article
              key={workspace.id}
              className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs transition-all duration-150 hover:border-[#D1D5DB] hover:shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: workspace.accentColor }}
                    >
                      <FolderKanban className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="text-[11px] font-medium tracking-wide text-[#64748B] uppercase">
                        {workspace.category}
                      </span>
                      <h2 className="text-base font-semibold text-[#111827]">
                        {workspace.name}
                      </h2>
                    </div>
                  </div>
                  <StatusBadge
                    label={workspace.status}
                    tone={STATUS_TONE[workspace.status]}
                  />
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
                  {workspace.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E5E7EB] pt-3.5 text-xs text-[#64748B]">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-medium text-[#111827]">
                    <Users className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                    {workspace.membersCount} members
                  </span>
                  <span>{workspace.lastUpdated}</span>
                </div>

                <Link
                  to="/analytics"
                  className="inline-flex items-center gap-1 font-medium text-[#635BFF] hover:underline"
                >
                  Open
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
