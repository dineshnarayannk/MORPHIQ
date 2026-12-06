import {
  AlertCircle,
  Calendar,
  Eye,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  User,
} from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { Modal } from '@/components/common/Modal'
import { PageHeader } from '@/components/common/PageHeader'
import { PaginationControls } from '@/components/common/PaginationControls'
import { Skeleton } from '@/components/common/Skeleton'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  extractApiErrorMessage,
  formatDateTimeDisplay,
  formatINR,
} from '@/lib/formatters'
import { reportService } from '@/services/reportService'
import { useToastStore } from '@/store/toastStore'
import type {
  CreateReportPayload,
  PaginationMeta,
  ReportCategory,
  ReportFormat,
  ReportItem,
} from '@/types'

const CATEGORY_FILTERS: Array<'All' | ReportCategory> = [
  'All',
  'Financial',
  'Customer',
  'Operations',
  'Workforce',
]

export function ReportsPage() {
  const addToast = useToastStore((state) => state.addToast)
  const [searchParams, setSearchParams] = useSearchParams()
  const categoryParam = searchParams.get('category')
  const createdIdParam = searchParams.get('createdId')

  const categoryFilter: 'All' | ReportCategory =
    categoryParam === 'Financial' ||
    categoryParam === 'Customer' ||
    categoryParam === 'Operations' ||
    categoryParam === 'Workforce'
      ? categoryParam
      : 'All'

  const setCategoryFilter = (nextCategory: 'All' | ReportCategory) => {
    const next = new URLSearchParams(searchParams)
    next.delete('createdId')
    if (nextCategory === 'All') {
      next.delete('category')
    } else {
      next.set('category', nextCategory)
    }
    setSearchParams(next)
    setPage(1)
  }

  const [reports, setReports] = useState<ReportItem[]>([])
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 6,
    total: 0,
    totalPages: 1,
  })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState<CreateReportPayload>({
    category: 'Financial',
    format: 'PDF',
    title: '',
    generatedBy: 'Dinesh Narayan',
  })
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const loadReports = useCallback(async () => {
    try {
      const result = await reportService.getReports({
        page,
        limit: 6,
        category: categoryFilter === 'All' ? undefined : categoryFilter,
        sortOrder: 'desc',
      })
      setReports(result.items)
      setPagination(result.pagination)
      setError(null)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to fetch reports.'))
    } finally {
      setLoading(false)
    }
  }, [categoryFilter, page])

  useEffect(() => {
    let cancelled = false
    reportService
      .getReports({
        page,
        limit: 6,
        category: categoryFilter === 'All' ? undefined : categoryFilter,
        sortOrder: 'desc',
      })
      .then((result) => {
        if (cancelled) return
        setReports(result.items)
        setPagination(result.pagination)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(extractApiErrorMessage(err, 'Failed to fetch reports.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [categoryFilter, page])

  const handleGenerateReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setCreateError(null)
    setCreating(true)
    try {
      const created = await reportService.createReport({
        category: createForm.category,
        format: createForm.format,
        title: createForm.title?.trim() ? createForm.title.trim() : undefined,
        generatedBy: createForm.generatedBy?.trim()
          ? createForm.generatedBy.trim()
          : undefined,
      })
      addToast({
        title: 'Report generated',
        description: `${created.title} (${created.format}) is ready.`,
        tone: 'success',
      })
      setCreateOpen(false)
      setCreateForm((prev) => ({ ...prev, title: '' }))
      setPage(1)
      await loadReports()
    } catch (err) {
      setCreateError(extractApiErrorMessage(err, 'Unable to generate report.'))
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Structured business summaries compiled directly from live workspace records."
        actions={
          <Button
            type="button"
            onClick={() => {
              setCreateError(null)
              setCreateOpen(true)
            }}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Generate Report</span>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORY_FILTERS.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => {
              setCategoryFilter(category)
              setPage(1)
            }}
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

      {error ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadReports()}
            className="gap-1.5 border-rose-200 bg-white text-rose-700"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          title="No reports in this category"
          description="Generate a structured report or select another category filter."
          icon={FileText}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {reports.map((report) => (
              <article
                key={report.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-5 shadow-xs transition-all duration-150 hover:border-[#D1D5DB] hover:shadow-sm ${
                  createdIdParam === report.id
                    ? 'border-[#635BFF]/40 ring-1 ring-[#635BFF]/20'
                    : 'border-[#E5E7EB]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="text-[11px] font-medium tracking-wide text-[#64748B] uppercase">
                          {report.category} • {report.format}
                        </span>
                        <h2 className="text-base font-semibold text-[#111827]">
                          {report.title}
                        </h2>
                      </div>
                    </div>
                    <StatusBadge
                      label={report.status}
                      tone={report.status === 'Ready' ? 'success' : 'neutral'}
                    />
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
                    {report.description}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-3.5">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                      {report.generatedBy}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDateTimeDisplay(report.generatedAt)}
                    </span>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedReport(report)}
                    className="gap-1.5"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Inspect</span>
                  </Button>
                </div>
              </article>
            ))}
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white shadow-xs">
            <PaginationControls
              pagination={pagination}
              onPageChange={setPage}
              disabled={loading}
            />
          </div>
        </div>
      )}

      {/* Inspect Report Modal */}
      <Modal
        open={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title={selectedReport?.title ?? 'Report Details'}
        description={
          selectedReport
            ? `${selectedReport.category} Report • ${selectedReport.format}`
            : undefined
        }
      >
        {selectedReport && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#64748B]">
                Generated {formatDateTimeDisplay(selectedReport.generatedAt)} by{' '}
                <strong className="text-[#111827]">
                  {selectedReport.generatedBy}
                </strong>
              </span>
              <StatusBadge
                label={selectedReport.status}
                tone={selectedReport.status === 'Ready' ? 'success' : 'neutral'}
              />
            </div>

            <p className="text-sm leading-relaxed text-[#111827]">
              {selectedReport.description}
            </p>

            {selectedReport.metricsSnapshot && (
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
                <p className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">
                  Business Data Snapshot
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#64748B]">Completed Revenue</dt>
                    <dd className="font-semibold text-[#111827]">
                      {formatINR(selectedReport.metricsSnapshot.totalRevenue)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B]">Total Customers</dt>
                    <dd className="font-semibold text-[#111827]">
                      {selectedReport.metricsSnapshot.totalCustomers}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B]">Total Transactions</dt>
                    <dd className="font-semibold text-[#111827]">
                      {selectedReport.metricsSnapshot.totalTransactions}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B]">Active Employees</dt>
                    <dd className="font-semibold text-[#111827]">
                      {selectedReport.metricsSnapshot.activeEmployees}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Generate Report Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Generate Structured Report"
        description="Compile a structured report record from current business metrics."
      >
        <form onSubmit={handleGenerateReport} className="space-y-4">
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
              htmlFor="rep-title"
              className="block text-xs font-medium text-[#111827]"
            >
              Custom Title (optional)
            </label>
            <input
              id="rep-title"
              type="text"
              value={createForm.title}
              onChange={(e) =>
                setCreateForm((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Leave blank to use standard category title"
              className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rep-category"
                className="block text-xs font-medium text-[#111827]"
              >
                Category
              </label>
              <select
                id="rep-category"
                value={createForm.category}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    category: e.target.value as ReportCategory,
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              >
                <option value="Financial">Financial</option>
                <option value="Customer">Customer</option>
                <option value="Operations">Operations</option>
                <option value="Workforce">Workforce</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="rep-format"
                className="block text-xs font-medium text-[#111827]"
              >
                Format
              </label>
              <select
                id="rep-format"
                value={createForm.format}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    format: e.target.value as ReportFormat,
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              >
                <option value="PDF">PDF</option>
                <option value="CSV">CSV</option>
                <option value="XLSX">XLSX</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="rep-author"
              className="block text-xs font-medium text-[#111827]"
            >
              Generated By
            </label>
            <input
              id="rep-author"
              type="text"
              value={createForm.generatedBy}
              onChange={(e) =>
                setCreateForm((prev) => ({
                  ...prev,
                  generatedBy: e.target.value,
                }))
              }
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
              <span>Generate Report</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
