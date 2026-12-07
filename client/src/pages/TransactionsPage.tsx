import { Check, Eye, Loader2, Plus, RotateCcw } from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/common/DataTable'
import { Modal } from '@/components/common/Modal'
import { PageHeader } from '@/components/common/PageHeader'
import { PaginationControls } from '@/components/common/PaginationControls'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  extractApiErrorMessage,
  formatDateDisplay,
  formatINR,
} from '@/lib/formatters'
import { customerService } from '@/services/customerService'
import { transactionService } from '@/services/transactionService'
import { useToastStore } from '@/store/toastStore'
import { useWorkspaceStore } from '@/store/workspaceStore'
import type {
  CreateTransactionPayload,
  CustomerRecord,
  PaginationMeta,
  PaymentMethod,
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

const STATUS_FILTERS: Array<'All' | TransactionStatus> = [
  'All',
  'Completed',
  'Pending',
  'Failed',
  'Refunded',
]

const PAYMENT_METHODS: Array<'All' | PaymentMethod> = [
  'All',
  'UPI',
  'Card',
  'Bank Transfer',
  'NetBanking',
]

export function TransactionsPage() {
  const compactMode = useWorkspaceStore(
    (state) => state.uiPreferences.compactMode,
  )
  const preferredTxStatus = useWorkspaceStore(
    (state) => state.preferences?.preferredTransactionStatus,
  )
  const addToast = useToastStore((state) => state.addToast)

  const [searchParams, setSearchParams] = useSearchParams()
  const statusParam = searchParams.get('status')
  const methodParam = searchParams.get('paymentMethod')
  const startDateParam = searchParams.get('startDate') ?? ''
  const endDateParam = searchParams.get('endDate') ?? ''

  const statusFilter: 'All' | TransactionStatus =
    statusParam === 'All'
      ? 'All'
      : statusParam === 'Completed' ||
          statusParam === 'Pending' ||
          statusParam === 'Failed' ||
          statusParam === 'Refunded'
        ? statusParam
        : preferredTxStatus ?? 'All'
  const methodFilter: 'All' | PaymentMethod =
    methodParam === 'UPI' ||
    methodParam === 'Card' ||
    methodParam === 'Bank Transfer' ||
    methodParam === 'NetBanking'
      ? methodParam
      : 'All'
  const startDate = startDateParam
  const endDate = endDateParam

  const appliedFilterKey = `${methodFilter}|${startDate}|${endDate}|${statusFilter}`
  const [prevAppliedKey, setPrevAppliedKey] = useState(appliedFilterKey)
  const [draftMethod, setDraftMethod] =
    useState<'All' | PaymentMethod>(methodFilter)
  const [draftStartDate, setDraftStartDate] = useState(startDate)
  const [draftEndDate, setDraftEndDate] = useState(endDate)
  const [draftStatus, setDraftStatus] =
    useState<'All' | TransactionStatus>(statusFilter)

  if (appliedFilterKey !== prevAppliedKey) {
    setPrevAppliedKey(appliedFilterKey)
    setDraftMethod(methodFilter)
    setDraftStartDate(startDate)
    setDraftEndDate(endDate)
    setDraftStatus(statusFilter)
  }

  const [transactions, setTransactions] = useState<TransactionRecord[]>([])
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
  })
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState(
    () => searchParams.get('search') ?? '',
  )
  const [debouncedSearch, setDebouncedSearch] = useState(
    () => searchParams.get('search') ?? '',
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const updateFilterParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === '') {
        next.delete(key)
      } else if (value === 'All' && key !== 'status') {
        next.delete(key)
      } else {
        next.set(key, value)
      }
    }
    setSearchParams(next)
    setPage(1)
  }

  const [selectedTransaction, setSelectedTransaction] =
    useState<TransactionRecord | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const [createOpen, setCreateOpen] = useState(false)
  const [customerOptions, setCustomerOptions] = useState<CustomerRecord[]>([])
  const [createForm, setCreateForm] = useState<CreateTransactionPayload>({
    customerId: '',
    amount: 25000,
    paymentMethod: 'UPI',
    category: 'Workspace License',
    status: 'Completed',
    description: '',
  })
  const [createError, setCreateError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 250)
    return () => window.clearTimeout(handle)
  }, [searchInput])

  const loadTransactions = useCallback(async () => {
    try {
      const result = await transactionService.getTransactions({
        page,
        limit: 8,
        search: debouncedSearch || undefined,
        status: statusFilter === 'All' ? undefined : statusFilter,
        paymentMethod: methodFilter === 'All' ? undefined : methodFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        sortBy: 'transactionDate',
        sortOrder: 'desc',
      })
      setTransactions(result.items)
      setPagination(result.pagination)
      setError(null)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to fetch transactions.'))
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, endDate, methodFilter, page, startDate, statusFilter])

  useEffect(() => {
    let cancelled = false
    transactionService
      .getTransactions({
        page,
        limit: 8,
        search: debouncedSearch || undefined,
        status: statusFilter === 'All' ? undefined : statusFilter,
        paymentMethod: methodFilter === 'All' ? undefined : methodFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        sortBy: 'transactionDate',
        sortOrder: 'desc',
      })
      .then((result) => {
        if (cancelled) return
        setTransactions(result.items)
        setPagination(result.pagination)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(extractApiErrorMessage(err, 'Failed to fetch transactions.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [debouncedSearch, endDate, methodFilter, page, startDate, statusFilter])

  const openCreateModal = async () => {
    setCreateError(null)
    setCreateOpen(true)
    try {
      const res = await customerService.getCustomers({ limit: 100 })
      setCustomerOptions(res.items)
      setCreateForm((prev) => ({
        ...prev,
        customerId: prev.customerId || res.items[0]?.id || '',
      }))
    } catch {
      setCustomerOptions([])
    }
  }

  const handleCreateSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setCreateError(null)
    setCreating(true)
    try {
      const created = await transactionService.createTransaction(createForm)
      addToast({
        title: 'Transaction recorded',
        description: `${created.transactionNumber} (${formatINR(created.amount)}) created.`,
        tone: 'success',
      })
      setCreateOpen(false)
      setCreateForm((prev) => ({ ...prev, description: '' }))
      setPage(1)
      await loadTransactions()
    } catch (err) {
      setCreateError(
        extractApiErrorMessage(err, 'Unable to record transaction.'),
      )
    } finally {
      setCreating(false)
    }
  }

  const handleStatusTransition = async (
    transaction: TransactionRecord,
    nextStatus: TransactionStatus,
  ) => {
    setUpdatingStatus(true)
    try {
      const updated = await transactionService.updateTransaction(transaction.id, {
        status: nextStatus,
      })
      setSelectedTransaction(updated)
      addToast({
        title: 'Transaction status updated',
        description: `${updated.transactionNumber} is now ${updated.status}.`,
        tone: 'success',
      })
      await loadTransactions()
    } catch (err) {
      addToast({
        title: 'Update rejected',
        description: extractApiErrorMessage(err),
        tone: 'error',
      })
    } finally {
      setUpdatingStatus(false)
    }
  }

  const applyFilters = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault()
    if (draftStartDate && draftEndDate && draftStartDate > draftEndDate) {
      addToast({
        title: 'Invalid date range',
        description: 'From Date cannot be later than To Date.',
        tone: 'error',
      })
      return
    }
    updateFilterParams({
      paymentMethod: draftMethod,
      startDate: draftStartDate,
      endDate: draftEndDate,
      status: draftStatus,
    })
  }

  const resetFilters = () => {
    const defaultStatus = preferredTxStatus ?? 'All'
    setSearchInput('')
    setDebouncedSearch('')
    setDraftMethod('All')
    setDraftStartDate('')
    setDraftEndDate('')
    setDraftStatus(defaultStatus)
    setSearchParams(new URLSearchParams())
    setPage(1)
  }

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
      key: 'category',
      header: 'Category',
      render: (row) => <span className="text-[#64748B]">{row.category}</span>,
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
    {
      key: 'details',
      header: 'Details',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedTransaction(row)}
          aria-label={`Inspect ${row.transactionNumber}`}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#635BFF] transition-colors hover:bg-[#635BFF]/10"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>View</span>
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="Audit payment settlements, filter by method or date range, and inspect transaction integrity."
        actions={
          <Button type="button" onClick={() => void openCreateModal()} className="gap-1.5">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Record Transaction</span>
          </Button>
        }
      />

      {/* Date range and payment method filter bar */}
      <form
        onSubmit={applyFilters}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs"
      >
        <div>
          <label
            htmlFor="txn-method-filter"
            className="block text-[11px] font-medium text-[#64748B] uppercase"
          >
            Payment Method
          </label>
          <select
            id="txn-method-filter"
            value={draftMethod}
            onChange={(e) => setDraftMethod(e.target.value as 'All' | PaymentMethod)}
            className="mt-1 h-9 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-xs font-medium text-[#111827] focus:border-[#635BFF] focus:outline-none"
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="txn-start-date"
            className="block text-[11px] font-medium text-[#64748B] uppercase"
          >
            From Date
          </label>
          <input
            id="txn-start-date"
            type="date"
            value={draftStartDate}
            onChange={(e) => setDraftStartDate(e.target.value)}
            className="mt-1 h-9 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-xs text-[#111827] focus:border-[#635BFF] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="txn-end-date"
            className="block text-[11px] font-medium text-[#64748B] uppercase"
          >
            To Date
          </label>
          <input
            id="txn-end-date"
            type="date"
            value={draftEndDate}
            onChange={(e) => setDraftEndDate(e.target.value)}
            className="mt-1 h-9 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-xs text-[#111827] focus:border-[#635BFF] focus:outline-none"
          />
        </div>

        {(searchInput ||
          draftStatus !== 'All' ||
          draftMethod !== 'All' ||
          draftStartDate ||
          draftEndDate ||
          statusFilter !== 'All' ||
          methodFilter !== 'All' ||
          startDate ||
          endDate) && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </Button>
            <Button type="submit" size="sm" className="gap-1.5">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Apply</span>
            </Button>
          </div>
        )}
      </form>

      <DataTable
        data={transactions}
        columns={columns}
        getRowKey={(row) => row.id}
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search by transaction # or customer..."
        loading={loading}
        error={error}
        onRetry={() => void loadTransactions()}
        compact={compactMode}
        toolbarActions={
          <div className="flex flex-wrap items-center gap-1">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setDraftStatus(status)}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  draftStatus === status
                    ? 'bg-[#635BFF] text-white'
                    : 'bg-[#F8FAFC] text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        }
        footer={
          <PaginationControls
            pagination={pagination}
            onPageChange={setPage}
            disabled={loading}
          />
        }
      />

      {/* Transaction Detail Modal */}
      <Modal
        open={Boolean(selectedTransaction)}
        onClose={() => setSelectedTransaction(null)}
        title={
          selectedTransaction
            ? `Transaction ${selectedTransaction.transactionNumber}`
            : 'Transaction Details'
        }
        description="Financial ledger details and validated status transitions"
      >
        {selectedTransaction && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
              <div>
                <p className="text-xs text-[#64748B]">Amount</p>
                <p className="text-xl font-semibold text-[#111827] tabular-nums">
                  {formatINR(selectedTransaction.amount)}
                </p>
              </div>
              <StatusBadge
                label={selectedTransaction.status}
                tone={STATUS_TONE[selectedTransaction.status]}
              />
            </div>

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#64748B]">Customer</dt>
                <dd className="font-medium text-[#111827]">
                  {selectedTransaction.customerName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Payment Method</dt>
                <dd className="font-medium text-[#111827]">
                  {selectedTransaction.paymentMethod}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Category</dt>
                <dd className="font-medium text-[#111827]">
                  {selectedTransaction.category}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Transaction Date</dt>
                <dd className="font-medium text-[#111827]">
                  {formatDateDisplay(selectedTransaction.transactionDate)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#64748B]">Description</dt>
                <dd className="mt-0.5 text-[#111827]">
                  {selectedTransaction.description}
                </dd>
              </div>
            </dl>

            <div className="border-t border-[#E5E7EB] pt-4">
              <p className="text-xs font-medium text-[#64748B]">
                Allowed Status Actions
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {selectedTransaction.status === 'Pending' && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      disabled={updatingStatus}
                      onClick={() =>
                        void handleStatusTransition(selectedTransaction, 'Completed')
                      }
                    >
                      Mark Completed
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={updatingStatus}
                      onClick={() =>
                        void handleStatusTransition(selectedTransaction, 'Failed')
                      }
                    >
                      Mark Failed
                    </Button>
                  </>
                )}

                {selectedTransaction.status === 'Completed' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={updatingStatus}
                    onClick={() =>
                      void handleStatusTransition(selectedTransaction, 'Refunded')
                    }
                  >
                    Issue Refund
                  </Button>
                )}

                {selectedTransaction.status === 'Failed' && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={updatingStatus}
                    onClick={() =>
                      void handleStatusTransition(selectedTransaction, 'Pending')
                    }
                  >
                    Retry (Set Pending)
                  </Button>
                )}

                {selectedTransaction.status === 'Refunded' && (
                  <p className="text-xs text-[#64748B]">
                    This transaction is refunded and locked against further edits.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Record New Transaction Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Record Transaction"
        description="Create a new customer transaction linked to an existing account."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {createError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {createError}
            </div>
          )}

          <div>
            <label
              htmlFor="txn-customer"
              className="block text-xs font-medium text-[#111827]"
            >
              Customer
            </label>
            <select
              id="txn-customer"
              required
              value={createForm.customerId}
              onChange={(e) =>
                setCreateForm((prev) => ({ ...prev, customerId: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
            >
              {customerOptions.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} — {customer.company}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="txn-amount"
                className="block text-xs font-medium text-[#111827]"
              >
                Amount (INR)
              </label>
              <input
                id="txn-amount"
                type="number"
                min={1}
                required
                value={createForm.amount}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    amount: Number(e.target.value),
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="txn-method"
                className="block text-xs font-medium text-[#111827]"
              >
                Payment Method
              </label>
              <select
                id="txn-method"
                value={createForm.paymentMethod}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    paymentMethod: e.target.value as PaymentMethod,
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              >
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="NetBanking">NetBanking</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="txn-category"
                className="block text-xs font-medium text-[#111827]"
              >
                Category
              </label>
              <input
                id="txn-category"
                type="text"
                required
                value={createForm.category}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, category: e.target.value }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="txn-status"
                className="block text-xs font-medium text-[#111827]"
              >
                Initial Status
              </label>
              <select
                id="txn-status"
                value={createForm.status}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    status: e.target.value as 'Completed' | 'Pending',
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              >
                <option value="Completed">Completed</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="txn-description"
              className="block text-xs font-medium text-[#111827]"
            >
              Description
            </label>
            <input
              id="txn-description"
              type="text"
              required
              value={createForm.description}
              onChange={(e) =>
                setCreateForm((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="e.g. Annual enterprise renewal invoice"
              className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#E5E7EB] pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCreateOpen(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={creating} className="gap-1.5">
              {creating && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>Record Transaction</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
