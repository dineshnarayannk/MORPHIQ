import assert from 'node:assert/strict'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, beforeEach, describe, it } from 'node:test'
import { createApp } from '../app'
import type {
  GeminiIntentClient,
  IntentHealthStatus,
  StructuredIntent,
} from '../modules/intent/intent.types'
import { AppError } from '../utils/appError'
import { createMockRepositories } from './mockRepositories'

interface ApiEnvelope<T> {
  success: boolean
  data: T
  message?: string
}

class MockGeminiIntentClient implements GeminiIntentClient {
  public configured = true
  public modelName = 'gemini-3.5-flash-lite'
  public nextHandler: (params: {
    systemInstruction: string
    userPrompt: string
  }) => Promise<string> = async () => JSON.stringify(VALID_CUSTOMER_INTENT)

  isConfigured(): boolean {
    return this.configured
  }

  getModelName(): string {
    return this.modelName
  }

  async generateStructuredJson(params: {
    systemInstruction: string
    userPrompt: string
  }): Promise<string> {
    return this.nextHandler(params)
  }
}

const VALID_CUSTOMER_INTENT: StructuredIntent = {
  intent: 'customer_analysis',
  action: 'rank',
  entity: 'customers',
  metric: 'revenue',
  filters: { period: 'current_month' },
  groupBy: [],
  sort: { field: 'revenue', direction: 'desc' },
  limit: 5,
  requiredData: ['customers', 'transactions'],
  visualization: 'table',
  confidence: 0.95,
  needsClarification: false,
  clarificationQuestion: null,
  reasoning: 'The user wants the five highest-revenue customers this month.',
}

const mockGeminiClient = new MockGeminiIntentClient()
const mockStore = createMockRepositories()
const testApp = createApp({
  geminiClient: mockGeminiClient,
  repositories: mockStore.repositories,
})
let server: Server
let baseUrl = ''

async function postJson<T>(
  path: string,
  payload: unknown,
): Promise<{ status: number; body: ApiEnvelope<T> }> {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const body = (await response.json()) as ApiEnvelope<T>
  return { status: response.status, body }
}

async function getJson<T>(
  path: string,
): Promise<{ status: number; body: ApiEnvelope<T> }> {
  const response = await fetch(`${baseUrl}${path}`)
  const body = (await response.json()) as ApiEnvelope<T>
  return { status: response.status, body }
}

