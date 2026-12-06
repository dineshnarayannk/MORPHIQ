import {
  INITIAL_CUSTOMERS,
  INITIAL_EMPLOYEES,
  INITIAL_REPORTS,
  INITIAL_TRANSACTIONS,
} from '../data/seedData'
import type { Customer } from '../models/customer'
import type { Employee } from '../models/employee'
import type { Report } from '../models/report'
import type { Transaction } from '../models/transaction'
import type { PreferenceRepository } from '../modules/preferences/preference.repository'
import {
  buildDefaultWorkspacePreferences,
  type AdaptationFeedbackRecord,
  type RegisteredWidgetId,
  type SavedDashboardConfig,
  type WorkspacePreferences,
} from '../modules/preferences/preference.types'
import type { CustomerRepository } from '../repositories/customer.repository'
import type { EmployeeRepository } from '../repositories/employee.repository'
import type { ReportRepository } from '../repositories/report.repository'
import type { TransactionRepository } from '../repositories/transaction.repository'
import { AppError } from '../utils/appError'
import { paginateAndSort } from '../utils/pagination'

export function createMockRepositories() {
  let customers: Customer[] = []
  let transactions: Transaction[] = []
  let employees: Employee[] = []
  let reports: Report[] = []
  const preferencesMap = new Map<string, WorkspacePreferences>()
  const savedDashboardsMap = new Map<string, SavedDashboardConfig>()
  const feedbackRecords: AdaptationFeedbackRecord[] = []

  let custSeq = 22
  let txnSeq = 36
  let txnNumSeq = 4836
  let empSeq = 18
  let empCodeSeq = 1018
  let repSeq = 8
  let fbSeq = 0

  function reset() {
    customers = INITIAL_CUSTOMERS.map((item) => ({ ...item }))
    transactions = INITIAL_TRANSACTIONS.map((item) => ({ ...item }))
    employees = INITIAL_EMPLOYEES.map((item) => ({ ...item }))
    reports = INITIAL_REPORTS.map((item) => ({ ...item }))
    preferencesMap.clear()
    savedDashboardsMap.clear()
    feedbackRecords.length = 0
    custSeq = INITIAL_CUSTOMERS.length
    txnSeq = INITIAL_TRANSACTIONS.length
    txnNumSeq = 4836
    empSeq = INITIAL_EMPLOYEES.length
    empCodeSeq = 1018
    repSeq = INITIAL_REPORTS.length
    fbSeq = 0
  }

  reset()

  const customerRepo: CustomerRepository = {
    async findAll(query) {
      const searchLower = query.search?.toLowerCase()
      const filtered = customers.filter((customer) => {
        if (query.status && customer.status !== query.status) return false
        if (
          query.customerSegment &&
          customer.customerSegment !== query.customerSegment
        ) {
          return false
        }
        if (searchLower) {
          const matches =
            customer.name.toLowerCase().includes(searchLower) ||
            customer.email.toLowerCase().includes(searchLower) ||
            customer.company.toLowerCase().includes(searchLower)
          if (!matches) return false
        }
        return true
      })

      const comparator = (a: Customer, b: Customer): number => {
        switch (query.sortBy) {
          case 'name':
            return a.name.localeCompare(b.name)
          case 'company':
            return a.company.localeCompare(b.company)
          case 'totalSpent':
            return a.totalSpent - b.totalSpent
          case 'createdAt':
          default:
            return a.createdAt.localeCompare(b.createdAt)
        }
      }

      return paginateAndSort(
        filtered,
        query.page,
        query.limit,
        comparator,
        query.sortOrder,
      )
    },

    async findAllRaw() {
      return [...customers]
    },

    async findById(id) {
      return customers.find((c) => c.id === id) ?? null
    },

    async findByEmail(email) {
      const lower = email.toLowerCase()
      return customers.find((c) => c.email.toLowerCase() === lower) ?? null
    },

    async create(input) {
      custSeq += 1
      const newCustomer: Customer = {
        id: `cust-${String(custSeq).padStart(2, '0')}`,
        name: input.name,
        email: input.email,
        phone: input.phone,
        company: input.company,
        location: input.location,
        customerSegment: input.customerSegment,
        status: input.status ?? 'Active',
        totalSpent: 0,
        createdAt: new Date().toISOString().slice(0, 10),
      }
      customers.unshift(newCustomer)
      return newCustomer
    },

    async update(id, input) {
      const idx = customers.findIndex((c) => c.id === id)
      if (idx === -1) return null
      const existing = customers[idx]
      const updated: Customer = { ...existing, ...input }
      customers[idx] = updated
      if (input.name && input.name !== existing.name) {
        for (const txn of transactions) {
          if (txn.customerId === id) {
            txn.customerName = input.name
          }
        }
      }
      return updated
    },

    async adjustTotalSpent(id, delta) {
      const cust = customers.find((c) => c.id === id)
      if (!cust) return
      cust.totalSpent = Math.max(0, cust.totalSpent + delta)
    },

    async delete(id) {
      const idx = customers.findIndex((c) => c.id === id)
      if (idx === -1) return null
      const [deleted] = customers.splice(idx, 1)
      const before = transactions.length
      transactions = transactions.filter((txn) => txn.customerId !== id)
      return { deleted, removedTransactions: before - transactions.length }
    },
  }

  const transactionRepo: TransactionRepository = {
    async findAll(query) {
      const searchLower = query.search?.toLowerCase()
      const categoryLower = query.category?.toLowerCase()

      const filtered = transactions.filter((txn) => {
        if (query.status && txn.status !== query.status) return false
        if (query.paymentMethod && txn.paymentMethod !== query.paymentMethod) {
          return false
        }
        if (categoryLower && !txn.category.toLowerCase().includes(categoryLower)) {
          return false
        }
        if (query.startDate && txn.transactionDate < query.startDate) {
          return false
        }
        if (query.endDate && txn.transactionDate > query.endDate) {
          return false
        }
        if (searchLower) {
          const matches =
            txn.transactionNumber.toLowerCase().includes(searchLower) ||
            txn.customerName.toLowerCase().includes(searchLower) ||
            txn.description.toLowerCase().includes(searchLower)
          if (!matches) return false
        }
        return true
      })

      const comparator = (a: Transaction, b: Transaction): number => {
        switch (query.sortBy) {
          case 'amount':
            return a.amount - b.amount
          case 'transactionNumber':
            return a.transactionNumber.localeCompare(b.transactionNumber)
          case 'customerName':
            return a.customerName.localeCompare(b.customerName)
          case 'transactionDate':
          default:
            return a.transactionDate.localeCompare(b.transactionDate)
        }
      }

      return paginateAndSort(
        filtered,
        query.page,
        query.limit,
        comparator,
        query.sortOrder,
      )
    },

    async findAllRaw() {
      return [...transactions]
    },

    async findById(id) {
      return transactions.find((t) => t.id === id) ?? null
    },

    async create(input) {
      return this.createAtomic(input)
    },

    async createAtomic(input) {
      const customer = await customerRepo.findById(input.customerId)
      if (!customer) {
        throw new AppError(404, 'Referenced customer not found')
      }

      txnSeq += 1
      txnNumSeq += 1
      const created: Transaction = {
        id: `txn-${String(txnSeq).padStart(2, '0')}`,
        transactionNumber: `TXN-${txnNumSeq}`,
        customerId: customer.id,
        customerName: customer.name,
        amount: input.amount,
        paymentMethod: input.paymentMethod,
        category: input.category,
        status: input.status ?? 'Pending',
        transactionDate:
          input.transactionDate ?? new Date().toISOString().slice(0, 10),
        description: input.description,
      }
      transactions.unshift(created)

      if (created.status === 'Completed') {
        await customerRepo.adjustTotalSpent(customer.id, created.amount)
      }

      return created
    },

    async update(id, input) {
      const idx = transactions.findIndex((t) => t.id === id)
      if (idx === -1) return null
      transactions[idx] = { ...transactions[idx], ...input }
      return transactions[idx]
    },

    async updateAtomic(id, input, allowedTransitions) {
      const idx = transactions.findIndex((t) => t.id === id)
      if (idx === -1) {
        throw new AppError(404, 'Transaction not found')
      }

      const existing = transactions[idx]
      if (existing.status === 'Refunded') {
        throw new AppError(
          400,
          'Refunded transactions are finalized and cannot be modified',
        )
      }

      if (existing.status === 'Completed') {
        const touchesFinancialFields =
          (input.amount !== undefined && input.amount !== existing.amount) ||
          (input.paymentMethod !== undefined &&
            input.paymentMethod !== existing.paymentMethod) ||
          (input.category !== undefined && input.category !== existing.category) ||
          (input.transactionDate !== undefined &&
            input.transactionDate !== existing.transactionDate)

        if (touchesFinancialFields) {
          throw new AppError(
            400,
            'Completed financial transactions cannot have amount, payment method, category, or date modified',
          )
        }
      }

      if (input.status && input.status !== existing.status) {
        const allowedNext = allowedTransitions[existing.status]
        if (!allowedNext.includes(input.status)) {
          throw new AppError(
            400,
            `Invalid status transition from ${existing.status} to ${input.status}`,
          )
        }
      }

      const updated: Transaction = { ...existing, ...input }
      transactions[idx] = updated

      if (existing.status !== 'Completed' && updated.status === 'Completed') {
        await customerRepo.adjustTotalSpent(updated.customerId, updated.amount)
      } else if (
        existing.status === 'Completed' &&
        updated.status === 'Refunded'
      ) {
        await customerRepo.adjustTotalSpent(updated.customerId, -updated.amount)
      }

      return updated
    },
  }

  const employeeRepo: EmployeeRepository = {
    async findAll(query) {
      const searchLower = query.search?.toLowerCase()
      const filtered = employees.filter((employee) => {
        if (query.department && employee.department !== query.department) {
          return false
        }
        if (query.status && employee.status !== query.status) {
          return false
        }
        if (searchLower) {
          const matches =
            employee.name.toLowerCase().includes(searchLower) ||
            employee.employeeCode.toLowerCase().includes(searchLower) ||
            employee.designation.toLowerCase().includes(searchLower) ||
            employee.email.toLowerCase().includes(searchLower)
          if (!matches) return false
        }
        return true
      })

      const comparator = (a: Employee, b: Employee): number => {
        switch (query.sortBy) {
          case 'name':
            return a.name.localeCompare(b.name)
          case 'salary':
            return a.salary - b.salary
          case 'joiningDate':
            return a.joiningDate.localeCompare(b.joiningDate)
          case 'performanceRating':
            return a.performanceRating - b.performanceRating
          case 'employeeCode':
          default:
            return a.employeeCode.localeCompare(b.employeeCode)
        }
      }

      return paginateAndSort(
        filtered,
        query.page,
        query.limit,
        comparator,
        query.sortOrder,
      )
    },

    async findAllRaw() {
      return [...employees]
    },

    async findById(id) {
      return employees.find((e) => e.id === id) ?? null
    },

    async findByEmail(email) {
      const lower = email.toLowerCase()
      return employees.find((e) => e.email.toLowerCase() === lower) ?? null
    },

    async findByCode(employeeCode) {
      const lower = employeeCode.toLowerCase()
      return (
        employees.find((e) => e.employeeCode.toLowerCase() === lower) ?? null
      )
    },

    async create(input) {
      empSeq += 1
      empCodeSeq += 1
      const emp: Employee = {
        id: `emp-${String(empSeq).padStart(2, '0')}`,
        employeeCode: input.employeeCode ?? `EMP-${empCodeSeq}`,
        name: input.name,
        email: input.email,
        department: input.department,
        designation: input.designation,
        salary: input.salary,
        joiningDate: input.joiningDate,
        status: input.status ?? 'Active',
        performanceRating: Number(input.performanceRating.toFixed(1)),
      }
      employees.unshift(emp)
      return emp
    },

    async update(id, input) {
      const idx = employees.findIndex((e) => e.id === id)
      if (idx === -1) return null
      employees[idx] = {
        ...employees[idx],
        ...input,
        ...(input.performanceRating !== undefined
          ? { performanceRating: Number(input.performanceRating.toFixed(1)) }
          : {}),
      }
      return employees[idx]
    },

    async delete(id) {
      const idx = employees.findIndex((e) => e.id === id)
      if (idx === -1) return null
      const [deleted] = employees.splice(idx, 1)
      return deleted
    },
  }

  const reportRepo: ReportRepository = {
    async findAll(query) {
      const searchLower = query.search?.toLowerCase()
      const filtered = reports.filter((report) => {
        if (query.category && report.category !== query.category) return false
        if (query.status && report.status !== query.status) return false
        if (searchLower) {
          const matches =
            report.title.toLowerCase().includes(searchLower) ||
            report.description.toLowerCase().includes(searchLower) ||
            report.generatedBy.toLowerCase().includes(searchLower)
          if (!matches) return false
        }
        return true
      })

      return paginateAndSort(
        filtered,
        query.page,
        query.limit,
        (a, b) => a.generatedAt.localeCompare(b.generatedAt),
        query.sortOrder,
      )
    },

    async findById(id) {
      return reports.find((r) => r.id === id) ?? null
    },

    async create(input) {
      repSeq += 1
      const report: Report = {
        id: `rep-${String(repSeq).padStart(2, '0')}`,
        ...input,
      }
      reports.unshift(report)
      return report
    },
  }

  const preferenceRepo: PreferenceRepository = {
    async getOrCreatePreferences(workspaceId) {
      let existing = preferencesMap.get(workspaceId)
      if (!existing) {
        existing = buildDefaultWorkspacePreferences(workspaceId)
        preferencesMap.set(workspaceId, existing)
      }
      const savedDashboard = savedDashboardsMap.get(workspaceId) ?? null
      const fbCount = feedbackRecords.filter(
        (fb) => fb.workspaceId === workspaceId,
      ).length
      return {
        ...existing,
        savedDashboard,
        recentFeedbackCount: fbCount,
      }
    },

    async updatePreferences(workspaceId, input) {
      const current = await this.getOrCreatePreferences(workspaceId)
      const updated: WorkspacePreferences = {
        ...current,
        ...input,
        updatedAt: new Date().toISOString(),
      }
      preferencesMap.set(workspaceId, updated)
      return this.getOrCreatePreferences(workspaceId)
    },

    async resetPreferences(workspaceId) {
      savedDashboardsMap.delete(workspaceId)
      const defaults = buildDefaultWorkspacePreferences(workspaceId)
      preferencesMap.set(workspaceId, defaults)
      return this.getOrCreatePreferences(workspaceId)
    },

    async saveDashboardConfig(workspaceId, input) {
      await this.getOrCreatePreferences(workspaceId)
      const dashboard: SavedDashboardConfig = {
        id: `dash-${workspaceId}`,
        workspaceId,
        name: input.name ?? 'Custom Workspace Layout',
        layoutPattern: input.layoutPattern,
        widgetOrder: input.widgetOrder as RegisteredWidgetId[],
        pinnedWidgets: input.pinnedWidgets as RegisteredWidgetId[],
        hiddenWidgets: input.hiddenWidgets as RegisteredWidgetId[],
        updatedAt: new Date().toISOString(),
      }
      savedDashboardsMap.set(workspaceId, dashboard)
      return this.updatePreferences(workspaceId, {
        preferredLayout: input.layoutPattern,
        preferredWidgets: input.widgetOrder,
        pinnedWidgets: input.pinnedWidgets,
        hiddenWidgets: input.hiddenWidgets,
      })
    },

    async saveWorkflowPreference(workspaceId, input) {
      const current = await this.getOrCreatePreferences(workspaceId)
      const favs = new Set(
        input.favoriteWorkflowTemplates ?? current.favoriteWorkflowTemplates,
      )
      if (input.preferredWorkflowTemplate) {
        favs.add(input.preferredWorkflowTemplate)
      }
      return this.updatePreferences(workspaceId, {
        ...(input.workflowDisplayMode !== undefined
          ? { workflowDisplayMode: input.workflowDisplayMode }
          : {}),
        ...(input.autoOpenWorkflowOnIntent !== undefined
          ? { autoOpenWorkflowOnIntent: input.autoOpenWorkflowOnIntent }
          : {}),
        favoriteWorkflowTemplates: Array.from(favs),
      })
    },

    async submitFeedback(workspaceId, input) {
      await this.getOrCreatePreferences(workspaceId)
      fbSeq += 1
      const record: AdaptationFeedbackRecord = {
        id: `fb-${String(fbSeq).padStart(3, '0')}`,
        workspaceId,
        targetType: input.targetType,
        intentType: input.intentType,
        rating: input.rating,
        layoutPattern: input.layoutPattern ?? null,
        workflowTemplateId: input.workflowTemplateId ?? null,
        affectedWidgetId: input.affectedWidgetId ?? null,
        comment: input.comment ?? null,
        createdAt: new Date().toISOString(),
      }
      feedbackRecords.push(record)
      return record
    },
  }

  return {
    reset,
    repositories: {
      customerRepo,
      transactionRepo,
      employeeRepo,
      reportRepo,
      preferenceRepo,
    },
  }
}
