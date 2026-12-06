import type { RequestHandler } from 'express'
import { parseWithSchema } from '../middleware/validate'
import {
  createTransactionSchema,
  transactionQuerySchema,
  updateTransactionSchema,
} from '../schemas/transactionSchema'
import {
  transactionService,
  type TransactionService,
} from '../services/transactionService'

export function createTransactionController(
  service: TransactionService = transactionService,
): {
  getTransactions: RequestHandler
  getTransactionById: RequestHandler
  createTransaction: RequestHandler
  updateTransaction: RequestHandler
} {
  return {
    getTransactions: async (req, res) => {
      const query = parseWithSchema(
        transactionQuerySchema,
        req.query,
        'query parameters',
      )
      const result = await service.listTransactions(query)
      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination,
      })
    },

    getTransactionById: async (req, res) => {
      const id = String(req.params.id)
      const transaction = await service.getTransactionById(id)
      res.status(200).json({
        success: true,
        data: transaction,
      })
    },

    createTransaction: async (req, res) => {
      const payload = parseWithSchema(
        createTransactionSchema,
        req.body,
        'transaction payload',
      )
      const created = await service.createTransaction(payload)
      res.status(201).json({
        success: true,
        data: created,
        message: 'Transaction recorded successfully',
      })
    },

    updateTransaction: async (req, res) => {
      const id = String(req.params.id)
      const payload = parseWithSchema(
        updateTransactionSchema,
        req.body,
        'transaction update payload',
      )
      const updated = await service.updateTransaction(id, payload)
      res.status(200).json({
        success: true,
        data: updated,
        message: 'Transaction updated successfully',
      })
    },
  }
}

const defaultCtrl = createTransactionController()
export const getTransactions = defaultCtrl.getTransactions
export const getTransactionById = defaultCtrl.getTransactionById
export const createTransaction = defaultCtrl.createTransaction
export const updateTransaction = defaultCtrl.updateTransaction
