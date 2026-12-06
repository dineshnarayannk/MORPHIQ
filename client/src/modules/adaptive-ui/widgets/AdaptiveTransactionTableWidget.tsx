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
import { transactionService } from '@/services/transactionService'
import type {
  PaymentMethod,
  TransactionQueryParams,
  TransactionRecord,
  TransactionStatus,
} from '@/types'

const STATUS_TONE: Record<
  TransactionStatus,
  'success' | 'warning' | 'danger' | 'info'
> = {
  Completed: 'success',
  Pending: 'warning',
  Failed: 'danger',
  Refunded: 'info',
}

function mapTransactionSortField(
  field: string | null,
): TransactionQueryParams['sortBy'] {
  if (
    field === 'amount' ||
    field === 'transactionNumber' ||
    field === 'customerName' ||
    field === 'transactionDate'
  ) {
    return field
  }
  return 'transactionDate'
}

function resolveTxStatus(value: unknown): TransactionStatus | undefined {
  if (
    value === 'Completed' ||
    value === 'Pending' ||
    value === 'Failed' ||
    value === 'Refunded'
  ) {
    return value
  }
  return undefined
}

function resolvePaymentMethod(value: unknown): PaymentMethod | undefined {
  if (
    value === 'UPI' ||
    value === 'Card' ||
    value === 'Bank Transfer' ||
    value === 'NetBanking'
  ) {
    return value
  }
  return undefined
}

type AdaptiveTransactionTableWidgetProps = {
  queryHints: WidgetQueryHints
  compact?: boolean
}

export function AdaptiveTransactionTableWidget({
  queryHints,
  compact = false,
}: AdaptiveTransactionTableWidgetProps) {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const limit = queryHints.limit ?? 8
  const sortBy = mapTransactionSortField(queryHints.sortField)
  const sortOrder = queryHints.sortDirection ?? 'desc'
  const statusFilter = resolveTxStatus(queryHints.filters.status)
  const methodFilter = resolvePaymentMethod(queryHints.filters.paymentMethod)

  const fetchTransactions = useCallback(async () => {
    try {
      const result = await transactionService.getTransactions({
        page: 1,
        limit,
        search: search.trim() || undefined,
        status: statusFilter,
        paymentMethod: methodFilter,
        sortBy,
        sortOrder,
      })
      setTransactions(result.items)
      setError(null)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load transactions.'))
    } finally {
      setLoading(false)
    }
  }, [limit, methodFilter, search, sortBy, sortOrder, statusFilter])

  useEffect(() => {
    let cancelled = false
    transactionService
      .getTransactions({
        page: 1,
        limit,
        search: search.trim() || undefined,
        status: statusFilter,
        paymentMethod: methodFilter,
        sortBy,
        sortOrder,
      })
      .then((result) => {
        if (cancelled) return
        setTransactions(result.items)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(extractApiErrorMessage(err, 'Unable to load transactions.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [limit, methodFilter, search, sortBy, sortOrder, statusFilter])

  const columns: DataTableColumn<TransactionRecord>[] = [
    {
      key: 'transactionNumber',
      header: 'Transaction ID',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-[#635BFF]">
          {row.transactionNumber}
        </span>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (row) => (
        <span className="font-medium text-[#111827]">{row.customerName}</span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Method',
      render: (row) => (
        <span className="rounded-md bg-[#F8FAFC] px-2 py-1 text-xs font-medium text-[#111827]">
          {row.paymentMethod}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-[#111827] tabular-nums">
          {formatINR(row.amount)}
        </span>
      ),
    },
    {
      key: 'transactionDate',
      header: 'Date',
      render: (row) => (
        <span className="text-[#64748B]">
          {formatDateDisplay(row.transactionDate)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge label={row.status} tone={STATUS_TONE[row.status]} />
      ),
    },
  ]

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            Transaction Explorer
          </h3>
          <p className="text-xs text-[#64748B]">
            Showing {limit} transactions sorted by {sortBy} ({sortOrder})
            {statusFilter ? ` • Status: ${statusFilter}` : ''}
            {methodFilter ? ` • Method: ${methodFilter}` : ''}
          </p>
        </div>
        <Link
          to="/transactions"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#635BFF] hover:underline"
        >
          <span>Full ledger</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <DataTable
        data={transactions}
        columns={columns}
        getRowKey={(row) => row.id}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter displayed transactions..."
        loading={loading}
        error={error}
        onRetry={() => {
          setLoading(true)
          void fetchTransactions()
        }}
        compact={compact}
      />
    </div>
  )
}
