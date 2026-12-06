export interface RecentActivityItem {
  id: string
  type: 'customer' | 'transaction' | 'employee' | 'report'
  title: string
  description: string
  timestamp: string
}

export interface DashboardSummary {
  totalRevenue: number
  totalCustomers: number
  totalTransactions: number
  activeEmployees: number
  revenueGrowth: number
  customerGrowth: number
  transactionGrowth: number
  employeeGrowth: number
  recentActivity: RecentActivityItem[]
}

export interface MonthlyRevenuePoint {
  month: string
  revenue: number
  target: number
  transactionCount: number
}

export interface TransactionActivityPoint {
  label: string
  completed: number
  pending: number
  failed: number
  refunded: number
  volume: number
}

export interface CustomerDistributionPoint {
  segment: 'Enterprise' | 'Business' | 'Individual'
  count: number
  percentage: number
  revenue: number
}
