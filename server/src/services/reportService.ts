import type { PaginatedResult } from '../models/common'
import type {
  CreateReportInput,
  Report,
  ReportCategory,
  ReportQuery,
} from '../models/report'
import {
  drizzleCustomerRepository,
  type CustomerRepository,
} from '../repositories/customer.repository'
import {
  drizzleEmployeeRepository,
  type EmployeeRepository,
} from '../repositories/employee.repository'
import {
  drizzleReportRepository,
  type ReportRepository,
} from '../repositories/report.repository'
import {
  drizzleTransactionRepository,
  type TransactionRepository,
} from '../repositories/transaction.repository'
import { AppError } from '../utils/appError'

const DEFAULT_TITLES: Record<ReportCategory, string> = {
  Financial: 'Financial Revenue & Settlement Summary',
  Customer: 'Customer Segment & Spend Analysis',
  Operations: 'Transaction Operations & Method Ledger',
  Workforce: 'Workforce Headcount & Performance Summary',
}

export interface ReportService {
  listReports(query: ReportQuery): Promise<PaginatedResult<Report>>
  getReportById(id: string): Promise<Report>
  createReport(input: CreateReportInput): Promise<Report>
}

export function createReportService(deps?: {
  reportRepo?: ReportRepository
  customerRepo?: CustomerRepository
  transactionRepo?: TransactionRepository
  employeeRepo?: EmployeeRepository
}): ReportService {
  const reportRepo = deps?.reportRepo ?? drizzleReportRepository
  const customerRepo = deps?.customerRepo ?? drizzleCustomerRepository
  const transactionRepo = deps?.transactionRepo ?? drizzleTransactionRepository
  const employeeRepo = deps?.employeeRepo ?? drizzleEmployeeRepository

  return {
    async listReports(query) {
      return reportRepo.findAll(query)
    },

    async getReportById(id) {
      const report = await reportRepo.findById(id)
      if (!report) {
        throw new AppError(404, 'Report not found')
      }
      return report
    },

    async createReport(input) {
      const [customers, transactions, employees] = await Promise.all([
        customerRepo.findAllRaw(),
        transactionRepo.findAllRaw(),
        employeeRepo.findAllRaw(),
      ])

      const completedTransactions = transactions.filter(
        (txn) => txn.status === 'Completed',
      )
      const totalRevenue = completedTransactions.reduce(
        (sum, txn) => sum + txn.amount,
        0,
      )
      const activeCustomers = customers.filter((c) => c.status === 'Active').length
      const activeEmployees = employees.filter((e) => e.status === 'Active').length

      const autoDescriptionByCategory: Record<ReportCategory, string> = {
        Financial: `Structured financial snapshot covering ₹${totalRevenue.toLocaleString('en-IN')} in completed revenue across ${completedTransactions.length} settled transactions.`,
        Customer: `Structured account digest covering ${customers.length} total customers (${activeCustomers} active) across Enterprise, Business, and Individual segments.`,
        Operations: `Operational ledger across ${transactions.length} transactions (${completedTransactions.length} completed, ${transactions.filter((t) => t.status === 'Pending').length} pending).`,
        Workforce: `Workforce summary across ${employees.length} employees (${activeEmployees} active) with departmental compensation and rating averages.`,
      }

      return reportRepo.create({
        title: input.title ?? DEFAULT_TITLES[input.category],
        description:
          input.description ?? autoDescriptionByCategory[input.category],
        category: input.category,
        generatedAt: new Date().toISOString(),
        generatedBy: input.generatedBy ?? 'Dinesh Narayan',
        status: 'Ready',
        format: input.format,
        metricsSnapshot: {
          totalRevenue,
          totalCustomers: customers.length,
          totalTransactions: transactions.length,
          activeEmployees,
        },
      })
    },
  }
}

export const reportService = createReportService()
