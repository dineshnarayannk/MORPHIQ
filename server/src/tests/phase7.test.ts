import assert from 'node:assert/strict'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, beforeEach, describe, it } from 'node:test'
import { createApp } from '../app'
import { buildPoolOptions, inspectDatabaseConfig } from '../config/database'
import type { Customer } from '../models/customer'
import type { Employee } from '../models/employee'
import type { Report } from '../models/report'
import type { Transaction } from '../models/transaction'
import type {
  AdaptationFeedbackRecord,
  WorkspacePreferences,
} from '../modules/preferences/preference.types'
import { AppError } from '../utils/appError'
import { createMockRepositories } from './mockRepositories'

interface ApiEnvelope<T> {
  success: boolean
  data: T
  message?: string
}

const mockStore = createMockRepositories()
const testApp = createApp({ repositories: mockStore.repositories })

let server: Server
let baseUrl = ''

async function requestJson<T>(
  path: string,
  init?: RequestInit,
): Promise<{ status: number; body: ApiEnvelope<T> }> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })
  const body = (await response.json()) as ApiEnvelope<T>
  return { status: response.status, body }
}

describe('MORPHIQ Phase 7 TiDB Config, Persistence & Personalization APIs', () => {
  before(async () => {
    await new Promise<void>((resolve) => {
      server = testApp.listen(0, '127.0.0.1', () => {
        const address = server.address() as AddressInfo
        baseUrl = `http://127.0.0.1:${address.port}`
        resolve()
      })
    })
  })

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()))
    })
  })

  beforeEach(() => {
    mockStore.reset()
  })

  it('1. validates database connection configuration & TLS options without exposing secrets', () => {
    const missing = inspectDatabaseConfig({
      DATABASE_URL: undefined,
      TIDB_HOST: 'your_tidb_host',
    })
    assert.equal(missing.configured, false)

    const invalidProto = inspectDatabaseConfig({
      DATABASE_URL: 'postgres://user:pass@localhost:5432/db',
    })
    assert.equal(invalidProto.configured, false)

    const valid = inspectDatabaseConfig({
      DATABASE_URL:
        'mysql://realuser:supersecret@gateway01.ap-southeast-1.prod.aws.tidbcloud.com:4000/morphiq?ssl={"rejectUnauthorized":true}',
    })
    assert.equal(valid.configured, true)
    assert.equal(valid.database, 'morphiq')
    assert.equal(valid.sslEnabled, true)

    const poolOpts = buildPoolOptions({
      DATABASE_URL:
        'mysql://realuser:supersecret@gateway01.ap-southeast-1.prod.aws.tidbcloud.com:4000/morphiq?ssl={"rejectUnauthorized":true}',
    })
    assert.equal(poolOpts.port, 4000)
    assert.equal(poolOpts.ssl && typeof poolOpts.ssl === 'object', true)
  })

  it('2-5. persists customers, transactions, employees, and reports across requests', async () => {
    const cust = await requestJson<Customer>('/api/customers', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Ishaan Verma',
        email: 'ishaan@cloudscale.in',
        phone: '+91 98111 22334',
        company: 'CloudScale India',
        location: 'Bengaluru',
        customerSegment: 'Enterprise',
      }),
    })
    assert.equal(cust.status, 201)

    const txn = await requestJson<Transaction>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customerId: cust.body.data.id,
        amount: 75000,
        paymentMethod: 'Bank Transfer',
        category: 'Enterprise License',
        status: 'Completed',
        description: 'Annual enterprise deployment',
      }),
    })
    assert.equal(txn.status, 201)

    const emp = await requestJson<Employee>('/api/employees', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Pooja Deshmukh',
        email: 'pooja.d@morphiq.in',
        department: 'Engineering',
        designation: 'Data Platform Engineer',
        salary: 2400000,
        joiningDate: '2026-12-05',
        performanceRating: 4.7,
      }),
    })
    assert.equal(emp.status, 201)

    const rep = await requestJson<Report>('/api/reports', {
      method: 'POST',
      body: JSON.stringify({
        category: 'Financial',
        format: 'PDF',
      }),
    })
    assert.equal(rep.status, 201)
    assert.ok((rep.body.data.metricsSnapshot?.totalRevenue ?? 0) >= 75000)
  })

  it('6-8. enforces relationship integrity, transaction transitions, and customer totalSpent consistency', async () => {
    const createdCust = await requestJson<Customer>('/api/customers', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Riya Kapoor',
        email: 'riya@northstar.in',
        phone: '+91 98200 55443',
        company: 'NorthStar Labs',
        location: 'Mumbai',
        customerSegment: 'Business',
      }),
    })
    const custId = createdCust.body.data.id

    const pendingTx = await requestJson<Transaction>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customerId: custId,
        amount: 30000,
        paymentMethod: 'UPI',
        category: 'Onboarding Package',
        status: 'Pending',
        description: 'Initial setup fee',
      }),
    })
    assert.equal(pendingTx.status, 201)

    let custAfter = await requestJson<Customer>(`/api/customers/${custId}`)
    assert.equal(custAfter.body.data.totalSpent, 0)

    const completedTx = await requestJson<Transaction>(
      `/api/transactions/${pendingTx.body.data.id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Completed' }),
      },
    )
    assert.equal(completedTx.status, 200)

    custAfter = await requestJson<Customer>(`/api/customers/${custId}`)
    assert.equal(custAfter.body.data.totalSpent, 30000)

    // Invalid transition Completed -> Pending blocked
    const invalidTransition = await requestJson<Transaction>(
      `/api/transactions/${pendingTx.body.data.id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Pending' }),
      },
    )
    assert.equal(invalidTransition.status, 400)

    // Refunded decrements totalSpent back to 0
    const refundedTx = await requestJson<Transaction>(
      `/api/transactions/${pendingTx.body.data.id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Refunded' }),
      },
    )
    assert.equal(refundedTx.status, 200)

    custAfter = await requestJson<Customer>(`/api/customers/${custId}`)
    assert.equal(custAfter.body.data.totalSpent, 0)

    // Deleting customer removes linked transactions cleanly
    const deletedCust = await requestJson<Customer>(`/api/customers/${custId}`, {
      method: 'DELETE',
    })
    assert.equal(deletedCust.status, 200)
    const missingTx = await requestJson<Transaction>(
      `/api/transactions/${pendingTx.body.data.id}`,
    )
    assert.equal(missingTx.status, 404)
  })

  it('9-11. retrieves, updates, and resets workspace preferences', async () => {
    const initial = await requestJson<WorkspacePreferences>('/api/preferences')
    assert.equal(initial.status, 200)
    assert.equal(initial.body.data.workspaceId, 'default-workspace')
    assert.equal(initial.body.data.preferredDateRange, 'Last 6 Months')

    const updated = await requestJson<WorkspacePreferences>('/api/preferences', {
      method: 'PATCH',
      body: JSON.stringify({
        pinnedWidgets: ['customer_table'],
        hiddenWidgets: ['quick_actions'],
        preferredDateRange: 'Q4 Focus',
        preferredCustomerSort: 'totalSpent',
        preferredTransactionStatus: 'Pending',
        compactMode: true,
      }),
    })
    assert.equal(updated.status, 200)
    assert.deepEqual(updated.body.data.pinnedWidgets, ['customer_table'])
    assert.deepEqual(updated.body.data.hiddenWidgets, ['quick_actions'])
    assert.equal(updated.body.data.preferredDateRange, 'Q4 Focus')
    assert.equal(updated.body.data.compactMode, true)

    const reset = await requestJson<WorkspacePreferences>('/api/preferences', {
      method: 'DELETE',
    })
    assert.equal(reset.status, 200)
    assert.deepEqual(reset.body.data.pinnedWidgets, [])
    assert.deepEqual(reset.body.data.hiddenWidgets, [])
    assert.equal(reset.body.data.preferredDateRange, 'Last 6 Months')
    assert.equal(reset.body.data.compactMode, false)
  })

  it('12-13. rejects invalid widget IDs and invalid dashboard layout configurations', async () => {
    const invalidWidget = await requestJson<null>('/api/preferences', {
      method: 'PATCH',
      body: JSON.stringify({
        pinnedWidgets: ['arbitrary_untrusted_widget'],
      }),
    })
    assert.equal(invalidWidget.status, 400)
    assert.equal(invalidWidget.body.success, false)

    const invalidDashboard = await requestJson<null>('/api/preferences/dashboard', {
      method: 'POST',
      body: JSON.stringify({
        layoutPattern: 'unsupported_pattern',
        widgetOrder: ['kpi_summary'],
        pinnedWidgets: [],
        hiddenWidgets: [],
      }),
    })
    assert.equal(invalidDashboard.status, 400)
    assert.equal(invalidDashboard.body.success, false)

    const validDashboard = await requestJson<WorkspacePreferences>(
      '/api/preferences/dashboard',
      {
        method: 'POST',
        body: JSON.stringify({
          name: 'Executive Revenue Focus',
          layoutPattern: 'analytical_focus',
          widgetOrder: ['kpi_summary', 'revenue_chart', 'transaction_chart'],
          pinnedWidgets: ['revenue_chart'],
          hiddenWidgets: ['quick_actions'],
        }),
      },
    )
    assert.equal(validDashboard.status, 200)
    assert.equal(
      validDashboard.body.data.savedDashboard?.name,
      'Executive Revenue Focus',
    )
  })

  it('14-15. validates workflow preferences and persists adaptation feedback', async () => {
    const badWorkflowPref = await requestJson<null>('/api/preferences/workflows', {
      method: 'POST',
      body: JSON.stringify({
        favoriteWorkflowTemplates: ['arbitrary_shell_workflow'],
      }),
    })
    assert.equal(badWorkflowPref.status, 400)

    const goodWorkflowPref = await requestJson<WorkspacePreferences>(
      '/api/preferences/workflows',
      {
        method: 'POST',
        body: JSON.stringify({
          workflowDisplayMode: 'compact',
          autoOpenWorkflowOnIntent: true,
          preferredWorkflowTemplate: 'customer_ranked_review',
        }),
      },
    )
    assert.equal(goodWorkflowPref.status, 200)
    assert.equal(goodWorkflowPref.body.data.workflowDisplayMode, 'compact')
    assert.equal(goodWorkflowPref.body.data.autoOpenWorkflowOnIntent, true)
    assert.ok(
      goodWorkflowPref.body.data.favoriteWorkflowTemplates.includes(
        'customer_ranked_review',
      ),
    )

    const fb = await requestJson<AdaptationFeedbackRecord>(
      '/api/preferences/feedback',
      {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'adaptive_layout',
          intentType: 'customer_analysis',
          rating: 'helpful',
          layoutPattern: 'entity_explorer',
        }),
      },
    )
    assert.equal(fb.status, 201)
    assert.equal(fb.body.data.rating, 'helpful')
  })

  it('16. rejects empty or invalid workspace identity headers', async () => {
    const emptyHeader = await requestJson<null>('/api/preferences', {
      headers: {
        'x-morphiq-workspace-id': '',
      },
    })
    assert.equal(emptyHeader.status, 400)
    assert.equal(emptyHeader.body.success, false)

    const badCharsHeader = await requestJson<null>('/api/preferences', {
      headers: {
        'x-morphiq-workspace-id': '../bad-id!',
      },
    })
    assert.equal(badCharsHeader.status, 400)
    assert.equal(badCharsHeader.body.success, false)
  })

  it('17. handles database unavailability cleanly with 503 and without leaking secrets', async () => {
    const failingStore = createMockRepositories()
    failingStore.repositories.customerRepo.findAll = async () => {
      throw new AppError(
        503,
        'TiDB Cloud database is currently unavailable. Please verify connection configuration.',
      )
    }
    const failingApp = createApp({ repositories: failingStore.repositories })

    const failServer = await new Promise<Server>((resolve) => {
      const srv = failingApp.listen(0, '127.0.0.1', () => resolve(srv))
    })

    try {
      const port = (failServer.address() as AddressInfo).port
      const res = await fetch(`http://127.0.0.1:${port}/api/customers`)
      assert.equal(res.status, 503)
      const body = (await res.json()) as ApiEnvelope<null>
      assert.equal(body.success, false)
      assert.match(body.message ?? '', /unavailable/i)
      assert.equal((body.message ?? '').includes('mysql://'), false)

      const dbHealthRes = await fetch(`http://127.0.0.1:${port}/api/health/db`)
      assert.equal(dbHealthRes.status, 503)
    } finally {
      await new Promise<void>((resolve, reject) => {
        failServer.close((err) => (err ? reject(err) : resolve()))
      })
    }
  })
})
