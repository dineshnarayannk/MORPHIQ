import { Router } from 'express'
import { createTransactionController } from '../controllers/transactionController'
import type { TransactionService } from '../services/transactionService'

export function createTransactionRouter(service?: TransactionService): Router {
  const ctrl = createTransactionController(service)
  const router = Router()

  router.get('/', ctrl.getTransactions)
  router.get('/:id', ctrl.getTransactionById)
  router.post('/', ctrl.createTransaction)
  router.patch('/:id', ctrl.updateTransaction)

  return router
}

export const transactionRouter = createTransactionRouter()
