import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createDefaultLayout,
  generateAdaptiveLayout,
} from '../src/modules/adaptive-ui/adaptive.engine'
import { applyPersonalizationToLayout } from '../src/modules/adaptive-ui/adaptive.personalization'
import { generateWorkflowForIntent, startWorkflow } from '../src/modules/workflow/workflow.engine'
import { executeWorkflowStep } from '../src/modules/workflow/workflow.executor'
import type { StructuredIntent, WorkspacePreferences } from '../src/types'

function makePreferences(
  overrides: Partial<WorkspacePreferences> = {},
): WorkspacePreferences {
  return {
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
    savedDashboard: null,
    recentFeedbackCount: 0,
    updatedAt: '2026-12-05T10:00:00.000Z',
    ...overrides,
  }
}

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
    confidence: 0.92,
    needsClarification: false,
    clarificationQuestion: null,
    reasoning: 'Test intent',
    ...overrides,
  }
}

describe('MORPHIQ Phase 7 Frontend Personalization & Intent Priority', () => {
  it('1-2. restores saved widget order and keeps pinned widgets visible on default layout', () => {
    const base = createDefaultLayout()
    const prefs = makePreferences({
      pinnedWidgets: ['customer_table'],
      preferredWidgets: ['customer_table', 'kpi_summary', 'revenue_chart'],
      savedDashboard: {
        id: 'dash-default-workspace',
        workspaceId: 'default-workspace',
        name: 'My Custom Layout',
        layoutPattern: 'standard',
        widgetOrder: ['customer_table', 'kpi_summary', 'revenue_chart'],
        pinnedWidgets: ['customer_table'],
        hiddenWidgets: [],
        updatedAt: '2026-12-05T10:00:00.000Z',
      },
    })

    const result = applyPersonalizationToLayout(base, prefs)
    assert.equal(result.layoutSource, 'personalized')
    const visibleIds = result.layout.widgets
      .filter((w) => w.visible)
      .map((w) => w.id)

    assert.equal(visibleIds[0], 'customer_table')
    assert.ok(visibleIds.includes('kpi_summary'))
  })

  it('3. keeps hidden widgets hidden when compatible with default layout', () => {
    const base = createDefaultLayout()
    const prefs = makePreferences({
      hiddenWidgets: ['quick_actions', 'recent_activity'],
    })

    const result = applyPersonalizationToLayout(base, prefs)
    assert.equal(result.layoutSource, 'personalized')
    const visibleIds = result.layout.widgets
      .filter((w) => w.visible)
      .map((w) => w.id)

    assert.equal(visibleIds.includes('quick_actions'), false)
    assert.equal(visibleIds.includes('recent_activity'), false)
  })

  it('4. explicit intent always overrides saved preferences (primary intent widgets cannot be hidden or demoted)', () => {
    const txIntent = makeIntent({
      intent: 'transaction_analysis',
      action: 'filter',
      entity: 'transactions',
      filters: { status: 'Pending' },
      requiredData: ['transactions'],
      visualization: 'table',
    })
    const adaptive = generateAdaptiveLayout(txIntent)

    // Even if user previously pinned customer_table and hid transaction_table, transaction_table MUST remain primary
    const prefs = makePreferences({
      pinnedWidgets: ['customer_table'],
      hiddenWidgets: ['transaction_table'],
    })

    const result = applyPersonalizationToLayout(adaptive, prefs)
    const visibleWidgets = result.layout.widgets.filter((w) => w.visible)

    assert.equal(visibleWidgets[0].id, 'transaction_table')
    assert.equal(visibleWidgets[0].priority, 'primary')
    // Pinned customer_table remains visible as a secondary widget without displacing transaction_table
    assert.ok(visibleWidgets.some((w) => w.id === 'customer_table'))
  })

  it('5. reset preferences restores clean default layout source', () => {
    const base = createDefaultLayout()
    const defaultResult = applyPersonalizationToLayout(base, makePreferences())

    assert.equal(defaultResult.layoutSource, 'default')
    assert.deepEqual(defaultResult.appliedNotes, [])
  })

  it('6. workflow preferences never bypass confirmation requirements for persistent actions', async () => {
    const wf = startWorkflow(
      generateWorkflowForIntent(
        makeIntent({
          intent: 'report_generation',
          action: 'generate',
          entity: 'reports',
        }),
        'Generate report',
      )!,
    )

    let reportCreated = false
    const deps = {
      navigate: () => undefined,
      createReport: async () => {
        reportCreated = true
        return {
          id: 'rep-1',
          title: 'Test',
          description: 'Test',
          category: 'Financial' as const,
          generatedAt: '2026-12-05T10:00:00.000Z',
          generatedBy: 'User',
          status: 'Ready' as const,
          format: 'PDF' as const,
        }
      },
      updateTransactionStatus: async () => {
        throw new Error('Unused')
      },
    }

    const s0 = await executeWorkflowStep({ workflow: wf, stepId: wf.steps[0].id, deps })
    const s1 = await executeWorkflowStep({ workflow: s0.workflow, stepId: wf.steps[1].id, deps })

    // Step 2 requires confirmation regardless of any saved favorite workflow preference
    await assert.rejects(
      () =>
        executeWorkflowStep({
          workflow: s1.workflow,
          stepId: wf.steps[2].id,
          confirmed: false,
          deps,
        }),
      /confirmation is required/i,
    )
    assert.equal(reportCreated, false)
  })
})
