import { ArrowUpRight, Calendar, FileText, User } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { Skeleton } from '@/components/common/Skeleton'
import { StatusBadge } from '@/components/common/StatusBadge'
import { extractApiErrorMessage, formatDateTimeDisplay } from '@/lib/formatters'
import type { WidgetQueryHints } from '@/modules/adaptive-ui/adaptive.types'
import { reportService } from '@/services/reportService'
import type { ReportCategory, ReportItem } from '@/types'

function resolveCategory(value: unknown): ReportCategory | undefined {
  if (
    value === 'Financial' ||
    value === 'Customer' ||
    value === 'Operations' ||
    value === 'Workforce'
  ) {
    return value
  }
  return undefined
}

type AdaptiveReportSummaryWidgetProps = {
  queryHints: WidgetQueryHints
}

export function AdaptiveReportSummaryWidget({
  queryHints,
}: AdaptiveReportSummaryWidgetProps) {
  const [reports, setReports] = useState<ReportItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const limit = queryHints.limit ?? 4
  const category = resolveCategory(queryHints.filters.category)

  const fetchReports = useCallback(async () => {
    try {
      const result = await reportService.getReports({
        page: 1,
        limit,
        category,
        sortOrder: 'desc',
      })
      setReports(result.items)
      setError(null)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load reports summary.'))
    } finally {
      setLoading(false)
    }
  }, [category, limit])

  useEffect(() => {
    let cancelled = false
    reportService
      .getReports({
        page: 1,
        limit,
        category,
        sortOrder: 'desc',
      })
      .then((result) => {
        if (cancelled) return
        setReports(result.items)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(extractApiErrorMessage(err, 'Unable to load reports summary.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [category, limit])

  return (
    <div className="flex h-full flex-col rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            Business Reports
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Structured business summaries ready for review or export
          </p>
        </div>
        <Link
          to="/reports"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#635BFF] hover:underline"
        >
          <span>Open Reports</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {error ? (
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
          <p className="text-sm text-rose-600">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              void fetchReports()
            }}
            className="cursor-pointer text-xs font-medium text-[#635BFF] hover:underline"
          >
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          title="No reports found"
          description="Generate a structured report from the Reports page."
          icon={FileText}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {reports.map((report) => (
            <article
              key={report.id}
              className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-[#F8FAFC]/60 p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#64748B] uppercase">
                    {report.category} • {report.format}
                  </span>
                  <StatusBadge
                    label={report.status}
                    tone={report.status === 'Ready' ? 'success' : 'neutral'}
                  />
                </div>
                <h4 className="mt-1.5 text-sm font-semibold text-[#111827]">
                  {report.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  {report.description}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#E5E7EB] pt-2.5 text-[11px] text-[#64748B]">
                <span className="inline-flex items-center gap-1">
                  <User className="h-3 w-3" aria-hidden="true" />
                  {report.generatedBy}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  {formatDateTimeDisplay(report.generatedAt)}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
