import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  cancelWorkflow,
  completeStep,
  generateWorkflowForIntent,
  restartWorkflow,
  startWorkflow,
} from '../src/modules/workflow/workflow.engine'
import {
  executeWorkflowStep,
  type WorkflowExecutorDeps,
} from '../src/modules/workflow/workflow.executor'
import { isAllowedRoute } from '../src/modules/workflow/workflow.registry'
import {
  ALLOWED_TARGET_ROUTES,
  type WorkflowInstance,
} from '../src/modules/workflow/workflow.types'
import { buildRouteWithParams } from '../src/modules/workflow/workflow.utils'
import type { ReportItem, StructuredIntent, TransactionRecord } from '../src/types'

function makeIntent(overrides: Partial<StructuredIntent>): StructuredIntent {
  return {
    intent: 'business_overview',
    action: 'summarize',
    entity: 'business',
    metric: null,
    filters: {},
    groupBy: [],
    sort: { field: null, direction: null },
    limit: null,
    requiredData: [],
    visualization: null,
    confidence: 0.9,
    needsClarification: false,
    clarificationQuestion: null,
    reasoning: 'Test intent',
    ...overrides,
  }
}

function makeDeps(overrides: Partial<WorkflowExecutorDeps> = {}): {
  deps: WorkflowExecutorDeps
  navigatedUrls: string[]
  reportCalls: number
} {
  const navigatedUrls: string[] = []
  let reportCalls = 0

  const deps: WorkflowExecutorDeps = {
    navigate: (to) => {
      navigatedUrls.push(to)
    },
    createReport: async (payload) => {
      reportCalls += 1
      const item: ReportItem = {
        id: 'rep-test-1',
        title: payload.title ?? `${payload.category} Business Report`,
        description: 'Generated during test',
        category: payload.category,
        generatedAt: '2026-12-05T10:00:00.000Z',
        generatedBy: payload.generatedBy ?? 'Tester',
        status: 'Ready',
        format: payload.format,
      }
      return item
    },
    updateTransactionStatus: async (id, payload) => {
      const txn: TransactionRecord = {
        id,
        transactionNumber: 'TXN-4834',
        customerId: 'cust-04',
        customerName: 'Siddharth Rao',
        amount: 42000,
        paymentMethod: 'UPI',
        category: 'Onboarding Package',
        status: payload.status ?? 'Completed',
        transactionDate: '2026-12-05',
        description: 'Updated during test',
      }
      return txn
    },
    ...overrides,
  }

  return {
    deps,
    navigatedUrls,
    get reportCalls() {
      return reportCalls
    },
  }
}

