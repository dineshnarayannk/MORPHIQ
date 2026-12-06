import type { SortOrder } from './common'

export type ReportCategory = 'Financial' | 'Customer' | 'Operations' | 'Workforce'
export type ReportStatus = 'Ready' | 'Archived'
export type ReportFormat = 'PDF' | 'CSV' | 'XLSX'

export interface Report {
  id: string
  title: string
  description: string
  category: ReportCategory
  generatedAt: string
  generatedBy: string
  status: ReportStatus
  format: ReportFormat
  metricsSnapshot?: {
    totalRevenue: number
    totalCustomers: number
    totalTransactions: number
    activeEmployees: number
  }
}

export interface CreateReportInput {
  title?: string
  description?: string
  category: ReportCategory
  generatedBy?: string
  format: ReportFormat
}

export interface ReportQuery {
  page: number
  limit: number
  category?: ReportCategory
  status?: ReportStatus
  search?: string
  sortOrder: SortOrder
}
