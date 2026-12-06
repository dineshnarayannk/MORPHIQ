import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createDefaultLayout,
  generateAdaptiveLayout,
} from '../src/modules/adaptive-ui/adaptive.engine'
import { isRegisteredWidgetId } from '../src/modules/adaptive-ui/adaptive.registry'
import type { AdaptiveWidgetConfig } from '../src/modules/adaptive-ui/adaptive.types'
import { validateAdaptiveLayout } from '../src/modules/adaptive-ui/adaptive.utils'
import type { StructuredIntent } from '../src/types'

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
    reasoning: 'Standard test intent.',
    ...overrides,
  }
}

describe('MORPHIQ Phase 5 Adaptive UI Engine', () => {
  it('1. business_overview selects standard business KPIs, charts, and activity widgets', () => {
    const layout = generateAdaptiveLayout(
      makeIntent({
        intent: 'business_overview',
        action: 'summarize',
        entity: 'business',
      }),
    )

    const visibleIds = layout.widgets
      .filter((w) => w.visible)
      .map((w) => w.id)

    assert.equal(layout.mode, 'adaptive')
    assert.equal(layout.isFallback, false)
    assert.ok(visibleIds.includes('kpi_summary'))
    assert.ok(visibleIds.includes('revenue_chart'))
    assert.ok(visibleIds.includes('transaction_chart'))
    assert.ok(visibleIds.includes('recent_activity'))
  })

  it('2. customer_analysis prioritizes customer_table, customer_chart, and KPIs with limit/sort hints', () => {
    const layout = generateAdaptiveLayout(
      makeIntent({
        intent: 'customer_analysis',
        action: 'rank',
        entity: 'customers',
        metric: 'totalSpent',
        sort: { field: 'totalSpent', direction: 'desc' },
        limit: 5,
        requiredData: ['customers', 'transactions'],
        visualization: 'table',
      }),
    )

    const visibleWidgets = layout.widgets.filter((w) => w.visible)
    const visibleIds = visibleWidgets.map((w) => w.id)

    assert.equal(layout.layoutPattern, 'entity_explorer')
    assert.equal(visibleWidgets[0].id, 'customer_table')
    assert.equal(visibleWidgets[0].queryHints.limit, 5)
    assert.equal(visibleWidgets[0].queryHints.sortDirection, 'desc')
    assert.ok(visibleIds.includes('customer_chart'))
    assert.ok(visibleIds.includes('kpi_summary'))
    assert.ok(!visibleIds.includes('employee_table'))
  })

  it('3. revenue_analysis prioritizes revenue_chart and KPIs over unrelated widgets', () => {
    const layout = generateAdaptiveLayout(
      makeIntent({
        intent: 'revenue_analysis',
        action: 'analyze',
        entity: 'transactions',
        metric: 'revenue',
        filters: { period: 'last_6_months' },
        groupBy: ['month'],
        requiredData: ['transactions'],
        visualization: 'line_chart',
      }),
    )

    const visibleIds = layout.widgets
      .filter((w) => w.visible)
      .map((w) => w.id)

    assert.ok(visibleIds.includes('revenue_chart'))
    assert.ok(visibleIds.includes('kpi_summary'))
    assert.ok(visibleIds.indexOf('revenue_chart') < 2)
    assert.ok(!visibleIds.includes('employee_table'))
  })

  it('4. transaction_analysis prioritizes transaction_table and transaction_chart', () => {
    const layout = generateAdaptiveLayout(
      makeIntent({
        intent: 'transaction_analysis',
        action: 'filter',
        entity: 'transactions',
        filters: { status: 'Pending', paymentMethod: 'UPI' },
        requiredData: ['transactions'],
        visualization: 'table',
      }),
    )

    const visibleWidgets = layout.widgets.filter((w) => w.visible)
    const visibleIds = visibleWidgets.map((w) => w.id)

    assert.equal(visibleWidgets[0].id, 'transaction_table')
    assert.equal(visibleWidgets[0].queryHints.filters.status, 'Pending')
    assert.ok(visibleIds.includes('transaction_chart'))
    assert.ok(visibleIds.includes('kpi_summary'))
  })

  it('5. employee_analysis prioritizes employee_table with department groupBy hints', () => {
    const layout = generateAdaptiveLayout(
      makeIntent({
        intent: 'employee_analysis',
        action: 'analyze',
        entity: 'employees',
        metric: 'performanceRating',
        groupBy: ['department'],
        requiredData: ['employees'],
        visualization: 'bar_chart',
      }),
    )

    const visibleWidgets = layout.widgets.filter((w) => w.visible)
    assert.equal(visibleWidgets[0].id, 'employee_table')
    assert.deepEqual(visibleWidgets[0].queryHints.groupBy, ['department'])
    assert.ok(visibleWidgets.some((w) => w.id === 'kpi_summary'))
  })

  it('6. trend_analysis selects time-series chart widgets', () => {
    const layout = generateAdaptiveLayout(
      makeIntent({
        intent: 'trend_analysis',
        action: 'visualize',
        entity: 'business',
        metric: 'revenue',
        groupBy: ['month'],
        visualization: 'line_chart',
      }),
    )

    const visibleIds = layout.widgets
      .filter((w) => w.visible)
      .map((w) => w.id)

    assert.ok(visibleIds.includes('revenue_chart'))
    assert.ok(visibleIds.includes('transaction_chart'))
  })

  it('7. data_comparison selects comparison-compatible charts and metrics', () => {
    const layout = generateAdaptiveLayout(
      makeIntent({
        intent: 'data_comparison',
        action: 'compare',
        entity: 'business',
        visualization: 'mixed',
      }),
    )

    const visibleIds = layout.widgets
      .filter((w) => w.visible)
      .map((w) => w.id)

    assert.equal(layout.layoutPattern, 'comparison')
    assert.ok(visibleIds.includes('revenue_chart'))
    assert.ok(visibleIds.includes('transaction_chart'))
    assert.ok(visibleIds.includes('customer_chart'))
  })

  it('8. unsupported_request falls back safely to default widgets with fallback explanation', () => {
    const layout = generateAdaptiveLayout(
      makeIntent({
        intent: 'unsupported_request',
        action: 'summarize',
        entity: 'business',
        needsClarification: true,
        clarificationQuestion: 'Which area should we analyze?',
      }),
    )

    assert.equal(layout.isFallback, true)
    assert.equal(layout.layoutPattern, 'fallback')
    assert.ok(layout.fallbackMessage)
    assert.ok(layout.widgets.some((w) => w.visible))
  })

  it('9. missing optional or malformed intent fields do not crash the engine', () => {
    const partialIntent = {
      intent: 'customer_analysis',
      entity: 'customers',
    } as unknown as StructuredIntent

    const layout = generateAdaptiveLayout(partialIntent)
    assert.equal(layout.mode, 'adaptive')
    assert.ok(layout.widgets.some((w) => w.visible && w.id === 'customer_table'))

    const nullLayout = generateAdaptiveLayout(null)
    assert.equal(nullLayout.mode, 'default')
  })

  it('10. widget ordering is strictly deterministic for identical intents', () => {
    const intent = makeIntent({
      intent: 'customer_analysis',
      action: 'rank',
      entity: 'customers',
      metric: 'totalSpent',
      limit: 5,
      requiredData: ['customers'],
      visualization: 'table',
    })

    const first = generateAdaptiveLayout(intent)
    const second = generateAdaptiveLayout(intent)
    assert.deepEqual(first, second)
  })

  it('11. only registered widgets can pass layout validation', () => {
    const base = createDefaultLayout()
    const tamperedWidget = {
      ...base.widgets[0],
      id: 'malicious_eval_widget',
    } as unknown as AdaptiveWidgetConfig

    const validated = validateAdaptiveLayout({
      ...base,
      widgets: [tamperedWidget, ...base.widgets],
    })

    for (const widget of validated.widgets) {
      assert.ok(isRegisteredWidgetId(widget.id))
    }
    assert.equal(
      validated.widgets.some((w) => (w.id as string) === 'malicious_eval_widget'),
      false,
    )
  })

  it('12. reset (createDefaultLayout) restores the standard default dashboard configuration', () => {
    const defaultLayout = createDefaultLayout()

    assert.equal(defaultLayout.mode, 'default')
    assert.equal(defaultLayout.isFallback, false)
    assert.equal(defaultLayout.activeIntent, null)
    const visibleIds = defaultLayout.widgets
      .filter((w) => w.visible)
      .map((w) => w.id)

    assert.deepEqual(visibleIds, [
      'kpi_summary',
      'revenue_chart',
      'transaction_chart',
      'customer_chart',
      'recent_activity',
      'quick_actions',
    ])
  })
})
