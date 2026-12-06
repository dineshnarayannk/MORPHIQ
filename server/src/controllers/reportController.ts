import type { RequestHandler } from 'express'
import { parseWithSchema } from '../middleware/validate'
import { createReportSchema, reportQuerySchema } from '../schemas/reportSchema'
import { reportService, type ReportService } from '../services/reportService'

export function createReportController(
  service: ReportService = reportService,
): {
  getReports: RequestHandler
  getReportById: RequestHandler
  createReport: RequestHandler
} {
  return {
    getReports: async (req, res) => {
      const query = parseWithSchema(
        reportQuerySchema,
        req.query,
        'query parameters',
      )
      const result = await service.listReports(query)
      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination,
      })
    },

    getReportById: async (req, res) => {
      const id = String(req.params.id)
      const report = await service.getReportById(id)
      res.status(200).json({
        success: true,
        data: report,
      })
    },

    createReport: async (req, res) => {
      const payload = parseWithSchema(
        createReportSchema,
        req.body,
        'report payload',
      )
      const created = await service.createReport(payload)
      res.status(201).json({
        success: true,
        data: created,
        message: 'Report generated successfully',
      })
    },
  }
}

const defaultCtrl = createReportController()
export const getReports = defaultCtrl.getReports
export const getReportById = defaultCtrl.getReportById
export const createReport = defaultCtrl.createReport
