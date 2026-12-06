import { ArrowUpRight, Star } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DataTable, type DataTableColumn } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { extractApiErrorMessage, formatINR } from '@/lib/formatters'
import type { WidgetQueryHints } from '@/modules/adaptive-ui/adaptive.types'
import { employeeService } from '@/services/employeeService'
import type {
  EmployeeDepartment,
  EmployeeQueryParams,
  EmployeeRecord,
  EmployeeStatus,
} from '@/types'

const STATUS_TONE: Record<EmployeeStatus, 'success' | 'warning' | 'neutral'> = {
  Active: 'success',
  'On Leave': 'warning',
  Inactive: 'neutral',
}

function mapEmployeeSortField(
  field: string | null,
): EmployeeQueryParams['sortBy'] {
  if (
    field === 'name' ||
    field === 'employeeCode' ||
    field === 'salary' ||
    field === 'joiningDate' ||
    field === 'performanceRating'
  ) {
    return field
  }
  return 'performanceRating'
}

function resolveDepartment(value: unknown): EmployeeDepartment | undefined {
  if (
    value === 'Engineering' ||
    value === 'Sales' ||
    value === 'Operations' ||
    value === 'Finance' ||
    value === 'Customer Success' ||
    value === 'Human Resources'
  ) {
    return value
  }
  return undefined
}

function resolveEmployeeStatus(value: unknown): EmployeeStatus | undefined {
  if (value === 'Active' || value === 'On Leave' || value === 'Inactive') {
    return value
  }
  return undefined
}

type AdaptiveEmployeeTableWidgetProps = {
  queryHints: WidgetQueryHints
  compact?: boolean
}

export function AdaptiveEmployeeTableWidget({
  queryHints,
  compact = false,
}: AdaptiveEmployeeTableWidgetProps) {
  const [employees, setEmployees] = useState<EmployeeRecord[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const limit = queryHints.limit ?? 10
  const sortBy = mapEmployeeSortField(queryHints.sortField)
  const sortOrder = queryHints.sortDirection ?? 'desc'
  const deptFilter = resolveDepartment(queryHints.filters.department)
  const statusFilter = resolveEmployeeStatus(queryHints.filters.status)
  const showDeptBreakdown = queryHints.groupBy.some(
    (g) => g.toLowerCase() === 'department',
  )

  const fetchEmployees = useCallback(async () => {
    try {
      const result = await employeeService.getEmployees({
        page: 1,
        limit: showDeptBreakdown ? 50 : limit,
        search: search.trim() || undefined,
        department: deptFilter,
        status: statusFilter,
        sortBy,
        sortOrder,
      })
      setEmployees(result.items)
      setError(null)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load employee records.'))
    } finally {
      setLoading(false)
    }
  }, [deptFilter, limit, search, showDeptBreakdown, sortBy, sortOrder, statusFilter])

  useEffect(() => {
    let cancelled = false
    employeeService
      .getEmployees({
        page: 1,
        limit: showDeptBreakdown ? 50 : limit,
        search: search.trim() || undefined,
        department: deptFilter,
        status: statusFilter,
        sortBy,
        sortOrder,
      })
      .then((result) => {
        if (cancelled) return
        setEmployees(result.items)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(extractApiErrorMessage(err, 'Unable to load employee records.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [deptFilter, limit, search, showDeptBreakdown, sortBy, sortOrder, statusFilter])

  const departmentSummary = useMemo(() => {
    if (!showDeptBreakdown || employees.length === 0) return []
    const grouped = new Map<string, { count: number; totalRating: number }>()
    for (const emp of employees) {
      const prev = grouped.get(emp.department) ?? { count: 0, totalRating: 0 }
      grouped.set(emp.department, {
        count: prev.count + 1,
        totalRating: prev.totalRating + emp.performanceRating,
      })
    }
    return Array.from(grouped.entries()).map(([department, stats]) => ({
      department,
      count: stats.count,
      avgRating: (stats.totalRating / stats.count).toFixed(2),
    }))
  }, [employees, showDeptBreakdown])

  const displayedRows = useMemo(
    () => (showDeptBreakdown ? employees.slice(0, limit) : employees),
    [employees, limit, showDeptBreakdown],
  )

  const columns: DataTableColumn<EmployeeRecord>[] = [
    {
      key: 'employeeCode',
      header: 'Code',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-[#635BFF]">
          {row.employeeCode}
        </span>
      ),
    },
    {
      key: 'employee',
      header: 'Employee',
      render: (row) => (
        <div>
          <p className="font-medium text-[#111827]">{row.name}</p>
          <p className="text-xs text-[#64748B]">{row.designation}</p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (row) => (
        <span className="rounded-md bg-[#F8FAFC] px-2 py-1 text-xs font-medium text-[#64748B]">
          {row.department}
        </span>
      ),
    },
    {
      key: 'salary',
      header: 'Salary',
      align: 'right',
      render: (row) => (
        <span className="font-medium text-[#111827] tabular-nums">
          {formatINR(row.salary)}
        </span>
      ),
    },
    {
      key: 'performanceRating',
      header: 'Rating',
      align: 'right',
      render: (row) => (
        <span className="inline-flex items-center gap-1 font-semibold text-[#111827] tabular-nums">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
          {row.performanceRating.toFixed(1)}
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
            Employee Performance & Roster
          </h3>
          <p className="text-xs text-[#64748B]">
            Team insights sorted by {sortBy} ({sortOrder})
            {deptFilter ? ` • Department: ${deptFilter}` : ''}
          </p>
        </div>
        <Link
          to="/employees"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#635BFF] hover:underline"
        >
          <span>Manage team</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {departmentSummary.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {departmentSummary.map((dept) => (
            <div
              key={dept.department}
              className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2.5"
            >
              <p className="truncate text-[11px] font-medium text-[#64748B]">
                {dept.department}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#111827]">
                {dept.avgRating} avg
              </p>
              <p className="text-[11px] text-[#64748B]">
                {dept.count} member{dept.count === 1 ? '' : 's'}
              </p>
            </div>
          ))}
        </div>
      )}

      <DataTable
        data={displayedRows}
        columns={columns}
        getRowKey={(row) => row.id}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter displayed employees..."
        loading={loading}
        error={error}
        onRetry={() => {
          setLoading(true)
          void fetchEmployees()
        }}
        compact={compact}
      />
    </div>
  )
}
