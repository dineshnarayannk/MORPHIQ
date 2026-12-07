import { Loader2, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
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
import { useToastStore } from '@/store/toastStore'
import { useWorkspaceStore } from '@/store/workspaceStore'
import type {
  CustomerPayload,
  CustomerRecord,
  CustomerSegment,
  CustomerStatus,
  PaginationMeta,
} from '@/types'

const SEGMENT_FILTERS: Array<'All' | CustomerSegment> = [
  'All',
  'Enterprise',
  'Business',
  'Individual',
]

const STATUS_FILTERS: Array<'All' | CustomerStatus> = [
  'All',
  'Active',
  'Inactive',
]

const INITIAL_FORM: CustomerPayload = {
  name: '',
  email: '',
  phone: '',
  company: '',
  location: '',
  customerSegment: 'Business',
  status: 'Active',
}

export function CustomersPage() {
  const compactMode = useWorkspaceStore(
    (state) => state.uiPreferences.compactMode,
  )
  const preferredCustomerSort = useWorkspaceStore(
    (state) => state.preferences?.preferredCustomerSort,
  )
  const addToast = useToastStore((state) => state.addToast)

  const [searchParams, setSearchParams] = useSearchParams()
  const segmentParam = searchParams.get('customerSegment')
  const statusParam = searchParams.get('status')
  const sortByParam = searchParams.get('sortBy')
  const sortOrderParam = searchParams.get('sortOrder')
  const limitParam = Number(searchParams.get('limit'))

  const segmentFilter: 'All' | CustomerSegment =
    segmentParam === 'Enterprise' ||
    segmentParam === 'Business' ||
    segmentParam === 'Individual'
      ? segmentParam
      : 'All'
  const statusFilter: 'All' | CustomerStatus =
    statusParam === 'Active' || statusParam === 'Inactive'
      ? statusParam
      : 'All'
  const sortBy: 'name' | 'company' | 'totalSpent' | 'createdAt' =
    sortByParam === 'name' ||
    sortByParam === 'company' ||
    sortByParam === 'totalSpent' ||
    sortByParam === 'createdAt'
      ? sortByParam
      : preferredCustomerSort ?? 'createdAt'
  const sortOrder: 'asc' | 'desc' = sortOrderParam === 'asc' ? 'asc' : 'desc'
  const limit =
    Number.isFinite(limitParam) && limitParam >= 1 && limitParam <= 100
      ? Math.floor(limitParam)
      : 8

  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit,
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
      if (value === null || value === 'All' || value === '') {
        next.delete(key)
      } else {
        next.set(key, value)
      }
    }
    setSearchParams(next)
    setPage(1)
  }

  const [formOpen, setFormOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(
    null,
  )
  const [formValues, setFormValues] = useState<CustomerPayload>(INITIAL_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<CustomerRecord | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerRecord | null>(null)

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 250)
    return () => window.clearTimeout(handle)
  }, [searchInput])

  const loadCustomers = useCallback(async () => {
    try {
      const result = await customerService.getCustomers({
        page,
        limit,
        search: debouncedSearch || undefined,
        customerSegment: segmentFilter === 'All' ? undefined : segmentFilter,
        status: statusFilter === 'All' ? undefined : statusFilter,
        sortBy,
        sortOrder,
      })
      setCustomers(result.items)
      setPagination(result.pagination)
      setError(null)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to fetch customers.'))
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, limit, page, segmentFilter, sortBy, sortOrder, statusFilter])

  useEffect(() => {
    let cancelled = false
    customerService
      .getCustomers({
        page,
        limit,
        search: debouncedSearch || undefined,
        customerSegment: segmentFilter === 'All' ? undefined : segmentFilter,
        status: statusFilter === 'All' ? undefined : statusFilter,
        sortBy,
        sortOrder,
      })
      .then((result) => {
        if (cancelled) return
        setCustomers(result.items)
        setPagination(result.pagination)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(extractApiErrorMessage(err, 'Failed to fetch customers.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [debouncedSearch, limit, page, segmentFilter, sortBy, sortOrder, statusFilter])

  const openCreateModal = () => {
    setEditingCustomer(null)
    setFormValues(INITIAL_FORM)
    setFormError(null)
    setFormOpen(true)
  }

  const openEditModal = (customer: CustomerRecord) => {
    setEditingCustomer(customer)
    setFormValues({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      company: customer.company,
      location: customer.location,
      customerSegment: customer.customerSegment,
      status: customer.status,
    })
    setFormError(null)
    setFormOpen(true)
  }

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setSubmitting(true)

    try {
      if (editingCustomer) {
        await customerService.updateCustomer(editingCustomer.id, formValues)
        addToast({
          title: 'Customer updated',
          description: `${formValues.name} has been updated.`,
          tone: 'success',
        })
      } else {
        await customerService.createCustomer(formValues)
        addToast({
          title: 'Customer created',
          description: `${formValues.name} was added to your directory.`,
          tone: 'success',
        })
        setPage(1)
      }
      setFormOpen(false)
      await loadCustomers()
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Unable to save customer.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const response = await customerService.deleteCustomer(deleteTarget.id)
      addToast({
        title: 'Customer removed',
        description: response.message,
        tone: 'success',
      })
      setDeleteTarget(null)
      await loadCustomers()
    } catch (err) {
      addToast({
        title: 'Delete failed',
        description: extractApiErrorMessage(err),
        tone: 'error',
      })
    } finally {
      setDeleting(false)
    }
  }

  const columns: DataTableColumn<CustomerRecord>[] = [
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => (
        <div>
          <p className="font-medium text-[#111827]">{row.name}</p>
          <p className="text-xs text-[#64748B]">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'company',
      header: 'Company & City',
      render: (row) => (
        <div>
          <p className="text-[#111827]">{row.company}</p>
          <p className="text-xs text-[#64748B]">{row.location}</p>
        </div>
      ),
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
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Manage customer accounts, segments, and lifetime revenue."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(sortBy !== 'createdAt' || limit !== 8 || segmentFilter !== 'All' || statusFilter !== 'All') && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchInput('')
                  setDebouncedSearch('')
                  setSearchParams(new URLSearchParams())
                  setPage(1)
                }}
                className="gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset View</span>
              </Button>
            )}
            <Button type="button" onClick={openCreateModal} className="gap-1.5">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Customer</span>
            </Button>
          </div>
        }
      />

      {(sortBy !== 'createdAt' || limit !== 8) && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#635BFF]/20 bg-[#635BFF]/[0.04] px-4 py-2.5 text-xs text-[#111827]">
          <span className="font-semibold text-[#635BFF]">Active Workflow View:</span>
          <span>
            Sorted by <strong>{sortBy}</strong> ({sortOrder}), showing{' '}
            <strong>{limit}</strong> per page
          </span>
        </div>
      )}

      <DataTable
        data={customers}
        columns={columns}
        getRowKey={(row) => row.id}
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search by name, company, or email..."
        loading={loading}
        error={error}
        onRetry={() => void loadCustomers()}
        onRowClick={(customer) => setSelectedCustomer(customer)}
        compact={compactMode}
        toolbarActions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {SEGMENT_FILTERS.map((segment) => (
                <button
                  key={segment}
                  type="button"
                  onClick={() => updateFilterParams({ customerSegment: segment })}
                  className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    segmentFilter === segment
                      ? 'bg-[#635BFF] text-white'
                      : 'bg-[#F8FAFC] text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827]'
                  }`}
                >
                  {segment}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by customer status"
              value={statusFilter}
              onChange={(event) =>
                updateFilterParams({ status: event.target.value })
              }
              className="h-8 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-2.5 text-xs font-medium text-[#111827] focus:border-[#635BFF] focus:outline-none"
            >
              {STATUS_FILTERS.map((status) => (
                <option key={status} value={status}>
                  Status: {status}
                </option>
              ))}
            </select>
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

      {/* Customer Details Card Modal */}
      <Modal
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer?.name ?? 'Customer Details'}
        description={
          selectedCustomer
            ? `${selectedCustomer.company} • ${selectedCustomer.location}`
            : undefined
        }
      >
        {selectedCustomer && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#635BFF]/10 text-sm font-bold text-[#635BFF]">
                  {selectedCustomer.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase() ?? '')
                    .join('')}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#111827]">
                    {selectedCustomer.name}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {selectedCustomer.company}
                  </p>
                </div>
              </div>
              <StatusBadge
                label={selectedCustomer.status}
                tone={selectedCustomer.status === 'Active' ? 'success' : 'neutral'}
              />
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Email Address
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {selectedCustomer.email}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Phone Number
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {selectedCustomer.phone}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Company
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {selectedCustomer.company}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Location
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {selectedCustomer.location}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Customer Segment
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {selectedCustomer.customerSegment}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Total Spent
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#111827] tabular-nums">
                  {formatINR(selectedCustomer.totalSpent)}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Joined Date
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {formatDateDisplay(selectedCustomer.createdAt)}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Record ID
                </dt>
                <dd className="mt-1 truncate font-mono text-xs text-[#64748B]">
                  {selectedCustomer.id}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const target = selectedCustomer
                  setSelectedCustomer(null)
                  setDeleteTarget(target)
                }}
                className="gap-1.5 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove Account</span>
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedCustomer(null)}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const target = selectedCustomer
                    setSelectedCustomer(null)
                    openEditModal(target)
                  }}
                  className="gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Update Account</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Customer Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCustomer ? 'Update Customer Account' : 'Add New Customer'}
        description={
          editingCustomer
            ? `Update account details for ${editingCustomer.name}.`
            : 'Create a new business or individual customer record.'
        }
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cust-name"
                className="block text-xs font-medium text-[#111827]"
              >
                Full Name
              </label>
              <input
                id="cust-name"
                type="text"
                required
                value={formValues.name}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. Aarav Nair"
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cust-email"
                className="block text-xs font-medium text-[#111827]"
              >
                Email
              </label>
              <input
                id="cust-email"
                type="email"
                required
                value={formValues.email}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="aarav@company.in"
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cust-phone"
                className="block text-xs font-medium text-[#111827]"
              >
                Phone
              </label>
              <input
                id="cust-phone"
                type="text"
                required
                value={formValues.phone}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="+91 98450 12345"
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cust-location"
                className="block text-xs font-medium text-[#111827]"
              >
                Location
              </label>
              <input
                id="cust-location"
                type="text"
                required
                value={formValues.location}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, location: e.target.value }))
                }
                placeholder="Bengaluru"
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="cust-company"
              className="block text-xs font-medium text-[#111827]"
            >
              Company
            </label>
            <input
              id="cust-company"
              type="text"
              required
              value={formValues.company}
              onChange={(e) =>
                setFormValues((prev) => ({ ...prev, company: e.target.value }))
              }
              placeholder="Acme Solutions Pvt Ltd"
              className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cust-segment"
                className="block text-xs font-medium text-[#111827]"
              >
                Customer Segment
              </label>
              <select
                id="cust-segment"
                value={formValues.customerSegment}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    customerSegment: e.target.value as CustomerSegment,
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              >
                <option value="Enterprise">Enterprise</option>
                <option value="Business">Business</option>
                <option value="Individual">Individual</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="cust-status"
                className="block text-xs font-medium text-[#111827]"
              >
                Status
              </label>
              <select
                id="cust-status"
                value={formValues.status}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    status: e.target.value as CustomerStatus,
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#E5E7EB] pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFormOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting} className="gap-1.5">
              {submitting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>{editingCustomer ? 'Save Changes' : 'Create Customer'}</span>
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        loading={deleting}
        title="Remove Customer Account"
        description={
          deleteTarget
            ? `Are you sure you want to permanently remove ${deleteTarget.name} (${deleteTarget.company})? Any linked transactions will also be removed to preserve record integrity.`
            : ''
        }
        confirmLabel="Confirm Removal"
      />
    </div>
  )
}
