import type {
  CustomerDistributionPoint,
  DashboardSummary,
  MonthlyRevenuePoint,
  RecentActivityItem,
  TransactionActivityPoint,
} from '../models/dashboard'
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

const MONTH_LABELS: Array<{ key: string; label: string; target: number }> = [
  { key: '2026-07', label: 'Jul', target: 280000 },
  { key: '2026-08', label: 'Aug', target: 320000 },
  { key: '2026-09', label: 'Sep', target: 270000 },
  { key: '2026-10', label: 'Oct', target: 360000 },
  { key: '2026-11', label: 'Nov', target: 440000 },
  { key: '2026-12', label: 'Dec', target: 600000 },
]

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
const WEEKDAY_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

function calculatePercentDelta(current: number, previous: number): number {
  if (previous <= 0) {
    return current > 0 ? 100 : 0
  }
  return Number((((current - previous) / previous) * 100).toFixed(1))
}

export interface DashboardService {
  getSummary(): Promise<DashboardSummary>
  getMonthlyRevenue(): Promise<MonthlyRevenuePoint[]>
  getTransactionActivity(): Promise<TransactionActivityPoint[]>
  getCustomerDistribution(): Promise<CustomerDistributionPoint[]>
}

export function createDashboardService(deps?: {
  customerRepo?: CustomerRepository
  transactionRepo?: TransactionRepository
  employeeRepo?: EmployeeRepository
  reportRepo?: ReportRepository
}): DashboardService {
  const customerRepo = deps?.customerRepo ?? drizzleCustomerRepository
  const transactionRepo = deps?.transactionRepo ?? drizzleTransactionRepository
  const employeeRepo = deps?.employeeRepo ?? drizzleEmployeeRepository
  const reportRepo = deps?.reportRepo ?? drizzleReportRepository

  return {
    async getSummary() {
      const [customers, transactions, employees, reportsResult] =
        await Promise.all([
          customerRepo.findAllRaw(),
          transactionRepo.findAllRaw(),
          employeeRepo.findAllRaw(),
          reportRepo.findAll({ page: 1, limit: 2, sortOrder: 'desc' }),
        ])

      const completedTransactions = transactions.filter(
        (txn) => txn.status === 'Completed',
      )
      const totalRevenue = completedTransactions.reduce(
        (sum, txn) => sum + txn.amount,
        0,
      )
      const totalCustomers = customers.length
      const totalTransactions = transactions.length
      const activeEmployees = employees.filter(
        (employee) => employee.status === 'Active',
      ).length

      const decRevenue = completedTransactions
        .filter((txn) => txn.transactionDate.startsWith('2026-12'))
        .reduce((sum, txn) => sum + txn.amount, 0)
      const novRevenue = completedTransactions
        .filter((txn) => txn.transactionDate.startsWith('2026-11'))
        .reduce((sum, txn) => sum + txn.amount, 0)

      const decTxCount = transactions.filter((txn) =>
        txn.transactionDate.startsWith('2026-12'),
      ).length
      const novTxCount = transactions.filter((txn) =>
        txn.transactionDate.startsWith('2026-11'),
      ).length

      const preDecCustomers = customers.filter(
        (customer) => customer.createdAt < '2026-12-01',
      ).length
      const customerGrowth = calculatePercentDelta(totalCustomers, preDecCustomers)

      const preDecActiveEmployees = employees.filter(
        (employee) =>
          employee.status === 'Active' && employee.joiningDate < '2026-12-01',
      ).length
      const employeeGrowth = calculatePercentDelta(
        activeEmployees,
        preDecActiveEmployees,
      )

      const latestCustomers = [...customers]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 1)
      const latestTransactions = [...transactions]
        .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
        .slice(0, 2)
      const latestEmployees = [...employees]
        .sort((a, b) => b.joiningDate.localeCompare(a.joiningDate))
        .slice(0, 1)
      const latestReport = reportsResult.items[0]

      const recentActivity: RecentActivityItem[] = []

      if (latestCustomers[0]) {
        recentActivity.push({
          id: `act-cust-${latestCustomers[0].id}`,
          type: 'customer',
          title: 'New customer registered',
          description: `${latestCustomers[0].company} (${latestCustomers[0].customerSegment}) joined from ${latestCustomers[0].location}.`,
          timestamp: latestCustomers[0].createdAt,
        })
      }

      for (const txn of latestTransactions) {
        recentActivity.push({
          id: `act-txn-${txn.id}`,
          type: 'transaction',
          title: `Transaction ${txn.status.toLowerCase()}`,
          description: `${txn.transactionNumber} for ${txn.customerName} — ₹${txn.amount.toLocaleString('en-IN')} via ${txn.paymentMethod}.`,
          timestamp: txn.transactionDate,
        })
      }

      if (latestEmployees[0]) {
        recentActivity.push({
          id: `act-emp-${latestEmployees[0].id}`,
          type: 'employee',
          title: 'Employee onboarded',
          description: `${latestEmployees[0].name} joined ${latestEmployees[0].department} as ${latestEmployees[0].designation}.`,
          timestamp: latestEmployees[0].joiningDate,
        })
      }

      if (latestReport) {
        recentActivity.push({
          id: `act-rep-${latestReport.id}`,
          type: 'report',
          title: 'Report generated',
          description: `${latestReport.title} (${latestReport.format}) by ${latestReport.generatedBy}.`,
          timestamp: latestReport.generatedAt.slice(0, 10),
        })
      }

      return {
        totalRevenue,
        totalCustomers,
        totalTransactions,
        activeEmployees,
        revenueGrowth: calculatePercentDelta(decRevenue, novRevenue),
        customerGrowth,
        transactionGrowth: calculatePercentDelta(decTxCount, novTxCount),
        employeeGrowth,
        recentActivity: recentActivity.slice(0, 5),
      }
    },

    async getMonthlyRevenue() {
      const transactions = await transactionRepo.findAllRaw()

      return MONTH_LABELS.map((monthMeta) => {
        const monthCompleted = transactions.filter(
          (txn) =>
            txn.status === 'Completed' &&
            txn.transactionDate.startsWith(monthMeta.key),
        )
        const revenue = monthCompleted.reduce((sum, txn) => sum + txn.amount, 0)
        return {
          month: monthMeta.label,
          revenue,
          target: monthMeta.target,
          transactionCount: monthCompleted.length,
        }
      })
    },

    async getTransactionActivity() {
      const transactions = await transactionRepo.findAllRaw()
      const bucketMap = new Map<string, TransactionActivityPoint>()

      for (const day of WEEKDAY_ORDER) {
        bucketMap.set(day, {
          label: day,
          completed: 0,
          pending: 0,
          failed: 0,
          refunded: 0,
          volume: 0,
        })
      }

      for (const txn of transactions) {
        const parsedDate = new Date(`${txn.transactionDate}T00:00:00Z`)
        const dayLabel = Number.isNaN(parsedDate.getTime())
          ? 'Mon'
          : WEEKDAY_LABELS[parsedDate.getUTCDay()]
        const bucket = bucketMap.get(dayLabel)
        if (!bucket) continue

        bucket.volume += txn.amount
        if (txn.status === 'Completed') bucket.completed += 1
        else if (txn.status === 'Pending') bucket.pending += 1
        else if (txn.status === 'Failed') bucket.failed += 1
        else if (txn.status === 'Refunded') bucket.refunded += 1
      }

      return WEEKDAY_ORDER.map((day) => bucketMap.get(day)!)
    },

    async getCustomerDistribution() {
      const customers = await customerRepo.findAllRaw()
      const total = customers.length || 1
      const segments: Array<'Enterprise' | 'Business' | 'Individual'> = [
        'Enterprise',
        'Business',
        'Individual',
      ]

      return segments.map((segment) => {
        const matching = customers.filter(
          (customer) => customer.customerSegment === segment,
        )
        const revenue = matching.reduce((sum, item) => sum + item.totalSpent, 0)
        return {
          segment,
          count: matching.length,
          percentage: Math.round((matching.length / total) * 100),
          revenue,
        }
      })
    },
  }
}

export const dashboardService = createDashboardService()
