import type { RequestHandler } from 'express'
import {
  dashboardService,
  type DashboardService,
} from '../services/dashboardService'

export function createDashboardController(
  service: DashboardService = dashboardService,
): {
  getDashboardSummary: RequestHandler
  getDashboardRevenue: RequestHandler
  getDashboardTransactions: RequestHandler
  getDashboardCustomerDistribution: RequestHandler
} {
  return {
    getDashboardSummary: async (_req, res) => {
      const summary = await service.getSummary()
      res.status(200).json({
        success: true,
        data: summary,
      })
    },

    getDashboardRevenue: async (_req, res) => {
      const revenue = await service.getMonthlyRevenue()
      res.status(200).json({
        success: true,
        data: revenue,
      })
    },

    getDashboardTransactions: async (_req, res) => {
      const activity = await service.getTransactionActivity()
      res.status(200).json({
        success: true,
        data: activity,
      })
    },

    getDashboardCustomerDistribution: async (_req, res) => {
      const distribution = await service.getCustomerDistribution()
      res.status(200).json({
        success: true,
        data: distribution,
      })
    },
  }
}

const defaultCtrl = createDashboardController()
export const getDashboardSummary = defaultCtrl.getDashboardSummary
export const getDashboardRevenue = defaultCtrl.getDashboardRevenue
export const getDashboardTransactions = defaultCtrl.getDashboardTransactions
export const getDashboardCustomerDistribution =
  defaultCtrl.getDashboardCustomerDistribution