describe('MORPHIQ Phase 4 Gemini Intent Understanding API', () => {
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
    mockGeminiClient.configured = true
    mockGeminiClient.nextHandler = async () => JSON.stringify(VALID_CUSTOMER_INTENT)
  })

  it('1. understands a valid intent request using Gemini structured output', async () => {
    const res = await postJson<StructuredIntent>('/api/intent/understand', {
      message: 'Show me the top 5 customers by revenue this month.',
    })
    assert.equal(res.status, 200)
    assert.equal(res.body.success, true)
    assert.equal(res.body.data.intent, 'customer_analysis')
    assert.equal(res.body.data.action, 'rank')
    assert.equal(res.body.data.entity, 'customers')
    assert.equal(res.body.data.limit, 5)
    assert.equal(res.body.data.visualization, 'table')
  })

  it('2. rejects an empty message with 400', async () => {
    const res = await postJson<null>('/api/intent/understand', {
      message: '   ',
    })
    assert.equal(res.status, 400)
    assert.equal(res.body.success, false)
  })

  it('3. rejects an excessively long message (> 500 characters) with 400', async () => {
    const longMessage = 'a'.repeat(501)
    const res = await postJson<null>('/api/intent/understand', {
      message: longMessage,
    })
    assert.equal(res.status, 400)
    assert.equal(res.body.success, false)
  })

  it('4. rejects malformed or schema-invalid structured responses from Gemini with 502', async () => {
    mockGeminiClient.nextHandler = async () => 'not valid json {'
    const malformedRes = await postJson<null>('/api/intent/understand', {
      message: 'Analyze monthly sales',
    })
    assert.equal(malformedRes.status, 502)
    assert.equal(malformedRes.body.success, false)

    mockGeminiClient.nextHandler = async () =>
      JSON.stringify({
        ...VALID_CUSTOMER_INTENT,
        intent: 'arbitrary_unlisted_intent',
      })
    const invalidEnumRes = await postJson<null>('/api/intent/understand', {
      message: 'Analyze monthly sales',
    })
    assert.equal(invalidEnumRes.status, 502)
    assert.equal(invalidEnumRes.body.success, false)
  })

  it('5. handles Gemini API failures cleanly with 502', async () => {
    mockGeminiClient.nextHandler = async () => {
      throw new AppError(502, 'Gemini API could not process the intent request.')
    }
    const res = await postJson<null>('/api/intent/understand', {
      message: 'Show revenue trends',
    })
    assert.equal(res.status, 502)
    assert.equal(res.body.success, false)
  })

  it('6. handles Gemini rate-limit responses with 429', async () => {
    mockGeminiClient.nextHandler = async () => {
      throw new AppError(
        429,
        'Gemini API rate limit reached. Please wait a moment and retry.',
      )
    }
    const res = await postJson<null>('/api/intent/understand', {
      message: 'Show revenue trends',
    })
    assert.equal(res.status, 429)
    assert.equal(res.body.success, false)
  })

  it('7. refines an ambiguous intent via POST /api/intent/clarify', async () => {
    const ambiguousIntent: StructuredIntent = {
      intent: 'employee_analysis',
      action: 'analyze',
      entity: 'employees',
      metric: 'performanceRating',
      filters: {},
      groupBy: [],
      sort: { field: null, direction: null },
      limit: null,
      requiredData: ['employees'],
      visualization: 'bar_chart',
      confidence: 0.62,
      needsClarification: true,
      clarificationQuestion: 'Which department would you like to analyze?',
      reasoning: 'User requested employee analysis without specifying a department.',
    }

    const refinedIntent: StructuredIntent = {
      ...ambiguousIntent,
      filters: { department: 'Engineering' },
      groupBy: ['department'],
      confidence: 0.94,
      needsClarification: false,
      clarificationQuestion: null,
      reasoning: 'Refined to analyze Engineering employee performance ratings.',
    }

    let capturedPrompt = ''
    mockGeminiClient.nextHandler = async ({ userPrompt }) => {
      capturedPrompt = userPrompt
      return JSON.stringify(refinedIntent)
    }

    const res = await postJson<StructuredIntent>('/api/intent/clarify', {
      originalMessage: 'Show employee performance',
      previousIntent: ambiguousIntent,
      clarification: 'Focus on Engineering department',
    })

    assert.equal(res.status, 200)
    assert.equal(res.body.success, true)
    assert.equal(res.body.data.needsClarification, false)
    assert.equal(res.body.data.filters.department, 'Engineering')
    assert.ok(capturedPrompt.includes('Focus on Engineering department'))
    assert.ok(capturedPrompt.includes('Show employee performance'))
  })

  it('8. handles unsupported requests with needsClarification=true', async () => {
    const unsupported: StructuredIntent = {
      intent: 'unsupported_request',
      action: 'summarize',
      entity: 'business',
      metric: null,
      filters: {},
      groupBy: [],
      sort: { field: null, direction: null },
      limit: null,
      requiredData: [],
      visualization: 'none',
      confidence: 0.4,
      needsClarification: true,
      clarificationQuestion:
        'Could you clarify whether you want to inspect customers, transactions, employees, or reports?',
      reasoning: 'The request is too vague to map to a specific business view.',
    }

    mockGeminiClient.nextHandler = async () => JSON.stringify(unsupported)

    const res = await postJson<StructuredIntent>('/api/intent/understand', {
      message: 'Do something useful.',
    })

    assert.equal(res.status, 200)
    assert.equal(res.body.data.intent, 'unsupported_request')
    assert.equal(res.body.data.needsClarification, true)
    assert.ok(res.body.data.clarificationQuestion)
  })

  it('9. reports missing API configuration via /api/intent/health and returns 503 on understand', async () => {
    mockGeminiClient.configured = false

    const healthRes = await getJson<IntentHealthStatus>('/api/intent/health')
    assert.equal(healthRes.status, 200)
    assert.equal(healthRes.body.data.configured, false)
    assert.equal(healthRes.body.data.available, false)

    const understandRes = await postJson<null>('/api/intent/understand', {
      message: 'Show total revenue this month',
    })
    assert.equal(understandRes.status, 503)
    assert.equal(understandRes.body.success, false)
  })

  it('10. keeps existing Phase 1–3 business APIs working', async () => {
    const health = await fetch(`${baseUrl}/api/health`)
    assert.equal(health.status, 200)

    const customers = await getJson<unknown[]>('/api/customers?limit=3')
    assert.equal(customers.status, 200)
    assert.equal(customers.body.data.length, 3)

    const summary = await getJson<{ totalCustomers: number }>('/api/dashboard/summary')
    assert.equal(summary.status, 200)
    assert.ok(summary.body.data.totalCustomers >= 20)
  })
})
