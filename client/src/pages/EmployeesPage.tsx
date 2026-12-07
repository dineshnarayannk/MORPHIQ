import { Loader2, Pencil, Plus, RotateCcw, Star, Trash2 } from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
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
import { employeeService } from '@/services/employeeService'
import { useToastStore } from '@/store/toastStore'
import { useWorkspaceStore } from '@/store/workspaceStore'
import type {
  EmployeeDepartment,
  EmployeePayload,
  EmployeeRecord,
  EmployeeStatus,
  PaginationMeta,
} from '@/types'

const STATUS_TONE: Record<EmployeeStatus, 'success' | 'warning' | 'neutral'> = {
  Active: 'success',
  'On Leave': 'warning',
  Inactive: 'neutral',
}

const DEPARTMENT_FILTERS: Array<'All' | EmployeeDepartment> = [
  'All',
  'Engineering',
  'Sales',
  'Customer Success',
  'Finance',
  'Operations',
  'Human Resources',
]

const STATUS_FILTERS: Array<'All' | EmployeeStatus> = [
  'All',
  'Active',
  'On Leave',
  'Inactive',
]

const INITIAL_FORM: EmployeePayload = {
  name: '',
  email: '',
  department: 'Engineering',
  designation: '',
  salary: 1800000,
  joiningDate: new Date().toISOString().slice(0, 10),
  status: 'Active',
  performanceRating: 4.5,
}

