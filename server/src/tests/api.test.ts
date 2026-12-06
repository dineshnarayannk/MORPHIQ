import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { after, before, beforeEach, describe, it } from 'node:test'
import type { Server } from 'node:http'
import { createApp } from '../app'
import type { Customer } from '../models/customer'
import type { DashboardSummary, MonthlyRevenuePoint } from '../models/dashboard'
import type { Employee } from '../models/employee'
import type { Report } from '../models/report'
import type { Transaction } from '../models/transaction'
import { createMockRepositories } from './mockRepositories'

interface ApiEnvelope<T> {
  success: boolean
  data: T
  message?: string
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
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

describe('MORPHIQ Phase 3 Business Data API', () => {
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

  it('preserves /api/health endpoint', async () => {
    const response = await fetch(`${baseUrl}/api/health`)
    assert.equal(response.status, 200)
    const body = (await response.json()) as { status: string; service: string }
    assert.equal(body.status, 'ok')
    assert.equal(body.service, 'morphiq-server')
  })

  it('seeds at least 20 customers, 30 transactions, 15 employees, 8 reports with valid customerId links', async () => {
    const [custRes, txRes, empRes, repRes] = await Promise.all([
      requestJson<Customer[]>('/api/customers?limit=100'),
      requestJson<Transaction[]>('/api/transactions?limit=100'),
      requestJson<Employee[]>('/api/employees?limit=100'),
      requestJson<Report[]>('/api/reports?limit=100'),
    ])

    assert.equal(custRes.status, 200)
    assert.ok(custRes.body.data.length >= 20)

    assert.equal(txRes.status, 200)
    assert.ok(txRes.body.data.length >= 30)

    assert.equal(empRes.status, 200)
    assert.ok(empRes.body.data.length >= 15)

    assert.equal(repRes.status, 200)
    assert.ok(repRes.body.data.length >= 8)

    const customerIds = new Set(custRes.body.data.map((c) => c.id))
    for (const txn of txRes.body.data) {
      assert.ok(
        customerIds.has(txn.customerId),
        `Transaction ${txn.transactionNumber} references missing customer ${txn.customerId}`,
      )
    }
  })

  it('supports Customer CRUD, pagination, search, and filtering', async () => {
    // Pagination + search
    const paged = await requestJson<Customer[]>('/api/customers?page=1&limit=5')
    assert.equal(paged.status, 200)
    assert.equal(paged.body.data.length, 5)
    assert.equal(paged.body.pagination?.page, 1)
    assert.equal(paged.body.pagination?.limit, 5)
    assert.ok((paged.body.pagination?.total ?? 0) >= 22)

    const searched = await requestJson<Customer[]>(
      '/api/customers?search=Apex&customerSegment=Enterprise',
    )
    assert.equal(searched.status, 200)
    assert.equal(searched.body.data.length, 1)
    assert.equal(searched.body.data[0].company, 'Apex Logistics Pvt Ltd')

    // Create
    const created = await requestJson<Customer>('/api/customers', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Kiran Deshpande',
        email: 'kiran@summittech.in',
        phone: '+91 98230 11122',
        company: 'Summit Tech India',
        location: 'Pune',
        customerSegment: 'Business',
        status: 'Active',
      }),
    })
    assert.equal(created.status, 201)
    assert.equal(created.body.success, true)
    assert.equal(created.body.data.totalSpent, 0)

    const customerId = created.body.data.id

    // Get by ID
    const fetched = await requestJson<Customer>(`/api/customers/${customerId}`)
    assert.equal(fetched.status, 200)
    assert.equal(fetched.body.data.email, 'kiran@summittech.in')

    // Update
    const updated = await requestJson<Customer>(`/api/customers/${customerId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Inactive', location: 'Mumbai' }),
    })
    assert.equal(updated.status, 200)
    assert.equal(updated.body.data.status, 'Inactive')
    assert.equal(updated.body.data.location, 'Mumbai')

    // Delete
    const deleted = await requestJson<Customer>(`/api/customers/${customerId}`, {
      method: 'DELETE',
    })
    assert.equal(deleted.status, 200)

    const afterDelete = await requestJson<Customer>(`/api/customers/${customerId}`)
    assert.equal(afterDelete.status, 404)
  })

  it('supports Transaction filtering, creation, status transitions, and blocks invalid edits on Completed transactions', async () => {
    const filtered = await requestJson<Transaction[]>(
      '/api/transactions?status=Completed&paymentMethod=UPI&startDate=2026-12-01&endDate=2026-12-05',
    )
    assert.equal(filtered.status, 200)
    assert.ok(filtered.body.data.length >= 1)
    for (const txn of filtered.body.data) {
      assert.equal(txn.status, 'Completed')
      assert.equal(txn.paymentMethod, 'UPI')
    }

    // Create a Pending transaction and transition to Completed -> updates customer totalSpent
    const beforeCustomer = await requestJson<Customer>('/api/customers/cust-01')
    const initialSpent = beforeCustomer.body.data.totalSpent

    const created = await requestJson<Transaction>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        customerId: 'cust-01',
        amount: 50000,
        paymentMethod: 'UPI',
        category: 'Analytics Add-on',
        status: 'Pending',
        description: 'Additional analytics seats',
      }),
    })
    assert.equal(created.status, 201)
    const txId = created.body.data.id

    const completed = await requestJson<Transaction>(`/api/transactions/${txId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Completed' }),
    })
    assert.equal(completed.status, 200)
    assert.equal(completed.body.data.status, 'Completed')

    const afterCompleteCustomer = await requestJson<Customer>('/api/customers/cust-01')
    assert.equal(afterCompleteCustomer.body.data.totalSpent, initialSpent + 50000)

    // Attempt arbitrary amount edit on Completed transaction -> 400
    const badEdit = await requestJson<Transaction>(`/api/transactions/${txId}`, {
      method: 'PATCH',
      body: JSON.stringify({ amount: 999999 }),
    })
    assert.equal(badEdit.status, 400)
    assert.equal(badEdit.body.success, false)

    // Attempt invalid status transition Completed -> Pending -> 400
    const badTransition = await requestJson<Transaction>(`/api/transactions/${txId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Pending' }),
    })
    assert.equal(badTransition.status, 400)

    // Valid Refunded transition -> decrements customer totalSpent
    const refunded = await requestJson<Transaction>(`/api/transactions/${txId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Refunded' }),
    })
    assert.equal(refunded.status, 200)
    const afterRefundCustomer = await requestJson<Customer>('/api/customers/cust-01')
    assert.equal(afterRefundCustomer.body.data.totalSpent, initialSpent)
  })

  it('supports Employee CRUD and filtering', async () => {
    const listed = await requestJson<Employee[]>(
      '/api/employees?department=Engineering&status=Active',
    )
    assert.equal(listed.status, 200)
    assert.ok(listed.body.data.length >= 1)

    const created = await requestJson<Employee>('/api/employees', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Aditi Rao',
        email: 'aditi.rao@morphiq.in',
        department: 'Engineering',
        designation: 'QA Lead',
        salary: 2000000,
        joiningDate: '2026-12-05',
        status: 'Active',
        performanceRating: 4.8,
      }),
    })
    assert.equal(created.status, 201)
    const empId = created.body.data.id

    const updated = await requestJson<Employee>(`/api/employees/${empId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'On Leave', performanceRating: 4.9 }),
    })
    assert.equal(updated.status, 200)
    assert.equal(updated.body.data.status, 'On Leave')

    const deleted = await requestJson<Employee>(`/api/employees/${empId}`, {
      method: 'DELETE',
    })
    assert.equal(deleted.status, 200)
  })

  it('supports Report creation and Dashboard analytics calculations', async () => {
    const summaryRes = await requestJson<DashboardSummary>('/api/dashboard/summary')
    assert.equal(summaryRes.status, 200)
    assert.ok(summaryRes.body.data.totalRevenue > 0)
    assert.equal(summaryRes.body.data.totalCustomers, 22)
    assert.equal(summaryRes.body.data.totalTransactions, 36)
    assert.equal(summaryRes.body.data.activeEmployees, 15)

    const revRes = await requestJson<MonthlyRevenuePoint[]>('/api/dashboard/revenue')
    assert.equal(revRes.status, 200)
    assert.equal(revRes.body.data.length, 6)
    const summedMonthlyRevenue = revRes.body.data.reduce(
      (sum, point) => sum + point.revenue,
      0,
    )
    assert.equal(summedMonthlyRevenue, summaryRes.body.data.totalRevenue)

    const reportRes = await requestJson<Report>('/api/reports', {
      method: 'POST',
      body: JSON.stringify({
        category: 'Financial',
        format: 'PDF',
      }),
    })
    assert.equal(reportRes.status, 201)
    assert.equal(reportRes.body.data.status, 'Ready')
    assert.equal(
      reportRes.body.data.metricsSnapshot?.totalRevenue,
      summaryRes.body.data.totalRevenue,
    )
  })

  it('returns 400 for invalid payloads and 404 for nonexistent records', async () => {
    const badCustomer = await requestJson<Customer>('/api/customers', {
      method: 'POST',
      body: JSON.stringify({
        name: 'A',
        email: 'not-an-email',
      }),
    })
    assert.equal(badCustomer.status, 400)
    assert.equal(badCustomer.body.success, false)

    const missingCustomer = await requestJson<Customer>('/api/customers/cust-does-not-exist')
    assert.equal(missingCustomer.status, 404)
    assert.equal(missingCustomer.body.success, false)

    const missingRoute = await requestJson<null>('/api/nonexistent-endpoint')
    assert.equal(missingRoute.status, 404)
    assert.equal(missingRoute.body.success, false)
  })
})
