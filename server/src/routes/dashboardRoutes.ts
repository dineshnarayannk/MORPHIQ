import { Router } from 'express'
import { createDashboardController } from '../controllers/dashboardController'
import type { DashboardService } from '../services/dashboardService'

export function createDashboardRouter(service?: DashboardService): Router {
  const ctrl = createDashboardController(service)
  const router = Router()

  router.get('/summary', ctrl.getDashboardSummary)
  router.get('/revenue', ctrl.getDashboardRevenue)
  router.get('/transactions', ctrl.getDashboardTransactions)
  router.get('/customer-distribution', ctrl.getDashboardCustomerDistribution)

  return router
}

export const dashboardRouter = createDashboardRouter()