export function EmployeesPage() {
  const compactMode = useWorkspaceStore(
    (state) => state.uiPreferences.compactMode,
  )
  const preferredDepartment = useWorkspaceStore(
    (state) => state.preferences?.preferredEmployeeDepartment,
  )
  const addToast = useToastStore((state) => state.addToast)

  const [searchParams, setSearchParams] = useSearchParams()
  const deptParam = searchParams.get('department')
  const statusParam = searchParams.get('status')
  const sortByParam = searchParams.get('sortBy')
  const sortOrderParam = searchParams.get('sortOrder')
  const groupByParam = searchParams.get('groupBy')

  const departmentFilter: 'All' | EmployeeDepartment =
    deptParam === 'All'
      ? 'All'
      : deptParam === 'Engineering' ||
          deptParam === 'Sales' ||
          deptParam === 'Customer Success' ||
          deptParam === 'Finance' ||
          deptParam === 'Operations' ||
          deptParam === 'Human Resources'
        ? deptParam
        : preferredDepartment ?? 'All'
  const statusFilter: 'All' | EmployeeStatus =
    statusParam === 'Active' ||
    statusParam === 'On Leave' ||
    statusParam === 'Inactive'
      ? statusParam
      : 'All'
  const sortBy:
    | 'name'
    | 'employeeCode'
    | 'salary'
    | 'joiningDate'
    | 'performanceRating' =
    sortByParam === 'name' ||
    sortByParam === 'salary' ||
    sortByParam === 'joiningDate' ||
    sortByParam === 'performanceRating'
      ? sortByParam
      : 'employeeCode'
  const sortOrder: 'asc' | 'desc' = sortOrderParam === 'desc' ? 'desc' : 'asc'
  const groupByDepartment = groupByParam === 'department'

  const [employees, setEmployees] = useState<EmployeeRecord[]>([])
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
      } else if (value === 'All' && key !== 'department') {
        next.delete(key)
      } else {
        next.set(key, value)
      }
    }
    setSearchParams(next)
    setPage(1)
  }

  const [formOpen, setFormOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<EmployeeRecord | null>(
    null,
  )
  const [formValues, setFormValues] = useState<EmployeePayload>(INITIAL_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<EmployeeRecord | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [selectedEmployee, setSelectedEmployee] =
    useState<EmployeeRecord | null>(null)

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 250)
    return () => window.clearTimeout(handle)
  }, [searchInput])

  const loadEmployees = useCallback(async () => {
    try {
      const result = await employeeService.getEmployees({
        page,
        limit: groupByDepartment ? 50 : 8,
        search: debouncedSearch || undefined,
        department: departmentFilter === 'All' ? undefined : departmentFilter,
        status: statusFilter === 'All' ? undefined : statusFilter,
        sortBy,
        sortOrder,
      })
      setEmployees(result.items)
      setPagination(result.pagination)
      setError(null)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to fetch employees.'))
    } finally {
      setLoading(false)
    }
  }, [
    debouncedSearch,
    departmentFilter,
    groupByDepartment,
    page,
    sortBy,
    sortOrder,
    statusFilter,
  ])

  useEffect(() => {
    let cancelled = false
    employeeService
      .getEmployees({
        page,
        limit: groupByDepartment ? 50 : 8,
        search: debouncedSearch || undefined,
        department: departmentFilter === 'All' ? undefined : departmentFilter,
        status: statusFilter === 'All' ? undefined : statusFilter,
        sortBy,
        sortOrder,
      })
      .then((result) => {
        if (cancelled) return
        setEmployees(result.items)
        setPagination(result.pagination)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(extractApiErrorMessage(err, 'Failed to fetch employees.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [
    debouncedSearch,
    departmentFilter,
    groupByDepartment,
    page,
    sortBy,
    sortOrder,
    statusFilter,
  ])

  const departmentSummary = useMemo(() => {
    if (!groupByDepartment || employees.length === 0) return []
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
  }, [employees, groupByDepartment])

  const openCreateModal = () => {
    setEditingEmployee(null)
    setFormValues(INITIAL_FORM)
    setFormError(null)
    setFormOpen(true)
  }

  const openEditModal = (employee: EmployeeRecord) => {
    setEditingEmployee(employee)
    setFormValues({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      designation: employee.designation,
      salary: employee.salary,
      joiningDate: employee.joiningDate,
      status: employee.status,
      performanceRating: employee.performanceRating,
    })
    setFormError(null)
    setFormOpen(true)
  }

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setSubmitting(true)
    try {
      if (editingEmployee) {
        await employeeService.updateEmployee(editingEmployee.id, formValues)
        addToast({
          title: 'Employee updated',
          description: `${formValues.name} profile saved.`,
          tone: 'success',
        })
      } else {
        await employeeService.createEmployee(formValues)
        addToast({
          title: 'Employee added',
          description: `${formValues.name} added to ${formValues.department}.`,
          tone: 'success',
        })
        setPage(1)
      }
      setFormOpen(false)
      await loadEmployees()
    } catch (err) {
      setFormError(extractApiErrorMessage(err, 'Unable to save employee.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await employeeService.deleteEmployee(deleteTarget.id)
      addToast({
        title: 'Employee removed',
        description: res.message,
        tone: 'success',
      })
      setDeleteTarget(null)
      await loadEmployees()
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
          <p className="text-xs text-[#64748B]">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Department & Role',
      render: (row) => (
        <div>
          <p className="text-[#111827]">{row.designation}</p>
          <p className="text-xs text-[#64748B]">{row.department}</p>
        </div>
      ),
    },
    {
      key: 'salary',
      header: 'Compensation',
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
      key: 'joiningDate',
      header: 'Joined',
      render: (row) => (
        <span className="text-[#64748B]">
          {formatDateDisplay(row.joiningDate)}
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
    <div className="space-y-6">
      <PageHeader
        title="Employees"
        description="Manage team roster, departmental headcount, compensation, and performance ratings."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(groupByDepartment || departmentFilter !== 'All' || statusFilter !== 'All') && (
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
              <span>Add Employee</span>
            </Button>
          </div>
        }
      />

      {departmentSummary.length > 0 && (
        <section
          aria-label="Department performance breakdown"
          className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs"
        >
          <p className="mb-3 text-xs font-semibold tracking-wide text-[#64748B] uppercase">
            Grouped by Department
          </p>
          <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {departmentSummary.map((dept) => (
              <div
                key={dept.department}
                className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2.5"
              >
                <p className="truncate text-xs font-medium text-[#64748B]">
                  {dept.department}
                </p>
                <p className="mt-1 text-base font-semibold text-[#111827]">
                  {dept.avgRating} avg
                </p>
                <p className="text-[11px] text-[#64748B]">
                  {dept.count} member{dept.count === 1 ? '' : 's'}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <DataTable
        data={employees}
        columns={columns}
        getRowKey={(row) => row.id}
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Search by name or employee code..."
        loading={loading}
        error={error}
        onRetry={() => void loadEmployees()}
        onRowClick={(employee) => setSelectedEmployee(employee)}
        compact={compactMode}
        toolbarActions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by department"
              value={departmentFilter}
              onChange={(e) =>
                updateFilterParams({ department: e.target.value })
              }
              className="h-8 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-2.5 text-xs font-medium text-[#111827] focus:border-[#635BFF] focus:outline-none"
            >
              {DEPARTMENT_FILTERS.map((dept) => (
                <option key={dept} value={dept}>
                  Dept: {dept}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by employee status"
              value={statusFilter}
              onChange={(e) => updateFilterParams({ status: e.target.value })}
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

      {/* Employee Details Card Modal */}
      <Modal
        open={Boolean(selectedEmployee)}
        onClose={() => setSelectedEmployee(null)}
        title={selectedEmployee?.name ?? 'Employee Details'}
        description={
          selectedEmployee
            ? `${selectedEmployee.designation} • ${selectedEmployee.department}`
            : undefined
        }
      >
        {selectedEmployee && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#635BFF]/10 text-sm font-bold text-[#635BFF]">
                  {selectedEmployee.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase() ?? '')
                    .join('')}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#111827]">
                    {selectedEmployee.name}
                  </p>
                  <p className="font-mono text-xs text-[#635BFF]">
                    {selectedEmployee.employeeCode}
                  </p>
                </div>
              </div>
              <StatusBadge
                label={selectedEmployee.status}
                tone={STATUS_TONE[selectedEmployee.status]}
              />
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5 sm:col-span-2">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Email Address
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {selectedEmployee.email}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Department
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {selectedEmployee.department}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Designation
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {selectedEmployee.designation}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Annual Compensation
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#111827] tabular-nums">
                  {formatINR(selectedEmployee.salary)}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Performance Rating
                </dt>
                <dd className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827] tabular-nums">
                  <Star
                    className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                    aria-hidden="true"
                  />
                  <span>{selectedEmployee.performanceRating.toFixed(1)} / 5.0</span>
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Joining Date
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {formatDateDisplay(selectedEmployee.joiningDate)}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Record ID
                </dt>
                <dd className="mt-1 truncate font-mono text-xs text-[#64748B]">
                  {selectedEmployee.id}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const target = selectedEmployee
                  setSelectedEmployee(null)
                  setDeleteTarget(target)
                }}
                className="gap-1.5 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Offboard Employee</span>
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedEmployee(null)}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const target = selectedEmployee
                    setSelectedEmployee(null)
                    openEditModal(target)
                  }}
                  className="gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Update Profile</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Employee Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingEmployee ? 'Update Employee Profile' : 'Add Employee'}
        description={
          editingEmployee
            ? `Update profile for ${editingEmployee.name} (${editingEmployee.employeeCode}).`
            : 'Onboard a new team member into the MORPHIQ directory.'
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
                htmlFor="emp-name"
                className="block text-xs font-medium text-[#111827]"
              >
                Full Name
              </label>
              <input
                id="emp-name"
                type="text"
                required
                value={formValues.name}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. Siddharth Nair"
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="emp-email"
                className="block text-xs font-medium text-[#111827]"
              >
                Work Email
              </label>
              <input
                id="emp-email"
                type="email"
                required
                value={formValues.email}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="siddharth@morphiq.in"
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="emp-dept"
                className="block text-xs font-medium text-[#111827]"
              >
                Department
              </label>
              <select
                id="emp-dept"
                value={formValues.department}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    department: e.target.value as EmployeeDepartment,
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              >
                <option value="Engineering">Engineering</option>
                <option value="Sales">Sales</option>
                <option value="Customer Success">Customer Success</option>
                <option value="Finance">Finance</option>
                <option value="Operations">Operations</option>
                <option value="Human Resources">Human Resources</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="emp-designation"
                className="block text-xs font-medium text-[#111827]"
              >
                Designation
              </label>
              <input
                id="emp-designation"
                type="text"
                required
                value={formValues.designation}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    designation: e.target.value,
                  }))
                }
                placeholder="Senior Engineer"
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="emp-salary"
                className="block text-xs font-medium text-[#111827]"
              >
                Annual Salary (INR)
              </label>
              <input
                id="emp-salary"
                type="number"
                min={100000}
                required
                value={formValues.salary}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    salary: Number(e.target.value),
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="emp-joining"
                className="block text-xs font-medium text-[#111827]"
              >
                Joining Date
              </label>
              <input
                id="emp-joining"
                type="date"
                required
                value={formValues.joiningDate}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    joiningDate: e.target.value,
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="emp-rating"
                className="block text-xs font-medium text-[#111827]"
              >
                Performance Rating (1.0 – 5.0)
              </label>
              <input
                id="emp-rating"
                type="number"
                min={1}
                max={5}
                step={0.1}
                required
                value={formValues.performanceRating}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    performanceRating: Number(e.target.value),
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="emp-status"
                className="block text-xs font-medium text-[#111827]"
              >
                Status
              </label>
              <select
                id="emp-status"
                value={formValues.status}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    status: e.target.value as EmployeeStatus,
                  }))
                }
                className="mt-1 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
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
              <span>{editingEmployee ? 'Save Changes' : 'Add Employee'}</span>
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        loading={deleting}
        title="Offboard Employee"
        description={
          deleteTarget
            ? `Are you sure you want to permanently remove ${deleteTarget.name} (${deleteTarget.employeeCode}) from the employee directory?`
            : ''
        }
        confirmLabel="Confirm Offboard"
      />
    </div>
  )
}
