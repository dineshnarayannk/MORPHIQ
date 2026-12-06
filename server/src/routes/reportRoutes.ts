import { Router } from 'express'
import { createReportController } from '../controllers/reportController'
import type { ReportService } from '../services/reportService'

export function createReportRouter(service?: ReportService): Router {
  const ctrl = createReportController(service)
  const router = Router()

  router.get('/', ctrl.getReports)
  router.get('/:id', ctrl.getReportById)
  router.post('/', ctrl.createReport)

  return router
}

export const reportRouter = createReportRouter()