describe('MORPHIQ Phase 6 Smart Workflow & Navigation', () => {
  it('1. customer_analysis intent creates ranked customer workflow', () => {
    const wf = generateWorkflowForIntent(
      makeIntent({
        intent: 'customer_analysis',
        action: 'rank',
        entity: 'customers',
        metric: 'totalSpent',
        sort: { field: 'totalSpent', direction: 'desc' },
        limit: 5,
      }),
      'Show me the top 5 customers by total spending.',
    )

    assert.ok(wf)
    assert.equal(wf.templateId, 'customer_ranked_review')
    assert.equal(wf.steps[0].targetRoute, '/customers')
    assert.equal(wf.steps[1].navigationParams?.limit, '5')
    assert.equal(wf.steps[1].navigationParams?.sortBy, 'totalSpent')
    assert.equal(wf.steps[1].navigationParams?.sortOrder, 'desc')
  })

  it('2. transaction_analysis with pending filter creates pending transaction review workflow', () => {
    const wf = generateWorkflowForIntent(
      makeIntent({
        intent: 'transaction_analysis',
        action: 'filter',
        entity: 'transactions',
        filters: { status: 'Pending' },
      }),
      'Show all pending transactions.',
    )

    assert.ok(wf)
    assert.equal(wf.templateId, 'pending_transaction_review')
    assert.equal(wf.steps[0].targetRoute, '/transactions')
    assert.equal(wf.steps[1].navigationParams?.status, 'Pending')
  })

  it('3. revenue_analysis intent creates revenue workflow targeting /analytics', () => {
    const wf = generateWorkflowForIntent(
      makeIntent({
        intent: 'revenue_analysis',
        action: 'summarize',
        entity: 'transactions',
        metric: 'revenue',
        filters: { period: 'current_month' },
      }),
      "Analyze this month's revenue.",
    )

    assert.ok(wf)
    assert.equal(wf.templateId, 'revenue_analysis_walkthrough')
    assert.equal(wf.steps[0].targetRoute, '/analytics')
    assert.equal(wf.steps[1].navigationParams?.period, 'Q4 Focus')
  })

  it('4. employee_analysis intent creates employee department workflow', () => {
    const wf = generateWorkflowForIntent(
      makeIntent({
        intent: 'employee_analysis',
        action: 'analyze',
        entity: 'employees',
        groupBy: ['department'],
      }),
      'Show employees grouped by department.',
    )

    assert.ok(wf)
    assert.equal(wf.templateId, 'employee_department_review')
    assert.equal(wf.steps[0].targetRoute, '/employees')
    assert.equal(wf.steps[1].navigationParams?.groupBy, 'department')
  })

  it('5. report_generation intent creates report workflow with confirmation step', () => {
    const wf = generateWorkflowForIntent(
      makeIntent({
        intent: 'report_generation',
        action: 'generate',
        entity: 'transactions',
      }),
      'Generate a transaction report.',
    )

    assert.ok(wf)
    assert.equal(wf.templateId, 'report_generation_flow')
    assert.equal(wf.requiresConfirmation, true)
    const createStep = wf.steps.find((s) => s.type === 'create')
    assert.ok(createStep)
    assert.equal(createStep.requiresConfirmation, true)
    assert.equal(createStep.supportedAction?.params.category, 'Operations')
  })

  it('6. general_question does not create unnecessary workflows', () => {
    const wf = generateWorkflowForIntent(
      makeIntent({
        intent: 'general_question',
        entity: 'none',
        visualization: 'none',
      }),
      'Hello, how are you?',
    )

    assert.equal(wf, null)
  })

  it('7. unsupported_request creates a safe fallback guidance workflow', () => {
    const wf = generateWorkflowForIntent(
      makeIntent({
        intent: 'unsupported_request',
        entity: 'business',
        needsClarification: true,
        clarificationQuestion: 'Which area would you like to explore?',
      }),
      'Do something magical.',
    )

    assert.ok(wf)
    assert.equal(wf.templateId, 'fallback_guidance')
    assert.equal(wf.isFallback, true)
    assert.ok(wf.limitationNote)
  })

  it('8. missing optional intent fields do not crash workflow generation', () => {
    const partial = {
      intent: 'customer_analysis',
      entity: 'customers',
    } as unknown as StructuredIntent

    const wf = generateWorkflowForIntent(partial, 'Customers')
    assert.ok(wf)
    assert.equal(wf.templateId, 'customer_ranked_review')

    assert.equal(generateWorkflowForIntent(null), null)
  })

  it('9. workflow steps progress strictly in order', () => {
    const wf = generateWorkflowForIntent(
      makeIntent({
        intent: 'customer_analysis',
        entity: 'customers',
        limit: 5,
      }),
      'Top 5 customers',
    )!

    let current = startWorkflow(wf)
    assert.equal(current.status, 'running')
    assert.equal(current.currentStepIndex, 0)
    assert.equal(current.steps[0].status, 'active')

    // Out-of-order completion must throw
    assert.throws(() => completeStep(current, current.steps[1].id))

    current = completeStep(current, current.steps[0].id)
    assert.equal(current.steps[0].status, 'completed')
    assert.equal(current.steps[1].status, 'active')
    assert.equal(current.currentStepIndex, 1)
  })

  it('10. completed steps cannot accidentally execute again', async () => {
    const wf = startWorkflow(
      generateWorkflowForIntent(
        makeIntent({ intent: 'customer_analysis', entity: 'customers' }),
        'Top customers',
      )!,
    )

    const { deps } = makeDeps()
    const first = await executeWorkflowStep({
      workflow: wf,
      stepId: wf.steps[0].id,
      deps,
    })
    assert.equal(first.workflow.steps[0].status, 'completed')

    await assert.rejects(() =>
      executeWorkflowStep({
        workflow: first.workflow,
        stepId: wf.steps[0].id,
        deps,
      }),
    )
  })

  it('11. failed actions set step to failed and remain retryable', async () => {
    const wf = startWorkflow(
      generateWorkflowForIntent(
        makeIntent({ intent: 'report_generation', entity: 'reports' }),
        'Generate report',
      )!,
    )

    let shouldFail = true
    const { deps } = makeDeps({
      createReport: async (payload) => {
        if (shouldFail) {
          throw new Error('Temporary network timeout')
        }
        return {
          id: 'rep-retry',
          title: payload.title ?? 'Financial Business Report',
          description: 'Recovered',
          category: payload.category,
          generatedAt: '2026-12-05T10:00:00.000Z',
          generatedBy: 'Tester',
          status: 'Ready',
          format: payload.format,
        }
      },
    })

    // Step 0 & 1
    const s0 = await executeWorkflowStep({ workflow: wf, stepId: wf.steps[0].id, deps })
    const s1 = await executeWorkflowStep({ workflow: s0.workflow, stepId: wf.steps[1].id, deps })

    // Step 2 fails on first attempt
    const failed = await executeWorkflowStep({
      workflow: s1.workflow,
      stepId: wf.steps[2].id,
      confirmed: true,
      deps,
    })
    assert.equal(failed.workflow.status, 'failed')
    assert.equal(failed.workflow.steps[2].status, 'failed')
    assert.match(failed.workflow.steps[2].errorMessage ?? '', /timeout/i)

    // Retry succeeds when backend recovers
    shouldFail = false
    const retried = await executeWorkflowStep({
      workflow: failed.workflow,
      stepId: wf.steps[2].id,
      confirmed: true,
      deps,
    })
    assert.equal(retried.workflow.status, 'running')
    assert.equal(retried.workflow.steps[2].status, 'completed')
  })

  it('12. confirmation-required actions cannot execute without confirmation', async () => {
    const wf = startWorkflow(
      generateWorkflowForIntent(
        makeIntent({ intent: 'report_generation', entity: 'reports' }),
        'Generate financial report',
      )!,
    )

    const tracker = makeDeps()
    const s0 = await executeWorkflowStep({
      workflow: wf,
      stepId: wf.steps[0].id,
      deps: tracker.deps,
    })
    const s1 = await executeWorkflowStep({
      workflow: s0.workflow,
      stepId: wf.steps[1].id,
      deps: tracker.deps,
    })

    const createStep = s1.workflow.steps[2]
    assert.equal(createStep.requiresConfirmation, true)

    await assert.rejects(
      () =>
        executeWorkflowStep({
          workflow: s1.workflow,
          stepId: createStep.id,
          confirmed: false,
          deps: tracker.deps,
        }),
      /confirmation is required/i,
    )
    assert.equal(tracker.reportCalls, 0)

    const confirmedRes = await executeWorkflowStep({
      workflow: s1.workflow,
      stepId: createStep.id,
      confirmed: true,
      deps: tracker.deps,
    })
    assert.equal(tracker.reportCalls, 1)
    assert.equal(confirmedRes.workflow.steps[2].status, 'completed')
  })

  it('13. cancel and restart reset workflow states cleanly', () => {
    const wf = startWorkflow(
      generateWorkflowForIntent(
        makeIntent({ intent: 'customer_analysis', entity: 'customers' }),
        'Customers',
      )!,
    )

    const progressed = completeStep(wf, wf.steps[0].id)
    const cancelled = cancelWorkflow(progressed)
    assert.equal(cancelled.status, 'cancelled')

    const restarted = restartWorkflow(cancelled)
    assert.equal(restarted.status, 'ready')
    assert.equal(restarted.currentStepIndex, 0)
    assert.equal(restarted.progressPercent, 0)
    assert.ok(restarted.steps.every((s) => s.status === 'pending'))
  })

  it('14. unregistered actions and workflow templates are rejected', async () => {
    const wf = startWorkflow(
      generateWorkflowForIntent(
        makeIntent({ intent: 'customer_analysis', entity: 'customers' }),
        'Customers',
      )!,
    )
    const { deps } = makeDeps()

    const tamperedActionWorkflow: WorkflowInstance = {
      ...wf,
      steps: [
        {
          ...wf.steps[0],
          supportedAction: {
            id: 'run_arbitrary_sql' as unknown as 'navigate_route',
            params: {},
          },
        },
        ...wf.steps.slice(1),
      ],
    }

    await assert.rejects(
      () =>
        executeWorkflowStep({
          workflow: tamperedActionWorkflow,
          stepId: tamperedActionWorkflow.steps[0].id,
          deps,
        }),
      /unregistered workflow action rejected/i,
    )

    const tamperedTemplateWorkflow: WorkflowInstance = {
      ...wf,
      templateId: 'unknown_template' as unknown as 'customer_ranked_review',
    }
    await assert.rejects(
      () =>
        executeWorkflowStep({
          workflow: tamperedTemplateWorkflow,
          stepId: tamperedTemplateWorkflow.steps[0].id,
          deps,
        }),
      /unregistered workflow template/i,
    )
  })

  it('15. all 9 application routes remain allowlisted and untrusted URLs are rejected', () => {
    const expectedRoutes = [
      '/',
      '/workspaces',
      '/analytics',
      '/customers',
      '/transactions',
      '/employees',
      '/reports',
      '/history',
      '/settings',
    ]
    assert.deepEqual([...ALLOWED_TARGET_ROUTES], expectedRoutes)
    for (const route of expectedRoutes) {
      assert.equal(isAllowedRoute(route), true)
    }
    assert.equal(isAllowedRoute('https://evil.example.com'), false)
    assert.equal(
      buildRouteWithParams('javascript:alert(1)' as unknown as '/'),
      '/',
    )
    assert.equal(
      buildRouteWithParams('/customers', { sortBy: 'totalSpent', limit: '5' }),
      '/customers?sortBy=totalSpent&limit=5',
    )
  })
})
