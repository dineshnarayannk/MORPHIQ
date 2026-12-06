import type { SortOrder } from './common'

export type PaymentMethod = 'UPI' | 'Card' | 'Bank Transfer' | 'NetBanking'
export type TransactionStatus = 'Completed' | 'Pending' | 'Failed' | 'Refunded'

export interface Transaction {
  id: string
  transactionNumber: string
  customerId: string
  customerName: string
  amount: number
  paymentMethod: PaymentMethod
  category: string
  status: TransactionStatus
  transactionDate: string
  description: string
}

export interface CreateTransactionInput {
  customerId: string
  amount: number
  paymentMethod: PaymentMethod
  category: string
  status?: Extract<TransactionStatus, 'Completed' | 'Pending'>
  transactionDate?: string
  description: string
}

export interface UpdateTransactionInput {
  status?: TransactionStatus
  description?: string
  paymentMethod?: PaymentMethod
  category?: string
  amount?: number
  transactionDate?: string
}

export type TransactionSortField = 'transactionDate' | 'amount' | 'transactionNumber' | 'customerName'

export interface TransactionQuery {
  page: number
  limit: number
  search?: string
  status?: TransactionStatus
  paymentMethod?: PaymentMethod
  category?: string
  startDate?: string
  endDate?: string
  sortBy: TransactionSortField
  sortOrder: SortOrder
}
