import cors from 'cors'
import express, { type Express } from 'express'
import { checkDatabaseHealth, inspectDatabaseConfig } from './config/database'
import { env } from './config/env'
import { errorHandler } from './middleware/errorHandler'
import { notFoundHandler } from './middleware/notFoundHandler'
import { createIntentController } from './modules/intent/intent.controller'
import { createIntentRouter } from './modules/intent/intent.routes'
import { createIntentService } from './modules/intent/intent.service'
import type { GeminiIntentClient } from './modules/intent/intent.types'
import { createPreferenceController } from './modules/preferences/preference.controller'
import type { PreferenceRepository } from './modules/preferences/preference.repository'
import { createPreferenceRouter } from './modules/preferences/preference.routes'
import { createPreferenceService } from './modules/preferences/preference.service'
import type { CustomerRepository } from './repositories/customer.repository'
import type { EmployeeRepository } from './repositories/employee.repository'
import type { ReportRepository } from './repositories/report.repository'
import type { TransactionRepository } from './repositories/transaction.repository'
import { createCustomerRouter } from './routes/customerRoutes'
import { createDashboardRouter } from './routes/dashboardRoutes'
import { createEmployeeRouter } from './routes/employeeRoutes'
import { createReportRouter } from './routes/reportRoutes'
import { createTransactionRouter } from './routes/transactionRoutes'
import { createCustomerService } from './services/customerService'
import { createDashboardService } from './services/dashboardService'
import { createEmployeeService } from './services/employeeService'
import { createReportService } from './services/reportService'
import { createTransactionService } from './services/transactionService'

export interface AppRepositories {
  customerRepo?: CustomerRepository
  transactionRepo?: TransactionRepository
  employeeRepo?: EmployeeRepository
  reportRepo?: ReportRepository
  preferenceRepo?: PreferenceRepository
}

export interface CreateAppOptions {
  geminiClient?: GeminiIntentClient
  repositories?: AppRepositories
}

export function createApp(options: CreateAppOptions = {}): Express {
  const instance = express()

  instance.use(
    cors({
      origin: env.CORS_ORIGIN,
    }),
  )
  instance.use(express.json({ limit: '100kb' }))

  instance.get('/api/health', (_req, res) => {
    const dbConfig = inspectDatabaseConfig()
    res.status(200).json({
      status: 'ok',
      service: 'morphiq-server',
      timestamp: new Date().toISOString(),
      uptimeSeconds: process.uptime(),
      database: {
        configured: dbConfig.configured,
        sslEnabled: dbConfig.sslEnabled,
      },
    })
  })

  instance.get('/api/health/db', async (_req, res) => {
    const health = await checkDatabaseHealth()
    res.status(health.connected ? 200 : 503).json({
      success: health.connected,
      data: health,
      ...(health.connected
        ? {}
        : { message: health.error ?? 'Database unavailable' }),
    })
  })

  const repos = options.repositories

  const intentSvc = createIntentService(options.geminiClient)
  const intentCtrl = createIntentController(intentSvc)

  const customerSvc = createCustomerService(repos?.customerRepo)
  const transactionSvc = createTransactionService(repos?.transactionRepo)
  const employeeSvc = createEmployeeService(repos?.employeeRepo)
  const reportSvc = createReportService({
    reportRepo: repos?.reportRepo,
    customerRepo: repos?.customerRepo,
    transactionRepo: repos?.transactionRepo,
    employeeRepo: repos?.employeeRepo,
  })
  const dashboardSvc = createDashboardService({
    customerRepo: repos?.customerRepo,
    transactionRepo: repos?.transactionRepo,
    employeeRepo: repos?.employeeRepo,
    reportRepo: repos?.reportRepo,
  })
  const preferenceSvc = createPreferenceService(repos?.preferenceRepo)
  const preferenceCtrl = createPreferenceController(preferenceSvc)

  instance.use('/api/intent', createIntentRouter(intentCtrl))
  instance.use('/api/preferences', createPreferenceRouter(preferenceCtrl))
  instance.use('/api/customers', createCustomerRouter(customerSvc))
  instance.use('/api/transactions', createTransactionRouter(transactionSvc))
  instance.use('/api/employees', createEmployeeRouter(employeeSvc))
  instance.use('/api/reports', createReportRouter(reportSvc))
  instance.use('/api/dashboard', createDashboardRouter(dashboardSvc))

  instance.use('/api', notFoundHandler)
  instance.use(errorHandler)

  return instance
}

export const app = createApp()
