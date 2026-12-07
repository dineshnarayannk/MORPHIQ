import { Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { EmptyState } from '@/components/common/EmptyState'
import { Skeleton } from '@/components/common/Skeleton'
import { cn } from '@/lib/utils'

export interface DataTableColumn<T> {
  key: string
  header: string
  align?: 'left' | 'right'
  className?: string
  render: (row: T) => ReactNode
}

type DataTableProps<T> = {
  data: T[]
  columns: DataTableColumn<T>[]
  getRowKey: (row: T) => string
  searchValue: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  toolbarActions?: ReactNode
  footer?: ReactNode
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  emptyTitle?: string
  emptyDescription?: string
  compact?: boolean
  onRowClick?: (row: T) => void
}

export function DataTable<T>({
  data,
  columns,
  getRowKey,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  toolbarActions,
  footer,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  compact = false,
  onRowClick,
}: DataTableProps<T>) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white shadow-xs">
      <div className="flex flex-col gap-3 border-b border-[#E5E7EB] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] pr-3 pl-9 text-sm text-[#111827] placeholder:text-[#64748B] transition-colors focus:border-[#635BFF] focus:bg-white focus:outline-none"
          />
        </div>
        {toolbarActions && (
          <div className="flex flex-wrap items-center gap-2">{toolbarActions}</div>
        )}
      </div>

      {error ? (
        <div className="flex flex-col items-center justify-center gap-2 p-8 text-center">
          <p className="text-sm font-medium text-rose-600">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="cursor-pointer text-xs font-medium text-[#635BFF] hover:underline"
            >
              Try again
            </button>
          )}
        </div>
      ) : loading ? (
        <div className="space-y-3 p-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-11 w-full rounded-lg" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="p-6">
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F8FAFC]/80">
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className={cn(
                      'px-4 py-3 text-xs font-semibold tracking-wider text-[#64748B] uppercase',
                      column.align === 'right' ? 'text-right' : 'text-left',
                      column.className,
                    )}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {data.map((row) => (
                <tr
                  key={getRowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  onKeyDown={
                    onRowClick
                      ? (event) => {
                          if (
                            event.target === event.currentTarget &&
                            (event.key === 'Enter' || event.key === ' ')
                          ) {
                            event.preventDefault()
                            onRowClick(row)
                          }
                        }
                      : undefined
                  }
                  className={cn(
                    'transition-colors hover:bg-[#EEF2FF]/75 dark:hover:bg-[#1E293B]',
                    onRowClick &&
                      'cursor-pointer focus-visible:bg-[#EEF2FF]/75 focus-visible:outline-none dark:focus-visible:bg-[#1E293B]',
                  )}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(
                        'px-4 text-sm text-[#111827]',
                        compact ? 'py-2.5' : 'py-3.5',
                        column.align === 'right' ? 'text-right' : 'text-left',
                        column.className,
                      )}
                    >
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && footer}
    </div>
  )
}
