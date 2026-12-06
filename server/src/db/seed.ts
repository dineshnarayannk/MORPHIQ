import { count } from 'drizzle-orm'
import { env } from '../config/env'
import { closeDatabasePool, getDb, inspectDatabaseConfig } from '../config/database'
import {
  INITIAL_CUSTOMERS,
  INITIAL_EMPLOYEES,
  INITIAL_REPORTS,
  INITIAL_TRANSACTIONS,
} from '../data/seedData'
import {
  customersTable,
  employeesTable,
  reportsTable,
  transactionsTable,
  workspacePreferencesTable,
} from './schema'

async function runSeed() {
  if (env.NODE_ENV === 'production' && !process.argv.includes('--allow-production-demo')) {
    console.error(
      'Refusing to seed demo data when NODE_ENV=production. Pass --allow-production-demo to override.',
    )
    process.exitCode = 1
    return
  }

  const summary = inspectDatabaseConfig()
  if (!summary.configured) {
    console.error('Seed aborted:', summary.reason)
    process.exitCode = 1
    return
  }

  console.log(
    `Seeding MORPHIQ demo business data into "${summary.database}" (${summary.host})...`,
  )

  try {
    const db = getDb()

    await db.transaction(async (tx) => {
      for (const customer of INITIAL_CUSTOMERS) {
        await tx
          .insert(customersTable)
          .ignore()
          .values({
            id: customer.id,
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            company: customer.company,
            location: customer.location,
            customerSegment: customer.customerSegment,
            status: customer.status,
            totalSpent: customer.totalSpent.toFixed(2),
            createdAt: customer.createdAt,
          })
      }

      for (const txn of INITIAL_TRANSACTIONS) {
        await tx
          .insert(transactionsTable)
          .ignore()
          .values({
            id: txn.id,
            transactionNumber: txn.transactionNumber,
            customerId: txn.customerId,
            customerName: txn.customerName,
            amount: txn.amount.toFixed(2),
            paymentMethod: txn.paymentMethod,
            category: txn.category,
            status: txn.status,
            transactionDate: txn.transactionDate,
            description: txn.description,
          })
      }

      for (const emp of INITIAL_EMPLOYEES) {
        await tx
          .insert(employeesTable)
          .ignore()
          .values({
            id: emp.id,
            employeeCode: emp.employeeCode,
            name: emp.name,
            email: emp.email,
            department: emp.department,
            designation: emp.designation,
            salary: emp.salary.toFixed(2),
            joiningDate: emp.joiningDate,
            status: emp.status,
            performanceRating: emp.performanceRating.toFixed(1),
          })
      }

      for (const report of INITIAL_REPORTS) {
        await tx
          .insert(reportsTable)
          .ignore()
          .values({
            id: report.id,
            title: report.title,
            description: report.description,
            category: report.category,
            generatedAt: report.generatedAt,
            generatedBy: report.generatedBy,
            status: report.status,
            format: report.format,
            metricsSnapshot: report.metricsSnapshot ?? null,
          })
      }

      await tx
        .insert(workspacePreferencesTable)
        .ignore()
        .values({
          workspaceId: 'default-workspace',
          preferredLayout: 'standard',
          preferredWidgets: [
            'kpi_summary',
            'revenue_chart',
            'transaction_chart',
            'customer_chart',
            'recent_activity',
            'quick_actions',
          ],
          pinnedWidgets: [],
          hiddenWidgets: [],
          preferredDateRange: 'Last 6 Months',
          preferredCustomerSort: 'createdAt',
          preferredTransactionStatus: 'All',
          preferredEmployeeDepartment: 'All',
          compactMode: false,
          showQuickActions: true,
          defaultLandingPage: '/',
          theme: 'light',
          workflowDisplayMode: 'drawer',
          favoriteWorkflowTemplates: [],
          autoOpenWorkflowOnIntent: false,
        })
    })

    const [[custCount], [txCount], [empCount], [repCount]] = await Promise.all([
      db.select({ value: count() }).from(customersTable),
      db.select({ value: count() }).from(transactionsTable),
      db.select({ value: count() }).from(employeesTable),
      db.select({ value: count() }).from(reportsTable),
    ])

    console.log(
      `Seed completed (idempotent). Current totals -> customers: ${custCount?.value ?? 0}, transactions: ${txCount?.value ?? 0}, employees: ${empCount?.value ?? 0}, reports: ${repCount?.value ?? 0}`,
    )
  } catch (error) {
    console.error(
      'Seed failed:',
      error instanceof Error ? error.message : 'Unknown database error',
    )
    process.exitCode = 1
  } finally {
    await closeDatabasePool()
  }
}

void runSeed()
