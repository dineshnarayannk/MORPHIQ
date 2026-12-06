import { ArrowUpRight } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import {
  extractApiErrorMessage,
  formatDateDisplay,
  formatINR,
} from '@/lib/formatters'
import type { WidgetQueryHints } from '@/modules/adaptive-ui/adaptive.types'
import { customerService } from '@/services/customerService'
import type {
  CustomerQueryParams,
  CustomerRecord,
  CustomerSegment,
  CustomerStatus,
} from '@/types'

function mapCustomerSortField(
  field: string | null,
): CustomerQueryParams['sortBy'] {
  if (field === 'name' || field === 'company' || field === 'createdAt') {
    return field
  }
  return 'totalSpent'
}

function resolveSegmentFilter(
  value: unknown,
): CustomerSegment | undefined {
  if (value === 'Enterprise' || value === 'Business' || value === 'Individual') {
    return value
  }
  return undefined
}

function resolveStatusFilter(value: unknown): CustomerStatus | undefined {
  if (value === 'Active' || value === 'Inactive') {
    return value
  }
  return undefined
}

type AdaptiveCustomerTableWidgetProps = {
  queryHints: WidgetQueryHints
  compact?: boolean
}

export function AdaptiveCustomerTableWidget({
  queryHints,
  compact = false,
}: AdaptiveCustomerTableWidgetProps) {
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const limit = queryHints.limit ?? 5
  const sortBy = mapCustomerSortField(queryHints.sortField)
  const sortOrder = queryHints.sortDirection ?? 'desc'
  const segmentFilter = resolveSegmentFilter(
    queryHints.filters.customerSegment ?? queryHints.filters.segment,
  )
  const statusFilter = resolveStatusFilter(queryHints.filters.status)

  const fetchCustomers = useCallback(async () => {
    try {
      const result = await customerService.getCustomers({
        page: 1,
        limit,
        search: search.trim() || undefined,
        customerSegment: segmentFilter,
        status: statusFilter,
        sortBy,
        sortOrder,
      })
      setCustomers(result.items)
      setError(null)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load customer insights.'))
    } finally {
      setLoading(false)
    }
  }, [limit, search, segmentFilter, sortBy, sortOrder, statusFilter])

  useEffect(() => {
    let cancelled = false
    customerService
      .getCustomers({
        page: 1,
        limit,
        search: search.trim() || undefined,
        customerSegment: segmentFilter,
        status: statusFilter,
        sortBy,
        sortOrder,
      })
      .then((result) => {
        if (cancelled) return
        setCustomers(result.items)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(extractApiErrorMessage(err, 'Unable to load customer insights.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [limit, search, segmentFilter, sortBy, sortOrder, statusFilter])

  const columns: DataTableColumn<CustomerRecord>[] = [
    {
      key: 'name',
      header: 'Customer',
      render: (row) => (
        <div>
          <p className="font-medium text-[#111827]">{row.name}</p>
          <p className="text-xs text-[#64748B]">{row.company}</p>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'City',
      render: (row) => <span className="text-[#64748B]">{row.location}</span>,
    },
    {
      key: 'segment',
      header: 'Segment',
      render: (row) => (
        <span className="rounded-md bg-[#F8FAFC] px-2 py-1 text-xs font-medium text-[#64748B]">
          {row.customerSegment}
        </span>
      ),
    },
    {
      key: 'totalSpent',
      header: 'Total Spent',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-[#111827] tabular-nums">
          {formatINR(row.totalSpent)}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Joined',
      render: (row) => (
        <span className="text-[#64748B]">{formatDateDisplay(row.createdAt)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge
          label={row.status}
          tone={row.status === 'Active' ? 'success' : 'neutral'}
        />
      ),
    },
  ]

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            Ranked Customer Insights
          </h3>
          <p className="text-xs text-[#64748B]">
            Showing top {limit} customers sorted by {sortBy} ({sortOrder})
            {segmentFilter ? ` • Segment: ${segmentFilter}` : ''}
          </p>
        </div>
        <Link
          to="/customers"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#635BFF] hover:underline"
        >
          <span>Full directory</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <DataTable
        data={customers}
        columns={columns}
        getRowKey={(row) => row.id}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter displayed customers..."
        loading={loading}
        error={error}
        onRetry={() => {
          setLoading(true)
          void fetchCustomers()
        }}
        compact={compact}
      />
    </div>
  )
}
