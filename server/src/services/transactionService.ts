import type { PaginatedResult } from '../models/common'
import type {
  CreateTransactionInput,
  Transaction,
  TransactionQuery,
  TransactionStatus,
  UpdateTransactionInput,
} from '../models/transaction'
import {
  drizzleTransactionRepository,
  type TransactionRepository,
} from '../repositories/transaction.repository'
import { AppError } from '../utils/appError'

export const ALLOWED_TRANSACTION_TRANSITIONS: Record<
  TransactionStatus,
  TransactionStatus[]
> = {
  Pending: ['Completed', 'Failed'],
  Completed: ['Refunded'],
  Failed: ['Pending'],
  Refunded: [],
}

export interface TransactionService {
  listTransactions(
    query: TransactionQuery,
  ): Promise<PaginatedResult<Transaction>>
  getTransactionById(id: string): Promise<Transaction>
  createTransaction(input: CreateTransactionInput): Promise<Transaction>
  updateTransaction(
    id: string,
    input: UpdateTransactionInput,
  ): Promise<Transaction>
}

export function createTransactionService(
  txRepository: TransactionRepository = drizzleTransactionRepository,
): TransactionService {
  return {
    async listTransactions(query) {
      if (query.startDate && query.endDate && query.startDate > query.endDate) {
        throw new AppError(400, 'startDate cannot be later than endDate')
      }
      return txRepository.findAll(query)
    },

    async getTransactionById(id) {
      const transaction = await txRepository.findById(id)
      if (!transaction) {
        throw new AppError(404, 'Transaction not found')
      }
      return transaction
    },

    async createTransaction(input) {
      return txRepository.createAtomic(input)
    },

    async updateTransaction(id, input) {
      return txRepository.updateAtomic(id, input, ALLOWED_TRANSACTION_TRANSITIONS)
    },
  }
}

export const transactionService = createTransactionService()
